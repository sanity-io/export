import {json} from 'node:stream/consumers'

import type {ResponseStream} from '../types.js'

export interface ApiErrorBody {
  error?: string | {description?: string; message?: string}
  message?: string
}

export function createApiError(status: number, {error, message}: ApiErrorBody): Error {
  const detail = typeof error === 'string' ? error : (error?.description ?? error?.message)
  return new Error(
    ['Export', `HTTP ${status}`, detail, message]
      .filter((part) => typeof part === 'string')
      .join(': '),
  )
}

export async function tryThrowFriendlyError(stream: ResponseStream): Promise<void> {
  let body: unknown
  try {
    body = await json(stream)
  } catch (error) {
    // A malformed gateway response should still report the original HTTP status.
    if (error instanceof SyntaxError) return
    throw error
  }

  if (!stream.statusCode || !body || typeof body !== 'object') return

  if ('error' in body || 'message' in body) {
    throw createApiError(stream.statusCode, body as ApiErrorBody)
  }
}
