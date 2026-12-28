import type {Transform} from 'node:stream'

import {createApiError, type ApiErrorBody} from './util/friendlyError.js'
import {throughObj} from './util/streamHelpers.js'
import type {SanityDocument} from './types.js'

interface ErrorDocument extends ApiErrorBody {
  _id?: undefined
  statusCode?: number
}

type DocumentOrError = SanityDocument | ErrorDocument

function isErrorDocument(doc: DocumentOrError): doc is ErrorDocument {
  return !('_id' in doc && doc._id) && 'error' in doc
}

export function rejectOnApiError(): Transform {
  return throughObj((doc: DocumentOrError, _enc, callback) => {
    // check if the document passed contains a document attribute first, and return early.
    if ('_id' in doc && doc._id) {
      callback(null, doc)
      return
    }

    if (isErrorDocument(doc)) {
      if (doc.statusCode) {
        callback(createApiError(doc.statusCode, doc))
        return
      }

      // no statusCode, just serialize and return the error
      const error = doc.error
      const errorMessage =
        typeof error === 'object' ? (error.description ?? error.message) : undefined
      callback(new Error(errorMessage ?? JSON.stringify(doc)))
      return
    }

    callback(null, doc)
  })
}
