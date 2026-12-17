"""Run: python3 tools/make_topo.py img/hero-topo.svg [seed]   (needs numpy, matplotlib)

Topographic contour background for the map page hero: terrain made of a few peaks and
smooth noise, contour lines every N metres, every 5th line a little brighter (index contour)."""
import sys
import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

W, H = 1600, 720
rng = np.random.default_rng(int(sys.argv[2]) if len(sys.argv) > 2 else 7)
x, y = np.meshgrid(np.linspace(0, W, 400), np.linspace(0, H, 180))

def peak(cx, cy, h, sx, sy, rot=0.0):
    c, s = np.cos(rot), np.sin(rot)
    dx, dy = x - cx, y - cy
    u, v = c * dx + s * dy, -s * dx + c * dy
    return h * np.exp(-(u ** 2 / (2 * sx ** 2) + v ** 2 / (2 * sy ** 2)))

z = (peak(1220, 250, 1.0, 190, 120, 0.5)      # main summit, right
     + peak(1420, 420, 0.7, 150, 110, -0.3)   # second summit
     + peak(1000, 380, 0.55, 260, 90, 0.35)   # ridge running left-down
     + peak(620, 640, 0.45, 220, 120, 0.1)    # low hill bottom middle
     + peak(180, 120, 0.3, 200, 140, 0.0)     # faint hill top left
     + peak(1330, 90, 0.5, 120, 80, 0.8)      # spur north of the summit, makes a saddle
     - peak(1120, 520, 0.25, 160, 60, 0.6))   # valley between the ridges
# smooth "noise": a few random waves make the lines organic
for _ in range(14):
    fx, fy = rng.uniform(0.002, 0.009, 2) * rng.choice([-1, 1], 2)
    z += rng.uniform(0.015, 0.045) * np.sin(fx * x + fy * y + rng.uniform(0, 6.3))

levels = np.arange(z.min() + 0.04, z.max(), 0.045)
cs = plt.contour(x, y, z, levels=levels)
paths = []
for i, segs in enumerate(cs.allsegs):
    index = i % 5 == 4
    for seg in segs:
        if len(seg) < 4:
            continue
        d = "M" + " L".join(f"{px:.0f} {py:.0f}" for px, py in seg[::3])
        paths.append((index, d))

thin = "".join(f'<path d="{d}"/>' for idx, d in paths if not idx)
bold = "".join(f'<path d="{d}"/>' for idx, d in paths if idx)
svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" preserveAspectRatio="xMaxYMid slice">
<defs>
<linearGradient id="fade" x1="0" y1="0" x2="1" y2="0">
<stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset=".45" stop-color="#fff" stop-opacity=".55"/><stop offset=".7" stop-color="#fff" stop-opacity="1"/>
</linearGradient>
<linearGradient id="bottom" x1="0" y1="0" x2="0" y2="1">
<stop offset="0" stop-color="#fff"/><stop offset=".75" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
</linearGradient>
<mask id="m"><rect width="{W}" height="{H}" fill="url(#fade)"/></mask>
<mask id="b"><rect width="{W}" height="{H}" fill="url(#bottom)"/></mask>
</defs>
<g mask="url(#b)"><g mask="url(#m)" fill="none" stroke="#c6ff3d" stroke-linejoin="round" stroke-linecap="round">
<g stroke-opacity=".10" stroke-width="1.1">{thin}</g>
<g stroke-opacity=".22" stroke-width="1.6">{bold}</g>
</g></g>
</svg>
'''
open(sys.argv[1], "w").write(svg)
print(len(paths), "lines,", len(svg) // 1024, "KB")
