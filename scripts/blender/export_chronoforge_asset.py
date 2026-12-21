"""Deterministic CHRONOFORGE collection-to-GLB export helper.

Run inside Blender:
  blender -b source.blend --python scripts/blender/export_chronoforge_asset.py -- \
    --asset-id compass --output assets/compass/compass.glb \
    --metadata assets/compass/compass.asset.json

Authoring contract:
- Collection: CF_ASSET__<asset-id>
- Root empty: CF_ROOT with cf_source and cf_rights custom properties
- Mesh objects: CF_COMP__<component-id> with unique cf_component_id
- Pivot empties: CF_PIVOT__<pivot-id> with unique cf_pivot_id
- Apply scale/rotation in Blender before export; preserve pivot empties and parent hierarchy.
"""
import argparse
import json
import os
import re
import sys

import bpy


def parse_args():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    parser = argparse.ArgumentParser()
    parser.add_argument("--asset-id", required=True)
    parser.add_argument("--output", required=True)
    parser.add_argument("--metadata", required=True)
    return parser.parse_args(argv)


def is_descendant_of_root(obj, root):
    current = obj.parent
    visited = set()
    while current is not None:
        if current == root:
            return True
        if current in visited:
            return False
        visited.add(current)
        current = current.parent
    return False


def require_stable_id(value, label):
    if not isinstance(value, str) or not re.fullmatch(r"[a-z][a-z0-9-]*", value):
        raise RuntimeError(f"{label} must be a canonical kebab-case stable ID")
    return value


def ensure_gltf_exporter():
    if hasattr(bpy.ops.export_scene, "gltf"):
        return
    try:
        bpy.ops.preferences.addon_enable(module="io_scene_gltf2")
    except Exception as error:
        raise RuntimeError("Blender's glTF 2.0 exporter add-on could not be enabled") from error
    if not hasattr(bpy.ops.export_scene, "gltf"):
        raise RuntimeError("Blender's glTF 2.0 export operator is unavailable")


def main():
    args = parse_args()
    asset_id = require_stable_id(args.asset_id, "asset-id")
    collection_name = f"CF_ASSET__{asset_id}"
    collection = bpy.data.collections.get(collection_name)
    if collection is None:
        raise RuntimeError(f"Missing collection {collection_name}")

    objects = list(collection.all_objects)
    root = bpy.data.objects.get("CF_ROOT")
    if root is None or root not in objects or root.type != 'EMPTY':
        raise RuntimeError("Collection must contain the CF_ROOT empty")

    if root.parent is not None:
        raise RuntimeError("CF_ROOT must be the top-level parent of the asset hierarchy")

    source = root.get("cf_source")
    rights = root.get("cf_rights")
    if source != "original-authored" or rights != "project-owned":
        raise RuntimeError("CF_ROOT provenance must be original-authored and project-owned")

    # The domain contract treats the root and pivot empties as components too.
    components = ['root']
    pivots = []
    for obj in objects:
        if obj.name.startswith("CF_COMP__"):
            component_id = require_stable_id(obj.get("cf_component_id"), obj.name)
            if obj.type != 'MESH' or obj.name != f"CF_COMP__{component_id}":
                raise RuntimeError(f"Component name/type must match its stable ID: {obj.name}")
            if not is_descendant_of_root(obj, root):
                raise RuntimeError(f"Component {obj.name} must be parented under CF_ROOT")
            components.append(component_id)
        if obj.name.startswith("CF_PIVOT__"):
            pivot_id = require_stable_id(obj.get("cf_pivot_id"), obj.name)
            if obj.type != 'EMPTY' or obj.name != f"CF_PIVOT__{pivot_id}":
                raise RuntimeError(f"Pivot name/type must match its stable ID: {obj.name}")
            if not is_descendant_of_root(obj, root):
                raise RuntimeError(f"Pivot {obj.name} must be parented under CF_ROOT")
            pivots.append(pivot_id)
            components.append(pivot_id)

    if not components or len(components) != len(set(components)):
        raise RuntimeError("At least one mesh component with unique cf_component_id values is required")
    if not pivots or len(pivots) != len(set(pivots)):
        raise RuntimeError("At least one pivot empty with unique cf_pivot_id values is required")

    unregistered_meshes = [obj.name for obj in objects if obj.type == 'MESH' and not obj.name.startswith("CF_COMP__")]
    if unregistered_meshes:
        raise RuntimeError(f"Every mesh must have a stable component ID: {', '.join(unregistered_meshes)}")

    mesh_objects = [obj for obj in objects if obj.type == 'MESH']
    triangle_count = 0
    material_names = set()
    texture_max_dimension = 0
    texture_bytes = 0
    for obj in mesh_objects:
        mesh = obj.data
        mesh.calc_loop_triangles()
        triangle_count += len(mesh.loop_triangles)
        material_names.update(material.name for material in obj.material_slots if material.material)
        for material_slot in obj.material_slots:
            material = material_slot.material
            if not material or not material.use_nodes:
                continue
            for node in material.node_tree.nodes:
                if node.type != 'TEX_IMAGE' or not node.image:
                    continue
                image = node.image
                texture_max_dimension = max(texture_max_dimension, int(max(image.size)))
                image_path = bpy.path.abspath(image.filepath) if image.filepath else ""
                if image.packed_file:
                    texture_bytes += len(image.packed_file.data)
                elif image_path and os.path.isfile(image_path):
                    texture_bytes += os.path.getsize(image_path)

    output = os.path.abspath(args.output)
    metadata_path = os.path.abspath(args.metadata)
    os.makedirs(os.path.dirname(output), exist_ok=True)
    os.makedirs(os.path.dirname(metadata_path), exist_ok=True)

    ensure_gltf_exporter()
    bpy.ops.object.select_all(action='DESELECT')
    for obj in objects:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = root
    bpy.ops.export_scene.gltf(
        filepath=output,
        export_format='GLB',
        use_selection=True,
        export_apply=False,
        export_animations=False,
        export_yup=True,
        export_materials='EXPORT',
    )

    metadata = {
        "assetId": asset_id,
        "blenderVersion": bpy.app.version_string,
        "source": source,
        "rights": rights,
        "componentIds": sorted(components),
        "pivotIds": sorted(pivots),
        "triangleCount": triangle_count,
        "materialCount": len(material_names),
        "textureMaxDimension": texture_max_dimension,
        "textureBytes": texture_bytes,
        "fileBytes": os.path.getsize(output),
    }
    with open(metadata_path, 'w', encoding='utf-8') as handle:
        json.dump(metadata, handle, indent=2)
        handle.write('\n')
    print(f"Exported {asset_id}: {triangle_count} triangles, {len(material_names)} materials, {metadata['fileBytes']} bytes")


if __name__ == '__main__':
    main()
