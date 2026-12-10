# Terrain heights of the Hong Kong scene: at the spike's landing spot, and on a grid, to size the
# ground collider. Writes heights.json (a grid of cell heights) beside this script.
# Run: blender --background --disable-autoexec <hong_kong.blend> --python heights.py -- <cell metres>
import json
import os
import sys
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

CELL = float(sys.argv[sys.argv.index("--") + 1]) if "--" in sys.argv else 200.0
ground = next(o for o in bpy.data.objects if o.name.startswith("Ground"))
mesh = ground.data
mw = ground.matrix_world
verts = [mw @ v.co for v in mesh.vertices]
tree = BVHTree.FromPolygons(verts, [tuple(p.vertices) for p in mesh.polygons])


def height(x, y):
    hit = tree.ray_cast(Vector((x, y, 5000.0)), Vector((0.0, 0.0, -1.0)))
    return hit[0].z if hit[0] is not None else None


for name, x, y in [("landing, Tsim Sha Tsui tip", 853, -150), ("Central pin", 330, -1740), ("Sham Shui Po pin", 300, 3150), ("Mong Kok", 1000, 2500), ("city origin", 0, 0)]:
    h = height(x, y)
    print("HK height at %s (%d, %d): %s" % (name, x, y, "none" if h is None else round(h, 2)))

X0, X1, Y0, Y1 = -3160.0, 3160.0, -3385.0, 3385.0
nx = int(round((X1 - X0) / CELL))
ny = int(round((Y1 - Y0) / CELL))
cells = []
flat = 0
for j in range(ny):
    row = []
    for i in range(nx):
        cx0 = X0 + i * (X1 - X0) / nx
        cy0 = Y0 + j * (Y1 - Y0) / ny
        w = (X1 - X0) / nx
        d = (Y1 - Y0) / ny
        hs = [height(cx0 + w * fx, cy0 + d * fy) for fx in (0.1, 0.5, 0.9) for fy in (0.1, 0.5, 0.9)]
        hs = [h for h in hs if h is not None]
        if not hs:
            row.append(None)
            continue
        hs.sort()
        mid = hs[len(hs) // 2]
        row.append([round(mid, 2), round(hs[-1] - hs[0], 2)])
        if hs[-1] - hs[0] < 1.0:
            flat += 1
    cells.append(row)

allh = sorted(c[0] for r in cells for c in r if c)
print("HK grid %d x %d cells of about %.0f m; flat cells (under 1 m of relief) %d of %d" % (nx, ny, CELL, flat, nx * ny))
print("HK heights: min %.1f, 10%% %.1f, median %.1f, 90%% %.1f, max %.1f" % (allh[0], allh[len(allh) // 10], allh[len(allh) // 2], allh[len(allh) * 9 // 10], allh[-1]))
with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "heights.json"), "w", encoding="utf-8", newline="") as f:
    json.dump({"x0": X0, "x1": X1, "y0": Y0, "y1": Y1, "nx": nx, "ny": ny, "cells": cells}, f)
    f.write("\n")
