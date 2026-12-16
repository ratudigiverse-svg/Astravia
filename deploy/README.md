# Deploy Astravia ke Freebuff Sites

Situs: https://astravia-bbwxzo.freebuff.site
ID situs: lihat `.freebuff/astravia-site.json`.

## Isi folder ini
- `worker.js`: Worker statis yang melayani file dari `env.ASSETS`.
- `manifest.json`: Manifest deploy untuk Freebuff Sites.

## Langkah deploy
1. Salin file publik ke `deploy/public`:
   ```bash
   rm -rf deploy/public && mkdir -p deploy/public
   cp index.html telescope.html manifest.webmanifest deploy/public/
   cp -r css js files deploy/public/
   ```
2. Jalankan tool Sites `deploy` dengan `manifestPath: "deploy/manifest.json"` ke environment `production`.
3. Pastikan status `published` lewat tool Sites `inspect`.
4. Hapus folder salinan: `rm -rf deploy/public`.

Catatan: `deploy/public` hanya salinan sementara. Jangan di-commit (tambahkan ke `.gitignore`).
