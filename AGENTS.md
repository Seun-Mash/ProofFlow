# ProofFlow agent guide

## Ownership boundaries

Backend ownership covers Solidity, Hardhat, deployment, verification, generated contract artifacts, and backend documentation.

Frontend design ownership covers only `frontend/**`, `docs/frontend-*.md`, `docs/demo-runbook.md`, and this guide. It includes tokens, typography, component styling, layouts, motion, responsive behavior, visual accessibility, and frontend tests.

## Protected paths

Do not modify:

- `contracts/**`
- `test/**`
- `scripts/**`
- `hardhat.config.*`
- `shared/**`
- `docs/backend-*.md`
- `docs/contract-interface.md`

The frontend may import from `shared/**` read-only. Never change the ABI, deployed address, chain ID, enum order, transaction lifecycle, simulation-before-write behavior, or success-on-confirmed-receipt behavior for visual convenience.

## Repository structure

- Root: Hardhat 2 backend
- `frontend/`: independent Next.js 16 App Router npm workspace
- `frontend/app/`: routes and global styles
- `frontend/components/`: product, marketing, wallet, transaction, and UI primitives
- `frontend/hooks/`: contract reads and writes
- `frontend/lib/`: deployment config, formatting, statuses, validation, and timeline reconstruction
- `shared/`: read-only ABI and deployment manifest

## Commands

Backend commands run at the repository root:

- Install: `npm install`
- Compile: `npm run compile`
- Test: `npm test`
- Type-check: `npm run typecheck`

Frontend commands run inside `frontend/`:

- Install: `npm install`
- Develop: `npm run dev`
- Lint: `npm run lint`
- Type-check: `npm run typecheck`
- Test: `npm test`
- Build: `npm run build`

## Token wiring

The frontend uses Tailwind CSS v4. Define route-surface design tokens as CSS custom properties in `frontend/app/globals.css`, then expose them to Tailwind through `@theme` variables. Set `data-surface="landing"` on the marketing route and `data-surface="app"` on product routes. There is no user-facing theme toggle.

## Design and data rules

- Never hardcode operational agreement data, addresses, transaction hashes, statuses, or explorer links.
- Brand teal identifies ProofFlow. Green, amber, and red communicate status only.
- Status always uses icon, label, and color together.
- Buttons shrink on hover and remain disabled through transaction receipt resolution.
- Product motion communicates state only and respects reduced motion.
- Never place animated backgrounds on product routes.
- Do not expose secrets or copy root deployment credentials into frontend environment files.

## Completion checks

Run frontend lint, type-check, the full test suite, and production build. Review every route for loading, empty, disconnected, wrong-network, error, long-content, mobile, keyboard, focus, contrast, and reduced-motion behavior. Preserve all existing contract behavior.
