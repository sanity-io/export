import {Readable} from 'node:stream'
import {setTimeout as delay} from 'node:timers/promises'

import {createRequester, type FetchFunction, type StreamResponse} from 'get-it'

import {extractFirstError} from './util/extractFirstError.js'
import {tryThrowFriendlyError} from './util/friendlyError.js'
import {
  DEFAULT_RETRY_DELAY,
  DOCUMENT_STREAM_MAX_RETRIES,
  REQUEST_READ_TIMEOUT,
} from './constants.js'
import {debug} from './debug.js'
import type {RequestStreamOptions, ResponseStream} from './types.js'

// Node reduces larger timeouts to 1 ms.
const MAX_TIMER_MS = 2 ** 31 - 1

interface RequestError extends Error {
  code?: string
  statusCode?: number
  response?: {
    statusCode?: number
  }
}

// File downloads retry the entire write, so the queue needs the server's delay too.
export class RetryableHttpError extends Error {
  readonly statusCode: number
  readonly retryAfterMs: number | undefined
  body?: ResponseStream

  constructor(response: StreamResponse) {
    super(`HTTP ${response.status} ${response.statusText}`.trim())
    this.statusCode = response.status
    this.retryAfterMs = parseRetryAfter(response.headers.get('retry-after'))
  }
}

function parseRetryAfter(header: string | null): number | undefined {
  if (!header) return undefined

  const seconds = Number(header)
  if (Number.isNaN(seconds)) {
    const retryAt = Date.parse(header)
    if (Number.isNaN(retryAt)) return undefined
    return Math.max(0, retryAt - Date.now())
  }

  // Number also accepts signs, decimals and exponents. HTTP delay-seconds only allows digits.
  if (!/^\d+$/.test(header)) return undefined
  return seconds * 1000
}

interface RetryOptions {
  target: string
  attempt: number
  maxAttempts: number
  retryDelayMs: number | undefined
  signal: AbortSignal | undefined
}

export function waitForRetry(error: RequestError, options: RetryOptions) {
  const retryAfterMs = error instanceof RetryableHttpError ? error.retryAfterMs : undefined
  const useRetryAfter = retryAfterMs !== undefined && retryAfterMs <= MAX_TIMER_MS
  const ms = useRetryAfter ? retryAfterMs : (options.retryDelayMs ?? DEFAULT_RETRY_DELAY)
  const status = error.statusCode ?? error.response?.statusCode
  const reason = status ? `HTTP ${status}` : (error.code ?? error.name)
  debug(
    'Retrying %s after %s, attempt %d/%d in %d ms (%s)',
    options.target,
    reason,
    options.attempt + 1,
    options.maxAttempts,
    ms,
    useRetryAfter ? 'Retry-After' : 'fallback',
  )
  return delay(ms, undefined, {signal: options.signal})
}

const request = createRequester({
  as: 'stream',
  // Inspect the headers before get-it buffers an error body.
  httpErrors: false,
})

let fetchOverride: FetchFunction | undefined

/**
 * Overrides the `fetch` implementation used for every request made by the exporter.
 * Pass `undefined` to restore the default. Intended for testing.
 *
 * @internal
 */
export function setFetchImplementation(fetch: FetchFunction | undefined): void {
  fetchOverride = fetch
}

export async function requestStream(options: RequestStreamOptions): Promise<ResponseStream> {
  const maxAttempts = options.maxRetries ?? DOCUMENT_STREAM_MAX_RETRIES
  const readTimeout = options.readTimeout ?? REQUEST_READ_TIMEOUT

  for (let attempt = 1; ; attempt++) {
    try {
      options.signal?.throwIfAborted()
      const response = await request({
        url: options.url,
        ...(options.signal && {signal: options.signal}),
        // Waiting for headers includes server processing time, so use the read timeout
        // rather than a connection timeout. A total deadline would cut off long exports.
        timeout: {headers: readTimeout, total: false},
        ...(options.headers ? {headers: options.headers} : {}),
        ...(fetchOverride ? {fetch: fetchOverride} : {}),
        // `fetch()` cannot cap the number of redirects it follows, so - as with the
        // `maxRedirects: 0` this used to pass - any redirect is treated as an error.
        redirect: 'error',
      })

      // Kong can return a message-only JSON object that would pass as a document.
      if (response.status === 429 || response.status >= 500) {
        const error = new RetryableHttpError(response)
        // Only read the final API error. A stalled body mustn't delay the next attempt.
        const contentType = response.headers.get('content-type')
        if (attempt === maxAttempts && contentType?.includes('application/json')) {
          error.body = toResponseStream(response, readTimeout)
        } else {
          await response.body.cancel().catch((err) => debug('Failed to cancel error response', err))
        }
        throw error
      }

      return toResponseStream(response, readTimeout)
    } catch (err) {
      options.signal?.throwIfAborted()
      const firstError = extractFirstError(err)
      const error: RequestError = firstError instanceof Error ? firstError : toError(err)

      if (maxAttempts === 0) {
        throw error
      }

      const status = error.statusCode ?? error.response?.statusCode
      if (attempt < maxAttempts && (!status || status === 429 || status >= 500)) {
        await waitForRetry(error, {
          target: URL.parse(options.url)?.pathname ?? 'request',
          attempt,
          maxAttempts,
          retryDelayMs: options.retryDelayMs,
          signal: options.signal,
        })
        continue
      }

      if (error instanceof RetryableHttpError && error.body) {
        await tryThrowFriendlyError(error.body)
      }
      throw new Error(`Export: Failed to fetch ${options.url}: ${error.message}`)
    }
  }
}

/**
 * Adapts a `fetch()` response with a web `ReadableStream` body to the node stream the
 * rest of the exporter consumes, carrying the status code and headers along with it.
 *
 * Reading is bounded by `readTimeout`: because the timer is armed while we are waiting
 * for a chunk the consumer has asked for, a stalled connection fails instead of hanging
 * forever, while a slow-but-progressing download is left alone. A backpressured consumer
 * does not trip it either, since node only asks for more data once it is ready for it.
 */
function toResponseStream(response: StreamResponse, readTimeout: number): ResponseStream {
  const reader = response.body.getReader()
  let idleTimer: ReturnType<typeof setTimeout> | undefined

  const stream = new Readable({
    read() {
      if (readTimeout > 0) {
        idleTimer = setTimeout(() => {
          this.destroy(
            new Error(`Timed out after ${readTimeout}ms of inactivity while reading response`),
          )
        }, readTimeout)
      }

      void reader.read().then(
        ({done, value}) => {
          clearTimeout(idleTimer)
          if (this.destroyed) {
            return
          }

          this.push(done ? null : value)
        },
        (err: unknown) => {
          clearTimeout(idleTimer)
          if (this.destroyed) {
            return
          }

          this.destroy(toError(err))
        },
      )
    },

    destroy(err, callback) {
      clearTimeout(idleTimer)

      // Release the underlying connection rather than leaving it hanging around
      reader.cancel(err ?? undefined).then(
        () => callback(err),
        () => callback(err),
      )
    },
  })

  return Object.assign(stream, {statusCode: response.status, headers: response.headers})
}

function toError(err: unknown): Error {
  return err instanceof Error ? err : new Error(`${err}`)
}
