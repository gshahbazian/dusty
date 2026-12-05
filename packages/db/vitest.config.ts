import { defineProject } from 'vitest/config'

export default defineProject({
  resolve: { tsconfigPaths: true },
  test: { name: 'db', include: ['test/**/*.test.ts'] },
})
