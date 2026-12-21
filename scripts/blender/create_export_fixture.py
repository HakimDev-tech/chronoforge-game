"""Create a minimal, deterministic Blender scene for the GLB exporter smoke test.

This fixture is test-only. It is generated from the checked-in instrument manifest
and is never registered as a shipped/authored hero asset.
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
    parser.add_argument("--manifest", required=True)
    parser.add_argument("--asset-id", required=True)
    parser.add_argument("--output", required=True)
    return parser.parse_args(argv)


def create_cube_mesh(name):
    vertices = [
        (-0.5, -0.5, -0.5), (0.5, -0.5, -0.5),
        (0.5, 0.5, -0.5), (-0.5, 0.5, -0.5),
        (-0.5, -0.5, 0.5), (0.5, -0.5, 0.5),
        (0.5, 0.5, 0.5), (-0.5, 0.5, 0.5),
    ]
    faces = [
        (0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1),
        (1, 5, 6, 2), (2, 6, 7, 3), (4, 0, 3, 7),
    ]
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    return mesh


def main():
    args = parse_args()
    if not re.fullmatch(r"[a-z][a-z0-9-]*", args.asset_id):
        raise RuntimeError("asset-id must be a canonical kebab-case ID")

    with open(args.manifest, "r", encoding="utf-8") as handle:
        manifest = json.load(handle)
    asset = next((item for item in manifest["assets"] if item["assetId"] == args.asset_id), None)
    if asset is None:
        raise RuntimeError(f"Asset {args.asset_id} is missing from the manifest")

    component_ids = asset.get("expectedComponentIds", [])
    pivot_ids = asset.get("expectedPivotIds", [])
    if not component_ids or "root" not in component_ids:
        raise RuntimeError("Fixture contract must include the root component")
    if not pivot_ids or not set(pivot_ids).issubset(component_ids):
        raise RuntimeError("Every expected pivot must also be a component")

    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    for collection in list(bpy.data.collections):
        if collection.name != "Collection":
            bpy.data.collections.remove(collection)

    collection = bpy.data.collections.new(f"CF_ASSET__{args.asset_id}")
    bpy.context.scene.collection.children.link(collection)

    root = bpy.data.objects.new("CF_ROOT", None)
    root.empty_display_type = "PLAIN_AXES"
    root["cf_source"] = "original-authored"
    root["cf_rights"] = "project-owned"
    collection.objects.link(root)

    objects = {"root": root}
    material = bpy.data.materials.new("CF_Test_Brass")
    material.diffuse_color = (0.55, 0.32, 0.08, 1.0)

    parent_by_id = {"case": "root", "plate": "case"}
    for pivot_id in pivot_ids:
        if pivot_id.startswith("ring-pivot-"):
            child_id = pivot_id.replace("ring-pivot-", "ring-", 1)
        elif pivot_id.startswith("pivot-"):
            child_id = pivot_id.replace("pivot-", "gear-", 1)
        else:
            child_id = {
                "needle-pivot": "needle",
                "hand-pivot": "watch-hands",
                "balance-pivot": "balance-wheel",
            }.get(pivot_id)
        if child_id in component_ids:
            parent_by_id[child_id] = pivot_id

    def create_component(component_id):
        mesh = create_cube_mesh(f"CF_MESH__{component_id}")
        obj = bpy.data.objects.new(f"CF_COMP__{component_id}", mesh)
        obj["cf_component_id"] = component_id
        obj.data.materials.append(material)
        default_parent = "plate" if "plate" in objects else "root"
        parent_id = parent_by_id.get(component_id, default_parent)
        obj.parent = objects.get(parent_id, root)
        collection.objects.link(obj)
        objects[component_id] = obj

    for component_id in ("case", "plate"):
        if component_id in component_ids:
            create_component(component_id)

    for pivot_id in pivot_ids:
        pivot = bpy.data.objects.new(f"CF_PIVOT__{pivot_id}", None)
        pivot.empty_display_type = "CIRCLE"
        pivot["cf_pivot_id"] = pivot_id
        pivot.parent = objects.get("plate", root)
        collection.objects.link(pivot)
        objects[pivot_id] = pivot

    for component_id in component_ids:
        if component_id in {"root", "case", "plate"} or component_id in pivot_ids:
            continue
        create_component(component_id)

    output = os.path.abspath(args.output)
    os.makedirs(os.path.dirname(output), exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=output)
    print(f"Created Blender exporter fixture for {args.asset_id}: {len(component_ids)} components, {len(pivot_ids)} pivots")


if __name__ == "__main__":
    main()
