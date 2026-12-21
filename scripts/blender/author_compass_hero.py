"""Author the first production-grade CHRONOFORGE hero instrument in Blender.

This creates original, editable compass geometry (not a test fixture), with stable
component/pivot IDs matching assets/manifest.json. Run with:
  blender -b --factory-startup --python scripts/blender/author_compass_hero.py
The resulting scene is consumed by export_chronoforge_asset.py.
"""
import math
import os
import bpy
from mathutils import Vector

ASSET_ID = "compass"
COLLECTION_NAME = "CF_ASSET__compass"

def material(name, color, metallic, roughness):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*color, 1.0)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    return mat

BRASS = material("CF | Aged champagne brass", (0.48, 0.29, 0.105), 0.82, 0.28)
GOLD = material("CF | Polished bezel brass", (0.72, 0.49, 0.19), 0.9, 0.19)
STEEL = material("CF | Blued steel", (0.035, 0.075, 0.12), 0.88, 0.22)
IVORY = material("CF | Enamel dial", (0.83, 0.77, 0.61), 0.08, 0.34)
DARK = material("CF | Recessed detail", (0.045, 0.035, 0.024), 0.35, 0.42)
RUBY = material("CF | Pivot jewel", (0.35, 0.025, 0.035), 0.55, 0.2)

def link_mesh_object(name, mesh, mat, parent, location=(0, 0, 0)):
    obj = bpy.data.objects.new(name, mesh)
    obj.location = location
    if mat:
        obj.data.materials.append(mat)
    COLLECTION.objects.link(obj)
    obj.parent = parent
    return obj

def primitive(kind, name, location, scale, mat, rotation=(0, 0, 0), vertices=64):
    if kind == "cylinder":
        bpy.ops.mesh.primitive_cylinder_add(vertices=vertices, radius=1, depth=1, location=location, rotation=rotation)
    elif kind == "torus":
        bpy.ops.mesh.primitive_torus_add(major_segments=vertices, minor_segments=12, location=location, rotation=rotation, major_radius=1, minor_radius=0.035)
    elif kind == "uv":
        bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=12, location=location)
    elif kind == "cube":
        bpy.ops.mesh.primitive_cube_add(size=1, location=location, rotation=rotation)
    else:
        raise ValueError(kind)
    obj = bpy.context.object
    for owner in list(obj.users_collection):
        owner.objects.unlink(obj)
    COLLECTION.objects.link(obj)
    obj.name = name
    obj.scale = scale
    obj.data.materials.append(mat)
    # Bake each primitive's full transform before joining. Resetting an un-applied
    # scale on the active object would otherwise turn the dial into a thick slab
    # and bury the moving parts beneath it.
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    obj.select_set(False)
    return obj

def gear_mesh(name, radius, teeth, thickness, mat):
    count = teeth * 4
    verts = []
    for z in (-thickness / 2, thickness / 2):
        for i in range(count):
            phase = i % 4
            r = radius * (1.0 if phase in (1, 2) else 0.86)
            a = (2 * math.pi * i / count)
            verts.append((math.cos(a) * r, math.sin(a) * r, z))
    faces = [tuple(range(count - 1, -1, -1)), tuple(range(count, count * 2))]
    for i in range(count):
        j = (i + 1) % count
        faces.append((i, j, j + count, i + count))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    mesh.materials.append(mat)
    mesh.update()
    return mesh

def needle_mesh(name, length, width, thickness, mat):
    points = [(0, length / 2), (width / 2, 0.04), (width / 3, -length / 2), (0, -length * 0.34), (-width / 3, -length / 2), (-width / 2, 0.04)]
    verts = [(x, y, z) for z in (-thickness / 2, thickness / 2) for x, y in points]
    n = len(points)
    faces = [tuple(range(n - 1, -1, -1)), tuple(range(n, n * 2))]
    faces += [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)]
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    mesh.materials.append(mat)
    mesh.update()
    return mesh

def component(component_id, parent, mesh_parts, location=(0, 0, 0)):
    """Join authored mesh parts into one stable, independently selectable component."""
    bpy.ops.object.select_all(action="DESELECT")
    for obj in mesh_parts:
        obj.select_set(True)
    active = mesh_parts[0]
    bpy.context.view_layer.objects.active = active
    if len(mesh_parts) > 1:
        bpy.ops.object.join()
    obj = active
    obj.name = f"CF_COMP__{component_id}"
    obj.data.name = f"CF_GEOMETRY__{component_id}"
    obj["cf_component_id"] = component_id
    obj.parent = parent
    obj.location = location
    obj.rotation_euler = (0, 0, 0)
    obj.scale = (1, 1, 1)
    for polygon in obj.data.polygons:
        polygon.use_smooth = True
    return obj

def pivot(pivot_id, parent, location):
    obj = bpy.data.objects.new(f"CF_PIVOT__{pivot_id}", None)
    obj.empty_display_type = "SPHERE"
    obj.empty_display_size = 0.07
    obj["cf_pivot_id"] = pivot_id
    obj.location = location
    obj.parent = parent
    COLLECTION.objects.link(obj)
    return obj

# Reset to a deterministic, self-contained scene.
bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
for collection in list(bpy.data.collections):
    if collection.name != "Collection":
        bpy.data.collections.remove(collection)
COLLECTION = bpy.data.collections.new(COLLECTION_NAME)
bpy.context.scene.collection.children.link(COLLECTION)
root = bpy.data.objects.new("CF_ROOT", None)
root.empty_display_type = "PLAIN_AXES"
root["cf_source"] = "original-authored"
root["cf_rights"] = "project-owned"
COLLECTION.objects.link(root)

# Case: turned brass body, stepped shoulder, polished bezel and recessed dark gasket.
parts = [
    primitive("cylinder", "case-body", (0, 0, -0.13), (1.16, 1.16, 0.25), BRASS, vertices=96),
    primitive("torus", "case-lower-lip", (0, 0, -0.02), (1.13, 1.13, 1), GOLD, vertices=96),
    primitive("torus", "case-bezel", (0, 0, 0.025), (1.12, 1.12, 1), GOLD, vertices=96),
    primitive("torus", "case-gasket", (0, 0, 0.055), (1.045, 1.045, 1), DARK, vertices=96),
    primitive("cylinder", "crown", (0, 1.18, -0.03), (0.12, 0.12, 0.16), BRASS, rotation=(math.pi / 2, 0, 0), vertices=32),
]
case = component("case", root, parts)

# Plate and enamel dial: concentric engraved rings, minute graduations and cardinal markers.
parts = [
    primitive("cylinder", "dial-enamel", (0, 0, 0.015), (1.025, 1.025, 0.055), IVORY, vertices=96),
    primitive("torus", "dial-inner-ring", (0, 0, 0.052), (0.82, 0.82, 1), BRASS, vertices=96),
    primitive("torus", "dial-index-ring", (0, 0, 0.053), (0.94, 0.94, 1), GOLD, vertices=96),
]
for i in range(60):
    a = 2 * math.pi * i / 60
    major = i % 5 == 0
    r = 0.885 if major else 0.905
    length = 0.095 if major else 0.038
    x, y = math.sin(a) * r, math.cos(a) * r
    parts.append(primitive("cube", f"dial-tick-{i:02d}", (x, y, 0.09), (0.018 if major else 0.009, length, 0.012), BRASS if major else DARK, rotation=(0, 0, -a)))
for i, a in enumerate((0, math.pi / 2, math.pi, 3 * math.pi / 2)):
    parts.append(primitive("cube", f"cardinal-marker-{i}", (math.sin(a) * 0.72, math.cos(a) * 0.72, 0.095), (0.055, 0.13, 0.025), STEEL, rotation=(0, 0, -a)))
plate = component("plate", case, parts)

# Two distinct gear trains with stable physical pivot frames.
p1 = pivot("pivot-01", plate, (-0.26, 0.02, 0.12))
p2 = pivot("pivot-02", plate, (0.26, 0.02, 0.12))
needle_pivot = pivot("needle-pivot", plate, (0, 0, 0.145))

g1_mesh = gear_mesh("gear-01-mesh", 0.30, 24, 0.075, BRASS)
g1 = link_mesh_object("CF_COMP__gear-01", g1_mesh, None, p1)
g1["cf_component_id"] = "gear-01"
g2_mesh = gear_mesh("gear-02-mesh", 0.22, 18, 0.065, STEEL)
g2 = link_mesh_object("CF_COMP__gear-02", g2_mesh, None, p2)
g2["cf_component_id"] = "gear-02"
g1["cf_pitch_radius"] = 0.30
g2["cf_pitch_radius"] = 0.22
for gear, radius, mat, pivot_location in ((g1, 0.095, GOLD, (-0.26, 0.02, 0.12)), (g2, 0.075, GOLD, (0.26, 0.02, 0.12))):
    hub_location = (pivot_location[0], pivot_location[1], pivot_location[2] + 0.045)
    hub = primitive("cylinder", "gear-hub", hub_location, (radius, radius, 0.04), mat, vertices=32)
    bpy.ops.object.select_all(action="DESELECT")
    gear.select_set(True); hub.select_set(True)
    bpy.context.view_layer.objects.active = gear
    bpy.ops.object.join()
    gear.name = "CF_COMP__gear-01" if gear is g1 else "CF_COMP__gear-02"

needle = link_mesh_object("CF_COMP__needle", needle_mesh("needle-mesh", 1.38, 0.12, 0.035, STEEL), None, needle_pivot)
needle["cf_component_id"] = "needle"
needle.rotation_euler[2] = math.radians(8)
# Contrasting counterweight and jewel are geometry islands within the needle component.
counter = primitive("uv", "needle-counterweight", (0, -0.48, 0.18), (0.095, 0.095, 0.045), GOLD)
bpy.ops.object.select_all(action="DESELECT")
needle.select_set(True); counter.select_set(True)
bpy.context.view_layer.objects.active = needle
bpy.ops.object.join()
needle.name = "CF_COMP__needle"

# Central ruby cap is a small separate jewel integrated into the needle's pivot.
jewel = primitive("uv", "needle-jewel", (0, 0, 0.19), (0.075, 0.075, 0.055), RUBY)
bpy.ops.object.select_all(action="DESELECT")
needle.select_set(True); jewel.select_set(True)
bpy.context.view_layer.objects.active = needle
bpy.ops.object.join()
needle.name = "CF_COMP__needle"

# Apply scale on authored meshes; stable component/pivot empties remain untouched.
for obj in list(COLLECTION.all_objects):
    if obj.type == "MESH":
        bpy.context.view_layer.objects.active = obj
        obj.select_set(True)
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
        obj.select_set(False)

bpy.context.scene.unit_settings.system = "METRIC"
available_engines = bpy.types.RenderSettings.bl_rna.properties["engine"].enum_items.keys()
bpy.context.scene.render.engine = "BLENDER_EEVEE_NEXT" if "BLENDER_EEVEE_NEXT" in available_engines else "BLENDER_EEVEE"
bpy.context.scene.render.resolution_x = 1200
bpy.context.scene.render.resolution_y = 1200
bpy.context.scene.render.resolution_percentage = 100
# Neutral studio preview for visual review; camera/lights are outside the exported asset collection.
camera_data = bpy.data.cameras.new("CF_Compass_Preview_Camera")
camera = bpy.data.objects.new("CF_Compass_Preview_Camera", camera_data)
bpy.context.scene.collection.objects.link(camera)
camera.location = (0, -0.08, 4.2)
camera.rotation_euler = (0, 0, 0)
camera_data.type = "ORTHO"
camera_data.ortho_scale = 3.0
bpy.context.scene.camera = camera
for name, location, power, size in (
    ("CF_Key", (2.8, -2.4, 4.0), 520, 3.0),
    ("CF_Fill", (-3.0, -0.5, 2.6), 260, 2.5),
    ("CF_Rim", (0.2, 3.0, 3.2), 380, 2.0),
):
    light_data = bpy.data.lights.new(name, "AREA")
    light_data.energy = power
    light_data.shape = "DISK"
    light_data.size = size
    light = bpy.data.objects.new(name, light_data)
    bpy.context.scene.collection.objects.link(light)
    light.location = location
    light.rotation_euler = (Vector((0, 0, 0)) - light.location).to_track_quat("-Z", "Y").to_euler()
bpy.context.scene.render.image_settings.file_format = "PNG"
bpy.context.scene.render.filepath = os.path.join(os.getcwd(), "compass-hero-preview.png")
# Structural and kinematic assertions run inside Blender before export.
expected_mesh_components = {"case", "plate", "gear-01", "gear-02", "needle"}
actual_mesh_components = {obj.get("cf_component_id") for obj in COLLECTION.all_objects if obj.type == "MESH"}
assert actual_mesh_components == expected_mesh_components, (actual_mesh_components, expected_mesh_components)
assert g1.parent is p1 and g2.parent is p2 and needle.parent is needle_pivot
assert p1.parent is plate and p2.parent is plate and needle_pivot.parent is plate
assert plate.parent is case and case.parent is root
pivot_spacing = (Vector(p1.location) - Vector(p2.location)).length
assert abs(pivot_spacing - (g1["cf_pitch_radius"] + g2["cf_pitch_radius"])) < 0.005, pivot_spacing
triangle_count = sum(len(poly.vertices) - 2 for obj in COLLECTION.all_objects if obj.type == "MESH" for poly in obj.data.polygons)
assert triangle_count > 500, triangle_count
assert len([mat for mat in bpy.data.materials if mat.name.startswith("CF |")]) >= 5
source_path = os.path.join(os.getcwd(), "compass-authored-source.blend")
bpy.ops.wm.save_as_mainfile(filepath=source_path)
bpy.ops.render.render(write_still=True)
print("Authored CHRONOFORGE compass hero scene with stable component and pivot IDs.")
