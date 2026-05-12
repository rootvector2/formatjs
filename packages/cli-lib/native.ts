import {createRequire} from 'module'
import {dirname, join} from 'path'
import {fileURLToPath} from 'url'

const require = createRequire(import.meta.url)

export interface NativeCompileOptions {
  ast?: boolean
  format?: string
  ignoreTag?: boolean
  pseudoLocale?: string
  skipErrors?: boolean
  followLinks?: boolean
}

export interface NativeBinding {
  compile(inputFiles: string[], opts?: NativeCompileOptions): string
  supportedBuiltinFormatters(): string[]
}

let nativeBinding: NativeBinding | null | undefined

export function loadNative(): NativeBinding {
  if (nativeBinding !== undefined) {
    if (nativeBinding) {
      return nativeBinding
    }
    throw new Error('Native @formatjs/cli-lib binding is unavailable')
  }

  const overridePath = process.env.FORMATJS_CLI_LIB_NATIVE_PATH
  const candidates = [
    overridePath,
    join(dirname(fileURLToPath(import.meta.url)), 'formatjs_cli_napi.node'),
  ].filter(Boolean) as string[]
  const loadErrors: string[] = []

  for (const candidate of candidates) {
    try {
      nativeBinding = require(candidate) as NativeBinding
      return nativeBinding
    } catch (e) {
      loadErrors.push(`${candidate}: ${(e as Error).message}`)
    }
  }

  nativeBinding = null
  throw new Error(
    `Native @formatjs/cli-lib binding is unavailable.\n${loadErrors.join('\n')}`
  )
}

export function compileWithNative(
  inputFiles: string[],
  opts: NativeCompileOptions = {}
): string {
  const native = loadNative()
  return native.compile(inputFiles, {
    ast: opts.ast,
    format: opts.format,
    followLinks: opts.followLinks,
    ignoreTag: opts.ignoreTag,
    pseudoLocale: opts.pseudoLocale,
    skipErrors: opts.skipErrors,
  })
}
