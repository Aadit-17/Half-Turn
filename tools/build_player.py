# Builds one footballer with MPFB in local Blender and exports a GLB.
# Usage: blender -b --factory-startup --python tools/build_player.py -- <spec.json> <out.glb>
import json
import sys

import addon_utils
import bpy

addon_utils.enable("bl_ext.user_default.mpfb", default_set=True, persistent=False)
from bl_ext.user_default.mpfb.services.humanservice import HumanService  # noqa: E402

spec_path, out_path = sys.argv[sys.argv.index("--") + 1 :][:2]
spec = json.load(open(spec_path))

bpy.ops.wm.read_factory_settings(use_empty=True)

# MPFB finds assets by file name, so give it names with extensions.
clo = lambda n: f"{n}.mhclo" if n else ""

human_info = {
    "name": spec["name"],
    "phenotype": spec["phenotype"],
    "rig": "game_engine",
    "skin_material_type": "MAKESKIN",
    "skin_mhmat": f"{spec['skin']}.mhmat",
    "eyes": "low-poly.mhclo",
    "eyes_material_type": "MAKESKIN",
    "eyebrows": clo(spec["eyebrows"]),
    "eyelashes": "eyelashes01.mhclo",
    "hair": clo(spec.get("hair", "")),
    # Modelled garments (MakeHuman clothes fitted to this body) for the shirt and shorts, when given.
    "clothes": [clo(c) for c in spec["clothes"] + list(spec.get("garments", {}).values())],
    "clothes_material_type": "MAKESKIN",
    "targets": [],
    "alternative_materials": {},
}
settings = HumanService.get_default_deserialization_settings()
settings["subdiv_levels"] = 0
basemesh = HumanService.deserialize_from_dict(human_info, settings)

# ---- Kit cut from the body (tools/kit.py) -------------------------------------------------------
import os  # noqa: E402

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit  # noqa: E402

kit.init(next(o for o in bpy.data.objects if o.type == "ARMATURE"))

if spec.get("garments"):
    # Named kit_* so the game colours them like the cut kit; only the socks are cut from the skin.
    for piece, asset in spec["garments"].items():
        obj = next(o for o in bpy.data.objects if o.type == "MESH" and asset.lower() in o.name.lower())
        obj.name = obj.data.name = f"kit_{piece}"
    kit.dress(basemesh, only=("socks",))
    # Skin under the garments pokes through whenever the shoulders bend, so it goes. The polo ships
    # no list of covered skin, so coverage is measured: does a ray out from the skin meet cloth?
    covered = kit.covered_by(basemesh, [bpy.data.objects[f"kit_{p}"] for p in spec["garments"]])
    kit.hide_covered_skin(basemesh, covered)
    print("HIDDEN_UNDER_GARMENTS", len(covered))
    # Garment weights come interpolated from the body: the shirt hem picks up thigh weight and the
    # shorts legs keep hip weight, which drags the hem and stretches the shorts in stride.
    if "shirt" in spec["garments"]:
        kit.smooth_hem_weights(bpy.data.objects["kit_shirt"], lambda co: co.z < kit.WAIST + 0.06, lambda co: True)
    if "shorts" in spec["garments"]:
        kit.legs_only(bpy.data.objects["kit_shorts"], kit.bones["thigh_l"][0].z - 0.06)
    # Likewise the shorts' waistband under the shirt, which otherwise shows through the hem in stride.
    if "shirt" in spec["garments"] and "shorts" in spec["garments"]:
        shorts = bpy.data.objects["kit_shorts"]
        shirt = bpy.data.objects["kit_shirt"]
        under = kit.covered_by(shorts, [shirt], reach=0.04)
        # Keep a deep overlap: only trim waistband well above the shirt's hem at that spot, or the
        # gap opens (the polo's front hem rides up) and shows skin when the hips move.
        hem = [(v.co.x, v.co.y, v.co.z) for v in shirt.data.vertices if v.co.z < kit.WAIST]
        def hem_z(co):
            near = [z for x, y, z in hem if (x - co.x) ** 2 + (y - co.y) ** 2 < 0.06**2]
            return min(near) if near else -1.0
        under = {i for i in under if shorts.data.vertices[i].co.z > hem_z(shorts.data.vertices[i].co) + 0.07}
        kit.hide_covered_skin(shorts, under, border=False)
elif spec.get("kit", True):
    kit.dress(basemesh)

# MakeHuman ships only three skin presets, so other tones are made by tinting a preset's texture:
# pores and shading stay, the tone changes.
if spec.get("skin_tint"):
    import numpy as np  # noqa: E402

    tint = np.array(spec["skin_tint"], dtype=np.float32)
    # Only the colour textures on the body's own material: hair and brows have "diffuse" names too.
    body_imgs = {
        n.image
        for m in basemesh.data.materials
        if m and m.use_nodes
        for n in m.node_tree.nodes
        if n.type == "TEX_IMAGE" and n.image and not any(k in n.image.name.lower() for k in ("normal", "nrm", "spec", "rough", "bump", "_ao", "sss"))
    }
    for img in body_imgs:
        if img.size[0]:
            px = np.empty(len(img.pixels), dtype=np.float32)
            img.pixels.foreach_get(px)
            px = px.reshape(-1, 4)
            # Take some of the preset's own hue out first, or a pinkish texture tints to orange.
            lum = px[:, :3] @ np.array([0.299, 0.587, 0.114], dtype=np.float32)
            px[:, :3] = (px[:, :3] * 0.6 + lum[:, None] * 0.4) * tint
            img.pixels.foreach_set(px.ravel())
            img.update()
            img.pack()
            print("TINTED", img.name, spec["skin_tint"])

# Hair colour is baked into each style's texture; recolour it to the player's own.
if spec.get("hair_tint"):
    import numpy as np  # noqa: E402

    tint = np.array(spec["hair_tint"], dtype=np.float32)
    hair = next((o for o in bpy.data.objects if o.type == "MESH" and spec.get("hair") and o.name.endswith(spec["hair"])), None)
    imgs = {n.image for m in (hair.data.materials if hair else []) if m and m.use_nodes for n in m.node_tree.nodes if n.type == "TEX_IMAGE" and n.image}
    for img in imgs:
        if "normal" in img.name.lower() or not img.size[0]:
            continue
        px = np.empty(len(img.pixels), dtype=np.float32)
        img.pixels.foreach_get(px)
        px = px.reshape(-1, 4)
        lum = px[:, :3] @ np.array([0.299, 0.587, 0.114], dtype=np.float32)
        # Keep the strands' light and dark, swap their colour for the chosen one.
        px[:, :3] = np.clip(lum[:, None] / max(float(lum.mean()), 1e-3), 0, 2.2) * tint
        img.pixels.foreach_set(px.ravel())
        img.update()
        img.pack()
        print("HAIR_TINTED", img.name, spec["hair_tint"])

# Smaller textures: players are seen from metres away, not centimetres.
for img in bpy.data.images:
    if img.size[0] > 0:
        cap = 1024 if "diffuse" in img.name.lower() or "skin" in img.name.lower() else 512
        if max(img.size) > cap:
            img.scale(cap, cap)
            img.pack()

# MPFB's node materials don't survive glTF export. Rebuild each as a plain Principled BSDF fed by the
# asset's own colour texture; hair, brows and lashes need the texture's alpha to cut out strands.
CUTOUT = ("hair", "eyebrow", "eyelash", "short0", "afro", "bob", "braid", "ponytail", "long0", "culturalibre", "cortu")


def colour_image(mat):
    imgs = [n.image for n in mat.node_tree.nodes if n.type == "TEX_IMAGE" and n.image] if mat.use_nodes else []
    for img in imgs:
        name = img.name.lower()
        if not any(k in name for k in ("normal", "nrm", "_ao", "bump", "rough", "spec", "displ", "sss")):
            return img
    return imgs[0] if imgs else None


def flatten(mat, owner):
    img = colour_image(mat)
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Roughness"].default_value = 0.75
    if owner.startswith("kit_"):
        bsdf.inputs["Base Color"].default_value = (1, 1, 1, 1)
        bsdf.inputs["Roughness"].default_value = 0.6
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    cut = any(k in owner.lower() for k in CUTOUT) and not owner.startswith("kit_")
    if img and not owner.startswith("kit_"):
        tex = nt.nodes.new("ShaderNodeTexImage")
        tex.image = img
        nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
        if cut:
            nt.links.new(tex.outputs["Alpha"], bsdf.inputs["Alpha"])
    if cut:
        mat.blend_method = "CLIP" if hasattr(mat, "blend_method") else mat.blend_method
    print("MAT", owner, mat.name, img.name if img else None, "cutout" if cut else "")


for o in bpy.data.objects:
    if o.type == "MESH":
        for m in o.data.materials:
            if m:
                flatten(m, o.name)

# Bake the helper mask etc. into the export; report what we made.
tris = 0
for o in bpy.data.objects:
    if o.type == "MESH":
        o.data.calc_loop_triangles()
        tris += len(o.data.loop_triangles)
        print("MESH", o.name, len(o.data.loop_triangles), [m.name for m in o.data.materials])
    else:
        print("OBJ", o.type, o.name)
print("TOTAL_TRIS", tris)

bpy.ops.export_scene.gltf(filepath=out_path, export_format="GLB", export_apply=True, export_yup=True)
print("EXPORTED", out_path)
