# @sap/config

Shared tooling configuration presets across the monorepo.

- Root TypeScript baseline: [tsconfig.base.json](../../tsconfig.base.json)
- Root ESLint flat config: [eslint.config.mjs](../../eslint.config.mjs)
- Root Prettier config: [.prettierrc](../../.prettierrc)

Teams should extend shared presets rather than duplicating conflicting rules per package.
