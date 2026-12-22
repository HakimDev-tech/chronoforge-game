# Compass hero runtime adapter

## Purpose

The authored compass GLB is validated by the Blender export workflow. This adapter is the runtime boundary for the next integration slice: it resolves the GLB's explicit `CF_COMP__*` and `CF_PIVOT__*` node names into the existing stable compass component contract.

## Guarantees

- Every ID in `COMPASS_COMPONENT_IDS` must appear exactly once.
- Component and pivot prefixes are not interchangeable.
- Gear and needle meshes must remain children of their designated pivots.
- The authored root/case/plate hierarchy must remain intact.
- All indexed world transforms must be finite.
- GLTFLoader is loaded dynamically, so its code is excluded from the initial runtime chunk until the asset loader is called.

## Deliberate boundary

This adapter does not replace the live procedural meshes or mutate the existing `InstrumentComponentRegistry`. The current Blender artifact is still a workflow artifact, not a versioned public runtime asset. Keeping the live scene untouched avoids silently changing gear positions, pivot lifecycle, repair interactions, or the validated kinematic assembly.

The next integration step is to version the GLB and sidecar metadata in the repository, then mount only authored visual geometry onto the persistent runtime component frames after transform parity and visual review. The procedural scene remains the fallback until those checks pass.
