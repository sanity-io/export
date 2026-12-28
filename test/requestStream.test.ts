import {createMockFetch, streamBody, streamDelay, streamStall, type MockFetch} from 'get-it/mock'
import {afterEach, beforeEach, describe, expect, test, vi} from 'vitest'

import {requestStream, setFetchImplementation} from '../src/requestStream.js'
import type {ResponseStream} from '../src/types.js'

const readAll = async (stream: ResponseStream): Promise<string> => {
  const chunks: Buffer[] = []
  for await (const chunk of stream) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : Buffer.from(chunk))
  }
  return Buffer.concat(chunks).toString('utf8')
}

describe('requestStream', () => {
  let mock: MockFetch

  beforeEach(() => {
    mock = createMockFetch()
    setFetchImplementation(mock.fetch)
  })

  afterEach(() => {
    setFetchImplementation(undefined)
    vi.useRealTimers()
  })

  test.each([undefined, 30_000, 0])(
    'allows headers after 15 seconds with readTimeout=%s',
    async (readTimeout) => {
      vi.useFakeTimers({toFake: ['setTimeout', 'clearTimeout']})
      mock.on('GET', 'https://example.test/delayed-headers').respond({
        status: 200,
        body: 'hello',
        delay: 16_000,
      })

      const result = requestStream({
        url: 'https://example.test/delayed-headers',
        maxRetries: 0,
        ...(readTimeout !== undefined ? {readTimeout} : {}),
      }).then(readAll)
      const assertion = expect(result).resolves.toBe('hello')

      await Promise.all([assertion, vi.advanceTimersByTimeAsync(16_000)])
    },
  )

  test('uses readTimeout while waiting for response headers', async () => {
    vi.useFakeTimers({toFake: ['setTimeout', 'clearTimeout']})
    mock.on('GET', 'https://example.test/delayed-headers').respond({
      status: 200,
      body: 'hello',
      delay: 2_000,
    })

    const result = requestStream({
      url: 'https://example.test/delayed-headers',
      maxRetries: 0,
      readTimeout: 1_000,
    }).then(readAll)
    const assertion = expect(result).rejects.toThrow(
      'Request timed out after 1000ms waiting for response headers',
    )

    await Promise.all([assertion, vi.advanceTimersByTimeAsync(2_000)])
  })

  test('exposes the status code and response headers alongside the body', async () => {
    mock.on('GET', 'https://example.test/doc').respond({
      status: 200,
      body: 'hello',
      headers: {'x-sanity-sha1': 'abc123'},
    })

    const stream = await requestStream({url: 'https://example.test/doc'})

    expect(stream.statusCode).toBe(200)
    expect(stream.headers?.get('x-sanity-sha1')).toBe('abc123')
    await expect(readAll(stream)).resolves.toBe('hello')
  })

  test('hands back non-retryable HTTP errors to the caller', async () => {
    mock.on('GET', 'https://example.test/missing').respond({status: 404, body: 'nope'})

    const stream = await requestStream({url: 'https://example.test/missing', maxRetries: 0})

    expect(stream.statusCode).toBe(404)
    await expect(readAll(stream)).resolves.toBe('nope')
  })

  test.each([
    [429, '10', 10_000],
    [503, '10', 10_000],
    [503, undefined, 500],
  ] as const)('cancels HTTP %i with Retry-After %s and waits %i ms', async (status, header, ms) => {
    vi.useFakeTimers({toFake: ['setTimeout', 'clearTimeout'], fakeNodeBuiltins: true})
    const url = 'https://example.test/data/export/test'
    const body = streamBody(streamStall())
    const headers = header === undefined ? {} : {'Retry-After': header}
    mock.on('GET', url).respond({status, headers, body}).respond({status: 200, body: 'recovered'})

    const result = requestStream({url, maxRetries: 2, retryDelayMs: 500}).then(readAll)
    await vi.advanceTimersByTimeAsync(ms - 1)
    expect(body.cancelCount).toBe(1)
    expect(mock.getRequests()).toHaveLength(1)
    await vi.advanceTimersByTimeAsync(1)
    expect(mock.getRequests()).toHaveLength(2)
    await expect(result).resolves.toBe('recovered')
  })

  test('preserves the HTTP status when the final gateway response is malformed', async () => {
    const url = 'https://example.test/data/export/test'
    mock.on('GET', url).respond({
      status: 502,
      headers: {'Content-Type': 'application/json'},
      body: '{"message":',
    })

    await expect(requestStream({url, maxRetries: 1})).rejects.toThrow('HTTP 502')
  })

  test.each([
    ['Fri, 01 Jan 2027 00:00:04 GMT', 4000],
    ['Thu, 31 Dec 2026 23:59:59 GMT', 0],
    ['0', 0],
    ['-1', 500],
    ['1.5', 500],
    ['1e3', 500],
    ['soon', 500],
    ['9999999999', 500],
    [undefined, 500],
  ] as const)('retries a 429 with Retry-After %s after %i ms', async (header, expected) => {
    vi.useFakeTimers({toFake: ['setTimeout', 'clearTimeout', 'Date'], fakeNodeBuiltins: true})
    vi.setSystemTime(new Date('2027-01-01T00:00:00Z'))
    const url = 'https://example.test/limited'
    const headers = header === undefined ? {} : {'retry-after': header}
    mock.on('GET', url).respond({status: 429, headers}).respond({body: 'recovered'})

    const start = Date.now()
    const result = requestStream({url, retryDelayMs: 500}).then(readAll)
    await vi.advanceTimersToNextTimerAsync()
    expect(Date.now() - start).toBe(expected)
    await expect(result).resolves.toBe('recovered')
  })

  test.each([0, 1, 3])('fails on a persistent 429 with maxRetries=%i', async (maxRetries) => {
    const url = 'https://example.test/data/export/test'
    mock.on('GET', url).respondPersist({status: 429, body: '{"message":"API rate limit exceeded"}'})

    await expect(requestStream({url, maxRetries, retryDelayMs: 0})).rejects.toThrow('HTTP 429')
    expect(mock.getRequests()).toHaveLength(Math.max(1, maxRetries))
  })

  test('cancels a Retry-After wait without opening another connection', async () => {
    const controller = new AbortController()
    const url = 'https://example.test/limited'
    mock.on('GET', url).respond({status: 429, headers: {'Retry-After': '60'}})
    const result = requestStream({url, signal: controller.signal})
    setImmediate(() => controller.abort())

    await expect(result).rejects.toMatchObject({name: 'AbortError'})
    expect(mock.getRequests()).toHaveLength(1)
  })

  test('fails a response that stalls part-way through the body', async () => {
    mock.on('GET', 'https://example.test/stalls').respond({
      status: 200,
      body: streamBody('partial', streamStall()),
    })

    const stream = await requestStream({
      url: 'https://example.test/stalls',
      maxRetries: 0,
      readTimeout: 50,
    })

    // The response itself arrives fine - it is reading the body that times out
    expect(stream.statusCode).toBe(200)
    await expect(readAll(stream)).rejects.toThrow('Timed out after 50ms of inactivity')
  })

  test('does not time out a slow response that keeps making progress', async () => {
    // Four gaps of 40ms each: comfortably under the 120ms of inactivity allowed
    // between chunks, but well over it in total.
    mock.on('GET', 'https://example.test/slow').respond({
      status: 200,
      body: streamBody(
        'a',
        streamDelay(40),
        'b',
        streamDelay(40),
        'c',
        streamDelay(40),
        'd',
        streamDelay(40),
        'e',
      ),
    })

    const stream = await requestStream({
      url: 'https://example.test/slow',
      maxRetries: 0,
      readTimeout: 120,
    })

    await expect(readAll(stream)).resolves.toBe('abcde')
  })

  test('retries transport-level failures and reports the underlying cause', async () => {
    mock
      .on('GET', 'https://example.test/flaky')
      .respondWithError(
        () =>
          new TypeError('fetch failed', {
            cause: Object.assign(new Error('read ECONNRESET'), {code: 'ECONNRESET'}),
          }),
      )
      .respond({status: 200, body: 'recovered'})

    const stream = await requestStream({
      url: 'https://example.test/flaky',
      maxRetries: 2,
      retryDelayMs: 0,
    })
    await expect(readAll(stream)).resolves.toBe('recovered')
  })

  test('reports the underlying cause when a request fails for good', async () => {
    mock.on('GET', 'https://example.test/down').respondWithErrorPersist(
      () =>
        new TypeError('fetch failed', {
          cause: Object.assign(new Error('connect ECONNREFUSED 127.0.0.1:443'), {
            code: 'ECONNREFUSED',
          }),
        }),
    )

    // `fetch()` reports every transport failure as an opaque "fetch failed", so the
    // actual reason has to be dug out of `cause` for the message to be of any use.
    await expect(
      requestStream({url: 'https://example.test/down', maxRetries: 1, retryDelayMs: 0}),
    ).rejects.toThrow('connect ECONNREFUSED 127.0.0.1:443')
  })

  test('aborts during retry backoff without making another request', async () => {
    const controller = new AbortController()
    const reason = new Error('Export stopped')
    const fetch = vi.fn(mock.fetch)
    setFetchImplementation(fetch)
    mock.on('GET', 'https://example.test/retry').respondWithError(() => {
      setImmediate(() => controller.abort(reason))
      return new Error('Connection reset')
    })

    await expect(
      requestStream({
        url: 'https://example.test/retry',
        maxRetries: 2,
        retryDelayMs: 30_000,
        signal: controller.signal,
      }),
    ).rejects.toMatchObject({name: 'AbortError', cause: reason})
    expect(fetch).toHaveBeenCalledTimes(1)
  })
})
