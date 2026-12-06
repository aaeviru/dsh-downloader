import { a as literal, c as string, i as boolean, l as union, n as external_exports, o as number, r as array, s as object, t as createTypertRemoteInfo } from "./remote-info-D79F28Fp.js";
//#region lib/typert.host.src.js
let _string$value;
const _string$schema = () => _string$value ??= string();
let _preferences$value;
const _preferences$schema = () => _preferences$value ??= object({
	"history": array(string()).readonly(),
	"favorites": array(string()).readonly()
});
let _submitResult$value;
const _submitResult$schema = () => _submitResult$value ??= union([
	object({ "gid": string().readonly() }),
	object({ "alreadySubmitted": string().readonly() }),
	object({ "alreadySubmitting": literal(true).readonly() }),
	object({ "unsubmittable": literal(true).readonly() })
]);
let _candidateList$value;
const _candidateList$schema = () => _candidateList$value ??= array(object({
	"id": string().readonly(),
	"sourceId": string().readonly(),
	"title": string().readonly(),
	"publishedAt": union([literal(null), string()]).readonly(),
	"infoHash": union([literal(null), string()]).readonly(),
	"magnetUri": union([literal(null), string()]).readonly(),
	"torrentUrl": union([literal(null), string()]).readonly(),
	"sizeBytes": union([literal(null), number()]).readonly(),
	"seeders": union([literal(null), number()]).readonly().optional().describe("Swarm seeders when the feed reports them."),
	"leechers": union([literal(null), number()]).readonly().optional().describe("Swarm leechers when the feed reports them."),
	"downloads": union([literal(null), number()]).readonly().optional().describe("Completed downloads when the feed reports them."),
	"sourceUrl": string().readonly(),
	"submittable": boolean().readonly(),
	"dedupeKey": string().readonly()
}));
let _refreshResult$value;
const _refreshResult$schema = () => _refreshResult$value ??= object({
	"candidates": array(object({
		"id": string().readonly(),
		"sourceId": string().readonly(),
		"title": string().readonly(),
		"publishedAt": union([literal(null), string()]).readonly(),
		"infoHash": union([literal(null), string()]).readonly(),
		"magnetUri": union([literal(null), string()]).readonly(),
		"torrentUrl": union([literal(null), string()]).readonly(),
		"sizeBytes": union([literal(null), number()]).readonly(),
		"seeders": union([literal(null), number()]).readonly().optional().describe("Swarm seeders when the feed reports them."),
		"leechers": union([literal(null), number()]).readonly().optional().describe("Swarm leechers when the feed reports them."),
		"downloads": union([literal(null), number()]).readonly().optional().describe("Completed downloads when the feed reports them."),
		"sourceUrl": string().readonly(),
		"submittable": boolean().readonly(),
		"dedupeKey": string().readonly()
	})).readonly(),
	"discovered": number().readonly(),
	"known": number().readonly(),
	"unsubmittable": number().readonly()
});
let _settingsInfo$value;
const _settingsInfo$schema = () => _settingsInfo$value ??= object({
	"source": object({
		"kind": union([
			literal("unknown"),
			literal("sukebei"),
			literal("nyaa")
		]).readonly(),
		"categories": array(object({
			"code": string().readonly(),
			"label": string().readonly()
		})).readonly()
	}).readonly(),
	"effective": object({
		"endpoint": string().readonly(),
		"qualityFilter": union([
			literal("0"),
			literal("1"),
			literal("2")
		]).readonly(),
		"category": union([
			literal("0_0"),
			literal("1_0"),
			literal("1_1"),
			literal("1_2"),
			literal("1_3"),
			literal("1_4"),
			literal("1_5"),
			literal("2_0"),
			literal("2_1"),
			literal("2_2")
		]).readonly()
	}).readonly()
});
let _statusResult$value;
const _statusResult$schema = () => _statusResult$value ??= object({ "state": string() });
let _submissions$value;
const _submissions$schema = () => _submissions$value ??= array(object({
	"key": string().readonly(),
	"gid": string().readonly(),
	"endpoint": string().readonly().optional()
}));
let _testConnectionResult$value;
const _testConnectionResult$schema = () => _testConnectionResult$value ??= union([object({
	"ok": literal(true).readonly(),
	"version": string().readonly()
}), object({
	"ok": literal(false).readonly(),
	"reason": union([
		literal("protocol"),
		literal("timeout"),
		literal("invalid"),
		literal("auth"),
		literal("unreachable")
	]).readonly()
})]);
const $remote = createTypertRemoteInfo({
	package: "@deepseek-ai/dsh-experimental-downloader",
	methods: {
		"download/add": {
			service: "download",
			description: "Submit one cached candidate to aria2.",
			invocation: { kind: "direct" },
			parameters: [{
				name: "candidateId",
				description: "identifier from the current candidate set.",
				source: "json",
				codec: {
					mode: "strict",
					typeSymbol: "@deepseek-ai/dsh-experimental-downloader#download/add:candidateId",
					create: _string$schema,
					jsonSchema: { "type": "string" }
				},
				strictCodec: {
					mode: "strict",
					typeSymbol: "@deepseek-ai/dsh-experimental-downloader#download/add:candidateId",
					create: _string$schema,
					jsonSchema: { "type": "string" }
				}
			}],
			result: {
				mode: "strict",
				typeSymbol: "@deepseek-ai/dsh-experimental-downloader/types#SubmitResult",
				create: _submitResult$schema,
				description: "the submission outcome, GID, timestamp, and call ID.",
				jsonSchemaError: "typert tool schema: selected union branches overlap or have no required discriminator"
			},
			sourceLocation: {
				"file": "src/remote.ts",
				"line": 201,
				"column": 3
			}
		},
		"download/clearHistory": {
			service: "download",
			description: "Clear history while retaining favorites.",
			invocation: { kind: "direct" },
			parameters: [],
			result: {
				mode: "strict",
				typeSymbol: "@deepseek-ai/dsh-experimental-downloader/types#Preferences",
				create: _preferences$schema,
				description: "Committed preferences; persistence failures reject.",
				jsonSchema: {
					"type": "object",
					"properties": {
						"history": {
							"type": "array",
							"items": { "type": "string" }
						},
						"favorites": {
							"type": "array",
							"items": { "type": "string" }
						}
					},
					"required": ["history", "favorites"],
					"additionalProperties": true
				}
			},
			sourceLocation: {
				"file": "src/remote.ts",
				"line": 172,
				"column": 3
			}
		},
		"download/deleteSearch": {
			service: "download",
			description: "Delete one history keyword while retaining favorites.",
			invocation: { kind: "direct" },
			parameters: [{
				name: "keyword",
				description: "Exact keyword, with surrounding whitespace trimmed.",
				source: "json",
				codec: {
					mode: "strict",
					typeSymbol: "@deepseek-ai/dsh-experimental-downloader#download/deleteSearch:keyword",
					create: _string$schema,
					jsonSchema: { "type": "string" }
				},
				strictCodec: {
					mode: "strict",
					typeSymbol: "@deepseek-ai/dsh-experimental-downloader#download/deleteSearch:keyword",
					create: _string$schema,
					jsonSchema: { "type": "string" }
				}
			}],
			result: {
				mode: "strict",
				typeSymbol: "@deepseek-ai/dsh-experimental-downloader/types#Preferences",
				create: _preferences$schema,
				description: "Committed preferences; persistence failures reject.",
				jsonSchema: {
					"type": "object",
					"properties": {
						"history": {
							"type": "array",
							"items": { "type": "string" }
						},
						"favorites": {
							"type": "array",
							"items": { "type": "string" }
						}
					},
					"required": ["history", "favorites"],
					"additionalProperties": true
				}
			},
			sourceLocation: {
				"file": "src/remote.ts",
				"line": 163,
				"column": 3
			}
		},
		"download/list": {
			service: "download",
			description: "List the cached candidates, discovering them on first use.",
			invocation: { kind: "direct" },
			parameters: [],
			result: {
				mode: "strict",
				typeSymbol: "@deepseek-ai/dsh-experimental-downloader#download/list:result",
				create: _candidateList$schema,
				description: "the current candidate set.",
				jsonSchema: {
					"type": "array",
					"items": {
						"type": "object",
						"properties": {
							"id": { "type": "string" },
							"sourceId": { "type": "string" },
							"title": { "type": "string" },
							"publishedAt": { "oneOf": [{
								"type": "null",
								"const": null
							}, { "type": "string" }] },
							"infoHash": { "oneOf": [{
								"type": "null",
								"const": null
							}, { "type": "string" }] },
							"magnetUri": { "oneOf": [{
								"type": "null",
								"const": null
							}, { "type": "string" }] },
							"torrentUrl": { "oneOf": [{
								"type": "null",
								"const": null
							}, { "type": "string" }] },
							"sizeBytes": { "oneOf": [{
								"type": "null",
								"const": null
							}, { "type": "number" }] },
							"seeders": {
								"oneOf": [{
									"type": "null",
									"const": null
								}, { "type": "number" }],
								"description": "Swarm seeders when the feed reports them."
							},
							"leechers": {
								"oneOf": [{
									"type": "null",
									"const": null
								}, { "type": "number" }],
								"description": "Swarm leechers when the feed reports them."
							},
							"downloads": {
								"oneOf": [{
									"type": "null",
									"const": null
								}, { "type": "number" }],
								"description": "Completed downloads when the feed reports them."
							},
							"sourceUrl": { "type": "string" },
							"submittable": { "type": "boolean" },
							"dedupeKey": { "type": "string" }
						},
						"required": [
							"id",
							"sourceId",
							"title",
							"publishedAt",
							"infoHash",
							"magnetUri",
							"torrentUrl",
							"sizeBytes",
							"sourceUrl",
							"submittable",
							"dedupeKey"
						],
						"additionalProperties": true
					}
				}
			},
			sourceLocation: {
				"file": "src/remote.ts",
				"line": 191,
				"column": 3
			}
		},
		"download/preferences": {
			service: "download",
			description: "Read committed search preferences.",
			invocation: { kind: "direct" },
			parameters: [],
			result: {
				mode: "strict",
				typeSymbol: "@deepseek-ai/dsh-experimental-downloader/types#Preferences",
				create: _preferences$schema,
				description: "Committed preferences; persistence failures reject.",
				jsonSchema: {
					"type": "object",
					"properties": {
						"history": {
							"type": "array",
							"items": { "type": "string" }
						},
						"favorites": {
							"type": "array",
							"items": { "type": "string" }
						}
					},
					"required": ["history", "favorites"],
					"additionalProperties": true
				}
			},
			sourceLocation: {
				"file": "src/remote.ts",
				"line": 133,
				"column": 3
			}
		},
		"download/recordSearch": {
			service: "download",
			description: "Record a successfully executed search without executing it again.",
			invocation: { kind: "direct" },
			parameters: [{
				name: "keyword",
				description: "Exact keyword, with surrounding whitespace trimmed.",
				source: "json",
				codec: {
					mode: "strict",
					typeSymbol: "@deepseek-ai/dsh-experimental-downloader#download/recordSearch:keyword",
					create: _string$schema,
					jsonSchema: { "type": "string" }
				},
				strictCodec: {
					mode: "strict",
					typeSymbol: "@deepseek-ai/dsh-experimental-downloader#download/recordSearch:keyword",
					create: _string$schema,
					jsonSchema: { "type": "string" }
				}
			}],
			result: {
				mode: "strict",
				typeSymbol: "@deepseek-ai/dsh-experimental-downloader/types#Preferences",
				create: _preferences$schema,
				description: "Committed preferences; persistence failures reject.",
				jsonSchema: {
					"type": "object",
					"properties": {
						"history": {
							"type": "array",
							"items": { "type": "string" }
						},
						"favorites": {
							"type": "array",
							"items": { "type": "string" }
						}
					},
					"required": ["history", "favorites"],
					"additionalProperties": true
				}
			},
			sourceLocation: {
				"file": "src/remote.ts",
				"line": 143,
				"column": 3
			}
		},
		"download/refresh": {
			service: "download",
			description: "Rediscover the last executed query without submitting downloads.",
			invocation: { kind: "direct" },
			parameters: [],
			result: {
				mode: "strict",
				typeSymbol: "@deepseek-ai/dsh-experimental-downloader/types#RefreshResult",
				create: _refreshResult$schema,
				description: "the candidates and discovery counts; source failure preserves the previous cache.",
				jsonSchema: {
					"type": "object",
					"properties": {
						"candidates": {
							"type": "array",
							"items": {
								"type": "object",
								"properties": {
									"id": { "type": "string" },
									"sourceId": { "type": "string" },
									"title": { "type": "string" },
									"publishedAt": { "oneOf": [{
										"type": "null",
										"const": null
									}, { "type": "string" }] },
									"infoHash": { "oneOf": [{
										"type": "null",
										"const": null
									}, { "type": "string" }] },
									"magnetUri": { "oneOf": [{
										"type": "null",
										"const": null
									}, { "type": "string" }] },
									"torrentUrl": { "oneOf": [{
										"type": "null",
										"const": null
									}, { "type": "string" }] },
									"sizeBytes": { "oneOf": [{
										"type": "null",
										"const": null
									}, { "type": "number" }] },
									"seeders": {
										"oneOf": [{
											"type": "null",
											"const": null
										}, { "type": "number" }],
										"description": "Swarm seeders when the feed reports them."
									},
									"leechers": {
										"oneOf": [{
											"type": "null",
											"const": null
										}, { "type": "number" }],
										"description": "Swarm leechers when the feed reports them."
									},
									"downloads": {
										"oneOf": [{
											"type": "null",
											"const": null
										}, { "type": "number" }],
										"description": "Completed downloads when the feed reports them."
									},
									"sourceUrl": { "type": "string" },
									"submittable": { "type": "boolean" },
									"dedupeKey": { "type": "string" }
								},
								"required": [
									"id",
									"sourceId",
									"title",
									"publishedAt",
									"infoHash",
									"magnetUri",
									"torrentUrl",
									"sizeBytes",
									"sourceUrl",
									"submittable",
									"dedupeKey"
								],
								"additionalProperties": true
							}
						},
						"discovered": { "type": "number" },
						"known": { "type": "number" },
						"unsubmittable": { "type": "number" }
					},
					"required": [
						"candidates",
						"discovered",
						"known",
						"unsubmittable"
					],
					"additionalProperties": true
				}
			},
			sourceLocation: {
				"file": "src/remote.ts",
				"line": 239,
				"column": 3
			}
		},
		"download/resubmit": {
			service: "download",
			description: "Explicitly submit a candidate again, preserving its old record on failure.",
			invocation: { kind: "direct" },
			parameters: [{
				name: "candidateId",
				description: "Candidate identifier resolved by the service.",
				source: "json",
				codec: {
					mode: "strict",
					typeSymbol: "@deepseek-ai/dsh-experimental-downloader#download/resubmit:candidateId",
					create: _string$schema,
					jsonSchema: { "type": "string" }
				},
				strictCodec: {
					mode: "strict",
					typeSymbol: "@deepseek-ai/dsh-experimental-downloader#download/resubmit:candidateId",
					create: _string$schema,
					jsonSchema: { "type": "string" }
				}
			}],
			result: {
				mode: "strict",
				typeSymbol: "@deepseek-ai/dsh-experimental-downloader/types#SubmitResult",
				create: _submitResult$schema,
				description: "The new gid or a pending/unsupported outcome.",
				jsonSchemaError: "typert tool schema: selected union branches overlap or have no required discriminator"
			},
			sourceLocation: {
				"file": "src/remote.ts",
				"line": 220,
				"column": 3
			}
		},
		"download/search": {
			service: "download",
			description: "Search candidates through the service for one keyword.",
			invocation: { kind: "direct" },
			parameters: [{
				name: "keyword",
				description: "text matched against candidate titles.",
				source: "json",
				codec: {
					mode: "strict",
					typeSymbol: "@deepseek-ai/dsh-experimental-downloader#download/search:keyword",
					create: _string$schema,
					jsonSchema: { "type": "string" }
				},
				strictCodec: {
					mode: "strict",
					typeSymbol: "@deepseek-ai/dsh-experimental-downloader#download/search:keyword",
					create: _string$schema,
					jsonSchema: { "type": "string" }
				}
			}],
			result: {
				mode: "strict",
				typeSymbol: "@deepseek-ai/dsh-experimental-downloader#download/search:result",
				create: _candidateList$schema,
				description: "the matching candidates after deduplication.",
				jsonSchema: {
					"type": "array",
					"items": {
						"type": "object",
						"properties": {
							"id": { "type": "string" },
							"sourceId": { "type": "string" },
							"title": { "type": "string" },
							"publishedAt": { "oneOf": [{
								"type": "null",
								"const": null
							}, { "type": "string" }] },
							"infoHash": { "oneOf": [{
								"type": "null",
								"const": null
							}, { "type": "string" }] },
							"magnetUri": { "oneOf": [{
								"type": "null",
								"const": null
							}, { "type": "string" }] },
							"torrentUrl": { "oneOf": [{
								"type": "null",
								"const": null
							}, { "type": "string" }] },
							"sizeBytes": { "oneOf": [{
								"type": "null",
								"const": null
							}, { "type": "number" }] },
							"seeders": {
								"oneOf": [{
									"type": "null",
									"const": null
								}, { "type": "number" }],
								"description": "Swarm seeders when the feed reports them."
							},
							"leechers": {
								"oneOf": [{
									"type": "null",
									"const": null
								}, { "type": "number" }],
								"description": "Swarm leechers when the feed reports them."
							},
							"downloads": {
								"oneOf": [{
									"type": "null",
									"const": null
								}, { "type": "number" }],
								"description": "Completed downloads when the feed reports them."
							},
							"sourceUrl": { "type": "string" },
							"submittable": { "type": "boolean" },
							"dedupeKey": { "type": "string" }
						},
						"required": [
							"id",
							"sourceId",
							"title",
							"publishedAt",
							"infoHash",
							"magnetUri",
							"torrentUrl",
							"sizeBytes",
							"sourceUrl",
							"submittable",
							"dedupeKey"
						],
						"additionalProperties": true
					}
				}
			},
			sourceLocation: {
				"file": "src/remote.ts",
				"line": 182,
				"column": 3
			}
		},
		"download/settingsInfo": {
			service: "download",
			description: "Read provider choices and effective settings without exposing credentials.",
			invocation: { kind: "direct" },
			parameters: [],
			result: {
				mode: "strict",
				typeSymbol: "@deepseek-ai/dsh-experimental-downloader/types#SettingsInfo",
				create: _settingsInfo$schema,
				jsonSchema: {
					"type": "object",
					"properties": {
						"source": {
							"type": "object",
							"properties": {
								"kind": {
									"type": "string",
									"enum": [
										"unknown",
										"sukebei",
										"nyaa"
									]
								},
								"categories": {
									"type": "array",
									"items": {
										"type": "object",
										"properties": {
											"code": { "type": "string" },
											"label": { "type": "string" }
										},
										"required": ["code", "label"],
										"additionalProperties": true
									}
								}
							},
							"required": ["kind", "categories"],
							"additionalProperties": true
						},
						"effective": {
							"type": "object",
							"properties": {
								"endpoint": { "type": "string" },
								"qualityFilter": {
									"type": "string",
									"enum": [
										"0",
										"1",
										"2"
									]
								},
								"category": {
									"type": "string",
									"enum": [
										"0_0",
										"1_0",
										"1_1",
										"1_2",
										"1_3",
										"1_4",
										"1_5",
										"2_0",
										"2_1",
										"2_2"
									]
								}
							},
							"required": [
								"endpoint",
								"qualityFilter",
								"category"
							],
							"additionalProperties": true
						}
					},
					"required": ["source", "effective"],
					"additionalProperties": true
				}
			},
			sourceLocation: {
				"file": "src/remote.ts",
				"line": 111,
				"column": 9
			}
		},
		"download/status": {
			service: "download",
			description: "Read the state of one aria2 download.",
			invocation: { kind: "direct" },
			parameters: [{
				name: "gid",
				description: "aria2 download identifier returned by a submission.",
				source: "json",
				codec: {
					mode: "strict",
					typeSymbol: "@deepseek-ai/dsh-experimental-downloader#download/status:gid",
					create: _string$schema,
					jsonSchema: { "type": "string" }
				},
				strictCodec: {
					mode: "strict",
					typeSymbol: "@deepseek-ai/dsh-experimental-downloader#download/status:gid",
					create: _string$schema,
					jsonSchema: { "type": "string" }
				}
			}],
			result: {
				mode: "strict",
				typeSymbol: "@deepseek-ai/dsh-experimental-downloader#download/status:result",
				create: _statusResult$schema,
				description: "the aria2-reported state for that GID.",
				jsonSchema: {
					"type": "object",
					"properties": { "state": { "type": "string" } },
					"required": ["state"],
					"additionalProperties": true
				}
			},
			sourceLocation: {
				"file": "src/remote.ts",
				"line": 230,
				"column": 3
			}
		},
		"download/submissions": {
			service: "download",
			description: "Read accepted submissions after store hydration.",
			invocation: { kind: "direct" },
			parameters: [],
			result: {
				mode: "strict",
				typeSymbol: "@deepseek-ai/dsh-experimental-downloader#download/submissions:result",
				create: _submissions$schema,
				description: "Records keyed by candidate dedupe key.",
				jsonSchema: {
					"type": "array",
					"items": {
						"type": "object",
						"properties": {
							"key": { "type": "string" },
							"gid": { "type": "string" },
							"endpoint": { "type": "string" }
						},
						"required": ["key", "gid"],
						"additionalProperties": true
					}
				}
			},
			sourceLocation: {
				"file": "src/remote.ts",
				"line": 210,
				"column": 9
			}
		},
		"download/testConnection": {
			service: "download",
			description: "Probe a staged endpoint with the current Host credential without saving or submitting.",
			invocation: { kind: "direct" },
			parameters: [{
				name: "endpoint",
				source: "json",
				codec: {
					mode: "strict",
					typeSymbol: "@deepseek-ai/dsh-experimental-downloader#download/testConnection:endpoint",
					create: _string$schema,
					jsonSchema: { "type": "string" }
				},
				strictCodec: {
					mode: "strict",
					typeSymbol: "@deepseek-ai/dsh-experimental-downloader#download/testConnection:endpoint",
					create: _string$schema,
					jsonSchema: { "type": "string" }
				}
			}],
			result: {
				mode: "strict",
				typeSymbol: "@deepseek-ai/dsh-experimental-downloader/types#TestConnectionResult",
				create: _testConnectionResult$schema,
				jsonSchema: { "oneOf": [{
					"type": "object",
					"properties": {
						"ok": {
							"type": "boolean",
							"const": true
						},
						"version": { "type": "string" }
					},
					"required": ["ok", "version"],
					"additionalProperties": true
				}, {
					"type": "object",
					"properties": {
						"ok": {
							"type": "boolean",
							"const": false
						},
						"reason": {
							"type": "string",
							"enum": [
								"protocol",
								"timeout",
								"invalid",
								"auth",
								"unreachable"
							]
						}
					},
					"required": ["ok", "reason"],
					"additionalProperties": true
				}] }
			},
			sourceLocation: {
				"file": "src/remote.ts",
				"line": 118,
				"column": 9
			}
		},
		"download/toggleFavorite": {
			service: "download",
			description: "Toggle a saved keyword without searching or downloading.",
			invocation: { kind: "direct" },
			parameters: [{
				name: "keyword",
				description: "Exact keyword, with surrounding whitespace trimmed.",
				source: "json",
				codec: {
					mode: "strict",
					typeSymbol: "@deepseek-ai/dsh-experimental-downloader#download/toggleFavorite:keyword",
					create: _string$schema,
					jsonSchema: { "type": "string" }
				},
				strictCodec: {
					mode: "strict",
					typeSymbol: "@deepseek-ai/dsh-experimental-downloader#download/toggleFavorite:keyword",
					create: _string$schema,
					jsonSchema: { "type": "string" }
				}
			}],
			result: {
				mode: "strict",
				typeSymbol: "@deepseek-ai/dsh-experimental-downloader/types#Preferences",
				create: _preferences$schema,
				description: "Committed preferences; persistence failures reject.",
				jsonSchema: {
					"type": "object",
					"properties": {
						"history": {
							"type": "array",
							"items": { "type": "string" }
						},
						"favorites": {
							"type": "array",
							"items": { "type": "string" }
						}
					},
					"required": ["history", "favorites"],
					"additionalProperties": true
				}
			},
			sourceLocation: {
				"file": "src/remote.ts",
				"line": 153,
				"column": 3
			}
		}
	}
}, external_exports);
const TYPERT = {
	package: "@deepseek-ai/dsh-experimental-downloader",
	face: "host",
	schemas: [],
	get invocations() {
		return $remote.descriptors;
	},
	model: {
		services: [],
		events: [],
		objects: []
	}
};
//#endregion
export { TYPERT };
