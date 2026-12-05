import { defineProject } from 'vitest/config'

export default defineProject({
  resolve: { tsconfigPaths: true },
  test: { name: 'sync', include: ['test/**/*.test.ts'] },
})
