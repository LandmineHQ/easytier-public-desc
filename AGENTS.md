# Repository Guidelines

## Project Structure & Module Organization

This repository is a Next.js App Router project using TypeScript, Tailwind CSS, and shadcn/ui.

- `src/app/` contains route entry points, layout metadata, global CSS, and the homepage.
- `src/components/` contains app-level React components, such as `rpc-endpoints-card.tsx`.
- `src/components/ui/` contains shadcn-generated primitives. Prefer extending these before adding new UI patterns.
- `src/lib/` contains shared utilities such as `cn()`.
- `src/lib/easytier-node-probe/` contains the Node-side EasyTier probe service config, API snapshot helpers, dispatcher, shared probe types and handshake codecs, websocket helpers, and grouped per-protocol probe implementations.
- `public/` stores static assets served from the site root.
- `.next/` and `node_modules/` are generated and should not be edited manually.

## Build, Test, and Development Commands

Use pnpm for all package operations.

```powershell
pnpm dev --hostname 127.0.0.1 --port 3000
pnpm lint
pnpm build
pnpm build:start
```

- `pnpm dev` starts the local development server.
- `pnpm lint` runs ESLint across the project.
- `pnpm build` verifies production compilation and TypeScript correctness.
- `pnpm build:start` builds the production app, then starts it with `next start`.

## Coding Style & Naming Conventions

Use TypeScript and React function components. Keep components small and colocate feature-specific UI in `src/components/`; reusable shadcn primitives belong in `src/components/ui/`.

Use 2-space indentation, double quotes in JSON, and the existing semicolon-light TypeScript style. Component files should use kebab-case, for example `rpc-endpoints-card.tsx`. Export React components in PascalCase and constants in camelCase.

Use GSAP with `@gsap/react` for interactive motion. Keep animation subtle, local to the component, and respect `prefers-reduced-motion`. Avoid full-screen Lottie, animated SVG filters, large blur filters, and perpetual background repaint loops for ambient effects; prefer lightweight static SVG or CSS layers. If Lottie is added for a small, intentional UI detail, commit local JSON assets under `src/assets/animations/` and render them from the repo instead of relying on external URLs.

When reading or editing files from PowerShell, specify UTF-8 explicitly, for example:

```powershell
Get-Content -Encoding UTF8 src/app/page.tsx
```

## Testing Guidelines

No dedicated test framework is configured yet. For now, treat `pnpm lint` and `pnpm build` as required checks before submitting changes.

If tests are added later, place them near the code they cover or under a clear `tests/` directory, and use descriptive names such as `rpc-endpoints-card.test.tsx`.

## Commit & Pull Request Guidelines

Use Conventional Commits for all commit messages. Format messages as `<type>: <summary>`, for example `fix: correct endpoint port display`, `refactor: simplify homepage layout`, or `docs: update contributor guide`. Use `refactor`, not `refact`, for non-behavior-changing code restructuring.

Pull requests should include a short description, testing results, and screenshots for visible UI changes. Link related issues when available, and call out any dependency, shadcn component, or configuration changes.

## Security & Configuration Tips

Do not commit secrets or environment-specific credentials. Keep public service details limited to information intentionally displayed by the app, such as RPC host, protocol, and port.

## Agent-Specific Instructions

Do not start the local development or production server automatically after changes. The user starts and manages the server manually; only run server commands when the user explicitly asks for it.

After making any repository modification, create a Git commit automatically. Keep commits focused and use Conventional Commit messages, for example `docs: update agent workflow`.

Before each commit, check whether `AGENTS.md` should be updated to reflect the change. Maintain this file when repository structure, commands, dependencies, coding workflow, testing expectations, or agent-specific rules change, and include that update in the relevant commit.
