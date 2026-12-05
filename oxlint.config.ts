import cloudflare from '@cloudflare/oxlint-config'
import { defineConfig } from 'oxlint'

export default defineConfig({
  extends: [cloudflare],
  env: cloudflare.env,
  ignorePatterns: [
    ...cloudflare.ignorePatterns,
    '.agents/**',
    '.claude/**',
    '.alchemy/**',
    'tools/oxlint/effect/**',
    '**/routeTree.gen.ts',
    '**/dist/**',
    'packages/db/migrations/**',
  ],
  jsPlugins: [{ name: 'effect', specifier: './tools/oxlint/effect/index.ts' }],
  rules: {
    'eslint/curly': ['error', 'multi-line'],
    'import/consistent-type-specifier-style': [
      'error',
      'prefer-top-level-if-only-type-imports',
    ],
    'import/no-namespace': [
      'error',
      {
        ignore: [
          'effect/*',
          'react',
          '@alchemy.run/cloudflare',
          'alchemy',
          'alchemy/*',
          '#/schema',
        ],
      },
    ],
    'typescript/array-type': 'off',
    'typescript/consistent-type-imports': [
      'error',
      { fixStyle: 'inline-type-imports' },
    ],
    'effect/no-manual-effect-error-tag': 'error',
    'effect/no-manual-tag-comparison': 'error',
    'effect/no-manual-tagged-construction': 'error',
    'effect/no-service-constructor-imports': 'error',
    'effect/prefer-effect-match': 'error',
  },
  overrides: [
    {
      files: ['apps/web/src/routes/__root.tsx', 'apps/sync/src/http.ts'],
      rules: {
        'unicorn/text-encoding-identifier-case': ['error', { withDash: true }],
      },
    },
    {
      files: ['**/*.{test,spec}.ts'],
      rules: { 'unicorn/consistent-function-scoping': 'off' },
    },
    {
      files: ['apps/web/src/server/**'],
      rules: { 'eslint/no-console': 'off' },
    },
    {
      files: [
        'apps/sync/src/http.ts',
        'apps/sync/src/sync-feed.ts',
        'apps/web/src/components/subscriptions/{add-feed-form,subscription-row}.tsx',
        'apps/web/src/server/auth/access.ts',
      ],
      rules: { '@nkzw/no-instanceof': 'off' },
    },
    {
      files: [
        'apps/web/src/server/middleware.ts',
        'apps/web/src/routes/feeds.$feedId.tsx',
      ],
      rules: { 'typescript/only-throw-error': 'off' },
    },
    {
      files: ['apps/web/src/components/ui/toggle-group.tsx'],
      rules: { 'typescript/no-unsafe-type-assertion': 'off' },
    },
    {
      files: ['apps/web/src/components/unread/article-html.ts'],
      rules: { 'unicorn/prefer-dom-node-append': 'off' },
    },
  ],
})
