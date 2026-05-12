import {outputFile} from 'fs-extra/esm'
import {debug, writeStdout} from '#packages/cli-lib/console_utils.js'
import {compileWithNative} from '#packages/cli-lib/native.js'

export type CompileFn = (msgs: any) => Record<string, string>

export type PseudoLocale = 'xx-LS' | 'xx-AC' | 'xx-HA' | 'en-XA' | 'en-XB'

export interface CompileCLIOpts extends Opts {
  /**
   * The target file that contains compiled messages.
   */
  outFile?: string
}

export interface Opts {
  /**
   * Whether to compile message into AST instead of just string
   */
  ast?: boolean
  /**
   * Whether to continue compiling messages after encountering an error.
   * Any keys with errors will not be included in the output file.
   */
  skipErrors?: boolean
  /**
   * Built-in formatter name that converts <translation_files> to
   * `Record<string, string>` so we can compile.
   */
  format?: string
  /**
   * Whether to compile to pseudo locale
   */
  pseudoLocale?: PseudoLocale
  /**
   * Whether the parser to treat HTML/XML tags as string literal
   * instead of parsing them as tag token.
   * When this is false we only allow simple tags without
   * any attributes
   */
  ignoreTag?: boolean
  /**
   * An AbortSignal to cancel the compilation before invoking native code.
   */
  signal?: AbortSignal
  /**
   * Whether to follow symbolic links when traversing directories.
   * Defaults to true for compatibility with pnpm symlinked node_modules.
   */
  followLinks?: boolean
}

/**
 * Compile extracted translation files with the native formatjs CLI binding.
 * @param inputFiles Input files or glob patterns
 * @param opts Options
 * @returns serialized result in string format
 */
export async function compile(
  inputFiles: string[],
  opts: Opts = {}
): Promise<string> {
  debug('Compiling files:', inputFiles)
  const {
    ast,
    format,
    pseudoLocale,
    skipErrors,
    ignoreTag,
    signal,
    followLinks,
  } = opts
  signal?.throwIfAborted()

  return compileWithNative(inputFiles, {
    ast,
    format,
    followLinks,
    ignoreTag,
    pseudoLocale,
    skipErrors,
  })
}

/**
 * Compile extracted translation files with the native formatjs CLI binding and
 * write output to `outFile` when provided.
 * @param inputFiles Input files or glob patterns
 * @param compileOpts options
 * @returns A `Promise` that resolves if file was written successfully
 */
export default async function compileAndWrite(
  inputFiles: string[],
  compileOpts: CompileCLIOpts = {}
): Promise<void> {
  const {outFile, ...opts} = compileOpts
  const serializedResult = (await compile(inputFiles, opts)) + '\n'
  if (outFile) {
    debug('Writing output file:', outFile)
    return outputFile(outFile, serializedResult)
  }
  await writeStdout(serializedResult)
}
