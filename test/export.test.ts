import {createReadStream, createWriteStream} from 'node:fs'
import {mkdir, readdir, readFile, rm, stat} from 'node:fs/promises'
import os from 'node:os'
import {join as joinPath} from 'node:path'
import {Writable} from 'node:stream'

import {x as extract} from 'tar'
import {afterAll, afterEach, describe, expect, test, vitest} from 'vitest'

import {MODE_CURSOR} from '../src/constants.js'
import deprecatedExport, {exportDataset} from '../src/export.js'
import {assertContents} from './helpers/index.js'
import {getServer, type ServerHandle} from './helpers/server.js'
import type {ExportProgress, SanityClientLike, SanityDocument} from '../src/types.js'

const OUTPUT_ROOT_DIR = joinPath(os.tmpdir(), 'sanity-export-tests')

const getMockClient = (port: number): SanityClientLike => ({
  getUrl: (urlPath: string) => `http://localhost:${port}${urlPath}`,
  config: () => ({token: 'skSomeToken', projectId: 'projectId'}),
})

interface GetOptionsParams {
  port: number
  maxRetries?: number
  types?: string[]
  filterDocument?: (doc: SanityDocument) => boolean
  transformDocument?: (doc: SanityDocument) => SanityDocument
  [key: string]: unknown
}

const getOptions = async ({port, maxRetries = 2, types, ...rest}: GetOptionsParams) => {
  const randomPath = (Math.random() + 1).toString(36).substring(7)
  const outputDir = joinPath(OUTPUT_ROOT_DIR, randomPath)
  const outputPath = joinPath(outputDir, 'out.tar.gz')
  await mkdir(outputDir, {recursive: true})
  return {
    dataset: 'source',
    client: getMockClient(port),
    outputPath,
    maxRetries,
    types,
    retryDelayMs: 10,
    ...rest,
  }
}

afterAll(async () => {
  await rm(OUTPUT_ROOT_DIR, {recursive: true})
})

describe('export', () => {
  let server: ServerHandle | null

  afterEach(async () => {
    if (server) {
      await server.close()
      server = null
    }
  })

  test('skips system documents', async () => {
    server = await getServer((_req, res) => {
      res.writeHead(200, 'OK', {'Content-Type': 'application/x-ndjson'})
      res.end(
        JSON.stringify({
          _id: '_.groups.blatti',
          _type: 'system.group',
          title: 'Blatti',
        }),
      )
    })
    const {port} = server
    const options = await getOptions({port})
    const result = await exportDataset(options)
    expect(result).toMatchObject({
      assetCount: 0,
      documentCount: 0,
      outputPath: /out\.tar\.gz$/,
    })
  })

  test('includes releases by default', async () => {
    server = await getServer((_req, res) => {
      res.writeHead(200, 'OK', {'Content-Type': 'application/x-ndjson'})
      res.end(
        JSON.stringify({
          _id: '_.releases.radiant',
          _type: 'system.release',
          state: 'active',
        }),
      )
    })
    const {port} = server
    const options = await getOptions({port})
    const result = await exportDataset(options)
    expect(result).toMatchObject({
      assetCount: 0,
      documentCount: 1,
      outputPath: /out\.tar\.gz$/,
    })
  })

  test('includes releases when `drafts` is set to `true`', async () => {
    server = await getServer((_req, res) => {
      res.writeHead(200, 'OK', {'Content-Type': 'application/x-ndjson'})
      res.end(
        JSON.stringify({
          _id: '_.releases.radiant',
          _type: 'system.release',
          state: 'active',
        }),
      )
    })
    const {port} = server
    const options = await getOptions({port, drafts: true}) // this is the default
    const result = await exportDataset(options)
    expect(result).toMatchObject({
      assetCount: 0,
      documentCount: 1,
      outputPath: /out\.tar\.gz$/,
    })
  })

  test('skips releases when drafts are excluded', async () => {
    server = await getServer((_req, res) => {
      res.writeHead(200, 'OK', {'Content-Type': 'application/x-ndjson'})
      res.end(
        JSON.stringify({
          _id: '_.releases.radiant',
          _type: 'system.release',
          state: 'active',
        }),
      )
    })
    const {port} = server
    const options = await getOptions({port, drafts: false})
    const result = await exportDataset(options)
    expect(result).toMatchObject({
      assetCount: 0,
      documentCount: 0,
      outputPath: /out\.tar\.gz$/,
    })
  })

  test('includes variant definitions by default', async () => {
    server = await getServer((_req, res) => {
      res.writeHead(200, 'OK', {'Content-Type': 'application/x-ndjson'})
      res.end(
        JSON.stringify({
          _id: '_.variants.french',
          _type: 'system.variant',
          name: 'french',
          conditions: {locale: 'fr'},
          priority: 0,
        }),
      )
    })
    const {port} = server
    const options = await getOptions({port})
    const result = await exportDataset(options)
    expect(result).toMatchObject({
      assetCount: 0,
      documentCount: 1,
      outputPath: /out\.tar\.gz$/,
    })
  })

  test('skips variant definitions when drafts are excluded', async () => {
    server = await getServer((_req, res) => {
      res.writeHead(200, 'OK', {'Content-Type': 'application/x-ndjson'})
      res.end(
        JSON.stringify({
          _id: '_.variants.french',
          _type: 'system.variant',
          name: 'french',
          conditions: {locale: 'fr'},
          priority: 0,
        }),
      )
    })
    const {port} = server
    const options = await getOptions({port, drafts: false})
    const result = await exportDataset(options)
    expect(result).toMatchObject({
      assetCount: 0,
      documentCount: 0,
      outputPath: /out\.tar\.gz$/,
    })
  })

  test('can skip provided types', async () => {
    const doc = {
      _id: 'this-is-my-jam',
      _type: 'i-want-this',
      title: 'Please include me',
    }

    server = await getServer((_req, res) => {
      res.writeHead(200, 'OK', {'Content-Type': 'application/x-ndjson'})
      res.write(
        JSON.stringify({
          _id: 'foo.bar.baz',
          _type: 'not-what-i-want',
          title: 'Do not include me',
        }),
      )
      res.write('\n')
      res.write(JSON.stringify(doc))
      res.end()
    })
    const {port} = server
    const options = await getOptions({port, types: ['i-want-this']})
    const result = await exportDataset(options)
    expect(result).toMatchObject({
      assetCount: 0,
      documentCount: 1,
      outputPath: /out\.tar\.gz$/,
    })

    await assertContents(result.outputPath, {
      documents: [doc],
    })
  })

  test('successfully exports a (very) small dataset', async () => {
    const documents = [
      {
        _id: 'first-but-not-the-only',
        _type: 'article',
        title: 'Hello, world!',
      },
      {
        _id: 'second-and-last',
        _type: 'article',
        title: 'Goodbye, cruel world!',
      },
    ]
    server = await getServer((_req, res) => {
      res.writeHead(200, 'OK', {'Content-Type': 'application/x-ndjson'})
      res.write(JSON.stringify(documents[0]))
      res.write('\n')
      res.write(JSON.stringify(documents[1]))
      res.end()
    })
    const {port} = server
    const options = await getOptions({port})
    const result = await exportDataset(options)
    expect(result).toMatchObject({
      assetCount: 0,
      documentCount: 2,
      outputPath: /out\.tar\.gz$/,
    })

    await assertContents(result.outputPath, {
      documents,
    })
  })

  test('includes assets with custom metadata in default mode', async () => {
    const doc = {
      _id: 'my-article',
      _type: 'article',
      title: 'Nice logo',
      mainImage: {
        _ref: 'image-eca53d85ec83704801ead6c8be368fd377f8aaef-512x512-png',
        _type: 'reference',
      },
      someFile: {
        _ref: 'file-497d1ba975eae4283a4e8906e3cb434110361f64-txt',
        _type: 'reference',
      },
    }

    server = await getServer((req, res) => {
      const url = req.url || '/'
      if (url.startsWith('/images')) {
        res.writeHead(200, 'OK', {'Content-Type': 'image/png'})
        createReadStream(joinPath(import.meta.dirname, 'fixtures', 'mead.png')).pipe(res)
        return
      }
      if (url.startsWith('/files')) {
        res.writeHead(200, 'OK', {'Content-Type': 'text/plain'})
        createReadStream(joinPath(import.meta.dirname, 'fixtures', 'coffee.txt')).pipe(res)
        return
      }
      res.writeHead(200, 'OK', {'Content-Type': 'application/x-ndjson'})
      res.write(
        JSON.stringify({
          _id: 'image-eca53d85ec83704801ead6c8be368fd377f8aaef-512x512-png',
          _type: 'sanity.imageAsset',
          url: `http://localhost:${port}/images/ppsg7ml5/test/eca53d85ec83704801ead6c8be368fd377f8aaef-512x512.png`,
          path: 'images/ppsg7ml5/test/eca53d85ec83704801ead6c8be368fd377f8aaef-512x512.png',
          originalFilename: 'mead.png',
          altText: 'Logo of mead',
        }),
      )
      res.write('\n')
      res.write(
        JSON.stringify({
          _id: 'file-497d1ba975eae4283a4e8906e3cb434110361f64-txt',
          _type: 'sanity.fileAsset',
          url: `http://localhost:${port}/files/ppsg7ml5/test/497d1ba975eae4283a4e8906e3cb434110361f64.txt`,
          path: 'files/ppsg7ml5/test/497d1ba975eae4283a4e8906e3cb434110361f64.txt',
          originalFilename: 'coffee.txt',
        }),
      )
      res.write('\n')
      res.write(JSON.stringify(doc))
      res.end()
    })
    const {port} = server
    const options = await getOptions({port})
    const result = await exportDataset(options)
    expect(result).toMatchObject({
      assetCount: 2,
      documentCount: 1,
      outputPath: /out\.tar\.gz$/,
    })

    await assertContents(result.outputPath, {
      documents: [doc],
      images: {
        'eca53d85ec83704801ead6c8be368fd377f8aaef-512x512.png': {
          altText: 'Logo of mead',
          originalFilename: 'mead.png',
        },
      },
      files: {
        '497d1ba975eae4283a4e8906e3cb434110361f64.txt': {
          originalFilename: 'coffee.txt',
        },
      },
    })
  })

  test('retries asset downloads on server error', async () => {
    const doc = {
      _id: 'my-article',
      _type: 'article',
      title: 'Nice logo',
      mainImage: {
        _ref: 'image-eca53d85ec83704801ead6c8be368fd377f8aaef-512x512-png',
        _type: 'reference',
      },
    }

    let attempt = 0
    server = await getServer((req, res) => {
      const url = req.url || '/'
      if (url.startsWith('/images')) {
        if (++attempt === 1) {
          res.writeHead(500, 'Internal Server Error', {'Content-Type': 'application/json'})
          res.end(JSON.stringify({error: 'Server error'}))
          return
        }
        res.writeHead(200, 'OK', {'Content-Type': 'image/png'})
        createReadStream(joinPath(import.meta.dirname, 'fixtures', 'mead.png')).pipe(res)
        return
      }
      res.writeHead(200, 'OK', {'Content-Type': 'application/x-ndjson'})
      res.write(
        JSON.stringify({
          _id: 'image-eca53d85ec83704801ead6c8be368fd377f8aaef-512x512-png',
          _type: 'sanity.imageAsset',
          url: `http://localhost:${port}/images/ppsg7ml5/test/eca53d85ec83704801ead6c8be368fd377f8aaef-512x512.png`,
          path: 'images/ppsg7ml5/test/eca53d85ec83704801ead6c8be368fd377f8aaef-512x512.png',
          originalFilename: 'mead.png',
          altText: 'Logo of mead',
        }),
      )
      res.write('\n')
      res.write(
        JSON.stringify({
          _id: 'file-497d1ba975eae4283a4e8906e3cb434110361f64-txt',
          _type: 'sanity.fileAsset',
          url: `http://localhost:${port}/files/ppsg7ml5/test/497d1ba975eae4283a4e8906e3cb434110361f64.txt`,
          path: 'files/ppsg7ml5/test/497d1ba975eae4283a4e8906e3cb434110361f64.txt',
          originalFilename: 'coffee.txt',
        }),
      )
      res.write('\n')
      res.write(JSON.stringify(doc))
      res.end()
    })
    const {port} = server
    const options = await getOptions({port})
    const result = await exportDataset(options)
    expect(result).toMatchObject({
      assetCount: 2,
      documentCount: 1,
      outputPath: /out\.tar\.gz$/,
    })

    await assertContents(result.outputPath, {
      documents: [doc],
      images: {
        'eca53d85ec83704801ead6c8be368fd377f8aaef-512x512.png': {
          altText: 'Logo of mead',
          originalFilename: 'mead.png',
        },
      },
      files: {
        '497d1ba975eae4283a4e8906e3cb434110361f64.txt': {
          originalFilename: 'coffee.txt',
        },
      },
    })
  })

  test('includes asset documents verbatim in `raw` mode', async () => {
    const doc = {
      _id: 'my-article',
      _type: 'article',
      title: 'Nice logo',
      mainImage: {
        _ref: 'image-eca53d85ec83704801ead6c8be368fd377f8aaef-512x512-png',
        _type: 'reference',
      },
    }

    const assetDoc = {
      _id: 'image-eca53d85ec83704801ead6c8be368fd377f8aaef-512x512-png',
      _type: 'sanity.imageAsset',
      url: `https://cdn.sanity.io/images/ppsg7ml5/test/eca53d85ec83704801ead6c8be368fd377f8aaef-512x512.png`,
      path: 'images/ppsg7ml5/test/eca53d85ec83704801ead6c8be368fd377f8aaef-512x512.png',
      originalFilename: 'mead.png',
      altText: 'Logo of mead',
    }

    server = await getServer((req, res) => {
      const url = req.url || '/'
      if (url.startsWith('/images')) {
        res.writeHead(200, 'OK', {'Content-Type': 'image/png'})
        createReadStream(joinPath(import.meta.dirname, 'fixtures', 'mead.png')).pipe(res)
        return
      }
      res.writeHead(200, 'OK', {'Content-Type': 'application/x-ndjson'})
      res.write(JSON.stringify(assetDoc))
      res.write('\n')
      res.write(JSON.stringify(doc))
      res.end()
    })
    const {port} = server
    const options = await getOptions({port, raw: true})
    const result = await exportDataset(options)
    expect(result).toMatchObject({
      assetCount: 0,
      documentCount: 2,
      outputPath: /out\.tar\.gz$/,
    })

    await assertContents(result.outputPath, {
      documents: [doc, assetDoc],
      images: {},
    })
  })

  test('can exclude assets if specified', async () => {
    const doc = {
      _id: 'my-article',
      _type: 'article',
      title: 'Nice logo',
      mainImage: {
        _ref: 'image-eca53d85ec83704801ead6c8be368fd377f8aaef-512x512-png',
        _type: 'reference',
      },
    }

    server = await getServer((req, res) => {
      const url = req.url || '/'
      if (url.startsWith('/images')) {
        res.writeHead(200, 'OK', {'Content-Type': 'image/png'})
        createReadStream(joinPath(import.meta.dirname, 'fixtures', 'mead.png')).pipe(res)
        return
      }
      res.writeHead(200, 'OK', {'Content-Type': 'application/x-ndjson'})
      res.write(
        JSON.stringify({
          _id: 'image-eca53d85ec83704801ead6c8be368fd377f8aaef-512x512-png',
          _type: 'sanity.imageAsset',
          url: `http://localhost:${port}/images/ppsg7ml5/test/eca53d85ec83704801ead6c8be368fd377f8aaef-512x512.png`,
          path: 'images/ppsg7ml5/test/eca53d85ec83704801ead6c8be368fd377f8aaef-512x512.png',
          originalFilename: 'mead.png',
          altText: 'Logo of mead',
        }),
      )
      res.write('\n')
      res.write(JSON.stringify(doc))
      res.end()
    })
    const {port} = server
    const options = await getOptions({port, assets: false})
    const result = await exportDataset(options)
    expect(result).toMatchObject({
      assetCount: 0,
      documentCount: 1,
      outputPath: /out\.tar\.gz$/,
    })

    await assertContents(result.outputPath, {
      documents: [doc],
      images: {},
      files: {},
    })
  })

  test('can exclude drafts if specified', async () => {
    const doc = {
      _id: 'my-article',
      _type: 'article',
      title: 'Nice logo',
    }
    const draftDoc = {
      _id: 'drafts.my-article',
      _type: 'article',
      title: 'Nicer logo',
    }

    server = await getServer((req, res) => {
      const url = req.url || '/'
      if (url.startsWith('/images')) {
        res.writeHead(200, 'OK', {'Content-Type': 'image/png'})
        createReadStream(joinPath(import.meta.dirname, 'fixtures', 'mead.png')).pipe(res)
        return
      }
      res.writeHead(200, 'OK', {'Content-Type': 'application/x-ndjson'})
      res.write(JSON.stringify(draftDoc))
      res.write('\n')
      res.write(JSON.stringify(doc))
      res.end()
    })
    const {port} = server
    const options = await getOptions({port, drafts: false})
    const result = await exportDataset(options)
    expect(result).toMatchObject({
      assetCount: 0,
      documentCount: 1,
      outputPath: /out\.tar\.gz$/,
    })

    await assertContents(result.outputPath, {
      documents: [doc],
      images: {},
      files: {},
    })
  })

  test('throws error if the api connection fails', async () => {
    server = await getServer((req) => req.socket.destroy())
    const {port} = server
    const options = await getOptions({port})
    await expect(() => exportDataset(options)).rejects.toThrow(/Failed to fetch/)
  })

  test.each([429, 503])('retries the document stream after HTTP %i', async (status) => {
    const doc = {_id: 'first', _type: 'article'}
    let attempts = 0
    server = await getServer((_req, res) => {
      if (++attempts === 1) {
        if (status === 429) res.setHeader('Retry-After', '0')
        res.writeHead(status)
        res.end(status === 429 ? '{"error":"Too Many Requests"}' : 'Service unavailable')
        return
      }
      res.end(JSON.stringify(doc))
    })

    const result = await exportDataset(await getOptions({port: server.port}))
    expect(attempts).toBe(2)
    await assertContents(result.outputPath, {documents: [doc]})
  })

  test.each([429, 502])('retries only the failed cursor page after HTTP %i', async (status) => {
    const documents = [
      {_id: 'first', _type: 'article'},
      {_id: 'second', _type: 'article'},
    ]
    const requests: string[] = []
    server = await getServer((req, res) => {
      requests.push(req.url!)
      if (requests.length === 1) {
        res.end(`${JSON.stringify(documents[0])}\n{"nextCursor":"page2"}\n`)
      } else if (requests.length === 2) {
        res.writeHead(status)
        res.end(status === 429 ? '{"message":"API rate limit exceeded"}' : 'Bad Gateway')
      } else {
        res.end(JSON.stringify(documents[1]))
      }
    })

    const options = await getOptions({port: server.port, mode: MODE_CURSOR, types: ['article']})
    const result = await exportDataset(options)
    expect(requests).toEqual([
      '/data/export/source?nextCursor=&types=article',
      '/data/export/source?nextCursor=page2&types=article',
      '/data/export/source?nextCursor=page2&types=article',
    ])
    expect(result.documentCount).toBe(2)
    await assertContents(result.outputPath, {documents})
  })

  test.each([429, 503])('keeps HTTP %i error messages out of the archive', async (status) => {
    const message = status === 429 ? 'API rate limit exceeded' : 'Service unavailable'
    server = await getServer((_req, res) => {
      res.writeHead(status, {'Content-Type': 'application/json'})
      res.end(JSON.stringify({message}))
    })
    const options = await getOptions({port: server.port})
    await expect(exportDataset(options)).rejects.toThrow(`HTTP ${status}: ${message}`)
    await expect(stat(options.outputPath)).rejects.toMatchObject({code: 'ENOENT'})
  })

  test.each(['Some Server Error', {description: 'Some Server Error'}])(
    'reports the HTTP 500 error %j after exhausting all attempts',
    async (error) => {
      let attempts = 0
      server = await getServer((_req, res) => {
        attempts++
        res.writeHead(500, 'Internal Server Error', {'Content-Type': 'application/json'})
        res.end(
          JSON.stringify({
            error,
            message: 'Failed to stream from database',
            statusCode: 500,
          }),
        )
      })
      const {port} = server
      const options = await getOptions({port})
      await expect(() => exportDataset(options)).rejects.toThrowError(
        'Export: HTTP 500: Some Server Error: Failed to stream from database',
      )
      expect(attempts).toBe(options.maxRetries)
    },
  )

  test('throws error if api responds with 400 error', async () => {
    server = await getServer((_req, res) => {
      res.writeHead(400, 'Bad Request', {'Content-Type': 'application/json'})
      res.end(
        JSON.stringify({
          error: 'Bad Request',
          message: '`@sanity/export` version too old, please update',
          statusCode: 400,
        }),
      )
    })
    const {port} = server
    const options = await getOptions({port})
    await expect(() => exportDataset(options)).rejects.toThrowError(
      'Export: HTTP 400: Bad Request: `@sanity/export` version too old, please update',
    )
  })

  test('can export error like documents', async () => {
    const doc = {
      _id: 'my-article',
      _type: 'article',
      error: 'my error',
      statusCode: 500,
    }

    server = await getServer((_req, res) => {
      res.writeHead(200, 'OK', {'Content-Type': 'application/x-ndjson'})
      res.write(JSON.stringify(doc))
      res.end()
    })
    const {port} = server
    const options = await getOptions({port, drafts: false})
    const result = await exportDataset(options)
    expect(result).toMatchObject({
      assetCount: 0,
      documentCount: 1,
      outputPath: /out\.tar\.gz$/,
    })

    await assertContents(result.outputPath, {
      documents: [doc],
      images: {},
      files: {},
    })
  })

  test('export mode must be either cursor or stream', async () => {
    // @ts-expect-error Testing invalid mode
    const options = await getOptions({mode: 'murg'})
    await expect(exportDataset(options)).rejects.toThrow(
      'options.mode must be either "stream" or "cursor", got "murg"',
    )
  })

  test('can export with cursor, multiple cursors', async () => {
    const documents = [
      {
        _id: 'first',
        _type: 'article',
        title: 'Hello, world!',
      },
      {
        _id: 'second',
        _type: 'article',
        title: 'Goodbye, cruel world!',
      },
      {
        _id: 'third-but-not-the-last',
        _type: 'article',
        title: 'Hello again, \r\nworld!',
      },
      {
        _id: 'fourth-and-last',
        _type: 'article',
        title: 'Goodbye again, cruel world!',
      },
    ]
    server = await getServer((req, res) => {
      res.writeHead(200, 'OK', {'Content-Type': 'application/x-ndjson'})
      const url = new URL(req.url || '/', `http://localhost:${port}`)
      switch (url.searchParams.get('nextCursor')) {
        case '': {
          res.write(JSON.stringify(documents[0]))
          res.write('\n')
          res.write(JSON.stringify({nextCursor: 'cursor-1'}))
          res.write('\n')
          res.end()
          return
        }

        case 'cursor-1': {
          res.write(JSON.stringify(documents[1]))
          res.write('\n')
          res.write(JSON.stringify({nextCursor: 'cursor-2'}))
          res.write('\n')
          res.end()
          return
        }

        case 'cursor-2': {
          res.write(`${JSON.stringify(documents[2])}\n${JSON.stringify({nextCursor: 'cursor-3'})}`)
          res.write('\n')
          res.end()
          return
        }

        case 'cursor-3': {
          res.write(JSON.stringify(documents[3]))
          res.end()
          return
        }

        default: {
          throw new Error(`Unexpected cursor: ${url.searchParams.get('nextCursor')}`)
        }
      }
    })
    const {port} = server
    const options = await getOptions({port, mode: MODE_CURSOR})
    const result = await exportDataset(options)
    expect(result).toMatchObject({
      assetCount: 0,
      documentCount: 4,
      outputPath: /out\.tar\.gz$/,
    })

    await assertContents(result.outputPath, {
      documents,
    })
  })
  test('can export with cursor, no cursor', async () => {
    const documents = [
      {
        _id: 'first',
        _type: 'article',
        title: 'Hello, world!',
      },
      {
        _id: 'second',
        _type: 'article',
        title: 'Goodbye, cruel world!',
      },
      {
        _id: 'third-but-not-the-last',
        _type: 'article',
        title: 'Hello again, world!',
      },
      {
        _id: 'fourth-and-last',
        _type: 'article',
        title: 'Goodbye again, cruel world!',
      },
    ]
    server = await getServer((_req, res) => {
      res.writeHead(200, 'OK', {'Content-Type': 'application/x-ndjson'})
      for (const document of documents) {
        res.write(JSON.stringify(document))
        res.write('\n')
      }
      res.end()
    })
    const {port} = server
    const options = await getOptions({port, mode: MODE_CURSOR})
    const result = await exportDataset(options)
    expect(result).toMatchObject({
      assetCount: 0,
      documentCount: 4,
      outputPath: /out\.tar\.gz$/,
    })

    await assertContents(result.outputPath, {
      documents,
    })
  })
  test('can export arrays with empty strings, eg. from a table generated from @sanity/table', async () => {
    const documents = [
      {
        _id: 'full-table',
        _type: 'table',
        myTable: {
          rows: [
            {
              _key: '1',
              _type: 'tableRow',
              cells: ['a', '1'],
            },
            {
              _key: '2',
              _type: 'tableRow',
              cells: ['b', '2'],
            },
          ],
        },
      },
      {
        _id: 'not-so-full-table',
        _type: 'table',
        myTable: {
          rows: [
            {
              _key: '1',
              _type: 'tableRow',
              cells: ['a', '1'],
            },
            {
              _key: '2',
              _type: 'tableRow',
              cells: ['b', ''],
            },
          ],
        },
      },
    ]
    server = await getServer((_req, res) => {
      res.writeHead(200, 'OK', {'Content-Type': 'application/x-ndjson'})
      res.write(JSON.stringify(documents[0]))
      res.write('\n')
      res.write(JSON.stringify(documents[1]))
      res.end()
    })
    const {port} = server

    const options = await getOptions({port})
    const result = await exportDataset(options)
    expect(result).toMatchObject({
      assetCount: 0,
      documentCount: 2,
      outputPath: /out\.tar\.gz$/,
    })

    await assertContents(result.outputPath, {
      documents,
    })
  })

  test('can filter documents', async () => {
    const doc = {
      _id: 'this-is-my-jam',
      _type: 'track',
      title: 'Please include me',
    }

    server = await getServer((_req, res) => {
      res.writeHead(200, 'OK', {'Content-Type': 'application/x-ndjson'})
      res.write(
        JSON.stringify({
          _id: 'foo.bar.baz',
          _type: 'track',
          title: 'Do not include me',
        }),
      )
      res.write('\n')
      res.write(JSON.stringify(doc))
      res.end()
    })
    const {port} = server
    const options = await getOptions({
      port,
      filterDocument: ({_id}) => _id === 'this-is-my-jam',
    })
    const result = await exportDataset(options)
    expect(result).toMatchObject({
      assetCount: 0,
      documentCount: 1,
      outputPath: /out\.tar\.gz$/,
    })

    await assertContents(result.outputPath, {
      documents: [doc],
    })
  })

  test('can transform documents', async () => {
    const doc = {
      _id: 'this-is-my-jam',
      title: 'What Was That',
    }

    server = await getServer((_req, res) => {
      res.writeHead(200, 'OK', {'Content-Type': 'application/x-ndjson'})
      res.write(
        JSON.stringify({
          _id: 'this-is-also-my-jam',
          title: 'Medicine For Horses',
        }),
      )
      res.write('\n')
      res.write(JSON.stringify(doc))
      res.end()
    })
    const {port} = server
    const options = await getOptions({
      port,
      transformDocument: ({_id}) => ({_id: _id.toUpperCase(), _type: 'foo'}),
    })
    const result = await exportDataset(options)
    expect(result).toMatchObject({
      assetCount: 0,
      documentCount: 2,
      outputPath: /out\.tar\.gz$/,
    })

    await assertContents(result.outputPath, {
      documents: [{_id: 'THIS-IS-MY-JAM'}, {_id: 'THIS-IS-ALSO-MY-JAM'}],
    })
  })

  test('skips version documents when drafts is false', async () => {
    server = await getServer((_req, res) => {
      res.writeHead(200, 'OK', {'Content-Type': 'application/x-ndjson'})
      res.end(
        JSON.stringify({
          _id: 'versions.article-123',
          _type: 'article',
          title: 'Version of article',
        }),
      )
    })
    const {port} = server
    const options = await getOptions({port, drafts: false})
    const result = await exportDataset(options)
    expect(result).toMatchObject({
      assetCount: 0,
      documentCount: 0,
      outputPath: /out\.tar\.gz$/,
    })
  })

  test('handles mixed document types correctly', async () => {
    const regularDoc = {
      _id: 'regular-doc',
      _type: 'article',
      title: 'Regular document',
    }
    const draftDoc = {
      _id: 'drafts.draft-doc',
      _type: 'article',
      title: 'Draft document',
    }
    const versionDoc = {
      _id: 'versions.version-doc',
      _type: 'article',
      title: 'Version document',
    }
    const releaseDoc = {
      _id: '_.releases.release-doc',
      _type: 'system.release',
      state: 'active',
    }

    server = await getServer((_req, res) => {
      res.writeHead(200, 'OK', {'Content-Type': 'application/x-ndjson'})
      res.write(JSON.stringify(regularDoc))
      res.write('\n')
      res.write(JSON.stringify(draftDoc))
      res.write('\n')
      res.write(JSON.stringify(versionDoc))
      res.write('\n')
      res.write(JSON.stringify(releaseDoc))
      res.end()
    })
    const {port} = server

    // Test with drafts: false
    const optionsNoDrafts = await getOptions({port, drafts: false})
    const resultNoDrafts = await exportDataset(optionsNoDrafts)
    expect(resultNoDrafts).toMatchObject({
      assetCount: 0,
      documentCount: 1,
      outputPath: /out\.tar\.gz$/,
    })
    await assertContents(resultNoDrafts.outputPath, {
      documents: [regularDoc],
    })

    // Test with drafts: true
    const optionsWithDrafts = await getOptions({port, drafts: true})
    const resultWithDrafts = await exportDataset(optionsWithDrafts)
    expect(resultWithDrafts).toMatchObject({
      assetCount: 0,
      documentCount: 4,
      outputPath: /out\.tar\.gz$/,
    })
    await assertContents(resultWithDrafts.outputPath, {
      documents: [regularDoc, draftDoc, versionDoc, releaseDoc],
    })
  })

  test('archive has correct structure: single root dir, valid NDJSON', async () => {
    const documents = [
      {_id: 'doc-1', _type: 'article', title: 'First'},
      {_id: 'doc-2', _type: 'article', title: 'Second'},
    ]
    server = await getServer((_req, res) => {
      res.writeHead(200, 'OK', {'Content-Type': 'application/x-ndjson'})
      for (const doc of documents) {
        res.write(JSON.stringify(doc))
        res.write('\n')
      }
      res.end()
    })
    const {port} = server
    const options = await getOptions({port})
    const result = await exportDataset(options)

    // Extract and inspect structure
    const cwd = joinPath(os.tmpdir(), `archive-structure-${Date.now()}`)
    await mkdir(cwd, {recursive: true})
    await extract({file: result.outputPath, gzip: true, cwd})

    const [rootDir, ...otherTopLevel] = await readdir(cwd)

    // Should have exactly one root directory
    if (otherTopLevel.length !== 0)
      throw new Error(
        `Expected exactly one root directory in archive, found ${otherTopLevel.length}`,
      )
    if (!rootDir) throw new Error('Expected at least one top-level entry in archive, found none')

    // Root directory name should match the source-export-timestamp pattern
    expect(rootDir).toMatch(/^source-export-\d{4}-\d{2}-\d{2}t/)

    // Should contain data.ndjson
    const baseDir = joinPath(cwd, rootDir)
    const contents = await readdir(baseDir)
    expect(contents).toContain('data.ndjson')
    expect(contents).toContain('assets.json')

    // Verify NDJSON format: each line is exactly one valid JSON object terminated by newline
    const ndjsonContent = await readFile(joinPath(baseDir, 'data.ndjson'), 'utf-8')

    // Should end with a newline
    expect(ndjsonContent.endsWith('\n')).toBe(true)

    // Split into lines - last element after split will be empty string due to trailing newline
    const lines = ndjsonContent.split('\n')
    expect(lines[lines.length - 1]).toBe('') // trailing newline
    const dataLines = lines.slice(0, -1)

    // Each line should be valid JSON
    expect(dataLines).toHaveLength(2)
    for (const line of dataLines) {
      expect(line.length).toBeGreaterThan(0)
      expect(() => JSON.parse(line) as unknown).not.toThrow()
    }

    // No empty lines between records
    expect(dataLines.every((line) => line.length > 0)).toBe(true)

    // Parsed content should match
    const parsed = dataLines.map((line): unknown => JSON.parse(line))
    expect(parsed).toEqual(documents)

    await rm(cwd, {recursive: true})
  })

  test.each([true, false])(
    'rejects with the destination error while documents are still streaming (raw: %s)',
    async (raw) => {
      const destinationError = new Error('Output disconnected during document streaming')
      const output = new Writable({
        write(_chunk, _encoding, callback) {
          callback()
        },
      })
      // Keep an unhandled destination error from crashing the test worker. The exporter
      // must still reject its own promise with this error instead of continuing to archive.
      output.on('error', () => {})

      server = await getServer((req, res) => {
        if (req.url === '/asset') {
          // Fail before headers arrive to exercise cancellation of an active asset request.
          output.destroy(destinationError)
          return
        }
        output.once('close', () => res.end())
        if (!raw) {
          res.write(
            `${JSON.stringify({
              _id: 'image-eca53d85ec83704801ead6c8be368fd377f8aaef-512x512-png',
              _type: 'sanity.imageAsset',
              url: `http://${req.headers.host}/asset`,
            })}\n`,
          )
        }
        res.write(`${JSON.stringify({_id: 'stream-doc', _type: 'article'})}\n`)
      })
      const options = await getOptions({port: server.port})

      await expect(
        exportDataset({
          ...options,
          outputPath: output,
          raw,
          transformDocument: (doc) => {
            if (raw) output.destroy(destinationError)
            return doc
          },
        }),
      ).rejects.toBe(destinationError)
      expect(destinationError.message).toBe('Output disconnected during document streaming')
    },
  )

  test('supports writable stream as outputPath', async () => {
    const doc = {
      _id: 'stream-doc',
      _type: 'article',
      title: 'Written to stream',
    }
    server = await getServer((_req, res) => {
      res.writeHead(200, 'OK', {'Content-Type': 'application/x-ndjson'})
      res.write(JSON.stringify(doc))
      res.end()
    })
    const {port} = server
    const randomPath = (Math.random() + 1).toString(36).substring(7)
    const outputDir = joinPath(OUTPUT_ROOT_DIR, randomPath)
    const outputPath = joinPath(outputDir, 'out.tar.gz')
    await mkdir(outputDir, {recursive: true})

    const writable = createWriteStream(outputPath)
    const result = await exportDataset({
      dataset: 'source',
      client: getMockClient(port),
      outputPath: writable,
      maxRetries: 2,
      retryDelayMs: 10,
    })
    expect(result).toMatchObject({documentCount: 1, assetCount: 0})
    expect(result.outputPath).toBe(writable)

    // Verify the file is a valid tar.gz
    await assertContents(outputPath, {
      documents: [doc],
    })
  })

  test('onProgress receives correct step names and progress values', async () => {
    const documents = [
      {_id: 'prog-1', _type: 'article', title: 'First'},
      {_id: 'prog-2', _type: 'article', title: 'Second'},
    ]
    server = await getServer((_req, res) => {
      res.writeHead(200, 'OK', {'Content-Type': 'application/x-ndjson'})
      for (const doc of documents) {
        res.write(JSON.stringify(doc))
        res.write('\n')
      }
      res.end()
    })
    const {port} = server

    const progressCalls: ExportProgress[] = []
    const options = await getOptions({
      port,
      onProgress: (progress: ExportProgress) => {
        progressCalls.push({...progress})
      },
    })
    await exportDataset(options)

    // Should have progress calls for different steps
    const steps = progressCalls.map((p) => p.step)
    expect(steps).toContain('Exporting documents...')
    expect(steps).toContain('Downloading assets...')
    expect(steps).toContain('Clearing temporary files...')

    // Document export should have a final call with current === total
    const documentDone = progressCalls.find(
      (p) => p.step === 'Exporting documents...' && p.current === 2 && p.total === 2,
    )
    expect(documentDone).toBeDefined()

    // Asset download should finish with 0/0 (no assets)
    const assetDone = progressCalls.find(
      (p) => p.step === 'Downloading assets...' && p.current === 0 && p.total === 0,
    )
    expect(assetDone).toBeDefined()
  })

  test('exports valid archive with compress: false', async () => {
    const doc = {
      _id: 'uncompressed-doc',
      _type: 'article',
      title: 'No compression',
    }
    server = await getServer((_req, res) => {
      res.writeHead(200, 'OK', {'Content-Type': 'application/x-ndjson'})
      res.write(JSON.stringify(doc))
      res.end()
    })
    const {port} = server
    const options = await getOptions({port, compress: false})
    const result = await exportDataset(options)
    expect(result).toMatchObject({documentCount: 1, assetCount: 0})

    // Verify the archive is still extractable (gzip with level 0)
    await assertContents(result.outputPath, {
      documents: [doc],
    })
  })

  test('skips assets.json when assetsMap is false', async () => {
    server = await getServer((req, res) => {
      const url = req.url || '/'
      if (url.startsWith('/images')) {
        res.writeHead(200, 'OK', {'Content-Type': 'image/png'})
        createReadStream(joinPath(import.meta.dirname, 'fixtures', 'mead.png')).pipe(res)
        return
      }
      res.writeHead(200, 'OK', {'Content-Type': 'application/x-ndjson'})
      res.write(
        JSON.stringify({
          _id: 'image-eca53d85ec83704801ead6c8be368fd377f8aaef-512x512-png',
          _type: 'sanity.imageAsset',
          url: `http://localhost:${port}/images/ppsg7ml5/test/eca53d85ec83704801ead6c8be368fd377f8aaef-512x512.png`,
          path: 'images/ppsg7ml5/test/eca53d85ec83704801ead6c8be368fd377f8aaef-512x512.png',
          originalFilename: 'mead.png',
        }),
      )
      res.write('\n')
      res.write(
        JSON.stringify({
          _id: 'my-article',
          _type: 'article',
          title: 'Test',
        }),
      )
      res.end()
    })
    const {port} = server
    const options = await getOptions({port, assetsMap: false})
    const result = await exportDataset(options)
    expect(result).toMatchObject({assetCount: 1, documentCount: 1})

    // Extract and verify no assets.json exists
    const cwd = joinPath(os.tmpdir(), `assetsmap-check-${Date.now()}`)
    await mkdir(cwd, {recursive: true})
    await extract({file: result.outputPath, gzip: true, cwd})
    const [dir] = (await readdir(cwd)).filter((e) => e !== 'out.tar.gz')
    if (!dir) throw new Error('No base directory found in archive')
    const baseDir = joinPath(cwd, dir)
    await expect(stat(joinPath(baseDir, 'assets.json'))).rejects.toThrow('ENOENT')
    // data.ndjson should still exist
    const data = await readFile(joinPath(baseDir, 'data.ndjson'), 'utf-8')
    expect(data.trim()).toContain('my-article')
    await rm(cwd, {recursive: true})
  })

  test('using default export works but gives deprecation warning (once)', async () => {
    const warn = vitest.fn()
    process.on('warning', warn)

    server = await getServer((_req, res) => {
      res.writeHead(200, 'OK', {'Content-Type': 'application/x-ndjson'})
      res.end()
    })
    const {port} = server

    const options = await getOptions({port})

    /* oxlint-disable typescript/no-deprecated */
    await expect(deprecatedExport(options)).resolves.toMatchObject({documentCount: 0})
    await expect(deprecatedExport(options)).resolves.toMatchObject({documentCount: 0})
    /* oxlint-enable typescript/no-deprecated */

    // Give the warning event a chance to fire
    await new Promise((resolve) => setImmediate(resolve))

    expect(warn).toHaveBeenCalledTimes(1)

    const lastCall = warn.mock.calls[0] || []
    expect(lastCall).toHaveLength(1)

    const warning = lastCall.length > 0 && lastCall[0] instanceof Error ? lastCall[0] : undefined

    expect(warning).toHaveProperty('code', 'DEP_SANITY_EXPORT_DEFAULT')
    expect(warning).toHaveProperty(
      'message',
      'Default export of "@sanity/export" is deprecated and will be removed in a future release. Please use the named "exportDataset" function instead.',
    )
    process.removeListener('warning', warn)
  })
})
