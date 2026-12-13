import fs from 'node:fs'
import { pathToFileURL } from 'node:url'

const harnessDir = process.env.DSH_HARNESS_DIR
  ?? process.env.DSH_CHECKOUT
  ?? (fs.existsSync('/home/aaevi/projects/project/deepseek-harness')
    ? '/home/aaevi/projects/project/deepseek-harness'
    : '/home/aaevi/projects/deepseek-harness')
const { standardDecoratorPlugin } = await import(pathToFileURL(`${harnessDir}/vitest.shared.ts`).href)

const execArgv = process.allowedNodeEnvironmentFlags.has('--webstorage')
  ? ['--no-webstorage']
  : []

export default {
  plugins: [standardDecoratorPlugin()],
  resolve: {
    alias: {
      '@deepseek-ai/dsh-client-ui-primitives/client': `${harnessDir}/packages/client/ui-primitives/src/client/index.ts`,
    },
  },
  oxc: {
    tsconfig: false,
    jsx: {
      runtime: 'automatic' as const,
    },
  },
  test: {
    include: ['tests/**/*.spec.{ts,tsx}'],
    execArgv,
    coverage: {
      provider: 'v8' as const,
      include: ['src/**'],
      exclude: ['src/client/**', 'src/types.ts'],
      thresholds: { perFile: true, statements: 100, branches: 100, functions: 100, lines: 100 },
    },
  },
}
