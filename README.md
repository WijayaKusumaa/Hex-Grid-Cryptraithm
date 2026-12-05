# HexCrypt — Hex-Grid Cryptarithm

Game teka-teki logika cryptarithm di atas papan heksagonal, dibuat oleh **Wijaya Kusuma**.

Setiap huruf mewakili satu angka unik (`0–9`). Gunakan deduksi logika untuk mempersempit kandidat angka dan memecahkan seluruh persamaan matematika tanpa menebak.

## Fitur
- **5 Tier Tantangan:** Pemanasan (I), Mudah (II), Menantang (III), Ahli (IV), dan **MyKisah** (V).
- **2 Bahasa:** English (`EN`) dan Bahasa Indonesia (`ID`).
- **Logic Coach & Solver:** Eliminasi kandidat otomatis, deteksi kontradiksi, dan petunjuk berbasis logika.
- **Undo / Redo & Shortcut Keyboard:** `Ctrl+Z`, `Ctrl+Y`, `Esc`, serta input angka langsung dari keyboard.

## Pengembangan Lokal

```bash
npm install
npm run dev
```

## Build & Lint

```bash
npm run lint
npm run build
```

## Deploy ke GitHub Pages

Proyek ini sudah dilengkapi workflow GitHub Actions di `.github/workflows/deploy.yml`.
1. Push repositori ini ke branch `main` di GitHub.
2. Buka **Settings → Pages → Build and deployment**, lalu pilih **Source: GitHub Actions**.
3. Workflow akan otomatis menjalankan `npm run lint`, `npm run build`, dan mempublikasikan folder `dist/` ke GitHub Pages.

## Lisensi

[MIT](LICENSE) — © 2026 Wijaya Kusuma
