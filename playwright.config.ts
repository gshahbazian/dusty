import { defineConfig, type PlaywrightTestConfig } from '@playwright/test'

import { DEV_WEB_PORT } from '~/infra/dev'

const use: PlaywrightTestConfig['use'] = {
  baseURL: process.env['DUSTY_URL'] ?? `http://localhost:${DEV_WEB_PORT}`,
}

const chromiumPath = process.env['DUSTY_CHROMIUM_PATH']

if (chromiumPath) {
  use.launchOptions = { executablePath: chromiumPath }
}

export default defineConfig({ testDir: './e2e', use })
