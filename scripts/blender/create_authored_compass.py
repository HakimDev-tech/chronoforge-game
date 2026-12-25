"""Author the first CHRONOFORGE hero asset: a mechanical field compass.

Run inside Blender 4.x:
  blender --background --factory-startup --python scripts/blender/create_authored_compass.py

The script creates a real, editable Blender scene with stable component IDs,
three independent pivots, joined component meshes and project-owned materials.
It is deliberately separate from the synthetic exporter fixture.
"""
import math
import os

import bpy


ASSET_ID = "compass"
COLLECTION_NAME = f"CF_ASSET__{ASSET_ID}"


def material(name, color, metallic, roughness):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*color, 1.0)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (*color, 1.0)
    shader.inputs["Metallic"].default_value = metallic
    shader.inputs["Roughness"].default_value = roughness
    return mat


def add_cylinder(parts, name, radius, depth, location, mat, vertices=64, bevel=0.0):
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=vertices, radius=radius, depth=depth, location=location
    )
    obj = bpy.context.object
    obj.name = name
    obj.data.materials.append(mat)
    if bevel > 0:
        modifier = obj.modifiers.new("Machined edge radius", "BEVEL")
        modifier.width = bevel
        modifier.segments = 3
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.modifier_apply(modifier=modifier.name)
    parts.append(obj)
    return obj


def add_torus(parts, name, major_radius, minor_radius, location, mat):
    bpy.ops.mesh.primitive_torus_add(
        major_segments=96, minor_segments=12,
        location=location, major_radius=major_radius, minor_radius=minor_radius
    )
    obj = bpy.context.object
    obj.name = name
    obj.data.materials.append(mat)
    parts.append(obj)
    return obj


def add_box(parts, name, dimensions, location, mat, bevel=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=location)
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = dimensions
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.data.materials.append(mat)
    if bevel > 0:
        modifier = obj.modifiers.new("Soft machined edges", "BEVEL")
        modifier.width = bevel
        modifier.segments = 3
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.modifier_apply(modifier=modifier.name)
    parts.append(obj)
    return obj


def add_text_marker(parts, label, size, location, mat):
    bpy.ops.object.text_add(location=location)
    obj = bpy.context.object
    obj.data.body = label
    obj.data.align_x = "CENTER"
    obj.data.align_y = "CENTER"
    obj.data.size = size
    obj.data.extrude = 0.0015
    bpy.ops.object.convert(target="MESH")
    obj = bpy.context.object
    obj.name = f"Cardinal {label}"
    obj.data.materials.append(mat)
    parts.append(obj)
    return obj


def add_gear(parts, name, teeth, outer_radius, inner_radius, thickness, mat):
    # Closed annular gear profile: tooth tips/roots on the outer contour,
    # a clean central bore, and proper side walls.
    steps = teeth * 4
    outer = []
    inner = []
    for index in range(steps):
        angle = (index / steps) * math.tau
        phase = index % 4
        radius = outer_radius if phase in (1, 2) else outer_radius * 0.86
        outer.append((math.cos(angle) * radius, math.sin(angle) * radius))
        inner.append((math.cos(angle) * inner_radius, math.sin(angle) * inner_radius))

    vertices = []
    half = thickness / 2
    for z in (-half, half):
        vertices.extend((x, y, z) for x, y in outer)
        vertices.extend((x, y, z) for x, y in inner)

    faces = []
    count = steps
    bottom_outer, bottom_inner = 0, count
    top_outer, top_inner = count * 2, count * 3
    for index in range(count):
        nxt = (index + 1) % count
        faces.append((bottom_outer + index, bottom_outer + nxt, bottom_inner + nxt, bottom_inner + index))
        faces.append((top_outer + index, top_inner + index, top_inner + nxt, top_outer + nxt))
        faces.append((bottom_outer + index, top_outer + index, top_outer + nxt, bottom_outer + nxt))
        faces.append((bottom_inner + index, bottom_inner + nxt, top_inner + nxt, top_inner + index))

    mesh = bpy.data.meshes.new(f"{name}_machined_profile")
    mesh.from_pydata(vertices, [], faces)
    mesh.materials.append(mat)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    parts.append(obj)
    return obj


def join_component(component_id, parts, parent, collection):
    if not parts:
        raise RuntimeError(f"Component {component_id} has no geometry")
    bpy.ops.object.select_all(action="DESELECT")
    for obj in parts:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    if len(parts) > 1:
        bpy.ops.object.join()
    obj = bpy.context.object
    obj.name = f"CF_COMP__{component_id}"
    obj["cf_component_id"] = component_id
    # Normalize every component origin to the asset origin before parenting.
    # This keeps the pivot's local coordinates independent from the first
    # primitive used to build/join a component.
    bpy.context.scene.cursor.location = (0, 0, 0)
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
    obj.parent = parent
    for current_collection in list(obj.users_collection):
        current_collection.objects.unlink(obj)
    collection.objects.link(obj)
    return obj


def create_pivot(pivot_id, location, parent, collection):
    pivot = bpy.data.objects.new(f"CF_PIVOT__{pivot_id}", None)
    pivot.empty_display_type = "CIRCLE"
    pivot.empty_display_size = 0.12
    pivot.location = location
    pivot["cf_pivot_id"] = pivot_id
    pivot.parent = parent
    collection.objects.link(pivot)
    return pivot


def main():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    for collection in list(bpy.data.collections):
        if collection.name != "Collection":
            bpy.data.collections.remove(collection)

    collection = bpy.data.collections.new(COLLECTION_NAME)
    bpy.context.scene.collection.children.link(collection)

    brass = material("CF | Aged champagne brass", (0.48, 0.29, 0.105), 0.82, 0.29)
    bright_brass = material("CF | Polished brass", (0.78, 0.57, 0.24), 0.88, 0.2)
    steel = material("CF | Blued instrument steel", (0.075, 0.12, 0.16), 0.9, 0.24)
    enamel = material("CF | Warm ivory enamel", (0.78, 0.72, 0.57), 0.08, 0.3)
    ruby = material("CF | Cardinal red enamel", (0.48, 0.035, 0.025), 0.42, 0.23)
    dark = material("CF | Recessed dark metal", (0.045, 0.052, 0.05), 0.72, 0.38)

    root = bpy.data.objects.new("CF_ROOT", None)
    root.empty_display_type = "PLAIN_AXES"
    root["cf_source"] = "original-authored"
    root["cf_rights"] = "project-owned"
    collection.objects.link(root)

    # Case: turned brass housing, stepped bezel, knurled edge and crown.
    case_parts = []
    add_cylinder(case_parts, "Case shell", 1.18, 0.34, (0, 0, 0.18), brass, bevel=0.045)
    add_cylinder(case_parts, "Case underside", 1.08, 0.07, (0, 0, -0.025), dark, bevel=0.018)
    add_torus(case_parts, "Outer polished bead", 1.16, 0.035, (0, 0, 0.36), bright_brass)
    add_torus(case_parts, "Bezel retaining ring", 1.075, 0.025, (0, 0, 0.385), brass)
    add_cylinder(case_parts, "Bezel lip", 1.055, 0.075, (0, 0, 0.385), bright_brass, bevel=0.018)
    for index in range(48):
        angle = math.tau * index / 48
        x, y = math.cos(angle) * 1.17, math.sin(angle) * 1.17
        add_box(case_parts, f"Knurl {index:02d}", (0.045, 0.075, 0.16),
                (x, y, 0.18), bright_brass, bevel=0.008)
    add_cylinder(case_parts, "Crown neck", 0.105, 0.18, (0, 1.18, 0.16), steel, vertices=32, bevel=0.018)
    add_cylinder(case_parts, "Crown cap", 0.145, 0.11, (0, 1.31, 0.16), brass, vertices=40, bevel=0.025)
    case = join_component("case", case_parts, root, collection)

    # Movement plate: recessed circular bed, machined rings and screw seats.
    plate_parts = []
    add_cylinder(plate_parts, "Movement plate", 0.91, 0.085, (0, 0, 0.405), dark, bevel=0.018)
    add_cylinder(plate_parts, "Enamel dial bed", 0.865, 0.025, (0, 0, 0.46), enamel, bevel=0.01)
    add_torus(plate_parts, "Inner chapter ring", 0.79, 0.012, (0, 0, 0.48), brass)
    # Fine minute track with stronger five-minute divisions.
    for index in range(60):
        angle = math.tau * index / 60
        major = index % 5 == 0
        radius = 0.735
        length = 0.052 if major else 0.026
        x, y = math.cos(angle) * radius, math.sin(angle) * radius
        tick = add_box(plate_parts, f"Dial graduation {index:02d}",
                       (length, 0.009 if major else 0.006, 0.012),
                       (x, y, 0.49), bright_brass if major else brass, bevel=0.002)
        tick.rotation_euler[2] = angle
    for label, location, mat in [
        ("N", (0, -0.615, 0.505), ruby),
        ("E", (-0.615, 0, 0.505), steel),
        ("S", (0, 0.615, 0.505), steel),
        ("W", (0.615, 0, 0.505), steel),
    ]:
        add_text_marker(plate_parts, label, 0.105, location, mat)
    for index in range(6):
        angle = math.tau * index / 6
        x, y = math.cos(angle) * 0.83, math.sin(angle) * 0.83
        add_cylinder(plate_parts, f"Retaining screw {index:02d}", 0.035, 0.018,
                     (x, y, 0.49), steel, vertices=24, bevel=0.004)
    plate = join_component("plate", plate_parts, case, collection)

    # Two visible gear trains, each mechanically centered on its own pivot.
    gear_positions = [(-0.25, -0.12, 0.535), (0.25, -0.12, 0.535)]
    gear_mats = [bright_brass, brass]
    gear_teeth = [14, 12]
    gear_radii = [0.325, 0.314]
    for index, (position, teeth, radius, mat) in enumerate(zip(gear_positions, gear_teeth, gear_radii, gear_mats), 1):
        pivot_id = f"pivot-0{index}"
        pivot = create_pivot(pivot_id, position, plate, collection)
        parts = []
        add_gear(parts, f"Gear {index} tooth ring", teeth, radius, radius * 0.28, 0.045, mat)
        add_cylinder(parts, f"Gear {index} hub", radius * 0.23, 0.07,
                     (0, 0, 0.0), steel, vertices=32, bevel=0.008)
        for spoke in range(6):
            angle = math.tau * spoke / 6
            spoke_center = (math.cos(angle) * radius * 0.43, math.sin(angle) * radius * 0.43, 0.0)
            add_box(parts, f"Gear {index} spoke {spoke}", (radius * 0.86, 0.035, 0.028),
                    spoke_center, mat, bevel=0.008).rotation_euler[2] = angle
        gear = join_component(f"gear-0{index}", parts, pivot, collection)
        gear.location = (0, 0, 0)

    # Central needle: red north point and polished counterweight, sharing one pivot.
    needle_pivot = create_pivot("needle-pivot", (0, 0, 0.535), plate, collection)
    needle_parts = []
    add_box(needle_parts, "North needle", (0.055, 0.56, 0.025), (0, -0.27, 0), ruby, bevel=0.018)
    add_box(needle_parts, "South counterweight", (0.055, 0.43, 0.025), (0, 0.215, 0), steel, bevel=0.018)
    add_cylinder(needle_parts, "Needle central collet", 0.075, 0.055, (0, 0, 0.025), bright_brass, vertices=40, bevel=0.008)
    add_cylinder(needle_parts, "Jewel cap", 0.035, 0.02, (0, 0, 0.06), ruby, vertices=32, bevel=0.004)
    needle = join_component("needle", needle_parts, needle_pivot, collection)
    needle.location = (0, 0, 0)

    # Parent transforms remain explicit and inspectable in the Outliner.
    bpy.context.scene.unit_settings.system = "METRIC"
    bpy.context.scene.render.resolution_x = 900
    bpy.context.scene.render.resolution_y = 900
    bpy.context.scene.render.resolution_percentage = 100
    bpy.context.scene.world.color = (0.08, 0.08, 0.08)

    # Save a native editable source file beside the export.
    output_dir = os.environ.get("CHRONOFORGE_ASSET_OUTPUT", "assets/compass")
    os.makedirs(output_dir, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(output_dir, "compass.blend"))
    print("Authored CHRONOFORGE compass scene: 9 stable components, 3 pivots")


if __name__ == "__main__":
    main()
