/** Atomic private JSON file persistence helpers. */
import { randomUUID } from 'node:crypto'
import { chmod, mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'

/**
 * Read, parse, and validate a JSON file, returning a fallback when the file does not exist.
 * @param path - File path to read.
 * @param fallback - Value factory used only when the file is missing (`ENOENT`).
 * @param parse - Validator converting the parsed JSON value into the domain type; throw to reject.
 * @param errorMessage - Error message wrapped around JSON syntax or validation failures.
 * @returns The validated value or fallback; non-ENOENT I/O errors propagate unchanged.
 */
export async function readJsonFile<T>(
  path: string,
  fallback: () => T,
  parse: (value: unknown) => T,
  errorMessage: string,
): Promise<T> {
  let contents: string
  try {
    contents = await readFile(path, 'utf8')
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return fallback()
    throw error
  }
  try {
    return parse(JSON.parse(contents))
  } catch (cause) {
    throw new Error(errorMessage, { cause })
  }
}

/**
 * Atomically serialize a JSON value to a private (`0o600`) file via a unique sibling temp file.
 * @param path - Destination file path; parent directories are created as needed.
 * @param value - JSON-serializable value to write.
 */
export async function writeJsonFileAtomic(path: string, value: unknown): Promise<void> {
  await mkdir(dirname(path), { recursive: true })
  const temporary = `${path}.${randomUUID()}.tmp`
  try {
    await writeFile(temporary, JSON.stringify(value), { mode: 0o600, flag: 'wx' })
    await chmod(temporary, 0o600)
    await rename(temporary, path)
  } finally {
    await rm(temporary, { force: true })
  }
}
