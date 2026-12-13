import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { describe, expect, it } from 'vitest'
import { DOWNLOAD_REMOTE_CONTRACT, DOWNLOAD_REMOTE_PACKAGE, DOWNLOAD_REMOTE_SERVICE, REMOTE_SCHEMAS } from '../src/contracts/remote.ts'

function resolveHarnessDir(): string {
  return process.env.DSH_HARNESS_DIR
    ?? process.env.DSH_CHECKOUT
    ?? (fs.existsSync('/home/aaevi/projects/project/deepseek-harness')
      ? '/home/aaevi/projects/project/deepseek-harness'
      : '/home/aaevi/projects/deepseek-harness')
}

describe('bundle/lib/typert.* standalone artifacts', () => {
  it('validates bundle/lib/typert.host.js through @deepseek-ai/dsh-typert-loader and matches @Remote methods in src/remote.ts', async () => {
    const repoRoot = path.resolve(import.meta.dirname, '..')
    const { TYPERT } = await import(pathToFileURL(path.join(repoRoot, 'bundle/lib/typert.host.js')).href)
    const { validateTypertManifest } = await import(
      pathToFileURL(path.join(resolveHarnessDir(), 'packages/typert/loader/src/index.ts')).href,
    )

    const validated = validateTypertManifest('@deepseek-ai/dsh-experimental-downloader', TYPERT)
    expect(validated.package).toBe('@deepseek-ai/dsh-experimental-downloader')
    expect(validated.face).toBe('host')

    const remoteSource = fs.readFileSync(path.join(repoRoot, 'src/remote.ts'), 'utf8')
    const declaredMethods = [...remoteSource.matchAll(/@Remote\(['"]([^'"]+)['"]\)/g)]
      .map(match => `@deepseek-ai/dsh-experimental-downloader#download/${match[1]}`)
      .sort()

    const hostMethods = validated.invocations.map((inv: { id: string }) => inv.id).sort()
    const contractMethods = Object.keys(DOWNLOAD_REMOTE_CONTRACT)
      .map(method => `${DOWNLOAD_REMOTE_PACKAGE}#${DOWNLOAD_REMOTE_SERVICE}/${method}`)
      .sort()
    expect(contractMethods).toEqual(declaredMethods)
    expect(hostMethods).toEqual(declaredMethods)
    expect(hostMethods).toHaveLength(14)

    for (const schema of Object.values(REMOTE_SCHEMAS)) {
      expect(typeof schema.safeParse).toBe('function')
    }

    for (const inv of validated.invocations) {
      for (const param of inv.parameters ?? []) {
        if (param?.codec?.create) expect(param.codec.create()).toBeTruthy()
        if (param?.strictCodec?.create) expect(param.strictCodec.create()).toBeTruthy()
      }
      if (inv.result?.create) expect(inv.result.create()).toBeTruthy()
      const methodName = inv.id.split('/').at(-1) as keyof typeof DOWNLOAD_REMOTE_CONTRACT
      const expected = DOWNLOAD_REMOTE_CONTRACT[methodName]
      if ('resultJsonSchemaError' in expected) {
        expect(inv.result.jsonSchemaError).toBe(expected.resultJsonSchemaError)
      } else {
        expect(inv.result.jsonSchema).toBeTruthy()
        expect('$schema' in inv.result.jsonSchema).toBe(false)
        assertOpenObjectSchemas(inv.result.jsonSchema)
      }
    }

    const { TYPERT_REMOTE } = await import(pathToFileURL(path.join(repoRoot, 'bundle/lib/typert.remote-client.js')).href)
    const clientMethods = TYPERT_REMOTE.descriptors.map((inv: { id: string }) => inv.id).sort()
    expect(clientMethods).toEqual(declaredMethods)
  })
})

function assertOpenObjectSchemas(node: unknown): void {
  if (Array.isArray(node)) {
    for (const item of node) assertOpenObjectSchemas(item)
    return
  }
  if (typeof node !== 'object' || node === null) return
  const record = node as Record<string, unknown>
  expect('readOnly' in record).toBe(false)
  if (record.type === 'object') {
    expect(record.additionalProperties).toBe(true)
  }
  for (const value of Object.values(record)) {
    assertOpenObjectSchemas(value)
  }
}
