# P1 Milestone — Instrument contracts and hero-asset pipeline

## Objective

Introduce a renderer-independent contract for the three Release 1.0 instruments and make the Blender-to-GLB asset pipeline repeatable and auditable without replacing any validated gameplay system.

## Scope delivered

1. Typed contracts for instrument identity, component hierarchy, pivot attachment, mechanical constraints, operations and measurable test protocols.
2. Structural validation for stable IDs, root uniqueness, acyclic hierarchy, pivot references, constraint axes/ratios, operation targets and test protocol ranges.
3. Transitional adapters for compass, pocket watch and astrolabe. Instrument-specific mechanics remain distinct: compass needle axis, watch mainspring/balance regulator, astrolabe coaxial rings.
4. Hero-asset registry with explicit planned status, pivot expectations, authorship and rights status.
5. Blender batch export helper and GLB sidecar metadata format.
6. CI validation of the registry and any future exported assets.

## Acceptance

- The three instrument contracts validate without Three.js imports.
- Invalid hierarchy, duplicate IDs, missing pivots, invalid axes and invalid test tolerances are rejected.
- Asset manifest makes no false claim that hero GLBs already exist.
- Exported assets cannot be approved unless GLB, metadata, provenance, pivots and budgets validate.
- Existing mechanical, save and diagnostic assertions remain intact; the astrolabe E2E scenario retains its full assertion path with a targeted 45-second CI timeout.

## Explicit limitations

- These contracts are an adapter layer over existing blueprints, not yet the runtime source of truth for scene assembly.
- The Blender script is authored but has not been executed in Blender in this environment.
- Hero GLBs are not yet authored; all three manifest entries remain planned.
- The workshop's final visual quality is not certified by this milestone. A dedicated visual inspection and resource audit remain open.

## Next migration slice

Connect the compass contract's stable component IDs to the actual Three.js scene assembly and component lifecycle. Do not migrate the watch or astrolabe until compass integration and regression coverage pass.
