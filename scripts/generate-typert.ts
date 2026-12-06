import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url))
const REPO_ROOT = path.resolve(SCRIPT_DIR, '..')
const LIB_DIR = path.join(REPO_ROOT, 'lib')
const PKG = '@deepseek-ai/dsh-experimental-downloader'
const SERVICE = 'download'

const CANDIDATE_ZOD = `z.object({
  'id': z.string().readonly(),
  'sourceId': z.string().readonly(),
  'title': z.string().readonly(),
  'publishedAt': z.union([z.literal(null), z.string()]).readonly(),
  'infoHash': z.union([z.literal(null), z.string()]).readonly(),
  'magnetUri': z.union([z.literal(null), z.string()]).readonly(),
  'torrentUrl': z.union([z.literal(null), z.string()]).readonly(),
  'sizeBytes': z.union([z.literal(null), z.number()]).readonly(),
  'seeders': z.union([z.literal(null), z.number()]).readonly().optional().describe('Swarm seeders when the feed reports them.'),
  'leechers': z.union([z.literal(null), z.number()]).readonly().optional().describe('Swarm leechers when the feed reports them.'),
  'downloads': z.union([z.literal(null), z.number()]).readonly().optional().describe('Completed downloads when the feed reports them.'),
  'sourceUrl': z.string().readonly(),
  'submittable': z.boolean().readonly(),
  'dedupeKey': z.string().readonly(),
})`

const CANDIDATE_JSON_SCHEMA = {
  type: 'object',
  properties: {
    id: { type: 'string' },
    sourceId: { type: 'string' },
    title: { type: 'string' },
    publishedAt: { oneOf: [{ type: 'null', const: null }, { type: 'string' }] },
    infoHash: { oneOf: [{ type: 'null', const: null }, { type: 'string' }] },
    magnetUri: { oneOf: [{ type: 'null', const: null }, { type: 'string' }] },
    torrentUrl: { oneOf: [{ type: 'null', const: null }, { type: 'string' }] },
    sizeBytes: { oneOf: [{ type: 'null', const: null }, { type: 'number' }] },
    seeders: { oneOf: [{ type: 'null', const: null }, { type: 'number' }], description: 'Swarm seeders when the feed reports them.' },
    leechers: { oneOf: [{ type: 'null', const: null }, { type: 'number' }], description: 'Swarm leechers when the feed reports them.' },
    downloads: { oneOf: [{ type: 'null', const: null }, { type: 'number' }], description: 'Completed downloads when the feed reports them.' },
    sourceUrl: { type: 'string' },
    submittable: { type: 'boolean' },
    dedupeKey: { type: 'string' },
  },
  required: ['id', 'sourceId', 'title', 'publishedAt', 'infoHash', 'magnetUri', 'torrentUrl', 'sizeBytes', 'sourceUrl', 'submittable', 'dedupeKey'],
  additionalProperties: true,
}

const PREFERENCES_JSON_SCHEMA = {
  type: 'object',
  properties: {
    history: { type: 'array', items: { type: 'string' } },
    favorites: { type: 'array', items: { type: 'string' } },
  },
  required: ['history', 'favorites'],
  additionalProperties: true,
}

const SCHEMAS: Readonly<Record<string, string>> = {
  string: 'z.string()',
  preferences: `z.object({\n  'history': z.array(z.string()).readonly(),\n  'favorites': z.array(z.string()).readonly(),\n})`,
  submitResult: `z.union([z.object({\n  'gid': z.string().readonly(),\n}), z.object({\n  'alreadySubmitted': z.string().readonly(),\n}), z.object({\n  'alreadySubmitting': z.literal(true).readonly(),\n}), z.object({\n  'unsubmittable': z.literal(true).readonly(),\n})])`,
  candidateList: `z.array(${CANDIDATE_ZOD})`,
  refreshResult: `z.object({\n  'candidates': z.array(${CANDIDATE_ZOD}).readonly(),\n  'discovered': z.number().readonly(),\n  'known': z.number().readonly(),\n  'unsubmittable': z.number().readonly(),\n})`,
  settingsInfo: `z.object({\n  'source': z.object({\n  'kind': z.union([z.literal("unknown"), z.literal("sukebei"), z.literal("nyaa")]).readonly(),\n  'categories': z.array(z.object({\n  'code': z.string().readonly(),\n  'label': z.string().readonly(),\n})).readonly(),\n}).readonly(),\n  'effective': z.object({\n  'endpoint': z.string().readonly(),\n  'qualityFilter': z.union([z.literal("0"), z.literal("1"), z.literal("2")]).readonly(),\n  'category': z.union([z.literal("0_0"), z.literal("1_0"), z.literal("1_1"), z.literal("1_2"), z.literal("1_3"), z.literal("1_4"), z.literal("1_5"), z.literal("2_0"), z.literal("2_1"), z.literal("2_2")]).readonly(),\n}).readonly(),\n})`,
  statusResult: `z.object({\n  'state': z.string(),\n})`,
  submissions: `z.array(z.object({\n  'key': z.string().readonly(),\n  'gid': z.string().readonly(),\n  'endpoint': z.string().readonly().optional(),\n}))`,
  testConnectionResult: `z.union([z.object({\n  'ok': z.literal(true).readonly(),\n  'version': z.string().readonly(),\n}), z.object({\n  'ok': z.literal(false).readonly(),\n  'reason': z.union([z.literal("protocol"), z.literal("timeout"), z.literal("invalid"), z.literal("auth"), z.literal("unreachable")]).readonly(),\n})])`,
}

interface MethodSpec {
  readonly name: string
  readonly description: string
  readonly param?: { readonly name: string; readonly description?: string }
  readonly resultSchema: keyof typeof SCHEMAS
  readonly resultType: string
  readonly resultTypeSymbol: string
  readonly resultDescription?: string
  readonly resultJsonSchema?: Record<string, unknown>
  readonly resultJsonSchemaError?: string
  readonly line: number
  readonly column: number
}

const METHODS: readonly MethodSpec[] = [
  {
    name: 'add',
    description: 'Submit one cached candidate to aria2.',
    param: { name: 'candidateId', description: 'identifier from the current candidate set.' },
    resultSchema: 'submitResult',
    resultType: 'SubmitResult',
    resultTypeSymbol: `${PKG}/types#SubmitResult`,
    resultDescription: 'the submission outcome, GID, timestamp, and call ID.',
    resultJsonSchemaError: 'typert tool schema: selected union branches overlap or have no required discriminator',
    line: 201,
    column: 3,
  },
  {
    name: 'clearHistory',
    description: 'Clear history while retaining favorites.',
    resultSchema: 'preferences',
    resultType: 'Preferences',
    resultTypeSymbol: `${PKG}/types#Preferences`,
    resultDescription: 'Committed preferences; persistence failures reject.',
    resultJsonSchema: PREFERENCES_JSON_SCHEMA,
    line: 172,
    column: 3,
  },
  {
    name: 'deleteSearch',
    description: 'Delete one history keyword while retaining favorites.',
    param: { name: 'keyword', description: 'Exact keyword, with surrounding whitespace trimmed.' },
    resultSchema: 'preferences',
    resultType: 'Preferences',
    resultTypeSymbol: `${PKG}/types#Preferences`,
    resultDescription: 'Committed preferences; persistence failures reject.',
    resultJsonSchema: PREFERENCES_JSON_SCHEMA,
    line: 163,
    column: 3,
  },
  {
    name: 'list',
    description: 'List the cached candidates, discovering them on first use.',
    resultSchema: 'candidateList',
    resultType: 'readonly Candidate[]',
    resultTypeSymbol: `${PKG}#${SERVICE}/list:result`,
    resultDescription: 'the current candidate set.',
    resultJsonSchema: { type: 'array', items: CANDIDATE_JSON_SCHEMA },
    line: 191,
    column: 3,
  },
  {
    name: 'preferences',
    description: 'Read committed search preferences.',
    resultSchema: 'preferences',
    resultType: 'Preferences',
    resultTypeSymbol: `${PKG}/types#Preferences`,
    resultDescription: 'Committed preferences; persistence failures reject.',
    resultJsonSchema: PREFERENCES_JSON_SCHEMA,
    line: 133,
    column: 3,
  },
  {
    name: 'recordSearch',
    description: 'Record a successfully executed search without executing it again.',
    param: { name: 'keyword', description: 'Exact keyword, with surrounding whitespace trimmed.' },
    resultSchema: 'preferences',
    resultType: 'Preferences',
    resultTypeSymbol: `${PKG}/types#Preferences`,
    resultDescription: 'Committed preferences; persistence failures reject.',
    resultJsonSchema: PREFERENCES_JSON_SCHEMA,
    line: 143,
    column: 3,
  },
  {
    name: 'refresh',
    description: 'Rediscover the last executed query without submitting downloads.',
    resultSchema: 'refreshResult',
    resultType: 'RefreshResult',
    resultTypeSymbol: `${PKG}/types#RefreshResult`,
    resultDescription: 'the candidates and discovery counts; source failure preserves the previous cache.',
    resultJsonSchema: {
      type: 'object',
      properties: {
        candidates: { type: 'array', items: CANDIDATE_JSON_SCHEMA },
        discovered: { type: 'number' },
        known: { type: 'number' },
        unsubmittable: { type: 'number' },
      },
      required: ['candidates', 'discovered', 'known', 'unsubmittable'],
      additionalProperties: true,
    },
    line: 239,
    column: 3,
  },
  {
    name: 'resubmit',
    description: 'Explicitly submit a candidate again, preserving its old record on failure.',
    param: { name: 'candidateId', description: 'Candidate identifier resolved by the service.' },
    resultSchema: 'submitResult',
    resultType: 'SubmitResult',
    resultTypeSymbol: `${PKG}/types#SubmitResult`,
    resultDescription: 'The new gid or a pending/unsupported outcome.',
    resultJsonSchemaError: 'typert tool schema: selected union branches overlap or have no required discriminator',
    line: 220,
    column: 3,
  },
  {
    name: 'search',
    description: 'Search candidates through the service for one keyword.',
    param: { name: 'keyword', description: 'text matched against candidate titles.' },
    resultSchema: 'candidateList',
    resultType: 'readonly Candidate[]',
    resultTypeSymbol: `${PKG}#${SERVICE}/search:result`,
    resultDescription: 'the matching candidates after deduplication.',
    resultJsonSchema: { type: 'array', items: CANDIDATE_JSON_SCHEMA },
    line: 182,
    column: 3,
  },
  {
    name: 'settingsInfo',
    description: 'Read provider choices and effective settings without exposing credentials.',
    resultSchema: 'settingsInfo',
    resultType: 'SettingsInfo',
    resultTypeSymbol: `${PKG}/types#SettingsInfo`,
    resultJsonSchema: {
      type: 'object',
      properties: {
        source: {
          type: 'object',
          properties: {
            kind: { type: 'string', enum: ['unknown', 'sukebei', 'nyaa'] },
            categories: {
              type: 'array',
              items: {
                type: 'object',
                properties: { code: { type: 'string' }, label: { type: 'string' } },
                required: ['code', 'label'],
                additionalProperties: true,
              },
            },
          },
          required: ['kind', 'categories'],
          additionalProperties: true,
        },
        effective: {
          type: 'object',
          properties: {
            endpoint: { type: 'string' },
            qualityFilter: { type: 'string', enum: ['0', '1', '2'] },
            category: { type: 'string', enum: ['0_0', '1_0', '1_1', '1_2', '1_3', '1_4', '1_5', '2_0', '2_1', '2_2'] },
          },
          required: ['endpoint', 'qualityFilter', 'category'],
          additionalProperties: true,
        },
      },
      required: ['source', 'effective'],
      additionalProperties: true,
    },
    line: 111,
    column: 9,
  },
  {
    name: 'status',
    description: 'Read the state of one aria2 download.',
    param: { name: 'gid', description: 'aria2 download identifier returned by a submission.' },
    resultSchema: 'statusResult',
    resultType: '{ state: string; }',
    resultTypeSymbol: `${PKG}#${SERVICE}/status:result`,
    resultDescription: 'the aria2-reported state for that GID.',
    resultJsonSchema: {
      type: 'object',
      properties: { state: { type: 'string' } },
      required: ['state'],
      additionalProperties: true,
    },
    line: 230,
    column: 3,
  },
  {
    name: 'submissions',
    description: 'Read accepted submissions after store hydration.',
    resultSchema: 'submissions',
    resultType: 'readonly SubmitRecord[]',
    resultTypeSymbol: `${PKG}#${SERVICE}/submissions:result`,
    resultDescription: 'Records keyed by candidate dedupe key.',
    resultJsonSchema: {
      type: 'array',
      items: {
        type: 'object',
        properties: { key: { type: 'string' }, gid: { type: 'string' }, endpoint: { type: 'string' } },
        required: ['key', 'gid'],
        additionalProperties: true,
      },
    },
    line: 210,
    column: 9,
  },
  {
    name: 'testConnection',
    description: 'Probe a staged endpoint with the current Host credential without saving or submitting.',
    param: { name: 'endpoint' },
    resultSchema: 'testConnectionResult',
    resultType: 'TestConnectionResult',
    resultTypeSymbol: `${PKG}/types#TestConnectionResult`,
    resultJsonSchema: {
      oneOf: [
        {
          type: 'object',
          properties: { ok: { type: 'boolean', const: true }, version: { type: 'string' } },
          required: ['ok', 'version'],
          additionalProperties: true,
        },
        {
          type: 'object',
          properties: {
            ok: { type: 'boolean', const: false },
            reason: { type: 'string', enum: ['protocol', 'timeout', 'invalid', 'auth', 'unreachable'] },
          },
          required: ['ok', 'reason'],
          additionalProperties: true,
        },
      ],
    },
    line: 118,
    column: 9,
  },
  {
    name: 'toggleFavorite',
    description: 'Toggle a saved keyword without searching or downloading.',
    param: { name: 'keyword', description: 'Exact keyword, with surrounding whitespace trimmed.' },
    resultSchema: 'preferences',
    resultType: 'Preferences',
    resultTypeSymbol: `${PKG}/types#Preferences`,
    resultDescription: 'Committed preferences; persistence failures reject.',
    resultJsonSchema: PREFERENCES_JSON_SCHEMA,
    line: 153,
    column: 3,
  },
]

const SCHEMA_HELPERS = Object.entries(SCHEMAS)
  .map(([key, expr]) => `let _${key}$value\nconst _${key}$schema = () => (_${key}$value ??= ${expr})`)
  .join('\n')

function renderMethodEntry(method: MethodSpec): string {
  const key = `${SERVICE}/${method.name}`
  const params = method.param === undefined
    ? ''
    : `
        {
          name: ${JSON.stringify(method.param.name)},${method.param.description === undefined ? '' : `\n          description: ${JSON.stringify(method.param.description)},`}
          source: 'json',
          codec: {
            mode: 'strict',
            typeSymbol: ${JSON.stringify(`${PKG}#${key}:${method.param.name}`)},
            create: _string$schema,
            jsonSchema: {"type":"string"},
          },
          strictCodec: {
            mode: 'strict',
            typeSymbol: ${JSON.stringify(`${PKG}#${key}:${method.param.name}`)},
            create: _string$schema,
            jsonSchema: {"type":"string"},
          },
        },`
  const resultDesc = method.resultDescription === undefined ? '' : `\n        description: ${JSON.stringify(method.resultDescription)},`
  const resultSchemaLine = method.resultJsonSchema !== undefined
    ? `\n        jsonSchema: ${JSON.stringify(method.resultJsonSchema)},`
    : method.resultJsonSchemaError !== undefined
      ? `\n        jsonSchemaError: ${JSON.stringify(method.resultJsonSchemaError)},`
      : ''
  return `    ${JSON.stringify(key)}: {
      service: ${JSON.stringify(SERVICE)},
      description: ${JSON.stringify(method.description)},
      invocation: { kind: 'direct' },
      parameters: [${params}
      ],
      result: {
        mode: 'strict',
        typeSymbol: ${JSON.stringify(method.resultTypeSymbol)},
        create: _${method.resultSchema}$schema,${resultDesc}${resultSchemaLine}
      },
      sourceLocation: ${JSON.stringify({ file: 'src/remote.ts', line: method.line, column: method.column })},
    },`
}

const SHARED_HEADER = `import { z } from 'zod'
import { createTypertRemoteInfo } from '@deepseek-ai/dsh-typert-protocol/remote-info'

${SCHEMA_HELPERS}`

const REMOTE_INFO_BODY = `{
  package: ${JSON.stringify(PKG)},
  methods: {
${METHODS.map(renderMethodEntry).join('\n')}
  },
}`

const HOST_JS = `/* Generated by scripts/generate-typert.ts — do not edit. */
${SHARED_HEADER}

const $remote = createTypertRemoteInfo(${REMOTE_INFO_BODY}, z)

export const TYPERT = {
  package: ${JSON.stringify(PKG)},
  face: 'host',
  schemas: [],
  get invocations() { return $remote.descriptors },
  model: {
    services: [],
    events: [],
    objects: [],
  },
}
`

const HOST_DTS = `/* Generated by scripts/generate-typert.ts — do not edit. */

export declare const TYPERT: unknown
`

const REMOTE_CLIENT_JS = `/* Generated by scripts/generate-typert.ts — do not edit. */
${SHARED_HEADER}

export const TYPERT_REMOTE = createTypertRemoteInfo(${REMOTE_INFO_BODY}, z)

export default TYPERT_REMOTE
`

const namespaceEntries = METHODS.map(m =>
  `    ${m.name}: (${m.param ? `${m.param.name}: string` : ''}) => Promise<RemoteResult<${m.resultType}>>`,
).join('\n')

const mapEntries = METHODS.map(m =>
  `    '${SERVICE}/${m.name}': (${m.param ? `${m.param.name}: string` : ''}) => Promise<RemoteResult<${m.resultType}>>`,
).join('\n')

const remoteInfoEntries = METHODS.map(m =>
  `  readonly '${SERVICE}/${m.name}': TypertRemoteMethod<{ ${m.param ? `readonly '${m.param.name}': string` : ''} }, ${m.resultType}>`,
).join('\n')

const REMOTE_CLIENT_DTS = `/* Generated by scripts/generate-typert.ts — do not edit. */
import type {
  RemoteResult,
  TypertRemoteInfo,
  TypertRemoteMethod,
} from '@deepseek-ai/dsh-typert-protocol'
import type { Candidate, Preferences, RefreshResult, SettingsInfo, SubmitRecord, SubmitResult, TestConnectionResult } from '@deepseek-ai/dsh-experimental-downloader/types'

declare module '@deepseek-ai/dsh-typert-protocol' {
  interface TypertRemoteNamespace$646f776e6c6f6164 {
${namespaceEntries}
  }
  interface TypertRemoteMap {
${mapEntries}
  }
  interface TypertRemoteNamespaceMap {
    'download': TypertRemoteNamespace$646f776e6c6f6164
  }
}

export declare const TYPERT_REMOTE: TypertRemoteInfo<{
${remoteInfoEntries}
}>
export default TYPERT_REMOTE
`

fs.mkdirSync(LIB_DIR, { recursive: true })
fs.writeFileSync(path.join(LIB_DIR, 'typert.host.src.js'), HOST_JS, 'utf8')
fs.writeFileSync(path.join(LIB_DIR, 'typert.host.d.ts'), HOST_DTS, 'utf8')
fs.writeFileSync(path.join(LIB_DIR, 'typert.remote-client.src.js'), REMOTE_CLIENT_JS, 'utf8')
fs.writeFileSync(path.join(LIB_DIR, 'typert.remote-client.d.ts'), REMOTE_CLIENT_DTS, 'utf8')
