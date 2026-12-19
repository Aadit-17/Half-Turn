# Generates a varied squad of footballer specs and builds each one with Blender (MPFB extension).
# Usage: python3 tools/build_squad.py <out_dir> [count] [seed]
import json
import os
import random
import subprocess
import sys

out = sys.argv[1]
count = int(sys.argv[2]) if len(sys.argv) > 2 else 22
rng = random.Random(int(sys.argv[3]) if len(sys.argv) > 3 else 8)
os.makedirs(out, exist_ok=True)

# A deliberate 22-man roster. MakeHuman's presets are only "african", "asian" (East Asian) and
# "caucasian", so South Asian and South American players blend the face sliders and tint the skin.
# (label, skin preset, face blend, skin tint or None)
A, C, E = "african", "caucasian", "asian"
ROSTER = [
    ("West African", "young_african_male", {A: 0.9, C: 0.05, E: 0.05}, None),
    ("West African", "young_african_male", {A: 0.85, C: 0.1, E: 0.05}, None),
    ("East African", "young_african_male", {A: 0.7, C: 0.25, E: 0.05}, None),
    ("Afro-Caribbean", "middleage_african_male", {A: 0.75, C: 0.2, E: 0.05}, None),
    ("South Asian", "young_caucasian_male", {C: 0.6, A: 0.2, E: 0.2}, [0.72, 0.55, 0.44]),
    ("South Asian", "young_caucasian_male2", {C: 0.55, A: 0.25, E: 0.2}, [0.58, 0.44, 0.35]),
    ("South Asian", "young_caucasian_male", {C: 0.6, A: 0.15, E: 0.25}, [0.80, 0.63, 0.51]),
    ("South Asian", "young_caucasian_male2", {C: 0.5, A: 0.3, E: 0.2}, [0.50, 0.38, 0.30]),
    ("South American", "young_caucasian_male", {C: 0.55, E: 0.35, A: 0.1}, [0.88, 0.73, 0.60]),
    ("South American", "young_caucasian_male2", {C: 0.5, E: 0.4, A: 0.1}, [0.80, 0.65, 0.52]),
    ("South American", "young_caucasian_male", {C: 0.6, E: 0.25, A: 0.15}, [0.92, 0.80, 0.68]),
    ("Afro-Brazilian", "young_caucasian_male2", {A: 0.5, C: 0.4, E: 0.1}, [0.48, 0.36, 0.28]),
    ("Afro-Brazilian", "young_african_male", {A: 0.6, C: 0.35, E: 0.05}, None),
    ("East Asian", "young_asian_male", {E: 0.85, C: 0.1, A: 0.05}, None),
    ("East Asian", "young_asian_male", {E: 0.75, C: 0.2, A: 0.05}, None),
    ("Middle Eastern", "young_caucasian_male", {C: 0.75, A: 0.15, E: 0.1}, [0.90, 0.77, 0.64]),
    ("North African", "young_caucasian_male2", {C: 0.6, A: 0.35, E: 0.05}, [0.78, 0.63, 0.51]),
    ("European", "young_caucasian_male", {C: 0.9, A: 0.05, E: 0.05}, None),
    ("European", "young_caucasian_male2", {C: 0.85, A: 0.05, E: 0.1}, None),
    ("European", "middleage_caucasian_male", {C: 0.8, A: 0.1, E: 0.1}, None),
    ("Southern European", "young_caucasian_male", {C: 0.85, A: 0.1, E: 0.05}, [0.96, 0.87, 0.77]),
    ("Mixed heritage", "young_african_male", {A: 0.5, C: 0.45, E: 0.05}, None),
]
HAIR = ["short01", "short02", "short04", "afro01", "culturalibre_hair_02", "culturalibre_hair_05", ""]
# Long hair is one player's look, not a random draw: the Southern European playmaker gets it.
LONG_HAIR = {"Southern European": "culturalibre_hair_01"}
BROWS = [f"eyebrow{n:03d}" for n in range(1, 13)]
# Natural hair colours; None keeps the style's own (light brown / blond) for a few Europeans.
BLACK, DARK, BROWN = [0.05, 0.045, 0.04], [0.14, 0.10, 0.07], [0.30, 0.20, 0.12]

for i in range(count):
    label, skin, race, tint = ROSTER[i % len(ROSTER)]
    spec = {
        "name": f"p{i + 1:02d}",
        "phenotype": {
            "gender": 1.0,
            "age": rng.uniform(0.40, 0.55),
            "muscle": rng.uniform(0.58, 0.85),
            "weight": rng.uniform(0.35, 0.55),
            "proportions": rng.uniform(0.5, 0.8),
            "height": rng.uniform(0.35, 0.8),
            "cupsize": 0.5,
            "firmness": 0.5,
            "race": race,
        },
        "heritage": label,
        "skin": skin,
        "skin_tint": tint,
        "eyebrows": rng.choice(BROWS),
        "hair": LONG_HAIR.get(label) or rng.choice(HAIR),
        "hair_tint": rng.choice([BROWN, DARK, None, None]) if label in ("European",) else rng.choice([BLACK, BLACK, DARK]),
        "clothes": ["punkduck_running_shoes_01"],
        # Modelled MakeHuman garments (CC0) for the kit; the game recolours them per club.
        "garments": {"shirt": "namuhekam_male_polo_shirt", "shorts": "elvs_male_swim_shorts1"},
    }
    path = os.path.join(out, f"{spec['name']}.json")
    json.dump(spec, open(path, "w"), indent=1)
    glb = os.path.join(out, f"{spec['name']}.glb")
    r = subprocess.run(["blender", "-b", "--factory-startup", "--python", "tools/build_player.py", "--", path, glb],
                       capture_output=True, text=True)
    ok = r.returncode == 0 and os.path.exists(glb)
    print(spec["name"], label, skin, spec["hair"] or "bald", "OK" if ok else "FAILED", flush=True)
    if not ok:
        print(r.stdout[-1500:], r.stderr[-1500:])
