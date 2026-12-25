"""Usage, from the site root: python tools/build_graph.py timeseries_music.pkl Schaefer_centroids.csv
Nodes: Schaefer-100 parcel centroids (x right, y front, z up). Edges: strongest mean correlations, at least 2 per node."""
import csv, json, pickle, sys
import numpy as np
d = pickle.load(open(sys.argv[1], 'rb'))
C = np.mean([np.corrcoef(x.T) for k in d for x in d[k].values()], 0); np.fill_diagonal(C, -1)
xyz = np.array([[float(r[k]) for k in 'RAS'] for r in csv.DictReader(open(sys.argv[2]))])
assert C.shape == (100, 100) and xyz.shape == (100, 3)
E = {tuple(sorted((i, int(j)))) for i in range(100) for j in np.argsort(-C[i])[:2]}
for f in np.argsort(-C, axis=None):
    if len(E) >= 230: break
    E.add(tuple(sorted((int(f // 100), int(f % 100)))))
xyz -= (xyz.max(0) + xyz.min(0)) / 2; xyz /= np.abs(xyz).max()
open('assets/graph.js', 'w').write('// Built by tools/build_graph.py: Schaefer-100 centroids and the strongest functional connections between them.\nconst GRAPH = '
    + json.dumps({'nodes': [[round(float(v), 3) for v in p] for p in xyz], 'edges': sorted(E)}, separators=(',', ':')) + ';\n')
print(len(E), np.abs(xyz).max(0))
