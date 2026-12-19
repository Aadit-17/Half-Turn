# Football kit cut from a rigged body in Blender: shirt, shorts and socks are copies of the
# player's own skin, classified by the bone that moves them, pushed outward and draped so they read
# as cloth. Shared by tools/build_player.py (MPFB) and tools/build_quat.py (Quaternius).
import bpy
# Each kit piece is the player's own skin, classified by the bone that moves it, copied off and
# pushed outward a few millimetres. It keeps the body's weights, so it deforms exactly with him.
import bmesh
from mathutils import Vector

bones = {}
WAIST = 0.0
NECK = Vector()


# Per-body options: collar width (half, metres) and whether the feet become boots.
OPTS = {"collar": 0.13, "boots": False, "crew": False}


def init(arm, collar=0.13, boots=False, crew=False):
    """Measure the rig the kit is cut against. Bone names follow the Unreal mannequin (MPFB's game
    rig and Quaternius both use them)."""
    global WAIST, NECK
    OPTS.update(collar=collar, boots=boots, crew=crew)
    bones.clear()
    bones.update({b.name: (b.head_local.copy(), b.tail_local.copy()) for b in arm.data.bones})
    WAIST = bones["spine_01"][0].z - 0.04
    NECK = bones["neck_01"][0]


def along(bone, co):
    h, t = bones[bone]
    d = t - h
    return max(0.0, min(1.0, (co - h).dot(d) / d.length_squared))


# Where each garment ends, as a fraction along its bone. The skin trim uses tighter limits so a
# straight hem never sits past the hole it covers.
CUTS = {"sleeve": 0.45, "thigh": 0.58, "sock": 0.14, "neck": True}
TRIM = {"sleeve": 0.30, "thigh": 0.42, "sock": 0.30}
HEMS = {"sleeve": 0.40, "thigh": 0.52, "sock": 0.20}


def classify(body, lim):
    """Map each kit piece to the set of body vertices it covers; shirt and shorts overlap at the waist."""
    gname = {g.index: g.name for g in body.vertex_groups}
    pieces = {"shirt": set(), "shorts": set(), "socks": set(), "boots": set()}
    for v in body.data.vertices:
        best, bw, helper = None, 0.0, False
        for g in v.groups:
            n = gname[g.group]
            if n in ("HelperGeometry", "JointCubes") and g.weight > 0:
                helper = True
            if n in bones and g.weight > bw:
                best, bw = n, g.weight
        if helper or best is None:
            continue
        co = v.co
        if best in ("spine_02", "spine_03") or best.startswith("clavicle"):
            pieces["shirt"].add(v.index)
        elif best == "neck_01" and lim.get("neck"):
            # Taken generously; the round-neck plane cut gives the collar its clean edge.
            pieces["shirt"].add(v.index)
        elif best in ("pelvis", "spine_01"):
            # The shirt hangs untucked over the top of the shorts; its hem is cut straight below.
            if co.z >= WAIST - 0.16:
                pieces["shirt"].add(v.index)
            if co.z < WAIST + 0.02:
                pieces["shorts"].add(v.index)
        elif best.startswith("upperarm") and along(best, co) <= lim["sleeve"]:
            pieces["shirt"].add(v.index)
        elif best.startswith("thigh") and along(best, co) <= lim["thigh"]:
            pieces["shorts"].add(v.index)
            # The front of the hip follows the thigh: without it the shirt hem zigzags above the cut.
            if co.z >= WAIST - 0.16:
                pieces["shirt"].add(v.index)
        elif best.startswith(("foot", "ball")) and OPTS["boots"]:
            pieces["boots"].add(v.index)
        elif (best.startswith("calf") and along(best, co) >= lim["sock"]) or best.startswith(("foot", "ball")):
            pieces["socks"].add(v.index)
    return pieces


# Far enough off the skin that bent shoulders and hips don't poke through. The shirt sits outside
# the shorts where it hangs over them.
OFFSET = {"shirt": 0.018, "shorts": 0.014, "socks": 0.005, "boots": 0.006}
# Untucked shirt hem, below the waistband.
SHIRT_HEM = 0.12


def centre(e):
    if isinstance(e, bmesh.types.BMVert):
        return e.co
    return sum((v.co for v in e.verts), Vector()) / len(e.verts)


def hem_planes(name):
    """Planes that square off each garment edge; normals point at the part to cut away."""
    planes = []

    def limb(bone, t, keep_upper, min_x):
        h, tl = bones[bone]
        d = (tl - h).normalized()
        sign = 1 if bone.endswith("_l") else -1
        # Only geometry out on the limb itself: a plane through the arm also crosses the ribs.
        planes.append((h + (tl - h) * t, d if keep_upper else -d, lambda e, s=sign: centre(e).x * s > min_x))

    if name == "shirt":
        for b in ("upperarm_l", "upperarm_r"):
            limb(b, HEMS["sleeve"], True, bones[b][0].x * (1 if b.endswith("_l") else -1) + 0.02)
        neck = bones["neck_01"][0]
        # A round neck: slightly lower at the front than the back.
        if OPTS["crew"]:
            # A level crew neck: a tilted cut through a broad neck leaves flaps on the shoulders.
            planes.append((neck + Vector((0, 0, -0.03)), Vector((0, 0, 1)), lambda e: abs(centre(e).x) < OPTS["collar"]))
        else:
            planes.append((neck + Vector((0, -0.02, -0.035)), Vector((0, -0.35, 1)).normalized(), lambda e: abs(centre(e).x) < OPTS["collar"]))
        planes.append((Vector((0, 0, WAIST - SHIRT_HEM)), Vector((0, 0, -1)), lambda e: abs(centre(e).x) < 0.3))
    elif name == "shorts":
        for b in ("thigh_l", "thigh_r"):
            limb(b, HEMS["thigh"], True, 0.0)
    elif name == "socks":
        for b in ("calf_l", "calf_r"):
            limb(b, HEMS["sock"], False, 0.0)
    return planes


def smooth_hem_weights(obj, zone_fn, strip_fn, iters=20, k=0.6):
    """Blend bone weights across a band of a garment. A hem that crosses from pelvis to spine (or
    thigh) weights otherwise pulls apart into steps when the hips turn. Vertices where strip_fn holds
    drop their leg weights first: the shirt never follows the legs, nor the waistband under it."""
    me = obj.data
    names = {g.index: g.name for g in obj.vertex_groups}
    deform = {i for i, n in names.items() if n in bones}
    legs = {i for i in deform if names[i].startswith(("thigh", "calf"))}
    zone = {v.index for v in me.vertices if zone_fn(v.co)}
    nbr = {i: [] for i in zone}
    for e in me.edges:
        a, b = e.vertices
        if a in zone and b in zone:
            nbr[a].append(b)
            nbr[b].append(a)
    w = {}
    for v in me.vertices:
        if v.index not in zone:
            continue
        strip = strip_fn(v.co)
        ws = {g.group: g.weight for g in v.groups if g.group in deform and not (strip and g.group in legs)}
        if not ws:
            ws = {next(i for i in deform if names[i] == "pelvis"): 1.0}
        total = sum(ws.values())
        w[v.index] = {g: x / total for g, x in ws.items()}
    for _ in range(iters):
        nw = {}
        for i, own in w.items():
            if not nbr[i]:
                nw[i] = own
                continue
            avg = {}
            for j in nbr[i]:
                for g, x in w[j].items():
                    avg[g] = avg.get(g, 0.0) + x / len(nbr[i])
            mix = {g: own.get(g, 0.0) * (1 - k) + avg.get(g, 0.0) * k for g in set(own) | set(avg)}
            total = sum(mix.values()) or 1.0
            nw[i] = {g: x / total for g, x in mix.items() if x / total > 0.002}
        w = nw
    for i, ws in w.items():
        for g in deform:
            obj.vertex_groups[names[g]].remove([i])
        for g, x in ws.items():
            obj.vertex_groups[names[g]].add([i], x, "REPLACE")


def cut_hems(bm, name):
    for co, normal, side in hem_planes(name):
        geom = [e for e in bm.verts[:] + bm.edges[:] + bm.faces[:] if side(e)]
        bmesh.ops.bisect_plane(bm, geom=geom, plane_co=co, plane_no=normal, clear_outer=True)


def make_piece(body, piece, name):
    obj = body.copy()
    obj.data = body.data.copy()
    obj.name = f"kit_{name}"
    obj.data.name = f"kit_{name}"
    bpy.context.collection.objects.link(obj)
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bm.verts.ensure_lookup_table()
    drop = [f for f in bm.faces if not all(v.index in piece for v in f.verts)]
    bmesh.ops.delete(bm, geom=drop, context="FACES")
    cut_hems(bm, name)
    bm.normal_update()
    for v in bm.verts:
        push = OFFSET[name]
        # Under the shirt the shorts stay snug; the legs flare, looser the further down the thigh.
        flare_from = WAIST - SHIRT_HEM - 0.04
        if name == "shorts" and v.co.z < flare_from:
            push += min(0.018, (flare_from - v.co.z) * 0.15)
        # The untucked part of the shirt hangs a little off the shorts.
        if name == "shirt" and v.co.z < WAIST:
            push += min(0.008, (WAIST - v.co.z) * 0.08)
        # The collar sits close round the neck, or you can see through the gap into the shirt.
        if name == "shirt":
            push *= max(0.25, min(1.0, (v.co - NECK).length / 0.14))
            # Shoulders bend the most (a T-pose body drops its arms): loose cloth there crumples.
            if OPTS["crew"]:
                near = min((v.co - bones[b][0]).length for b in ("upperarm_l", "upperarm_r"))
                push *= max(0.35, min(1.0, near / 0.16))
        n = v.normal.copy()
        # Bottom hems move straight out, never up or down, so a cut that was level stays level.
        # (Collar and cuffs face up or sideways and keep their own normals.)
        if v.is_boundary and name != "socks" and v.co.z < WAIST:
            n.z = 0
            n = n.normalized() if n.length > 1e-6 else n
        v.co += n * push
    if name in ("shirt", "shorts"):
        drape(bm, name, iters=20 if name == "shirt" else 12)
    bm.to_mesh(obj.data)
    bm.free()
    if name == "shirt":
        smooth_hem_weights(obj, lambda co: co.z < WAIST + 0.06, lambda co: True)
    mat = bpy.data.materials.new(f"kit_{name}")
    mat.use_nodes = True
    obj.data.materials.clear()
    obj.data.materials.append(mat)
    return obj


def drape(bm, name, iters=40):
    """Cloth bridges hollows instead of following them: smooth, but only ever move a vertex outward.

    This fills the spine groove, the small of the back and the cleft of the seat while leaving
    shoulders, chest and hips where they are, so the garment reads as fabric, not body paint.
    """
    bm.normal_update()
    # Pinned edges: the collar and cuffs on the shirt, the waistband on the shorts.
    # Every edge (collar, cuffs, hems) stays where it was cut. Shorts under the shirt hem don't move
    # either, so they can never push out through it.
    pinned = {v for v in bm.verts if v.is_boundary or (name == "shorts" and v.co.z > WAIST - SHIRT_HEM - 0.02)}
    for _ in range(iters):
        moves = []
        for v in bm.verts:
            if v in pinned or not v.link_edges:
                continue
            avg = sum((e.other_vert(v).co for e in v.link_edges), Vector()) / len(v.link_edges)
            d = avg - v.co
            if d.dot(v.normal) > 0:
                moves.append((v, v.co + d * 0.7))
        for v, co in moves:
            v.co = co
        bm.normal_update()


def hide_covered_skin(body, piece, border=True):
    """Delete skin that is fully inside the kit, keeping a one-face border so seams never gap.
    Without the border, any face touching covered skin goes (for cloth tucked under cloth)."""
    bm = bmesh.new()
    bm.from_mesh(body.data)
    if border:
        covered = lambda f: all(v.index in piece for v in f.verts)
        edge = {v.index for f in bm.faces if not covered(f) for v in f.verts}
        drop = [f for f in bm.faces if covered(f) and not any(v.index in edge for v in f.verts)]
    else:
        drop = [f for f in bm.faces if any(v.index in piece for v in f.verts)]
    bmesh.ops.delete(bm, geom=drop, context="FACES")
    bm.to_mesh(body.data)
    bm.free()


def legs_only(obj, below):
    """Below `below` (z), a vertex follows only its own leg. A loose garment's leg that keeps some
    pelvis weight lands halfway between hip and thigh when the leg swings: a skirt in mid-stride."""
    names = {g.index: g.name for g in obj.vertex_groups}
    legs = {i for i, n in names.items() if n.startswith(("thigh", "calf"))}
    for v in obj.data.vertices:
        if v.co.z >= below:
            continue
        ws = {g.group: g.weight for g in v.groups if g.group in legs}
        total = sum(ws.values())
        if not total:
            continue
        for g in list(v.groups):
            if g.group in names and names[g.group] in bones:
                obj.vertex_groups[names[g.group]].remove([v.index])
        for g, x in ws.items():
            obj.vertex_groups[names[g]].add([v.index], x / total, "REPLACE")


def covered_by(body, garments, reach=0.06):
    """Body vertices hidden under the given garments: a ray out along the skin normal meets cloth
    within `reach`. Used for modelled garments that ship without a list of skin to delete."""
    from mathutils.bvhtree import BVHTree

    trees = []
    for g in garments:
        bm = bmesh.new()
        bm.from_mesh(g.data)
        bm.transform(g.matrix_world)
        trees.append(BVHTree.FromBMesh(bm))
        bm.free()
    mw = body.matrix_world
    nm = mw.to_3x3().inverted().transposed()
    out = set()
    for v in body.data.vertices:
        co = mw @ v.co
        n = (nm @ v.normal).normalized()
        if any(t.ray_cast(co + n * 0.001, n, reach)[0] is not None for t in trees):
            out.add(v.index)
    return out


def bake_shape(obj):
    """Apply MPFB's body shape keys (height, build, face) so cuts are measured on the real player."""
    if not obj.data.shape_keys:
        return
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.shape_key_remove(all=True, apply_mix=True)




def dress(body, only=("shirt", "shorts", "socks", "boots")):
    """Bake shape keys, cut the kit pieces named in `only` and hide the skin they cover."""
    bake_shape(body)
    pieces = classify(body, CUTS)
    for name in only:
        if pieces[name]:
            make_piece(body, pieces[name], name)
    trim = classify(body, TRIM)
    hide_covered_skin(body, set().union(*(trim[n] for n in only)))
