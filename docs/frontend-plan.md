# ProofFlow frontend elevation plan

## Recon

ProofFlow is a monorepo-shaped project with an independent npm frontend workspace under `frontend/`. The frontend uses Next.js 16.2 App Router, React 19.2, Tailwind CSS 4.3, TypeScript 5.9, wagmi 3.7, and viem 2.55.

Routes:

- `/`: marketing landing
- `/dashboard`: wallet agreement overview
- `/create`: agreement creation
- `/agreements/[agreementId]`: live agreement details and actions

The contract wiring is already working and stays protected. Reads and writes live in `frontend/hooks`, configuration in `frontend/lib/contract.ts`, and the transaction lifecycle in `useTransactionLifecycle`. The agreement-details route needs the largest visual change because its flat single-column cards underuse wide screens and weaken the status narrative.

## Token plan

Tailwind v4 will map CSS variables through `@theme`. Route-level `data-surface` values provide two registers:

- `landing`: dark editorial teal atmosphere
- `app`: warm greige product surface

Global tokens include surfaces, text hierarchy, borders, radii, shadows, semantic status colors, duration, and easing. Syne is display, Space Grotesk is interface/body, and Space Mono is onchain data and eyebrows.

## Component inventory

Build or restyle:

- `Wordmark`, product header, landing header, network indicator
- `StatusIcon`, `StatusBadge`, `StatusHeadline`
- `EscrowStateBar` in animated marketing and static product modes
- `Button` with busy spinner, shrink interaction, and destructive confirmation support
- `Card`, `Field`, `CopyButton`, `DataValue`, `Skeleton`
- Agreement card, action panel, fact rail, delivery/revision panels, and vertical timeline
- Dashboard page header, grouped sections, stronger empty/loading/error states
- Create page editorial intro and refined form
- Transaction status and explorer links

## Screen pass order

1. Shared tokens, fonts, primitives, wordmark, status mapping
2. Agreement details: status hero, state bar, two-column content/rail, action emphasis, differentiated delivery/revision panels, timeline
3. Dashboard: page hierarchy, agreement groups/cards, empty/loading/error and withdrawable states
4. Create: page hierarchy and form presentation
5. Landing: dark editorial sections, three-step flow, onchain rationale, Monad indicator, disclaimer, animated state signature

## Motion plan

- 180ms shrink/focus micro-feedback
- 220-300ms transform/opacity entrances and state changes
- Spinner inside disabled transaction buttons
- Transaction success/revert state transitions
- Static settled product state on refresh
- Timeline transform/opacity stagger
- Skeletons for blank loading states
- Global reduced-motion collapse

No product parallax, bounce, glow animation, or ambient loops.

## Threads plan

Use the official React Bits Threads source in the landing hero only. React Bits is licensed MIT plus Commons Clause and permits personal/commercial use. Load the WebGL component lazily, mount only when the hero intersects the viewport, hide below the desktop breakpoint, and replace it with a static teal radial gradient for reduced motion or unsupported environments. Tint it to the landing accent at low opacity so the escrow state bar remains the signature.

## Responsive and accessibility plan

- 320px minimum without horizontal page scroll
- Product agreement layout becomes main column plus right fact/action rail on wide screens and collapses below
- Long titles, references, addresses, and hashes wrap or truncate with copy/title affordances
- Semantic headings, lists, definitions, status regions, dialogs, and live regions
- Visible accent focus rings
- Icon plus label plus color for every status
- AA contrast checked against both route surfaces
- Reduced motion respected by CSS and Threads mounting logic

## Self-review checklist

- [x] Both route surfaces use the shared token system and wordmark
- [x] Agreement status hero and state bar dominate the details page
- [x] All six enum values render the correct phrase/icon/hue
- [x] Every write still simulates, waits for receipt, verifies success, and refreshes reads
- [x] Buttons stay disabled while busy
- [x] No operational data is fabricated
- [x] Landing Threads is desktop-only, reduced-motion-safe, lazy, and hero-only
- [x] Loading, disconnected, wrong-network, empty, error, and degraded-history states are designed
- [x] Lint, type-check, 18 test files / 110 tests, and production build pass
- [ ] Human visual review remains required for final desktop/mobile fidelity and live wallet flows

## Implementation review

The elevation pass is implemented across `/`, `/dashboard`, `/create`, and
`/agreements/[agreementId]`. The contract hooks, deployment manifest, ABI,
enum order, argument encoding, and receipt-success logic were not changed.

The specified status colors all clear the 3:1 non-text graphical contrast
floor. Small badge phrases use `--text-1` while the icon, border, and soft
surface carry the semantic hue, keeping status meaning legible at WCAG AA.
Body text contrast is 7.74:1 on the landing canvas and 5.59:1 on the product
canvas.

React Bits Threads is installed from the official TypeScript/Tailwind registry
source with `ogl@1.0.11`; its source and license are recorded in
`frontend/THIRD_PARTY_NOTICES.md`. The visual guard wrapper is ProofFlow code.

This workspace does not contain Git metadata, so the requested logical commits
could not be created. No protected backend or `shared/` files were edited.
