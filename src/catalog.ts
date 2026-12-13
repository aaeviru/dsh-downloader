/** Recognized RSS providers. */
export type SourceKind = 'sukebei' | 'nyaa' | 'unknown'
/** Category code and client locale key. */
export interface CategoryOption { readonly code: string; readonly label: string }
/** Supported quality filters. */
export const QUALITY_FILTERS = ['0', '1', '2'] as const
/** One supported quality filter. */
export type QualityFilter = typeof QUALITY_FILTERS[number]
/** Supported Sukebei category codes. */
export const SUKEBEI_CODES = ['0_0', '1_0', '1_1', '1_2', '1_3', '1_4', '1_5', '2_0', '2_1', '2_2'] as const
/** One supported category code. */
export type CategoryCode = typeof SUKEBEI_CODES[number]
/** Resolved live settings, including legacy feed defaults. */
export interface EffectiveSettings {
  readonly endpoint: string
  readonly qualityFilter: QualityFilter
  readonly category: CategoryCode
}
/** Categories with locale keys shared by Host and client. */
export const SUKEBEI_CATEGORIES: readonly CategoryOption[] = SUKEBEI_CODES.map(code => ({ code, label: `category.${code}` }))
/** Config schema category choices. */
export const CATEGORY_CODES: readonly CategoryCode[] = SUKEBEI_CODES
/** HTTP(S) endpoint without userinfo. */
export const ENDPOINT_PATTERN = /^https?:\/\/[^@/?#\s]+(?:\/[^\s]*)?$/
