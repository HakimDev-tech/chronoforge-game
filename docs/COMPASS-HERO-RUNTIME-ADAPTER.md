# Compass hero runtime adapter

## Purpose

The versioned compass GLB is now mounted into the live workshop. The adapter resolves the authored `CF_COMP__*` and `CF_PIVOT__*` nodes into the stable compass component contract. The renderer keeps ownership of gameplay frames and hit targets; the authored asset supplies visible geometry.

## Asset contract

- Production files: `assets/compass/compass.blend`, `assets/compass/compass.glb`, `assets/compass/compass.asset.json`.
- Every ID in `COMPASS_COMPONENT_IDS` appears exactly once.
- Component and pivot prefixes are not interchangeable.
- Gear and needle nodes remain children of their designated pivots.
- The authored root/case/plate hierarchy is preserved.
- Indexed world transforms must be finite.
- Multi-primitive components are represented as Groups containing Mesh descendants and remain valid.

## Runtime loading and GLB profile

`ChronoforgeScene` is itself loaded through a dynamic import after the HUD initializes; the compass runtime is a second deferred module. The runtime fetches the production GLB only when the compass instrument is active, validates its component contract, and owns the loaded asset and mounted clones. Pocket-watch and astrolabe commissions do not download the compass asset.

To preserve the established 180 KiB gzip / 150 KiB Brotli initial bundle ceiling, the runtime uses a constrained GLB 2.0 parser for the exact authored asset profile rather than pulling GLTFLoader's additional Three.js exports into the eagerly loaded vendor chunk. The parser currently supports:

- One embedded GLB binary buffer and one selected scene.
- Node hierarchy with matrix or TRS transforms.
- Triangle-list mesh primitives.
- POSITION, NORMAL, TEXCOORD_0 and TANGENT attributes.
- SCALAR/VEC2/VEC3/VEC4 accessors with standard numeric component types and optional byte stride.
- Unsigned or signed numeric index buffers.
- PBR base color, metallic, roughness, alpha mode and double-sided material settings.

External buffers, sparse accessors, required extensions, texture images, animation, skins and non-triangle primitive modes are rejected explicitly. The current compass manifest has no texture payload or required extensions. If the asset profile expands, extend the parser and tests before changing the authored asset.

**GLTFLoader remains the conformance reference in automated integration tests:** CI parses the actual production GLB through Three.js GLTFLoader and the runtime parser, then verifies the stable IDs and pivot transforms. This catches exporter or hierarchy changes that the constrained runtime parser cannot safely accept.

## Live scene mapping

- `case`: cloned into the runtime artifact root at scale 1.72; the existing case mesh remains as an invisible raycast target.
- `plate`: cloned into the runtime artifact root, scaled 1.72 and vertically aligned to the current dial frame; the existing dial mesh remains as an invisible raycast target.
- `needle`: cloned relative to the authored `needle-pivot` and attached to the persistent runtime `needleGroup` at scale 1.35.
- `pivot-01`, `pivot-02`, gear assemblies and transmission remain owned by the validated runtime `GearAssembly` system. Authored gear geometry is not substituted yet because its pivot positions do not match the runtime gear frames.

The current case/plate/needle scale and plate offset are explicit integration constants. Automated tests verify hierarchy, resource ownership and pivot-frame mapping. Manual review of the CI captures from run 51799504816 confirms acceptable desktop and mobile framing: the complete compass remains visible above the mobile diagnostic panel, and the brass-rimmed felt trays read clearly. The authored gear geometry is not mounted yet; gears remain on the validated procedural GearAssembly. No physical-device testing or GPU frame-time profiling is claimed.

## Bundle evidence

The latest CI bundle report separates the initial HTML entry graph from deferred application chunks and the shared Three.js vendor:

- Initial JS + CSS: 32.6 KiB gzip / 27.9 KiB Brotli (limits: 180 / 150 KiB).
- Deferred application chunks: 25.1 KiB gzip / 22.1 KiB Brotli (limits: 30 / 25 KiB).
- Three.js vendor: 128.3 KiB gzip / 105.4 KiB Brotli (gzip limit: 145 KiB).
- All emitted JS + CSS combined: 186.0 KiB gzip / 155.3 KiB Brotli.

The 180 / 150 KiB limits now apply to the initial graph. Deferred application and vendor chunks have independent limits; the combined total is reported transparently rather than mislabelled as initial payload.

## Failure and lifecycle behavior

- Canvas diagnostics expose `data-compass-hero-asset=loading|ready|fallback` and a matching accessible label.
- The procedural compass remains visible and interactive while the GLB loads or if loading/validation fails.
- Existing runtime component identities and raycast hit targets are not replaced.
- Authored clones own cloned geometry/materials; the runtime owns and disposes source GLB geometry/materials/textures.
- Mount, unmount and disposal are idempotent. Switching instruments removes authored clones and restores procedural hit-target materials.
- No GLTF Object3D is used as authoritative domain state.

## Current boundary

This is the first live authored-asset integration slice, not completion of P2. The authored case, plate and needle are mounted. Gear geometry/pivot transform reconciliation, fully component-specific inspection and repair presentation, the complete compass commission journey, persistence of active commissions, pocket-watch/astrolabe authored assets, and visual/device review remain open.
