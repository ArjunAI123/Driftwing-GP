# Madrid build decisions

Choices made while building, in plain language. Package agents write their own notes in
`DECISIONS-<package>.md`; the important ones are folded in here.

## Orchestration (7 December 2026)

- **Packages run as parallel agents, each in its own git worktree** (`../wt-<pkg>`, branch `work/madrid-<pkg>`),
  as the brief and the owner asked ("10 agents per city").
- **Wave 1 (two agents):** P1 (ground, routes, events: the M1 blocker) and the first half of P2 (the look core:
  materials, atlases, the Kit and district manager, stubs for every art module). P2's core needs none of P1's files,
  so it starts at once instead of waiting an hour.
- **Wave 2 (about eight agents) branches from the merged wave 1:** La Caldera (P2's second half); P3 split four ways
  (towers D1; civic D3–D4; Avenida D5; Cuesta and river D6–D7); P4 split three ways (fabric, furniture and props;
  trees and ponds; horizon, sky art and effects).
- **One headless browser at a time** across all agents (a shared lock file), and one `npm run build` at a time:
  the container has 4 CPUs, and the brief caps browsers at two.
- **The `sim/` prototypes are missing** from the docs folder; `critic/madridTerrain.ts` and `critic/madrid.ts` stand in.

## Usage cap (8 December 2026)

- The lead asked for at most 3 agents at a time (the owner's weekly usage is near its limit). Seven wave-2 agents were
  stopped mid-work, their files kept in their worktrees: towers, civic, Avenida, river, props, trees and ponds, sky and
  effects. Kept running: the look core, La Caldera and the building fabric. Each stopped one is resumed when a slot
  frees, in the milestone's order (core look first): towers, trees, props, sky, river, civic, Avenida.
