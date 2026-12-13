/** Single Zod v4 contract for the `download` Typert Remote namespace. */
import { z } from 'zod'
import { QUALITY_FILTERS, SUKEBEI_CODES } from '../catalog.ts'
import type {
  Candidate,
  Preferences,
  RefreshResult,
  SettingsInfo,
  SubmitRecord,
  SubmitResult,
  TestConnectionResult,
} from '../types.ts'

/** Package name owning the `download` Remote service. */
export const DOWNLOAD_REMOTE_PACKAGE = '@deepseek-ai/dsh-experimental-downloader'
/** Typert Remote service and namespace name. */
export const DOWNLOAD_REMOTE_SERVICE = 'download'

/** Reusable string parameter schema for Remote methods. */
export const StringParamSchema = z.string()

/** Wire schema for one discovered download candidate. */
export const CandidateSchema = z.object({
  id: z.string().readonly(),
  sourceId: z.string().readonly(),
  title: z.string().readonly(),
  publishedAt: z.union([z.literal(null), z.string()]).readonly(),
  infoHash: z.union([z.literal(null), z.string()]).readonly(),
  magnetUri: z.union([z.literal(null), z.string()]).readonly(),
  torrentUrl: z.union([z.literal(null), z.string()]).readonly(),
  sizeBytes: z.union([z.literal(null), z.number()]).readonly(),
  seeders: z.union([z.literal(null), z.number()]).readonly().optional().describe('Swarm seeders when the feed reports them.'),
  leechers: z.union([z.literal(null), z.number()]).readonly().optional().describe('Swarm leechers when the feed reports them.'),
  downloads: z.union([z.literal(null), z.number()]).readonly().optional().describe('Completed downloads when the feed reports them.'),
  sourceUrl: z.string().readonly(),
  submittable: z.boolean().readonly(),
  dedupeKey: z.string().readonly(),
})

/** Wire schema for an array of candidates. */
export const CandidateListSchema = z.array(CandidateSchema)

/** Wire schema for committed search preferences. */
export const PreferencesSchema = z.object({
  history: z.array(z.string()).readonly(),
  favorites: z.array(z.string()).readonly(),
})

/** Wire schema for a candidate submission outcome. */
export const SubmitResultSchema = z.union([
  z.object({ gid: z.string().readonly() }),
  z.object({ alreadySubmitted: z.string().readonly() }),
  z.object({ alreadySubmitting: z.literal(true).readonly() }),
  z.object({ unsubmittable: z.literal(true).readonly() }),
])

/** Wire schema for a candidate refresh result. */
export const RefreshResultSchema = z.object({
  candidates: z.array(CandidateSchema).readonly(),
  discovered: z.number().readonly(),
  known: z.number().readonly(),
  unsubmittable: z.number().readonly(),
})

/** Wire schema for non-secret settings metadata and effective values. */
export const SettingsInfoSchema = z.object({
  source: z.object({
    kind: z.enum(['unknown', 'sukebei', 'nyaa']).readonly(),
    categories: z.array(z.object({
      code: z.string().readonly(),
      label: z.string().readonly(),
    })).readonly(),
  }).readonly(),
  effective: z.object({
    endpoint: z.string().readonly(),
    qualityFilter: z.enum(QUALITY_FILTERS).readonly(),
    category: z.enum(SUKEBEI_CODES).readonly(),
  }).readonly(),
})

/** Wire schema for an aria2 download status response. */
export const StatusResultSchema = z.object({
  state: z.string(),
})

/** Wire schema for recorded submissions. */
export const SubmissionsSchema = z.array(z.object({
  key: z.string().readonly(),
  gid: z.string().readonly(),
  endpoint: z.string().readonly().optional(),
}))

/** Wire schema for a staged aria2 connection probe result. */
export const TestConnectionResultSchema = z.union([
  z.object({
    ok: z.literal(true).readonly(),
    version: z.string().readonly(),
  }),
  z.object({
    ok: z.literal(false).readonly(),
    reason: z.enum(['protocol', 'timeout', 'invalid', 'auth', 'unreachable']).readonly(),
  }),
])

/** Exported schema lookup shared with the Typert artifact generator. */
export const REMOTE_SCHEMAS = {
  StringParamSchema,
  CandidateListSchema,
  PreferencesSchema,
  SubmitResultSchema,
  RefreshResultSchema,
  SettingsInfoSchema,
  StatusResultSchema,
  SubmissionsSchema,
  TestConnectionResultSchema,
} as const

type AssertAssignable<Target, _Value extends Target> = Target

/** Compile-time check that domain types remain assignable to their wire schemas. */
export type RemoteContractSchemaChecks = [
  AssertAssignable<z.input<typeof CandidateSchema>, Candidate>,
  AssertAssignable<z.input<typeof PreferencesSchema>, Preferences>,
  AssertAssignable<z.input<typeof SubmitResultSchema>, SubmitResult>,
  AssertAssignable<z.input<typeof RefreshResultSchema>, RefreshResult>,
  AssertAssignable<z.input<typeof SettingsInfoSchema>, SettingsInfo>,
  AssertAssignable<z.input<typeof SubmissionsSchema>[number], SubmitRecord>,
  AssertAssignable<z.input<typeof TestConnectionResultSchema>, TestConnectionResult>,
]

/** Parameter metadata for one Remote method. */
export interface RemoteParamContract {
  readonly name: string
  readonly description?: string
  readonly schema: z.ZodType
}

/** Contract metadata for one `@Remote` method on `DownloadRemote`. */
export interface RemoteMethodContract {
  readonly description: string
  readonly param?: RemoteParamContract
  readonly result: z.ZodType
  readonly resultType: string
  readonly resultTypeSymbol: string
  readonly resultDescription?: string
  readonly resultJsonSchemaError?: string
  readonly line: number
  readonly column: number
}

const SUBMIT_UNION_SCHEMA_ERROR = 'typert tool schema: selected union branches overlap or have no required discriminator'

/** Authoritative contract for all 14 `@Remote` methods in the `download` namespace. */
export const DOWNLOAD_REMOTE_CONTRACT = {
  add: {
    description: 'Submit one cached candidate to aria2.',
    param: { name: 'candidateId', description: 'identifier from the current candidate set.', schema: StringParamSchema },
    result: SubmitResultSchema,
    resultType: 'SubmitResult',
    resultTypeSymbol: '@deepseek-ai/dsh-experimental-downloader/types#SubmitResult',
    resultDescription: 'the submission outcome, GID, timestamp, and call ID.',
    resultJsonSchemaError: SUBMIT_UNION_SCHEMA_ERROR,
    line: 201,
    column: 3,
  },
  clearHistory: {
    description: 'Clear history while retaining favorites.',
    result: PreferencesSchema,
    resultType: 'Preferences',
    resultTypeSymbol: '@deepseek-ai/dsh-experimental-downloader/types#Preferences',
    resultDescription: 'Committed preferences; persistence failures reject.',
    line: 172,
    column: 3,
  },
  deleteSearch: {
    description: 'Delete one history keyword while retaining favorites.',
    param: { name: 'keyword', description: 'Exact keyword, with surrounding whitespace trimmed.', schema: StringParamSchema },
    result: PreferencesSchema,
    resultType: 'Preferences',
    resultTypeSymbol: '@deepseek-ai/dsh-experimental-downloader/types#Preferences',
    resultDescription: 'Committed preferences; persistence failures reject.',
    line: 163,
    column: 3,
  },
  list: {
    description: 'List the cached candidates, discovering them on first use.',
    result: CandidateListSchema,
    resultType: 'readonly Candidate[]',
    resultTypeSymbol: '@deepseek-ai/dsh-experimental-downloader#download/list:result',
    resultDescription: 'the current candidate set.',
    line: 191,
    column: 3,
  },
  preferences: {
    description: 'Read committed search preferences.',
    result: PreferencesSchema,
    resultType: 'Preferences',
    resultTypeSymbol: '@deepseek-ai/dsh-experimental-downloader/types#Preferences',
    resultDescription: 'Committed preferences; persistence failures reject.',
    line: 133,
    column: 3,
  },
  recordSearch: {
    description: 'Record a successfully executed search without executing it again.',
    param: { name: 'keyword', description: 'Exact keyword, with surrounding whitespace trimmed.', schema: StringParamSchema },
    result: PreferencesSchema,
    resultType: 'Preferences',
    resultTypeSymbol: '@deepseek-ai/dsh-experimental-downloader/types#Preferences',
    resultDescription: 'Committed preferences; persistence failures reject.',
    line: 143,
    column: 3,
  },
  refresh: {
    description: 'Rediscover the last executed query without submitting downloads.',
    result: RefreshResultSchema,
    resultType: 'RefreshResult',
    resultTypeSymbol: '@deepseek-ai/dsh-experimental-downloader/types#RefreshResult',
    resultDescription: 'the candidates and discovery counts; source failure preserves the previous cache.',
    line: 239,
    column: 3,
  },
  resubmit: {
    description: 'Explicitly submit a candidate again, preserving its old record on failure.',
    param: { name: 'candidateId', description: 'Candidate identifier resolved by the service.', schema: StringParamSchema },
    result: SubmitResultSchema,
    resultType: 'SubmitResult',
    resultTypeSymbol: '@deepseek-ai/dsh-experimental-downloader/types#SubmitResult',
    resultDescription: 'The new gid or a pending/unsupported outcome.',
    resultJsonSchemaError: SUBMIT_UNION_SCHEMA_ERROR,
    line: 220,
    column: 3,
  },
  search: {
    description: 'Search candidates through the service for one keyword.',
    param: { name: 'keyword', description: 'text matched against candidate titles.', schema: StringParamSchema },
    result: CandidateListSchema,
    resultType: 'readonly Candidate[]',
    resultTypeSymbol: '@deepseek-ai/dsh-experimental-downloader#download/search:result',
    resultDescription: 'the matching candidates after deduplication.',
    line: 182,
    column: 3,
  },
  settingsInfo: {
    description: 'Read provider choices and effective settings without exposing credentials.',
    result: SettingsInfoSchema,
    resultType: 'SettingsInfo',
    resultTypeSymbol: '@deepseek-ai/dsh-experimental-downloader/types#SettingsInfo',
    line: 111,
    column: 9,
  },
  status: {
    description: 'Read the state of one aria2 download.',
    param: { name: 'gid', description: 'aria2 download identifier returned by a submission.', schema: StringParamSchema },
    result: StatusResultSchema,
    resultType: '{ state: string; }',
    resultTypeSymbol: '@deepseek-ai/dsh-experimental-downloader#download/status:result',
    resultDescription: 'the aria2-reported state for that GID.',
    line: 230,
    column: 3,
  },
  submissions: {
    description: 'Read accepted submissions after store hydration.',
    result: SubmissionsSchema,
    resultType: 'readonly SubmitRecord[]',
    resultTypeSymbol: '@deepseek-ai/dsh-experimental-downloader#download/submissions:result',
    resultDescription: 'Records keyed by candidate dedupe key.',
    line: 210,
    column: 9,
  },
  testConnection: {
    description: 'Probe a staged endpoint with the current Host credential without saving or submitting.',
    param: { name: 'endpoint', schema: StringParamSchema },
    result: TestConnectionResultSchema,
    resultType: 'TestConnectionResult',
    resultTypeSymbol: '@deepseek-ai/dsh-experimental-downloader/types#TestConnectionResult',
    line: 118,
    column: 9,
  },
  toggleFavorite: {
    description: 'Toggle a saved keyword without searching or downloading.',
    param: { name: 'keyword', description: 'Exact keyword, with surrounding whitespace trimmed.', schema: StringParamSchema },
    result: PreferencesSchema,
    resultType: 'Preferences',
    resultTypeSymbol: '@deepseek-ai/dsh-experimental-downloader/types#Preferences',
    resultDescription: 'Committed preferences; persistence failures reject.',
    line: 153,
    column: 3,
  },
} as const satisfies Readonly<Record<string, RemoteMethodContract>>

/** Union of all Remote method names in the `download` namespace. */
export type DownloadRemoteMethodName = keyof typeof DOWNLOAD_REMOTE_CONTRACT
