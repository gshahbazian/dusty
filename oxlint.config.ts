import cloudflare from '@cloudflare/oxlint-config'
import { defineConfig } from 'oxlint'

const IMPORT_PATTERNS = [
  {
    regex: String.raw`^\.{1,2}/`,
    message:
      'Use `#/…` (this package), a package name (`@dusty/db`), or `~/…` (repo root), not a relative path.',
  },
  {
    regex: String.raw`\.tsx?$`,
    message: 'Leave off the .ts / .tsx extension.',
  },
]

const PACKAGE_PATTERNS = [
  ...IMPORT_PATTERNS,
  {
    regex: '^~/(apps|packages)/',
    message:
      'Import another package by its name (`@dusty/db`, `@dusty/sync/contract`), not its files.',
  },
]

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
  jsPlugins: [
    '@tanstack/eslint-plugin-router',
    { name: 'dusty', specifier: './tools/oxlint/no-prose-comments.ts' },
    { name: 'effect', specifier: './tools/oxlint/effect/index.ts' },
  ],
  rules: {
    'dusty/no-prose-comments': 'error',
    'eslint/curly': ['error', 'multi-line'],
    'eslint/no-restricted-imports': ['error', { patterns: IMPORT_PATTERNS }],
    'unicorn/filename-case': ['error', { case: 'kebabCase' }],
    '@tanstack/router/create-route-property-order': 'error',
    '@tanstack/router/route-param-names': 'error',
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
      files: ['apps/**', 'packages/**'],
      rules: {
        'eslint/no-restricted-imports': [
          'error',
          { patterns: PACKAGE_PATTERNS },
        ],
      },
    },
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
