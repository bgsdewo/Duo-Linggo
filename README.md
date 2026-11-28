# Duo Linggo

Aplikasi belajar bahasa Inggris ala Duolingo (A1 → C2, IELTS & TOEFL) untuk dipakai sendiri.
PWA, bisa dipasang di HP dan dipakai offline. Semua gratis, tanpa backend. Detail aturan proyek: [CLAUDE.md](CLAUDE.md).

```bash
npm install
npm run dev
```

## Deploy (GitHub Pages, gratis)

1. Merge ke `main`.
2. Di GitHub: **Settings → Pages → Source: GitHub Actions**.
3. Workflow `.github/workflows/deploy.yml` akan build & deploy otomatis.
4. Buka URL Pages di Chrome HP → menu ⋮ → **Add to Home Screen**.

Build memakai `base: './'` dan HashRouter, jadi juga bisa diunggah apa adanya (`dist/`) ke Netlify / Cloudflare Pages / Vercel.

## Menambah konten

- Satu unit = satu file JSON di `src/content/<level>/unit-XX-<slug>.json` (format di CLAUDE.md).
- Lesson dibentuk otomatis dari unit: soal dikelompokkan per `module` (vocab → grammar → practice), maks. 10 soal per lesson.
- Konten baru ditambahkan sebagai **unit baru**, jangan menyisipkan soal ke unit lama (urutan lesson & progres bisa bergeser).
- Set Exam Prep IELTS/TOEFL ada di `src/content/exam/` (format di CLAUDE.md).
- Jalankan `npm run validate:content` setelah mengubah konten. Jangan mengganti `id` soal yang sudah ada.
