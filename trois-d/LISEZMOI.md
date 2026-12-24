# Athlète 3D : fabrication

Ces scripts ne servent qu'à refaire le personnage. Les mouvements, eux, sont dans `site/3d/exos-*.js`.

1. Récupérer les données de MakeHuman (maillage de base, squelette, poids ; licence CC0) :
   `git clone --depth 1 https://github.com/makehumancommunity/makehuman` et indiquer le dossier `makehuman/data` en haut de `mh.py`.
2. `pip install numpy scipy numba scikit-image fast-simplification trimesh manifold3d`
3. `python3 humain.py /tmp/stl3` : corps, short, chaussures, cheveux (écrit aussi `res.pkl`, environ 2 min 30).
4. `python3 export_web.py` : maillage souple, squelette et muscles, en `athlete.json` et `athlete.bin` (dossier `OUT` en haut du fichier).
5. `gzip -9 -n athlete.bin`, puis copier `athlete.json` et `athlete.bin.gz` dans `site/3d/`.

| Fichier | Rôle |
| --- | --- |
| `mh.py`, `corps2.py` | lecture et lissage du corps de base |
| `anatomie.py`, `sculpt.py` | carte et relief des muscles |
| `humain.py` | silhouette, vêtements, visage |
| `pose.py`, `rend.py`, `decoupe.py`, `decoupe2.py` | aides (pose, normales, découpe des volumes) |
| `export_web.py` | export pour le site |
| `verif.mjs` | contrôle des 172 mouvements (`npm run test:3d`) |
