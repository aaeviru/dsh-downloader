import { a as StatusResultSchema, c as SubmitResultSchema, d as external_exports, i as SettingsInfoSchema, l as TestConnectionResultSchema, n as PreferencesSchema, o as StringParamSchema, r as RefreshResultSchema, s as SubmissionsSchema, t as CandidateListSchema, u as createTypertRemoteInfo } from "./remote-aKI5oVO_.js";
//#region lib/typert.host.src.js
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
					create: () => StringParamSchema,
					jsonSchema: { "type": "string" }
				},
				strictCodec: {
					mode: "strict",
					typeSymbol: "@deepseek-ai/dsh-experimental-downloader#download/add:candidateId",
					create: () => StringParamSchema,
					jsonSchema: { "type": "string" }
				}
			}],
			result: {
				mode: "strict",
				typeSymbol: "@deepseek-ai/dsh-experimental-downloader/types#SubmitResult",
				create: () => SubmitResultSchema,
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
				create: () => PreferencesSchema,
				description: "Committed preferences; persistence failures reject.",
				jsonSchema: {
					"type": "object",
					"properties": {
						"history": {
							"readOnly": true,
							"type": "array",
							"items": { "type": "string" }
						},
						"favorites": {
							"readOnly": true,
							"type": "array",
							"items": { "type": "string" }
						}
					},
					"required": ["history", "favorites"],
					"additionalProperties": false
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
					create: () => StringParamSchema,
					jsonSchema: { "type": "string" }
				},
				strictCodec: {
					mode: "strict",
					typeSymbol: "@deepseek-ai/dsh-experimental-downloader#download/deleteSearch:keyword",
					create: () => StringParamSchema,
					jsonSchema: { "type": "string" }
				}
			}],
			result: {
				mode: "strict",
				typeSymbol: "@deepseek-ai/dsh-experimental-downloader/types#Preferences",
				create: () => PreferencesSchema,
				description: "Committed preferences; persistence failures reject.",
				jsonSchema: {
					"type": "object",
					"properties": {
						"history": {
							"readOnly": true,
							"type": "array",
							"items": { "type": "string" }
						},
						"favorites": {
							"readOnly": true,
							"type": "array",
							"items": { "type": "string" }
						}
					},
					"required": ["history", "favorites"],
					"additionalProperties": false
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
				create: () => CandidateListSchema,
				description: "the current candidate set.",
				jsonSchema: {
					"type": "array",
					"items": {
						"type": "object",
						"properties": {
							"id": {
								"readOnly": true,
								"type": "string"
							},
							"sourceId": {
								"readOnly": true,
								"type": "string"
							},
							"title": {
								"readOnly": true,
								"type": "string"
							},
							"publishedAt": {
								"readOnly": true,
								"anyOf": [{
									"type": "null",
									"const": null
								}, { "type": "string" }]
							},
							"infoHash": {
								"readOnly": true,
								"anyOf": [{
									"type": "null",
									"const": null
								}, { "type": "string" }]
							},
							"magnetUri": {
								"readOnly": true,
								"anyOf": [{
									"type": "null",
									"const": null
								}, { "type": "string" }]
							},
							"torrentUrl": {
								"readOnly": true,
								"anyOf": [{
									"type": "null",
									"const": null
								}, { "type": "string" }]
							},
							"sizeBytes": {
								"readOnly": true,
								"anyOf": [{
									"type": "null",
									"const": null
								}, { "type": "number" }]
							},
							"seeders": {
								"description": "Swarm seeders when the feed reports them.",
								"readOnly": true,
								"anyOf": [{
									"type": "null",
									"const": null
								}, { "type": "number" }]
							},
							"leechers": {
								"description": "Swarm leechers when the feed reports them.",
								"readOnly": true,
								"anyOf": [{
									"type": "null",
									"const": null
								}, { "type": "number" }]
							},
							"downloads": {
								"description": "Completed downloads when the feed reports them.",
								"readOnly": true,
								"anyOf": [{
									"type": "null",
									"const": null
								}, { "type": "number" }]
							},
							"sourceUrl": {
								"readOnly": true,
								"type": "string"
							},
							"submittable": {
								"readOnly": true,
								"type": "boolean"
							},
							"dedupeKey": {
								"readOnly": true,
								"type": "string"
							}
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
						"additionalProperties": false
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
				create: () => PreferencesSchema,
				description: "Committed preferences; persistence failures reject.",
				jsonSchema: {
					"type": "object",
					"properties": {
						"history": {
							"readOnly": true,
							"type": "array",
							"items": { "type": "string" }
						},
						"favorites": {
							"readOnly": true,
							"type": "array",
							"items": { "type": "string" }
						}
					},
					"required": ["history", "favorites"],
					"additionalProperties": false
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
					create: () => StringParamSchema,
					jsonSchema: { "type": "string" }
				},
				strictCodec: {
					mode: "strict",
					typeSymbol: "@deepseek-ai/dsh-experimental-downloader#download/recordSearch:keyword",
					create: () => StringParamSchema,
					jsonSchema: { "type": "string" }
				}
			}],
			result: {
				mode: "strict",
				typeSymbol: "@deepseek-ai/dsh-experimental-downloader/types#Preferences",
				create: () => PreferencesSchema,
				description: "Committed preferences; persistence failures reject.",
				jsonSchema: {
					"type": "object",
					"properties": {
						"history": {
							"readOnly": true,
							"type": "array",
							"items": { "type": "string" }
						},
						"favorites": {
							"readOnly": true,
							"type": "array",
							"items": { "type": "string" }
						}
					},
					"required": ["history", "favorites"],
					"additionalProperties": false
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
				create: () => RefreshResultSchema,
				description: "the candidates and discovery counts; source failure preserves the previous cache.",
				jsonSchema: {
					"type": "object",
					"properties": {
						"candidates": {
							"readOnly": true,
							"type": "array",
							"items": {
								"type": "object",
								"properties": {
									"id": {
										"readOnly": true,
										"type": "string"
									},
									"sourceId": {
										"readOnly": true,
										"type": "string"
									},
									"title": {
										"readOnly": true,
										"type": "string"
									},
									"publishedAt": {
										"readOnly": true,
										"anyOf": [{
											"type": "null",
											"const": null
										}, { "type": "string" }]
									},
									"infoHash": {
										"readOnly": true,
										"anyOf": [{
											"type": "null",
											"const": null
										}, { "type": "string" }]
									},
									"magnetUri": {
										"readOnly": true,
										"anyOf": [{
											"type": "null",
											"const": null
										}, { "type": "string" }]
									},
									"torrentUrl": {
										"readOnly": true,
										"anyOf": [{
											"type": "null",
											"const": null
										}, { "type": "string" }]
									},
									"sizeBytes": {
										"readOnly": true,
										"anyOf": [{
											"type": "null",
											"const": null
										}, { "type": "number" }]
									},
									"seeders": {
										"description": "Swarm seeders when the feed reports them.",
										"readOnly": true,
										"anyOf": [{
											"type": "null",
											"const": null
										}, { "type": "number" }]
									},
									"leechers": {
										"description": "Swarm leechers when the feed reports them.",
										"readOnly": true,
										"anyOf": [{
											"type": "null",
											"const": null
										}, { "type": "number" }]
									},
									"downloads": {
										"description": "Completed downloads when the feed reports them.",
										"readOnly": true,
										"anyOf": [{
											"type": "null",
											"const": null
										}, { "type": "number" }]
									},
									"sourceUrl": {
										"readOnly": true,
										"type": "string"
									},
									"submittable": {
										"readOnly": true,
										"type": "boolean"
									},
									"dedupeKey": {
										"readOnly": true,
										"type": "string"
									}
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
								"additionalProperties": false
							}
						},
						"discovered": {
							"readOnly": true,
							"type": "number"
						},
						"known": {
							"readOnly": true,
							"type": "number"
						},
						"unsubmittable": {
							"readOnly": true,
							"type": "number"
						}
					},
					"required": [
						"candidates",
						"discovered",
						"known",
						"unsubmittable"
					],
					"additionalProperties": false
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
					create: () => StringParamSchema,
					jsonSchema: { "type": "string" }
				},
				strictCodec: {
					mode: "strict",
					typeSymbol: "@deepseek-ai/dsh-experimental-downloader#download/resubmit:candidateId",
					create: () => StringParamSchema,
					jsonSchema: { "type": "string" }
				}
			}],
			result: {
				mode: "strict",
				typeSymbol: "@deepseek-ai/dsh-experimental-downloader/types#SubmitResult",
				create: () => SubmitResultSchema,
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
					create: () => StringParamSchema,
					jsonSchema: { "type": "string" }
				},
				strictCodec: {
					mode: "strict",
					typeSymbol: "@deepseek-ai/dsh-experimental-downloader#download/search:keyword",
					create: () => StringParamSchema,
					jsonSchema: { "type": "string" }
				}
			}],
			result: {
				mode: "strict",
				typeSymbol: "@deepseek-ai/dsh-experimental-downloader#download/search:result",
				create: () => CandidateListSchema,
				description: "the matching candidates after deduplication.",
				jsonSchema: {
					"type": "array",
					"items": {
						"type": "object",
						"properties": {
							"id": {
								"readOnly": true,
								"type": "string"
							},
							"sourceId": {
								"readOnly": true,
								"type": "string"
							},
							"title": {
								"readOnly": true,
								"type": "string"
							},
							"publishedAt": {
								"readOnly": true,
								"anyOf": [{
									"type": "null",
									"const": null
								}, { "type": "string" }]
							},
							"infoHash": {
								"readOnly": true,
								"anyOf": [{
									"type": "null",
									"const": null
								}, { "type": "string" }]
							},
							"magnetUri": {
								"readOnly": true,
								"anyOf": [{
									"type": "null",
									"const": null
								}, { "type": "string" }]
							},
							"torrentUrl": {
								"readOnly": true,
								"anyOf": [{
									"type": "null",
									"const": null
								}, { "type": "string" }]
							},
							"sizeBytes": {
								"readOnly": true,
								"anyOf": [{
									"type": "null",
									"const": null
								}, { "type": "number" }]
							},
							"seeders": {
								"description": "Swarm seeders when the feed reports them.",
								"readOnly": true,
								"anyOf": [{
									"type": "null",
									"const": null
								}, { "type": "number" }]
							},
							"leechers": {
								"description": "Swarm leechers when the feed reports them.",
								"readOnly": true,
								"anyOf": [{
									"type": "null",
									"const": null
								}, { "type": "number" }]
							},
							"downloads": {
								"description": "Completed downloads when the feed reports them.",
								"readOnly": true,
								"anyOf": [{
									"type": "null",
									"const": null
								}, { "type": "number" }]
							},
							"sourceUrl": {
								"readOnly": true,
								"type": "string"
							},
							"submittable": {
								"readOnly": true,
								"type": "boolean"
							},
							"dedupeKey": {
								"readOnly": true,
								"type": "string"
							}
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
						"additionalProperties": false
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
				create: () => SettingsInfoSchema,
				jsonSchema: {
					"type": "object",
					"properties": {
						"source": {
							"readOnly": true,
							"type": "object",
							"properties": {
								"kind": {
									"readOnly": true,
									"type": "string",
									"enum": [
										"unknown",
										"sukebei",
										"nyaa"
									]
								},
								"categories": {
									"readOnly": true,
									"type": "array",
									"items": {
										"type": "object",
										"properties": {
											"code": {
												"readOnly": true,
												"type": "string"
											},
											"label": {
												"readOnly": true,
												"type": "string"
											}
										},
										"required": ["code", "label"],
										"additionalProperties": false
									}
								}
							},
							"required": ["kind", "categories"],
							"additionalProperties": false
						},
						"effective": {
							"readOnly": true,
							"type": "object",
							"properties": {
								"endpoint": {
									"readOnly": true,
									"type": "string"
								},
								"qualityFilter": {
									"readOnly": true,
									"type": "string",
									"enum": [
										"0",
										"1",
										"2"
									]
								},
								"category": {
									"readOnly": true,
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
							"additionalProperties": false
						}
					},
					"required": ["source", "effective"],
					"additionalProperties": false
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
					create: () => StringParamSchema,
					jsonSchema: { "type": "string" }
				},
				strictCodec: {
					mode: "strict",
					typeSymbol: "@deepseek-ai/dsh-experimental-downloader#download/status:gid",
					create: () => StringParamSchema,
					jsonSchema: { "type": "string" }
				}
			}],
			result: {
				mode: "strict",
				typeSymbol: "@deepseek-ai/dsh-experimental-downloader#download/status:result",
				create: () => StatusResultSchema,
				description: "the aria2-reported state for that GID.",
				jsonSchema: {
					"type": "object",
					"properties": { "state": { "type": "string" } },
					"required": ["state"],
					"additionalProperties": false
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
				create: () => SubmissionsSchema,
				description: "Records keyed by candidate dedupe key.",
				jsonSchema: {
					"type": "array",
					"items": {
						"type": "object",
						"properties": {
							"key": {
								"readOnly": true,
								"type": "string"
							},
							"gid": {
								"readOnly": true,
								"type": "string"
							},
							"endpoint": {
								"readOnly": true,
								"type": "string"
							}
						},
						"required": ["key", "gid"],
						"additionalProperties": false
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
					create: () => StringParamSchema,
					jsonSchema: { "type": "string" }
				},
				strictCodec: {
					mode: "strict",
					typeSymbol: "@deepseek-ai/dsh-experimental-downloader#download/testConnection:endpoint",
					create: () => StringParamSchema,
					jsonSchema: { "type": "string" }
				}
			}],
			result: {
				mode: "strict",
				typeSymbol: "@deepseek-ai/dsh-experimental-downloader/types#TestConnectionResult",
				create: () => TestConnectionResultSchema,
				jsonSchema: { "anyOf": [{
					"type": "object",
					"properties": {
						"ok": {
							"readOnly": true,
							"type": "boolean",
							"const": true
						},
						"version": {
							"readOnly": true,
							"type": "string"
						}
					},
					"required": ["ok", "version"],
					"additionalProperties": false
				}, {
					"type": "object",
					"properties": {
						"ok": {
							"readOnly": true,
							"type": "boolean",
							"const": false
						},
						"reason": {
							"readOnly": true,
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
					"additionalProperties": false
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
					create: () => StringParamSchema,
					jsonSchema: { "type": "string" }
				},
				strictCodec: {
					mode: "strict",
					typeSymbol: "@deepseek-ai/dsh-experimental-downloader#download/toggleFavorite:keyword",
					create: () => StringParamSchema,
					jsonSchema: { "type": "string" }
				}
			}],
			result: {
				mode: "strict",
				typeSymbol: "@deepseek-ai/dsh-experimental-downloader/types#Preferences",
				create: () => PreferencesSchema,
				description: "Committed preferences; persistence failures reject.",
				jsonSchema: {
					"type": "object",
					"properties": {
						"history": {
							"readOnly": true,
							"type": "array",
							"items": { "type": "string" }
						},
						"favorites": {
							"readOnly": true,
							"type": "array",
							"items": { "type": "string" }
						}
					},
					"required": ["history", "favorites"],
					"additionalProperties": false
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
