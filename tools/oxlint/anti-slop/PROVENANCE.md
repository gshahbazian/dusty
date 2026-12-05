# anti-slop (vendored)

Vendored from https://github.com/dmmulroy/anti-slop at commit
`13909c9e07590f5a85d93c62712259fe14a883f7` (2026-10-13). Only `src/` was
copied, without its `*.test.ts` files. These files are ours to change now; record
local edits below so future upstream merges stay easy.

## Local changes

- Remove prose comments and replace the rule requiring assertion safety
  comments with Dusty's rule against prose comments. The checks for chained
  assertions, widening, and unsafe dictionary types still apply.
- `shared/type-alias-resolution.ts` uses Oxlint's visitor keys to identify
  ESTree child-node properties when traversing type aliases.
