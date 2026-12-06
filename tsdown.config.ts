import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { defineConfig, type UserConfig } from 'tsdown'

const checkout = process.env.DSH_HARNESS_DIR
  ?? process.env.DSH_CHECKOUT
  ?? (fs.existsSync('/home/aaevi/projects/project/deepseek-harness')
    ? '/home/aaevi/projects/project/deepseek-harness'
    : '/home/aaevi/projects/deepseek-harness')
const { clientBundle } = await import(pathToFileURL(`${checkout}/packages/client/tsdown.client.ts`).href)

const remoteSrcEntry = path.resolve(import.meta.dirname, 'lib/typert.remote-client.src.js')

const baseConfig = clientBundle(import.meta.dirname, ['lib/types/index.js'], {
  lib: {
    deps: {
      alwaysBundle: (specifier: string) => !specifier.startsWith('node:') && specifier !== '@deepseek-ai/cordis',
    },
  },
  companions: [
    {
      name: '@deepseek-ai/dsh-experimental-downloader/typert',
      entry: {
        'typert.host': 'lib/typert.host.src.js',
        'typert.remote-client': 'lib/typert.remote-client.src.js',
      },
      outDir: 'lib',
      format: ['esm'],
      platform: 'node',
      target: 'es2024',
      fixedExtension: false,
      dts: false,
      clean: false,
      deps: {
        alwaysBundle: (specifier: string) => !specifier.startsWith('node:'),
      },
    },
  ],
})

export default defineConfig((inlineConfig) => {
  const configs: UserConfig[] = typeof baseConfig === 'function' ? baseConfig(inlineConfig) : baseConfig
  return configs.map((cfg) => {
    if (cfg.platform === 'browser') {
      return {
        ...cfg,
        alias: {
          ...cfg.alias,
          '@deepseek-ai/dsh-experimental-downloader/remote': remoteSrcEntry,
        },
      }
    }
    return cfg
  })
})
