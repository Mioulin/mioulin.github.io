"""Usage, from the site root: python tools/build_cortex.py path/to/BrainSpace timeseries_music.pkl Schaefer_centroids.csv
Cortical surface (Conte69, 10k vertices), functional gradients 1-2 and Schaefer-100 labels from BrainSpace (BSD-3-Clause)."""
import base64, csv, json, pickle, re, sys, zlib
import numpy as np
R = sys.argv[1] + '/matlab/datasets/'
def gii(p):
    out = {}
    for a, d in re.findall(r'<DataArray(.*?)>.*?<Data>(.*?)</Data>', open(p).read(), re.S):
        f = 'FLOAT32' in a
        out['v' if f else 'f'] = np.frombuffer(zlib.decompress(base64.b64decode(d)), '<f4' if f else '<i4')
        x = out['v' if f else 'f']; out['v' if f else 'f'] = x.reshape(3, -1).T if 'Column' in a else x.reshape(-1, 3)
    return out
L, Q = (gii(R + f'surfaces/conte69_5k_{h}_hemisphere.gii') for h in ('left', 'right'))
V = np.vstack([L['v'], Q['v']]).astype(float); F = np.vstack([L['f'], Q['f'] + len(L['v'])])
ix = np.loadtxt(R + 'surfaces/conte69_5k_vertex_indices.csv').astype(int) - 1
load = lambda p: np.genfromtxt(R + p, delimiter=',')
G = np.stack([load(f'template_gradients/conte69_32k_fc_gradient{i}.csv') for i in (1, 2)], 1)
lab = load('parcellations/schaefer_100_conte69.csv').astype(int)
cur = load('data/main_group/conte69_32k_curvature.csv')
rows = list(csv.DictReader(open(sys.argv[3]))); NETS = ['Vis', 'SomMot', 'DorsAttn', 'SalVentAttn', 'Limbic', 'Cont', 'Default']
net = np.array([0] + [NETS.index(r['ROI Name'].split('_')[2]) + 1 for r in rows])
ok = ~np.isnan(G[:, 0])
for i, n in enumerate(NETS): print(n, np.nanmean(G[ok & (net[lab] == i + 1)], 0).round(2))
print('left x', V[:5000, 0].mean(), 'right x', V[5000:, 0].mean(), 'y', V[:, 1].min(), V[:, 1].max())
g = G[ix]; bad = np.isnan(g[:, 0]); lo, hi = np.nanpercentile(G, [1, 99], 0); g = np.clip((g - lo) / (hi - lo), 0, 1); g[bad] = 0
c = cur[ix]; c = np.clip((c - np.nanpercentile(c, 5)) / (np.nanpercentile(c, 95) - np.nanpercentile(c, 5)), 0, 1)
P = V - (V.max(0) + V.min(0)) / 2; P /= np.abs(P).max()
d = pickle.load(open(sys.argv[2], 'rb'))
C = np.mean([np.corrcoef(x.T) for k in d for x in d[k].values()], 0)
pg = np.array([np.nanmean(G[lab == i + 1, 0]) for i in range(100)])
b = lambda a: base64.b64encode(a.tobytes()).decode()
M = np.clip((C - np.percentile(C, 5)) / (np.percentile(C, 97) - np.percentile(C, 5)), 0, 1)
open('assets/cortex.js', 'w').write('// Built by tools/build_cortex.py. Surface, gradients and labels: BrainSpace, BSD-3-Clause, (c) 2019 The BrainSpace developers.\nconst CORTEX = ' + json.dumps({
    'pos': b((P * 32000).astype('<i2')), 'faces': b(F.astype('<u2')), 'grad': b((g * 65535).round().astype('<u2')),
    'net': b(np.where(bad, 0, net[lab[ix]]).astype('u1')), 'curv': b((np.nan_to_num(c, nan=.5) * 255).astype('u1')),
    'fc': b((M * 255).astype('u1')), 'order': np.argsort(pg).tolist()}) + ';\n')
