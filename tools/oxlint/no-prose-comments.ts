import { defineRule, eslintCompatPlugin } from '@oxlint/plugins'

const lintDirective =
  /^(?:oxlint|eslint)-(?:disable(?:-next-line|-line)?|enable)(?:\s+[\w@/-]+(?:\s*,\s*[\w@/-]+)*)?$/
const typeScriptDirective = /^@ts-(?:check|nocheck|ignore|expect-error)$/
const typeScriptReference = /^<reference(?:\s+[\w-]+="[^"\n]*")+\s*\/>$/
const buildDirective = /^(?:[@#]__(?:PURE|NO_SIDE_EFFECTS)__|@vite-ignore)$/
const licenseNotice =
  /^(?:!?\s*(?:\*\s*)?@license\b|SPDX-License-Identifier:\s*\S)/

const noProseComments = defineRule({
  meta: {
    type: 'suggestion',
    messages: {
      proseComment: 'Put implementation rationale in Markdown documentation.',
    },
  },
  createOnce(context) {
    return {
      Program() {
        for (const comment of context.sourceCode.getAllComments()) {
          if (comment.type === 'Shebang') continue

          const value = comment.value.trim()
          if (
            lintDirective.test(value) ||
            typeScriptDirective.test(value) ||
            typeScriptReference.test(value) ||
            buildDirective.test(value) ||
            licenseNotice.test(value)
          ) {
            continue
          }

          context.report({ node: comment, messageId: 'proseComment' })
        }
      },
    }
  },
})

export default eslintCompatPlugin({
  meta: { name: 'dusty' },
  rules: { 'no-prose-comments': noProseComments },
})
