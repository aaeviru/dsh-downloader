import type { TypertRemoteNamespaceMap } from '@deepseek-ai/dsh-typert-protocol'
import type {} from '@deepseek-ai/dsh-experimental-downloader/remote'

export type { SubmitResult } from '../types.ts'

/** Browser operations consumed by the downloader panel, derived from the Typert remote contract. */
export type DownloadNamespace = TypertRemoteNamespaceMap['download']
