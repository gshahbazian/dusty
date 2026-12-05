---
name: checks
description: The checks every change to Dusty must pass before it is done or committed (format, lint, typecheck, tests). Use before finishing any code change.
---

# Checks before you finish

Run all of them; a change is not done until they pass.

```sh
pnpm format:write   # oxfmt (fix formatting)
pnpm lint:fix       # Cloudflare's Oxlint preset and Dusty's local rules
pnpm check          # format:check + lint + typecheck + unit tests
```

If you changed anything the browser touches, also run the end-to-end
tests against a running stack (see the `local-dev` skill):

```sh
pnpm test:e2e
```

## Notes

- `oxlint.config.ts` extends `@cloudflare/oxlint-config`, loads the five
  Effect rules from `tools/oxlint/effect/`, and enforces the prose-comment
  ban in `AGENTS.md` with `dusty/no-prose-comments`.
- The preset keeps Dusty's multi-line brace convention, both array type
  spellings and namespace imports for Effect, React, Alchemy and the
  Drizzle schema. Combine types and values from the same module with
  inline `type` specifiers. Use `import type` when importing only types.
  Test helpers can stay in the suites that use them.
- The web Worker logs diagnostics through console and throws a
  `Response` for auth failures. TanStack Router uses its own not-found
  value. The lint config accommodates these runtime contracts and
  preserves `instanceof` checks where Dusty narrows DOM, byte stream
  and error objects.
- The shadcn toggle group uses a style assertion for a CSS custom
  property. `article-html.ts` uses `appendChild` because the
  Worker and DOM declarations disagree on `Element.append`. The OPML
  browser test suppresses a tsrs diagnostic for `Buffer.from`, which
  passes the standalone TypeScript check.
- `oxlint --fix` and `oxfmt` can disagree on blank lines. Run
  `lint:fix` after `format:write`, then `pnpm check`.
- Commit titles are all lowercase.
