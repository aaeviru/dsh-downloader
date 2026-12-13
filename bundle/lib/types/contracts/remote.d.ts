/** Single Zod v4 contract for the `download` Typert Remote namespace. */
import { z } from 'zod';
import type { Candidate, Preferences, RefreshResult, SettingsInfo, SubmitRecord, SubmitResult, TestConnectionResult } from '../types.ts';
/** Package name owning the `download` Remote service. */
export declare const DOWNLOAD_REMOTE_PACKAGE = "@deepseek-ai/dsh-experimental-downloader";
/** Typert Remote service and namespace name. */
export declare const DOWNLOAD_REMOTE_SERVICE = "download";
/** Reusable string parameter schema for Remote methods. */
export declare const StringParamSchema: z.ZodString;
/** Wire schema for one discovered download candidate. */
export declare const CandidateSchema: z.ZodObject<{
    id: z.ZodReadonly<z.ZodString>;
    sourceId: z.ZodReadonly<z.ZodString>;
    title: z.ZodReadonly<z.ZodString>;
    publishedAt: z.ZodReadonly<z.ZodUnion<readonly [z.ZodLiteral<null>, z.ZodString]>>;
    infoHash: z.ZodReadonly<z.ZodUnion<readonly [z.ZodLiteral<null>, z.ZodString]>>;
    magnetUri: z.ZodReadonly<z.ZodUnion<readonly [z.ZodLiteral<null>, z.ZodString]>>;
    torrentUrl: z.ZodReadonly<z.ZodUnion<readonly [z.ZodLiteral<null>, z.ZodString]>>;
    sizeBytes: z.ZodReadonly<z.ZodUnion<readonly [z.ZodLiteral<null>, z.ZodNumber]>>;
    seeders: z.ZodOptional<z.ZodReadonly<z.ZodUnion<readonly [z.ZodLiteral<null>, z.ZodNumber]>>>;
    leechers: z.ZodOptional<z.ZodReadonly<z.ZodUnion<readonly [z.ZodLiteral<null>, z.ZodNumber]>>>;
    downloads: z.ZodOptional<z.ZodReadonly<z.ZodUnion<readonly [z.ZodLiteral<null>, z.ZodNumber]>>>;
    sourceUrl: z.ZodReadonly<z.ZodString>;
    submittable: z.ZodReadonly<z.ZodBoolean>;
    dedupeKey: z.ZodReadonly<z.ZodString>;
}, z.core.$strip>;
/** Wire schema for an array of candidates. */
export declare const CandidateListSchema: z.ZodArray<z.ZodObject<{
    id: z.ZodReadonly<z.ZodString>;
    sourceId: z.ZodReadonly<z.ZodString>;
    title: z.ZodReadonly<z.ZodString>;
    publishedAt: z.ZodReadonly<z.ZodUnion<readonly [z.ZodLiteral<null>, z.ZodString]>>;
    infoHash: z.ZodReadonly<z.ZodUnion<readonly [z.ZodLiteral<null>, z.ZodString]>>;
    magnetUri: z.ZodReadonly<z.ZodUnion<readonly [z.ZodLiteral<null>, z.ZodString]>>;
    torrentUrl: z.ZodReadonly<z.ZodUnion<readonly [z.ZodLiteral<null>, z.ZodString]>>;
    sizeBytes: z.ZodReadonly<z.ZodUnion<readonly [z.ZodLiteral<null>, z.ZodNumber]>>;
    seeders: z.ZodOptional<z.ZodReadonly<z.ZodUnion<readonly [z.ZodLiteral<null>, z.ZodNumber]>>>;
    leechers: z.ZodOptional<z.ZodReadonly<z.ZodUnion<readonly [z.ZodLiteral<null>, z.ZodNumber]>>>;
    downloads: z.ZodOptional<z.ZodReadonly<z.ZodUnion<readonly [z.ZodLiteral<null>, z.ZodNumber]>>>;
    sourceUrl: z.ZodReadonly<z.ZodString>;
    submittable: z.ZodReadonly<z.ZodBoolean>;
    dedupeKey: z.ZodReadonly<z.ZodString>;
}, z.core.$strip>>;
/** Wire schema for committed search preferences. */
export declare const PreferencesSchema: z.ZodObject<{
    history: z.ZodReadonly<z.ZodArray<z.ZodString>>;
    favorites: z.ZodReadonly<z.ZodArray<z.ZodString>>;
}, z.core.$strip>;
/** Wire schema for a candidate submission outcome. */
export declare const SubmitResultSchema: z.ZodUnion<readonly [z.ZodObject<{
    gid: z.ZodReadonly<z.ZodString>;
}, z.core.$strip>, z.ZodObject<{
    alreadySubmitted: z.ZodReadonly<z.ZodString>;
}, z.core.$strip>, z.ZodObject<{
    alreadySubmitting: z.ZodReadonly<z.ZodLiteral<true>>;
}, z.core.$strip>, z.ZodObject<{
    unsubmittable: z.ZodReadonly<z.ZodLiteral<true>>;
}, z.core.$strip>]>;
/** Wire schema for a candidate refresh result. */
export declare const RefreshResultSchema: z.ZodObject<{
    candidates: z.ZodReadonly<z.ZodArray<z.ZodObject<{
        id: z.ZodReadonly<z.ZodString>;
        sourceId: z.ZodReadonly<z.ZodString>;
        title: z.ZodReadonly<z.ZodString>;
        publishedAt: z.ZodReadonly<z.ZodUnion<readonly [z.ZodLiteral<null>, z.ZodString]>>;
        infoHash: z.ZodReadonly<z.ZodUnion<readonly [z.ZodLiteral<null>, z.ZodString]>>;
        magnetUri: z.ZodReadonly<z.ZodUnion<readonly [z.ZodLiteral<null>, z.ZodString]>>;
        torrentUrl: z.ZodReadonly<z.ZodUnion<readonly [z.ZodLiteral<null>, z.ZodString]>>;
        sizeBytes: z.ZodReadonly<z.ZodUnion<readonly [z.ZodLiteral<null>, z.ZodNumber]>>;
        seeders: z.ZodOptional<z.ZodReadonly<z.ZodUnion<readonly [z.ZodLiteral<null>, z.ZodNumber]>>>;
        leechers: z.ZodOptional<z.ZodReadonly<z.ZodUnion<readonly [z.ZodLiteral<null>, z.ZodNumber]>>>;
        downloads: z.ZodOptional<z.ZodReadonly<z.ZodUnion<readonly [z.ZodLiteral<null>, z.ZodNumber]>>>;
        sourceUrl: z.ZodReadonly<z.ZodString>;
        submittable: z.ZodReadonly<z.ZodBoolean>;
        dedupeKey: z.ZodReadonly<z.ZodString>;
    }, z.core.$strip>>>;
    discovered: z.ZodReadonly<z.ZodNumber>;
    known: z.ZodReadonly<z.ZodNumber>;
    unsubmittable: z.ZodReadonly<z.ZodNumber>;
}, z.core.$strip>;
/** Wire schema for non-secret settings metadata and effective values. */
export declare const SettingsInfoSchema: z.ZodObject<{
    source: z.ZodReadonly<z.ZodObject<{
        kind: z.ZodReadonly<z.ZodEnum<{
            sukebei: "sukebei";
            nyaa: "nyaa";
            unknown: "unknown";
        }>>;
        categories: z.ZodReadonly<z.ZodArray<z.ZodObject<{
            code: z.ZodReadonly<z.ZodString>;
            label: z.ZodReadonly<z.ZodString>;
        }, z.core.$strip>>>;
    }, z.core.$strip>>;
    effective: z.ZodReadonly<z.ZodObject<{
        endpoint: z.ZodReadonly<z.ZodString>;
        qualityFilter: z.ZodReadonly<z.ZodEnum<{
            0: "0";
            1: "1";
            2: "2";
        }>>;
        category: z.ZodReadonly<z.ZodEnum<{
            "0_0": "0_0";
            "1_0": "1_0";
            "1_1": "1_1";
            "1_2": "1_2";
            "1_3": "1_3";
            "1_4": "1_4";
            "1_5": "1_5";
            "2_0": "2_0";
            "2_1": "2_1";
            "2_2": "2_2";
        }>>;
    }, z.core.$strip>>;
}, z.core.$strip>;
/** Wire schema for an aria2 download status response. */
export declare const StatusResultSchema: z.ZodObject<{
    state: z.ZodString;
}, z.core.$strip>;
/** Wire schema for recorded submissions. */
export declare const SubmissionsSchema: z.ZodArray<z.ZodObject<{
    key: z.ZodReadonly<z.ZodString>;
    gid: z.ZodReadonly<z.ZodString>;
    endpoint: z.ZodOptional<z.ZodReadonly<z.ZodString>>;
}, z.core.$strip>>;
/** Wire schema for a staged aria2 connection probe result. */
export declare const TestConnectionResultSchema: z.ZodUnion<readonly [z.ZodObject<{
    ok: z.ZodReadonly<z.ZodLiteral<true>>;
    version: z.ZodReadonly<z.ZodString>;
}, z.core.$strip>, z.ZodObject<{
    ok: z.ZodReadonly<z.ZodLiteral<false>>;
    reason: z.ZodReadonly<z.ZodEnum<{
        auth: "auth";
        timeout: "timeout";
        unreachable: "unreachable";
        protocol: "protocol";
        invalid: "invalid";
    }>>;
}, z.core.$strip>]>;
/** Exported schema lookup shared with the Typert artifact generator. */
export declare const REMOTE_SCHEMAS: {
    readonly StringParamSchema: z.ZodString;
    readonly CandidateListSchema: z.ZodArray<z.ZodObject<{
        id: z.ZodReadonly<z.ZodString>;
        sourceId: z.ZodReadonly<z.ZodString>;
        title: z.ZodReadonly<z.ZodString>;
        publishedAt: z.ZodReadonly<z.ZodUnion<readonly [z.ZodLiteral<null>, z.ZodString]>>;
        infoHash: z.ZodReadonly<z.ZodUnion<readonly [z.ZodLiteral<null>, z.ZodString]>>;
        magnetUri: z.ZodReadonly<z.ZodUnion<readonly [z.ZodLiteral<null>, z.ZodString]>>;
        torrentUrl: z.ZodReadonly<z.ZodUnion<readonly [z.ZodLiteral<null>, z.ZodString]>>;
        sizeBytes: z.ZodReadonly<z.ZodUnion<readonly [z.ZodLiteral<null>, z.ZodNumber]>>;
        seeders: z.ZodOptional<z.ZodReadonly<z.ZodUnion<readonly [z.ZodLiteral<null>, z.ZodNumber]>>>;
        leechers: z.ZodOptional<z.ZodReadonly<z.ZodUnion<readonly [z.ZodLiteral<null>, z.ZodNumber]>>>;
        downloads: z.ZodOptional<z.ZodReadonly<z.ZodUnion<readonly [z.ZodLiteral<null>, z.ZodNumber]>>>;
        sourceUrl: z.ZodReadonly<z.ZodString>;
        submittable: z.ZodReadonly<z.ZodBoolean>;
        dedupeKey: z.ZodReadonly<z.ZodString>;
    }, z.core.$strip>>;
    readonly PreferencesSchema: z.ZodObject<{
        history: z.ZodReadonly<z.ZodArray<z.ZodString>>;
        favorites: z.ZodReadonly<z.ZodArray<z.ZodString>>;
    }, z.core.$strip>;
    readonly SubmitResultSchema: z.ZodUnion<readonly [z.ZodObject<{
        gid: z.ZodReadonly<z.ZodString>;
    }, z.core.$strip>, z.ZodObject<{
        alreadySubmitted: z.ZodReadonly<z.ZodString>;
    }, z.core.$strip>, z.ZodObject<{
        alreadySubmitting: z.ZodReadonly<z.ZodLiteral<true>>;
    }, z.core.$strip>, z.ZodObject<{
        unsubmittable: z.ZodReadonly<z.ZodLiteral<true>>;
    }, z.core.$strip>]>;
    readonly RefreshResultSchema: z.ZodObject<{
        candidates: z.ZodReadonly<z.ZodArray<z.ZodObject<{
            id: z.ZodReadonly<z.ZodString>;
            sourceId: z.ZodReadonly<z.ZodString>;
            title: z.ZodReadonly<z.ZodString>;
            publishedAt: z.ZodReadonly<z.ZodUnion<readonly [z.ZodLiteral<null>, z.ZodString]>>;
            infoHash: z.ZodReadonly<z.ZodUnion<readonly [z.ZodLiteral<null>, z.ZodString]>>;
            magnetUri: z.ZodReadonly<z.ZodUnion<readonly [z.ZodLiteral<null>, z.ZodString]>>;
            torrentUrl: z.ZodReadonly<z.ZodUnion<readonly [z.ZodLiteral<null>, z.ZodString]>>;
            sizeBytes: z.ZodReadonly<z.ZodUnion<readonly [z.ZodLiteral<null>, z.ZodNumber]>>;
            seeders: z.ZodOptional<z.ZodReadonly<z.ZodUnion<readonly [z.ZodLiteral<null>, z.ZodNumber]>>>;
            leechers: z.ZodOptional<z.ZodReadonly<z.ZodUnion<readonly [z.ZodLiteral<null>, z.ZodNumber]>>>;
            downloads: z.ZodOptional<z.ZodReadonly<z.ZodUnion<readonly [z.ZodLiteral<null>, z.ZodNumber]>>>;
            sourceUrl: z.ZodReadonly<z.ZodString>;
            submittable: z.ZodReadonly<z.ZodBoolean>;
            dedupeKey: z.ZodReadonly<z.ZodString>;
        }, z.core.$strip>>>;
        discovered: z.ZodReadonly<z.ZodNumber>;
        known: z.ZodReadonly<z.ZodNumber>;
        unsubmittable: z.ZodReadonly<z.ZodNumber>;
    }, z.core.$strip>;
    readonly SettingsInfoSchema: z.ZodObject<{
        source: z.ZodReadonly<z.ZodObject<{
            kind: z.ZodReadonly<z.ZodEnum<{
                sukebei: "sukebei";
                nyaa: "nyaa";
                unknown: "unknown";
            }>>;
            categories: z.ZodReadonly<z.ZodArray<z.ZodObject<{
                code: z.ZodReadonly<z.ZodString>;
                label: z.ZodReadonly<z.ZodString>;
            }, z.core.$strip>>>;
        }, z.core.$strip>>;
        effective: z.ZodReadonly<z.ZodObject<{
            endpoint: z.ZodReadonly<z.ZodString>;
            qualityFilter: z.ZodReadonly<z.ZodEnum<{
                0: "0";
                1: "1";
                2: "2";
            }>>;
            category: z.ZodReadonly<z.ZodEnum<{
                "0_0": "0_0";
                "1_0": "1_0";
                "1_1": "1_1";
                "1_2": "1_2";
                "1_3": "1_3";
                "1_4": "1_4";
                "1_5": "1_5";
                "2_0": "2_0";
                "2_1": "2_1";
                "2_2": "2_2";
            }>>;
        }, z.core.$strip>>;
    }, z.core.$strip>;
    readonly StatusResultSchema: z.ZodObject<{
        state: z.ZodString;
    }, z.core.$strip>;
    readonly SubmissionsSchema: z.ZodArray<z.ZodObject<{
        key: z.ZodReadonly<z.ZodString>;
        gid: z.ZodReadonly<z.ZodString>;
        endpoint: z.ZodOptional<z.ZodReadonly<z.ZodString>>;
    }, z.core.$strip>>;
    readonly TestConnectionResultSchema: z.ZodUnion<readonly [z.ZodObject<{
        ok: z.ZodReadonly<z.ZodLiteral<true>>;
        version: z.ZodReadonly<z.ZodString>;
    }, z.core.$strip>, z.ZodObject<{
        ok: z.ZodReadonly<z.ZodLiteral<false>>;
        reason: z.ZodReadonly<z.ZodEnum<{
            auth: "auth";
            timeout: "timeout";
            unreachable: "unreachable";
            protocol: "protocol";
            invalid: "invalid";
        }>>;
    }, z.core.$strip>]>;
};
type AssertAssignable<Target, _Value extends Target> = Target;
/** Compile-time check that domain types remain assignable to their wire schemas. */
export type RemoteContractSchemaChecks = [
    AssertAssignable<z.input<typeof CandidateSchema>, Candidate>,
    AssertAssignable<z.input<typeof PreferencesSchema>, Preferences>,
    AssertAssignable<z.input<typeof SubmitResultSchema>, SubmitResult>,
    AssertAssignable<z.input<typeof RefreshResultSchema>, RefreshResult>,
    AssertAssignable<z.input<typeof SettingsInfoSchema>, SettingsInfo>,
    AssertAssignable<z.input<typeof SubmissionsSchema>[number], SubmitRecord>,
    AssertAssignable<z.input<typeof TestConnectionResultSchema>, TestConnectionResult>
];
/** Parameter metadata for one Remote method. */
export interface RemoteParamContract {
    readonly name: string;
    readonly description?: string;
    readonly schema: z.ZodType;
}
/** Contract metadata for one `@Remote` method on `DownloadRemote`. */
export interface RemoteMethodContract {
    readonly description: string;
    readonly param?: RemoteParamContract;
    readonly result: z.ZodType;
    readonly resultType: string;
    readonly resultTypeSymbol: string;
    readonly resultDescription?: string;
    readonly resultJsonSchemaError?: string;
    readonly line: number;
    readonly column: number;
}
/** Authoritative contract for all 14 `@Remote` methods in the `download` namespace. */
export declare const DOWNLOAD_REMOTE_CONTRACT: {
    readonly add: {
        readonly description: "Submit one cached candidate to aria2.";
        readonly param: {
            readonly name: "candidateId";
            readonly description: "identifier from the current candidate set.";
            readonly schema: z.ZodString;
        };
        readonly result: z.ZodUnion<readonly [z.ZodObject<{
            gid: z.ZodReadonly<z.ZodString>;
        }, z.core.$strip>, z.ZodObject<{
            alreadySubmitted: z.ZodReadonly<z.ZodString>;
        }, z.core.$strip>, z.ZodObject<{
            alreadySubmitting: z.ZodReadonly<z.ZodLiteral<true>>;
        }, z.core.$strip>, z.ZodObject<{
            unsubmittable: z.ZodReadonly<z.ZodLiteral<true>>;
        }, z.core.$strip>]>;
        readonly resultType: "SubmitResult";
        readonly resultTypeSymbol: "@deepseek-ai/dsh-experimental-downloader/types#SubmitResult";
        readonly resultDescription: "the submission outcome, GID, timestamp, and call ID.";
        readonly resultJsonSchemaError: "typert tool schema: selected union branches overlap or have no required discriminator";
        readonly line: 201;
        readonly column: 3;
    };
    readonly clearHistory: {
        readonly description: "Clear history while retaining favorites.";
        readonly result: z.ZodObject<{
            history: z.ZodReadonly<z.ZodArray<z.ZodString>>;
            favorites: z.ZodReadonly<z.ZodArray<z.ZodString>>;
        }, z.core.$strip>;
        readonly resultType: "Preferences";
        readonly resultTypeSymbol: "@deepseek-ai/dsh-experimental-downloader/types#Preferences";
        readonly resultDescription: "Committed preferences; persistence failures reject.";
        readonly line: 172;
        readonly column: 3;
    };
    readonly deleteSearch: {
        readonly description: "Delete one history keyword while retaining favorites.";
        readonly param: {
            readonly name: "keyword";
            readonly description: "Exact keyword, with surrounding whitespace trimmed.";
            readonly schema: z.ZodString;
        };
        readonly result: z.ZodObject<{
            history: z.ZodReadonly<z.ZodArray<z.ZodString>>;
            favorites: z.ZodReadonly<z.ZodArray<z.ZodString>>;
        }, z.core.$strip>;
        readonly resultType: "Preferences";
        readonly resultTypeSymbol: "@deepseek-ai/dsh-experimental-downloader/types#Preferences";
        readonly resultDescription: "Committed preferences; persistence failures reject.";
        readonly line: 163;
        readonly column: 3;
    };
    readonly list: {
        readonly description: "List the cached candidates, discovering them on first use.";
        readonly result: z.ZodArray<z.ZodObject<{
            id: z.ZodReadonly<z.ZodString>;
            sourceId: z.ZodReadonly<z.ZodString>;
            title: z.ZodReadonly<z.ZodString>;
            publishedAt: z.ZodReadonly<z.ZodUnion<readonly [z.ZodLiteral<null>, z.ZodString]>>;
            infoHash: z.ZodReadonly<z.ZodUnion<readonly [z.ZodLiteral<null>, z.ZodString]>>;
            magnetUri: z.ZodReadonly<z.ZodUnion<readonly [z.ZodLiteral<null>, z.ZodString]>>;
            torrentUrl: z.ZodReadonly<z.ZodUnion<readonly [z.ZodLiteral<null>, z.ZodString]>>;
            sizeBytes: z.ZodReadonly<z.ZodUnion<readonly [z.ZodLiteral<null>, z.ZodNumber]>>;
            seeders: z.ZodOptional<z.ZodReadonly<z.ZodUnion<readonly [z.ZodLiteral<null>, z.ZodNumber]>>>;
            leechers: z.ZodOptional<z.ZodReadonly<z.ZodUnion<readonly [z.ZodLiteral<null>, z.ZodNumber]>>>;
            downloads: z.ZodOptional<z.ZodReadonly<z.ZodUnion<readonly [z.ZodLiteral<null>, z.ZodNumber]>>>;
            sourceUrl: z.ZodReadonly<z.ZodString>;
            submittable: z.ZodReadonly<z.ZodBoolean>;
            dedupeKey: z.ZodReadonly<z.ZodString>;
        }, z.core.$strip>>;
        readonly resultType: "readonly Candidate[]";
        readonly resultTypeSymbol: "@deepseek-ai/dsh-experimental-downloader#download/list:result";
        readonly resultDescription: "the current candidate set.";
        readonly line: 191;
        readonly column: 3;
    };
    readonly preferences: {
        readonly description: "Read committed search preferences.";
        readonly result: z.ZodObject<{
            history: z.ZodReadonly<z.ZodArray<z.ZodString>>;
            favorites: z.ZodReadonly<z.ZodArray<z.ZodString>>;
        }, z.core.$strip>;
        readonly resultType: "Preferences";
        readonly resultTypeSymbol: "@deepseek-ai/dsh-experimental-downloader/types#Preferences";
        readonly resultDescription: "Committed preferences; persistence failures reject.";
        readonly line: 133;
        readonly column: 3;
    };
    readonly recordSearch: {
        readonly description: "Record a successfully executed search without executing it again.";
        readonly param: {
            readonly name: "keyword";
            readonly description: "Exact keyword, with surrounding whitespace trimmed.";
            readonly schema: z.ZodString;
        };
        readonly result: z.ZodObject<{
            history: z.ZodReadonly<z.ZodArray<z.ZodString>>;
            favorites: z.ZodReadonly<z.ZodArray<z.ZodString>>;
        }, z.core.$strip>;
        readonly resultType: "Preferences";
        readonly resultTypeSymbol: "@deepseek-ai/dsh-experimental-downloader/types#Preferences";
        readonly resultDescription: "Committed preferences; persistence failures reject.";
        readonly line: 143;
        readonly column: 3;
    };
    readonly refresh: {
        readonly description: "Rediscover the last executed query without submitting downloads.";
        readonly result: z.ZodObject<{
            candidates: z.ZodReadonly<z.ZodArray<z.ZodObject<{
                id: z.ZodReadonly<z.ZodString>;
                sourceId: z.ZodReadonly<z.ZodString>;
                title: z.ZodReadonly<z.ZodString>;
                publishedAt: z.ZodReadonly<z.ZodUnion<readonly [z.ZodLiteral<null>, z.ZodString]>>;
                infoHash: z.ZodReadonly<z.ZodUnion<readonly [z.ZodLiteral<null>, z.ZodString]>>;
                magnetUri: z.ZodReadonly<z.ZodUnion<readonly [z.ZodLiteral<null>, z.ZodString]>>;
                torrentUrl: z.ZodReadonly<z.ZodUnion<readonly [z.ZodLiteral<null>, z.ZodString]>>;
                sizeBytes: z.ZodReadonly<z.ZodUnion<readonly [z.ZodLiteral<null>, z.ZodNumber]>>;
                seeders: z.ZodOptional<z.ZodReadonly<z.ZodUnion<readonly [z.ZodLiteral<null>, z.ZodNumber]>>>;
                leechers: z.ZodOptional<z.ZodReadonly<z.ZodUnion<readonly [z.ZodLiteral<null>, z.ZodNumber]>>>;
                downloads: z.ZodOptional<z.ZodReadonly<z.ZodUnion<readonly [z.ZodLiteral<null>, z.ZodNumber]>>>;
                sourceUrl: z.ZodReadonly<z.ZodString>;
                submittable: z.ZodReadonly<z.ZodBoolean>;
                dedupeKey: z.ZodReadonly<z.ZodString>;
            }, z.core.$strip>>>;
            discovered: z.ZodReadonly<z.ZodNumber>;
            known: z.ZodReadonly<z.ZodNumber>;
            unsubmittable: z.ZodReadonly<z.ZodNumber>;
        }, z.core.$strip>;
        readonly resultType: "RefreshResult";
        readonly resultTypeSymbol: "@deepseek-ai/dsh-experimental-downloader/types#RefreshResult";
        readonly resultDescription: "the candidates and discovery counts; source failure preserves the previous cache.";
        readonly line: 239;
        readonly column: 3;
    };
    readonly resubmit: {
        readonly description: "Explicitly submit a candidate again, preserving its old record on failure.";
        readonly param: {
            readonly name: "candidateId";
            readonly description: "Candidate identifier resolved by the service.";
            readonly schema: z.ZodString;
        };
        readonly result: z.ZodUnion<readonly [z.ZodObject<{
            gid: z.ZodReadonly<z.ZodString>;
        }, z.core.$strip>, z.ZodObject<{
            alreadySubmitted: z.ZodReadonly<z.ZodString>;
        }, z.core.$strip>, z.ZodObject<{
            alreadySubmitting: z.ZodReadonly<z.ZodLiteral<true>>;
        }, z.core.$strip>, z.ZodObject<{
            unsubmittable: z.ZodReadonly<z.ZodLiteral<true>>;
        }, z.core.$strip>]>;
        readonly resultType: "SubmitResult";
        readonly resultTypeSymbol: "@deepseek-ai/dsh-experimental-downloader/types#SubmitResult";
        readonly resultDescription: "The new gid or a pending/unsupported outcome.";
        readonly resultJsonSchemaError: "typert tool schema: selected union branches overlap or have no required discriminator";
        readonly line: 220;
        readonly column: 3;
    };
    readonly search: {
        readonly description: "Search candidates through the service for one keyword.";
        readonly param: {
            readonly name: "keyword";
            readonly description: "text matched against candidate titles.";
            readonly schema: z.ZodString;
        };
        readonly result: z.ZodArray<z.ZodObject<{
            id: z.ZodReadonly<z.ZodString>;
            sourceId: z.ZodReadonly<z.ZodString>;
            title: z.ZodReadonly<z.ZodString>;
            publishedAt: z.ZodReadonly<z.ZodUnion<readonly [z.ZodLiteral<null>, z.ZodString]>>;
            infoHash: z.ZodReadonly<z.ZodUnion<readonly [z.ZodLiteral<null>, z.ZodString]>>;
            magnetUri: z.ZodReadonly<z.ZodUnion<readonly [z.ZodLiteral<null>, z.ZodString]>>;
            torrentUrl: z.ZodReadonly<z.ZodUnion<readonly [z.ZodLiteral<null>, z.ZodString]>>;
            sizeBytes: z.ZodReadonly<z.ZodUnion<readonly [z.ZodLiteral<null>, z.ZodNumber]>>;
            seeders: z.ZodOptional<z.ZodReadonly<z.ZodUnion<readonly [z.ZodLiteral<null>, z.ZodNumber]>>>;
            leechers: z.ZodOptional<z.ZodReadonly<z.ZodUnion<readonly [z.ZodLiteral<null>, z.ZodNumber]>>>;
            downloads: z.ZodOptional<z.ZodReadonly<z.ZodUnion<readonly [z.ZodLiteral<null>, z.ZodNumber]>>>;
            sourceUrl: z.ZodReadonly<z.ZodString>;
            submittable: z.ZodReadonly<z.ZodBoolean>;
            dedupeKey: z.ZodReadonly<z.ZodString>;
        }, z.core.$strip>>;
        readonly resultType: "readonly Candidate[]";
        readonly resultTypeSymbol: "@deepseek-ai/dsh-experimental-downloader#download/search:result";
        readonly resultDescription: "the matching candidates after deduplication.";
        readonly line: 182;
        readonly column: 3;
    };
    readonly settingsInfo: {
        readonly description: "Read provider choices and effective settings without exposing credentials.";
        readonly result: z.ZodObject<{
            source: z.ZodReadonly<z.ZodObject<{
                kind: z.ZodReadonly<z.ZodEnum<{
                    sukebei: "sukebei";
                    nyaa: "nyaa";
                    unknown: "unknown";
                }>>;
                categories: z.ZodReadonly<z.ZodArray<z.ZodObject<{
                    code: z.ZodReadonly<z.ZodString>;
                    label: z.ZodReadonly<z.ZodString>;
                }, z.core.$strip>>>;
            }, z.core.$strip>>;
            effective: z.ZodReadonly<z.ZodObject<{
                endpoint: z.ZodReadonly<z.ZodString>;
                qualityFilter: z.ZodReadonly<z.ZodEnum<{
                    0: "0";
                    1: "1";
                    2: "2";
                }>>;
                category: z.ZodReadonly<z.ZodEnum<{
                    "0_0": "0_0";
                    "1_0": "1_0";
                    "1_1": "1_1";
                    "1_2": "1_2";
                    "1_3": "1_3";
                    "1_4": "1_4";
                    "1_5": "1_5";
                    "2_0": "2_0";
                    "2_1": "2_1";
                    "2_2": "2_2";
                }>>;
            }, z.core.$strip>>;
        }, z.core.$strip>;
        readonly resultType: "SettingsInfo";
        readonly resultTypeSymbol: "@deepseek-ai/dsh-experimental-downloader/types#SettingsInfo";
        readonly line: 111;
        readonly column: 9;
    };
    readonly status: {
        readonly description: "Read the state of one aria2 download.";
        readonly param: {
            readonly name: "gid";
            readonly description: "aria2 download identifier returned by a submission.";
            readonly schema: z.ZodString;
        };
        readonly result: z.ZodObject<{
            state: z.ZodString;
        }, z.core.$strip>;
        readonly resultType: "{ state: string; }";
        readonly resultTypeSymbol: "@deepseek-ai/dsh-experimental-downloader#download/status:result";
        readonly resultDescription: "the aria2-reported state for that GID.";
        readonly line: 230;
        readonly column: 3;
    };
    readonly submissions: {
        readonly description: "Read accepted submissions after store hydration.";
        readonly result: z.ZodArray<z.ZodObject<{
            key: z.ZodReadonly<z.ZodString>;
            gid: z.ZodReadonly<z.ZodString>;
            endpoint: z.ZodOptional<z.ZodReadonly<z.ZodString>>;
        }, z.core.$strip>>;
        readonly resultType: "readonly SubmitRecord[]";
        readonly resultTypeSymbol: "@deepseek-ai/dsh-experimental-downloader#download/submissions:result";
        readonly resultDescription: "Records keyed by candidate dedupe key.";
        readonly line: 210;
        readonly column: 9;
    };
    readonly testConnection: {
        readonly description: "Probe a staged endpoint with the current Host credential without saving or submitting.";
        readonly param: {
            readonly name: "endpoint";
            readonly schema: z.ZodString;
        };
        readonly result: z.ZodUnion<readonly [z.ZodObject<{
            ok: z.ZodReadonly<z.ZodLiteral<true>>;
            version: z.ZodReadonly<z.ZodString>;
        }, z.core.$strip>, z.ZodObject<{
            ok: z.ZodReadonly<z.ZodLiteral<false>>;
            reason: z.ZodReadonly<z.ZodEnum<{
                auth: "auth";
                timeout: "timeout";
                unreachable: "unreachable";
                protocol: "protocol";
                invalid: "invalid";
            }>>;
        }, z.core.$strip>]>;
        readonly resultType: "TestConnectionResult";
        readonly resultTypeSymbol: "@deepseek-ai/dsh-experimental-downloader/types#TestConnectionResult";
        readonly line: 118;
        readonly column: 9;
    };
    readonly toggleFavorite: {
        readonly description: "Toggle a saved keyword without searching or downloading.";
        readonly param: {
            readonly name: "keyword";
            readonly description: "Exact keyword, with surrounding whitespace trimmed.";
            readonly schema: z.ZodString;
        };
        readonly result: z.ZodObject<{
            history: z.ZodReadonly<z.ZodArray<z.ZodString>>;
            favorites: z.ZodReadonly<z.ZodArray<z.ZodString>>;
        }, z.core.$strip>;
        readonly resultType: "Preferences";
        readonly resultTypeSymbol: "@deepseek-ai/dsh-experimental-downloader/types#Preferences";
        readonly resultDescription: "Committed preferences; persistence failures reject.";
        readonly line: 153;
        readonly column: 3;
    };
};
/** Union of all Remote method names in the `download` namespace. */
export type DownloadRemoteMethodName = keyof typeof DOWNLOAD_REMOTE_CONTRACT;
export {};
//# sourceMappingURL=remote.d.ts.map