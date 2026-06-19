# CLAUDE.md

Guidance for Claude Code working in this repo.

## What this is

**Bidón** — single-screen React app tracking whose turn it is to refill the water jug (bidón) in the Sistemas área at Tair360. Round-robin queue + suplencia (swap/cover) + recent history. Spanish (es-PE) UI.

## Stack

- **React 19** + **TypeScript ~6.0** + **Vite 8** (`@vitejs/plugin-react`, rolldown).
- **React Compiler** enabled (`babel-plugin-react-compiler` via `reactCompilerPreset` in [vite.config.ts](vite.config.ts)). Lint enforces compiler rules (`eslint-plugin-react-hooks`).
- No router, no state lib, no CSS framework. All styling is **inline `style={{}}`** objects; animations via one `<style>` tag with `@keyframes`.

## Commands

| Cmd | Action |
|-----|--------|
| `npm run dev` | Vite dev server (HMR) |
| `npm run build` | `tsc -b` typecheck + `vite build` |
| `npm run lint` | ESLint |
| `npm run preview` | preview built output |

Typecheck a single config: `npx tsc -p tsconfig.app.json --noEmit`.

## Layout

- [src/main.tsx](src/main.tsx) — entry. Renders `BidonApp` in `<StrictMode>`. **This is the real app.**
- [src/Bidon.tsx](src/Bidon.tsx) — whole app. One component `BidonApp`, all logic + UI inline.
- [src/App.tsx](src/App.tsx) — **leftover Vite template, unused.** Not rendered. Safe to delete.
- `tsconfig.app.json` — app config. `tsconfig.node.json` — vite config only.

## Core model (Bidon.tsx)

```ts
type Person = { id: number; name: string; emoji: string; color: string };
type HistoryItem = { id: string; person; emoji; color; date; isSwap; coveredFor? };
```

- `queue` — `Person[]`, index 0 = whose turn (`cur`). Seeded from `INITIAL_QUEUE`.
- **complete** (`handleComplete`): rotate head to tail, prepend history entry (`isSwap:false`).
- **swap** (`handleSwap`): a later person covers `cur`; cover moves behind `cur`, history entry `isSwap:true` + `coveredFor`.
- History capped at 15 (`.slice(0,15)`).
- History `id` = `crypto.randomUUID()` (not `Date.now()` — React Compiler flags impure calls).

## Persistence — `window.storage`

State persists via a **non-standard, host-injected** API, NOT browser localStorage:

```ts
window.storage.get(key) => Promise<{ value: string } | null>
window.storage.set(key, value: string) => Promise<void>
```

Typed via `declare global { interface Window { storage } }` at top of [Bidon.tsx](src/Bidon.tsx). Keys: `bidon_queue`, `bidon_history`. JSON-stringified. The platform shell provides `window.storage` at runtime — it does not exist in a plain browser, so storage silently no-ops there (calls are `try/catch`-wrapped).

## Conventions

- Strict TS: no implicit `any`, type `useState` generics explicitly (empty/`null` initial values infer wrong — `never[]`/`null`).
- Per-person `color` drives accent (gradients, borders, badges) via hex + alpha suffix (`${color}22`).
- Keep UI inline-styled to match existing style — no CSS modules / Tailwind unless asked.
- es-PE strings, emoji-forward. Dates via `fmt()` (`toLocaleString("es-PE", ...)`).
