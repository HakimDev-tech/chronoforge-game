# CHRONOFORGE — Architecture and Production Contracts

**Status:** P1 foundation, incremental migration  
**Baseline:** `main` at the start of P1; legacy gameplay remains authoritative until each adapter is covered by regression tests.

## 1. Runtime boundaries

- **Domain contracts and pure mechanics** (`src/domain`): instrument identity, stable component IDs, hierarchy, pivots, mechanical constraints, allowed operations, test protocols and renderer-independent gear-train kinematics. No Three.js imports.
- **Game orchestration** (`src/game`): scenario selection, player progression, repair sessions and adapters from legacy data into domain contracts.
- **Rendering** (`src/render`): Three.js scene objects, materials, geometry, camera, lighting, gear assemblies, gear-train animation adapter and resource lifecycle.
- **Core runtime** (`src/core`): input sessions, frame timing, audio Foley, persistence and other cross-cutting runtime primitives.
- **Application shell** (`src/main.ts`): UI, localization, progression orchestration and wiring. It must not become the home of mechanical simulation rules.

The existing `ChronoforgeScene` and `main.ts` are legacy integration points. They are not to be rewritten wholesale. Move one bounded responsibility at a time, preserving public behavior and regression coverage.

## 2. Instrument contract v1

The canonical TypeScript contract lives in `src/domain/instruments/InstrumentContracts.ts`.

Every instrument definition must provide:
- stable instrument and component IDs;
- one root and an acyclic component hierarchy;
- explicit pivot references and typed mechanical constraints;
- operations with explicit target component IDs and optional tool requirements;
- test protocols with metric, unit, acceptance target/tolerance, sample rate and duration.

The contract validator rejects duplicate IDs, broken references, hierarchy cycles, invalid axes, invalid gear ratios, empty operation targets and invalid test protocols.

`src/game/instruments/InstrumentDefinitions.ts` adapts the existing compass, pocket-watch and astrolabe blueprints. This is a **transitional adapter**, not a second source of truth for the 3D geometry. The legacy blueprints and scene remain authoritative for current gameplay until the next migration slices connect each contract to actual scene component IDs.

## 3. Separation of simulation and rendering

- Deterministic mechanical state and measurements remain in `src/game/diagnostics`; gear-train speed propagation is isolated in `src/domain/mechanics/GearTrainKinematics.ts`. Both are imported by tests without a renderer.
- `src/render/mechanics/GearAssembly.ts` owns the Three.js gear/pivot frame; `GearTrainAnimator.ts` applies speeds calculated by the pure domain function. Rendering may consume a domain state/profile, but must not invent or silently override test readings.
- Any new simulation rule belongs in a renderer-independent module under `src/domain` or a pure `src/game` domain module.
- Three.js meshes are projections of state; they are not the source of truth for diagnosis, certification or gear-train speed ratios.

## 4. Stable scene identity and lifecycle

- Scene object names are diagnostic labels, not persistence IDs.
- Persistent component identity uses the contract's stable IDs.
- Pivot IDs are explicit and separate from world coordinates.
- Replacing a component must preserve its parent assembly frame, local transform and pivot attachment.
- Every disposable geometry, material and texture must have one clear owner; shared resources must not be disposed by individual child objects.
- Event listeners, animation frames and pointer captures must be released by the owning scene.

## 5. Blender → glTF/GLB pipeline

Hero asset collection naming: `CF_ASSET__<asset-id>`.

- Root: empty `CF_ROOT`, with `cf_source` and `cf_rights` custom properties.
- Mesh components: `CF_COMP__<component-id>`, with a unique `cf_component_id`.
- Mechanical pivots: empty `CF_PIVOT__<pivot-id>`, with a unique `cf_pivot_id`.
- Apply object scale/rotation in Blender before export; preserve meaningful parent transforms and pivots.
- Use PBR metallic/roughness materials. Prefer a compact material set and packed textures.
- Export a selected collection to binary glTF (.glb), Y-up, without animation unless an instrument-specific animation is explicitly required.
- Generate a JSON sidecar with Blender version, provenance, component/pivot IDs, triangle/material/texture budgets and final file size.
- `CF_ROOT` must be the top-level parent; every mesh component and pivot must be a descendant of it.
- Object names must exactly encode their canonical kebab-case stable IDs (`CF_COMP__<id>` / `CF_PIVOT__<id>`); unregistered mesh objects are rejected.
- The sidecar must contain unique canonical component/pivot IDs, exact pivot parity with the manifest, matching provenance/rights, and the actual GLB byte size.

Default hero-asset budgets (desktop-first; validate before approval):
- GLB file: 24 MiB maximum.
- Triangles: 60,000 maximum per hero instrument.
- Materials: 8 maximum per hero instrument.
- Texture dimension: 2,048 px maximum.
- Referenced texture payload: 24 MiB maximum.

The current manifest entries are deliberately marked **planned**. No authored hero asset is claimed to exist until a GLB and matching metadata sidecar are committed and pass the validator. Rights must be recorded as project-owned for authored assets; external sources require a separately reviewed license/provenance entry before use.

## 6. Verification commands

- `npm test` — domain, simulation, persistence and mechanical regression tests.
- `npm run assets:validate` — manifest, provenance and exported asset budget validation.
- `npm run build` — strict TypeScript and production bundle.
- `npm run test:e2e` — browser interaction and responsive smoke tests.

## 7. Migration rule

A migration slice is complete only when the new contract is connected to real runtime behavior, tests cover both the new path and legacy behavior, and no validated mechanical behavior regresses. Merely defining interfaces does not mean the instrument scene has been fully modularized.
