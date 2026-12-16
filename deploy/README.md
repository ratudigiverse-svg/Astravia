# Deploy ASTRAVIA ke Freebuff Sites

## Isi folder ini
- `worker.js`: Worker statis yang melayani file dari `env.ASSETS`.
- `manifest.json`: Manifest deploy untuk Freebuff Sites.

## Langkah deploy
1. Salin file publik ke `deploy/public`:
   ```bash
   rm -rf deploy/public && mkdir -p deploy/public
   cp index.html deploy/public/
   cp -r src deploy/public/
   ```
2. Jalankan tool Sites `deploy` dengan `manifestPath: "deploy/manifest.json"` ke environment `preview`, lalu `production`.
3. Pastikan status `published` lewat tool Sites `inspect`.
4. Hapus folder salinan: `rm -rf deploy/public`.
