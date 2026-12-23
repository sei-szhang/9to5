# ui

Design-system components and theme tokens (`theme.css`). Area: **Shell**.

- **Public API** (`index.ts`): `Button`, `Section`, `Tabs`, `Field`, inputs (`TextInput`,
  `SecretInput`, `NumberInput`, `Switch`, `Segmented`), `StatusPill`, `Table`, `ProgressBar`,
  `KeyValue`, `ZoomImage` (every picture that carries information), `StatusArea`, `ModalHost`, and the `StatusStore` (toasts, tasks) and `ModalStore`.
- **Imports**: `core` types only. No Three.js, no domain logic.
- **Tests**: `npx vitest run --project unit src/ui` (stores, tab keyboard handling).
- **Gotchas**: use the CSS variables (`--space-*`, `--text-xs|sm|md|lg|xl`, `--color-*`,
  `--radius-*`) rather than raw values.
