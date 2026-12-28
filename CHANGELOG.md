<!-- markdownlint-disable --><!-- textlint-disable -->

# 📓 Changelog

All notable changes to this project will be documented in this file. See
[Conventional Commits](https://conventionalcommits.org) for commit guidelines.

## [7.1.2](https://github.com/sanity-io/export/compare/v7.1.1...v7.1.2) (2026-12-28)

### Bug Fixes

- **export:** retry rate-limited requests using Retry-After ([2a595bf](https://github.com/sanity-io/export/commit/2a595bf50488be6716506ea6619a546185b5e659))

## [7.1.1](https://github.com/sanity-io/export/compare/v7.1.0...v7.1.1) (2026-11-10)

### Bug Fixes

- **deps:** update non-major ([#69](https://github.com/sanity-io/export/issues/69)) ([878ff1b](https://github.com/sanity-io/export/commit/878ff1bcf01840331c89fd9d574620b929f80a8e))

## [7.1.0](https://github.com/sanity-io/export/compare/v7.0.4...v7.1.0) (2026-10-27)

### Features

- treat variant definitions as public system documents ([aeb3ffb](https://github.com/sanity-io/export/commit/aeb3ffb92f1910acfc2d7e0766888dc23453fa2e))

## [7.0.4](https://github.com/sanity-io/export/compare/v7.0.3...v7.0.4) (2026-10-19)

### Bug Fixes

- include referenced assets in typed exports ([#68](https://github.com/sanity-io/export/issues/68)) ([2401f0f](https://github.com/sanity-io/export/commit/2401f0fdac230ed3f1d240166d545352c8d67557))

## [7.0.3](https://github.com/sanity-io/export/compare/v7.0.2...v7.0.3) (2026-09-16)

### Bug Fixes

- **deps:** drop `json-stream-stringify` dependency ([#63](https://github.com/sanity-io/export/issues/63)) ([91542f3](https://github.com/sanity-io/export/commit/91542f32feea47839fef89938c6fc2d084622e2a))

## [7.0.2](https://github.com/sanity-io/export/compare/v7.0.1...v7.0.2) (2026-09-15)

### Bug Fixes

- **deps:** update dependency obug to v3 ([#62](https://github.com/sanity-io/export/issues/62)) ([1665109](https://github.com/sanity-io/export/commit/166510994fcd2f5d840ba76d86e759814c993151))

## [7.0.1](https://github.com/sanity-io/export/compare/v7.0.0...v7.0.1) (2026-09-15)

### Bug Fixes

- **deps:** update non-major ([#61](https://github.com/sanity-io/export/issues/61)) ([5593ec9](https://github.com/sanity-io/export/commit/5593ec9a34c0e0d734e133887eda5b5b341eaaef))

## [7.0.0](https://github.com/sanity-io/export/compare/v6.2.1...v7.0.0) (2026-09-15)

### ⚠ BREAKING CHANGES

- require node 22.12 or higher, minimize dependencies (#58)

### Features

- require node 22.12 or higher, minimize dependencies ([#58](https://github.com/sanity-io/export/issues/58)) ([6bab3ed](https://github.com/sanity-io/export/commit/6bab3ed0106a5ee4db0660376a68461d01c2890d))

## [6.2.1](https://github.com/sanity-io/export/compare/v6.2.0...v6.2.1) (2026-08-13)

### Bug Fixes

- exclude uploadId from exported assets ([#57](https://github.com/sanity-io/export/issues/57)) ([6c6ed26](https://github.com/sanity-io/export/commit/6c6ed2615ebfa190be3a728bac0dc917b8593234))

## [6.2.0](https://github.com/sanity-io/export/compare/v6.1.0...v6.2.0) (2026-05-27)

### Features

- **assets:** add flag to relax strict asset verification ([#51](https://github.com/sanity-io/export/issues/51)) ([f337902](https://github.com/sanity-io/export/commit/f33790281d7be1fd52923110e418a8a9625222e3))

## [6.1.0](https://github.com/sanity-io/export/compare/v6.0.6...v6.1.0) (2026-02-27)

### Features

- replace `archiver` with `tar` ([#44](https://github.com/sanity-io/export/issues/44)) ([1b8b4ab](https://github.com/sanity-io/export/commit/1b8b4aba90d97f6c7fa83095aaaba1c0d9220ce7))

## [6.0.6](https://github.com/sanity-io/export/compare/v6.0.5...v6.0.6) (2026-02-26)

### Bug Fixes

- use import.meta.url instead of import.meta.dirname for compatibility ([#43](https://github.com/sanity-io/export/issues/43)) ([c45a5c2](https://github.com/sanity-io/export/commit/c45a5c237aee41a96d002bb58ce89352aa35db2f)), closes [#41](https://github.com/sanity-io/export/issues/41)

## [6.0.5](https://github.com/sanity-io/export/compare/v6.0.4...v6.0.5) (2026-01-16)

### Bug Fixes

- allow detect-corrupt through npx or standalone ([#39](https://github.com/sanity-io/export/issues/39)) ([43df350](https://github.com/sanity-io/export/commit/43df350b3d3ea1d913f0ce09d66d371941dbf8b8))

## [6.0.4](https://github.com/sanity-io/export/compare/v6.0.3...v6.0.4) (2026-01-16)

### Bug Fixes

- add script to detect corrupt exports ([#38](https://github.com/sanity-io/export/issues/38)) ([702a730](https://github.com/sanity-io/export/commit/702a730b59ff1b0a6dfc7a7ac8d27925e5117e1f))

## [6.0.3](https://github.com/sanity-io/export/compare/v6.0.2...v6.0.3) (2026-01-16)

### Bug Fixes

- multi-byte utf8 characters between chunk boundaries ([#37](https://github.com/sanity-io/export/issues/37)) ([9623e51](https://github.com/sanity-io/export/commit/9623e512bed064b4f77e517551bb2d8080a9db56))

## [6.0.2](https://github.com/sanity-io/export/compare/v6.0.1...v6.0.2) (2025-12-12)

### Bug Fixes

- missing a default condition ([f1affca](https://github.com/sanity-io/export/commit/f1affca3dded25c0646f042dfad81c5fe3209a2b))

## [6.0.1](https://github.com/sanity-io/export/compare/v6.0.0...v6.0.1) (2025-12-09)

### Bug Fixes

- allow `transformDocument` to return a partial document ([03f7789](https://github.com/sanity-io/export/commit/03f7789956d39ae96de47f3b28541ed0620418ce))

## [6.0.0](https://github.com/sanity-io/export/compare/v5.0.1...v6.0.0) (2025-12-09)

### ⚠ BREAKING CHANGES

- Passing `-` as `outputPath` no longer writes to stdout - explicitly pass `process.stdout` as `outputPath` to maintain the same behavior

### Features

- migrate to typescript ([#36](https://github.com/sanity-io/export/issues/36)) ([3119571](https://github.com/sanity-io/export/commit/311957120a2a60b279324bf8e87954c68525dadd))

## [5.0.1](https://github.com/sanity-io/export/compare/v5.0.0...v5.0.1) (2025-12-05)

### Bug Fixes

- reintroduce default export, but deprecate ([#35](https://github.com/sanity-io/export/issues/35)) ([fa381d8](https://github.com/sanity-io/export/commit/fa381d8ceda7774abe45c5810ad2e1ba67bc0ed3))

## [5.0.0](https://github.com/sanity-io/export/compare/v4.0.2...v5.0.0) (2025-12-05)

### ⚠ BREAKING CHANGES

- This module is now ESM-only and uses a named export (`exportDataset`) instead of default export.

- refactor: use named imports for crypto

- refactor: drop use of mississippi, split2

- chore: move some dev-only dependencies to dev deps

- chore: replace `string-to-stream` with `Readable.from()`

- chore: report coverage on failures

- chore: move test runs into separate subfolder that is gitignored

- refactor: update dependencies, modern node streams, named exports, fix retrying

- test: create testruns dir before usage

- refactor: use `import.meta.dirname`

- refactor: remove unused helper exports, clean up imports/exports

- refactor: inline `createSafeJsonParser` (reduce dependencies)

- refactor: improve readability of `requestStream`

- refactor: use named imports consistently

- chore: drop yaml fixtures in favor of json

- fix: missing filename extension on import

### Features

- ESM-only, modernize, reduce dependencies ([#33](https://github.com/sanity-io/export/issues/33)) ([8912bd9](https://github.com/sanity-io/export/commit/8912bd94e923e58b360e46d98ec95e34d078b0cd))

## [4.0.2](https://github.com/sanity-io/export/compare/v4.0.1...v4.0.2) (2025-12-03)

### Bug Fixes

- export releases together with drafts and versions ([1fcdfda](https://github.com/sanity-io/export/commit/1fcdfdaa3b6cb52716dce43d6efaefc59b3d1438))

## [4.0.1](https://github.com/sanity-io/export/compare/v4.0.0...v4.0.1) (2025-08-14)

### Bug Fixes

- allow v20 in node engines ([354001b](https://github.com/sanity-io/export/commit/354001b4fb94eae78941d513de1cfe0d5e382d44))

## [4.0.0](https://github.com/sanity-io/export/compare/v3.45.3...v4.0.0) (2025-08-12)

### ⚠ BREAKING CHANGES

- require node v20 or later

### Bug Fixes

- require node v20 or later ([2757f44](https://github.com/sanity-io/export/commit/2757f44c856c76baa5610e7fd291ff20041b6325))

## [3.45.3](https://github.com/sanity-io/export/compare/v3.45.2...v3.45.3) (2025-08-08)

### Bug Fixes

- allow `types` option, regardless of whether `dataset` option is provided ([#31](https://github.com/sanity-io/export/issues/31)) ([2f87281](https://github.com/sanity-io/export/commit/2f87281ec2bfcac77396664f65048f401690b7b6))

## [3.45.2](https://github.com/sanity-io/export/compare/v3.45.1...v3.45.2) (2025-06-27)

### Bug Fixes

- **types:** allow types on all the resource types ([4dea757](https://github.com/sanity-io/export/commit/4dea75727ced23404e91c17e129c238d562bc402))

## [3.45.1](https://github.com/sanity-io/export/compare/v3.45.0...v3.45.1) (2025-06-25)

### Bug Fixes

- **content-releases:** fix failing test that was missed due to test run bug where only one test was being run in CI ([7e6fefd](https://github.com/sanity-io/export/commit/7e6fefdc9f161150ba5cee7bbee59fb865bce696))
- **document-types:** use filter document types middleware to filter away document types on client side ([2199002](https://github.com/sanity-io/export/commit/219900212b3ebf21cfd918d1833eae09f30f60ba))
- remove erroneous test `only` modifier ([1f1a9a7](https://github.com/sanity-io/export/commit/1f1a9a7474c09dd040774d82a70ff67e66f46cad))

## [3.45.0](https://github.com/sanity-io/export/compare/v3.44.0...v3.45.0) (2025-06-17)

### Features

- **cli:** support exporting documents with specific types ([9e0095a](https://github.com/sanity-io/export/commit/9e0095ad9a5389d2fb048c984e50d12f0fb84583))

### Bug Fixes

- **getDocumentsStream:** use URL object to build url and add unit tests ([8568fd7](https://github.com/sanity-io/export/commit/8568fd798f3269976aeab7ff436f2783b43c5a5e))
- **url:** remove redundant usage of comma to join url search params ([f48fcb7](https://github.com/sanity-io/export/commit/f48fcb7c0f931febb1ed9d0c524e0adf1572bd18))

## [3.44.0](https://github.com/sanity-io/export/compare/v3.43.0...v3.44.0) (2025-05-12)

### Features

- update export for releases ([b6ff6f1](https://github.com/sanity-io/export/commit/b6ff6f17a528e877c4137a22b164f95909833c94))

## [3.43.0](https://github.com/sanity-io/export/compare/v3.42.2...v3.43.0) (2025-05-02)

### Features

- add `filterDocument` option ([ed235a2](https://github.com/sanity-io/export/commit/ed235a27e573797475cf0bed44f36199cf1d5b3b))
- add `transformDocument` option ([da37cd4](https://github.com/sanity-io/export/commit/da37cd447383408690ed68732b7a99e8d3bee2fa))
- add Media Library support ([4c581bc](https://github.com/sanity-io/export/commit/4c581bcfc24913ace0b829a291ad96cf3e0d10d6))
- make assets map optional ([a2e00a8](https://github.com/sanity-io/export/commit/a2e00a8a24c0f2fcdae5cf2a16c863bf7c179ae1))

## [3.42.2](https://github.com/sanity-io/export/compare/v3.42.1...v3.42.2) (2025-01-03)

### Bug Fixes

- retain falsy string and int array elements during export ([#20](https://github.com/sanity-io/export/issues/20)) ([ffb04f2](https://github.com/sanity-io/export/commit/ffb04f244c65abdcc2b8f40d2d7a22ee5151c0a0))

## [3.42.1](https://github.com/sanity-io/export/compare/v3.42.0...v3.42.1) (2025-01-02)

### Bug Fixes

- bump `@sanity/util` ([0069bc3](https://github.com/sanity-io/export/commit/0069bc30b04bb7fc47f44fed36a3f0b52c179d03))

## [3.42.0](https://github.com/sanity-io/export/compare/v3.41.2...v3.42.0) (2024-12-19)

### Features

- also ignore 401 and 403 when downloading assets. ([8f5df3d](https://github.com/sanity-io/export/commit/8f5df3d6684121b0389e078a92385e5287c43456))
- debug logging of archiver events. ([f226bea](https://github.com/sanity-io/export/commit/f226bea73da9661b56a1a3db40ba14d2daee10c5))
- ignore 404 errors when downloading assets. ([5f2790c](https://github.com/sanity-io/export/commit/5f2790c9c80b23150ff55044fd8b9d030e0f144c))

## [3.41.2](https://github.com/sanity-io/export/compare/v3.41.1...v3.41.2) (2024-12-19)

### Bug Fixes

- fixes stringifying of large asset maps by streaming the JSON to file. ([f8e24c9](https://github.com/sanity-io/export/commit/f8e24c92811abc9dfcc1c40c6a2e3f5a5e3e3122))

## [3.41.1](https://github.com/sanity-io/export/compare/v3.41.0...v3.41.1) (2024-12-11)

### Bug Fixes

- **deps:** upgrade rimraf to latest ([#17](https://github.com/sanity-io/export/issues/17)) ([6b3cfea](https://github.com/sanity-io/export/commit/6b3cfea6c77f334eb212f4f5e5d03c697b07061b))

## [3.41.0](https://github.com/sanity-io/export/compare/v3.40.0...v3.41.0) (2024-07-22)

### Features

- add more debug logs to cursor stream ([c4ab854](https://github.com/sanity-io/export/commit/c4ab8549cb24380833729d4d241d4b1ef274fb76))
- add status code logging to export with cursor ([0d1f341](https://github.com/sanity-io/export/commit/0d1f341fbf0dceed58b2f5bfc2a4e7f377cff07f))

### Bug Fixes

- **cursor:** dont parse empty strings ([dd20c28](https://github.com/sanity-io/export/commit/dd20c288b779d94d1a83af6e8c71fb079a18c5df))
- handle multiple json docs inside one chunk when streaming with cursor ([b17e562](https://github.com/sanity-io/export/commit/b17e562462fcaef564503c64af54d26976a8d056))
- log failed chunk ([11e78c7](https://github.com/sanity-io/export/commit/11e78c77586ec3bb0fbdf19a9e256071b0803449))

## [3.40.0](https://github.com/sanity-io/export/compare/v3.39.0...v3.40.0) (2024-07-02)

### Features

- add support for exporting documents with "inconsistent" cursor ([4294be0](https://github.com/sanity-io/export/commit/4294be063b00b037186d47f18898dbe7cba1cd78))

## [3.39.0](https://github.com/sanity-io/export/compare/v3.38.2...v3.39.0) (2024-06-24)

### Features

- add option for tweaking readTimeout ([03db723](https://github.com/sanity-io/export/commit/03db72362914298834780c083412dfdd5f9ea484))

## [3.38.2](https://github.com/sanity-io/export/compare/v3.38.1...v3.38.2) (2024-06-21)

### Bug Fixes

- check for document attributes to prevent throwing on error like document ([d7ffa00](https://github.com/sanity-io/export/commit/d7ffa0014319d6edb01f5d2e63dde3ec634c0999))

## [3.38.1](https://github.com/sanity-io/export/compare/v3.38.0...v3.38.1) (2024-05-22)

### Bug Fixes

- stream documents to tmp file ([#8](https://github.com/sanity-io/export/issues/8)) ([2fed7bb](https://github.com/sanity-io/export/commit/2fed7bbe9973deadc49a741822c11ebf81079d38)), closes [/github.com/archiverjs/node-archiver/blob/master/lib/plugins/tar.js#L79-L90](https://github.com/sanity-io//github.com/archiverjs/node-archiver/blob/master/lib/plugins/tar.js/issues/L79-L90) [/github.com/archiverjs/archiver-utils/blob/master/index.js#L21-L43](https://github.com/sanity-io//github.com/archiverjs/archiver-utils/blob/master/index.js/issues/L21-L43)

## [3.38.0](https://github.com/sanity-io/export/compare/v3.37.4...v3.38.0) (2024-05-08)

### Features

- make max retries configurable ([e02fa3a](https://github.com/sanity-io/export/commit/e02fa3ad459647d467a2cd1663a03f15b2248952))
- resolve with result object ([9ba6d27](https://github.com/sanity-io/export/commit/9ba6d27b95f0575ec9cdb79d20fa4cd5eac5ef68))

### Bug Fixes

- **asset-handler:** do not clear pending task queue on a transient failure, today this is causing missing assets in final export when a transient failure is encountered ([593e496](https://github.com/sanity-io/export/commit/593e49638404b096660e1f8f4476cd1302c8dd95))
- catch errors during entire lifecycle ([e981a92](https://github.com/sanity-io/export/commit/e981a927fbe6914e02157e2612bb864ed572121b))
- correct error message for asset stream errors ([927c958](https://github.com/sanity-io/export/commit/927c958444a7aef2166a15c4b75b024b39626844))
- do not retry client errors on asset downloading ([6e8cd12](https://github.com/sanity-io/export/commit/6e8cd12f00cfc8f255a5dc75d38cc4876ce40eed))
- **export:** remove promise rejection handling since we are handling it in pipeline ([9b49a32](https://github.com/sanity-io/export/commit/9b49a32f4e4a32e62434ba9a31dc2a7019fe839f))
- **export:** throw when export pipeline encounters an error, today it is silently failing and hanging if any of the pipeline step fails ([173a672](https://github.com/sanity-io/export/commit/173a67282fc496e5ad77a1cf2beec1e3ea48ae20))
- improve error messages from API errors ([3b601fe](https://github.com/sanity-io/export/commit/3b601fed718f6ad74474fa1533c98919a2b32713))
- improve error messages from request errors ([6aeeb9e](https://github.com/sanity-io/export/commit/6aeeb9e5d0556213d0387e5d8ffd289e56af247b))
- improved debug message on errors ([253229e](https://github.com/sanity-io/export/commit/253229eb131513e981324057744d855aed57f690))
- **tests:** remove dependancy on canvas to create images and depend on static image ([1ba1a36](https://github.com/sanity-io/export/commit/1ba1a3613c2aa40b2f41d1ff0e7c82847bd33adf))
- validate number flags ([878b945](https://github.com/sanity-io/export/commit/878b9453fb87da776f7b9c4e92bd5e0766d7c765))

## [3.37.4](https://github.com/sanity-io/export/compare/v3.37.3...v3.37.4) (2024-04-23)

### Bug Fixes

- relay error messages for better visibility ([#1](https://github.com/sanity-io/export/issues/1)) ([fdac3ab](https://github.com/sanity-io/export/commit/fdac3ab53d75c21fdbf54582d4616b50bf68955a))
