# CLAUDE.md

Panduan proyek untuk Claude Code. Baca file ini sebelum mengerjakan apa pun di repo ini.

## Ringkasan proyek

Aplikasi belajar bahasa Inggris ala Duolingo, **untuk dipakai sendiri** (internal, satu pengguna).
Berbasis website, dipasang di HP sebagai **PWA** (Add to Home Screen), bisa dipakai offline.

Tujuan belajar: naik bertahap dari **A1 sampai C2 (CEFR)**, dengan target awal **B2 / IELTS ~6.0–6.5**
untuk persiapan kuliah di luar negeri. Ada persiapan **IELTS** dan **TOEFL iBT (skala baru 1–6, sejak Jan 2026)**.

Bahasa UI: **Indonesia**. Konten soal: Inggris, dengan penjelasan dalam bahasa Indonesia.

## Aturan wajib

1. **Semua harus gratis.** Jangan menambahkan layanan, API, atau library berbayar. Jangan pakai API yang butuh kartu kredit.
   Kalau sebuah fitur butuh layanan berbayar, tanyakan dulu dan tawarkan alternatif gratis.
2. **Tanpa sistem energi / nyawa.** Belajar tidak boleh dibatasi. Salah menjawab tidak menghukum, cukup masuk antrian ulang.
3. **Tanpa backend wajib.** Progres disimpan lokal di perangkat (IndexedDB). Sinkronisasi cloud bersifat opsional (Supabase/Firebase free tier) dan tidak boleh jadi syarat aplikasi berjalan.
4. **Mobile-first.** Desain untuk layar HP ±390px. Touch target minimal 44px.
5. **Konten = data, bukan kode.** Soal disimpan sebagai file JSON di `src/content/`. Jangan menulis soal hardcode di komponen.

## Tech stack

| Bagian | Pilihan |
|---|---|
| Framework | React + Vite + TypeScript |
| PWA | `vite-plugin-pwa` (manifest + service worker, offline) |
| Styling | Tailwind CSS |
| State | Zustand |
| Penyimpanan lokal | IndexedDB via `idb-keyval` atau Dexie |
| Routing | React Router |
| Suara (TTS) | Web Speech API `speechSynthesis` (lang `en-US` / `en-GB`) |
| Speaking (STT) | Web Speech API `SpeechRecognition` (Chrome Android), dengan fallback kalau tidak didukung |
| Kamus | Free Dictionary API `https://api.dictionaryapi.dev` (tanpa API key; cache hasilnya) |
| Hosting | Vercel / Netlify / Cloudflare Pages / GitHub Pages (static, free) |

## Perintah

```bash
npm install
npm run dev       # server lokal
npm run build     # build produksi
npm run preview   # cek hasil build (termasuk PWA)
npm run lint
npm run test      # Vitest
npm run validate:content   # cek semua JSON soal sesuai schema
```

## Struktur folder

```
src/
  app/            # routing, layout, provider
  features/
    home/         # peta belajar (level → unit → lesson)
    lesson/       # engine soal, layar soal, feedback
    result/       # layar hasil pelajaran
    review/       # menu "Ulang" (spaced repetition)
    vocab/        # Vocab Bank + flashcard
    grammar/      # Grammar Book + latihan per topik
    placement/    # tes penempatan
    exam/         # Exam Prep IELTS & TOEFL
    profile/      # statistik, streak, pengaturan
  components/     # UI umum (Button, ProgressBar, Chip, ...)
  content/
    a1/           # unit-01-greetings.json, ...
    a2/
    b1/ b2/ c1/ c2/
    exam/ielts/ exam/toefl/ exam/rubrics/
    reference/    # dictionary.json, irregular-verbs.json, grammar-formulas.json
    schema.ts     # tipe + validasi (zod)
  lib/
    srs.ts        # algoritma spaced repetition (SM-2)
    storage.ts    # wrapper IndexedDB
    speech.ts     # TTS & STT
    scoring.ts    # XP, akurasi, streak
public/
  icons/          # ikon PWA 192 & 512
```

## Struktur konten

```
Level (A1–C2)
 └─ Unit (topik)
     └─ Lesson (5–10 soal campuran)
         ├─ vocab     → kata-kata unit
         ├─ grammar   → satu aturan per unit
         └─ practice  → soal campuran
```

Menu terpisah: **Kamus** (tab Kamus A–Z, V1 V2 V3, Rumus Grammar, Cari online, Vocab Bank, Grammar Book), **Ujian Naik Level**, **Exam Prep** (IELTS/TOEFL, terbuka mulai B1), **Placement Test** di awal.

Lesson (tahap) tidak ditulis manual (`src/lib/lessons.ts`). Tiap unit punya 10 tahap, berurutan:
1. Kosakata 1 → soal `module: vocab` dari JSON (id `<unitId>-l1`)
2. Kosakata 2 → arti kata (choice) + match, dibuat otomatis dari `vocab` (`-v2`)
3. Kosakata 3 → arti → kata Inggris + dengar & pilih kata (`-v3`)
4. Kosakata 4 → lengkapi `example` (cloze) + ucapkan contoh (`-v4`)
5. Tata bahasa 1 → soal `module: grammar` dari JSON (`-l2`)
6. Tata bahasa 2 → susun kalimat + dikte dari `grammar.examples` (`-g2`)
7. Tata bahasa 3 → soal grammar tambahan dari JSON dengan `"part": 2` (`-gp2`)
8. Latihan 1 → soal `module: practice` dari JSON (`-l3`)
9. Latihan 2 → soal latihan tambahan dari JSON dengan `"part": 2` (`-pp2`)
10. Ulasan unit → 10 soal acak dari semua soal unit (`-rev`)

Soal otomatis dibuat di `src/lib/generate.ts` dari data unit (bukan hardcode), id-nya stabil (`<unitId>-gv-mean-<kata>`, `-gg-arr-<n>`, …) dan ikut masuk menu Ulang. Jadi: tulis `example` vocab yang memuat kata itu persis (agar bisa jadi cloze), dan `grammar.examples` berupa kalimat lengkap.
Id lesson lama (`-l1`..`-l3`) tidak boleh berubah. **Menambah soal ke unit yang sudah ada:** beri `"part": 2` (id lanjut dari nomor terakhir) agar masuk tahap baru `-vp2`/`-gp2`/`-pp2` — jangan menambah soal tanpa `part`, karena itu menggeser isi dan id tahap lama. Unit/tahap yang sudah punya progres tetap terbuka walau tahap baru ditambahkan.

### Format file unit

```json
{
  "id": "a1-u01",
  "level": "A1",
  "order": 1,
  "title": "Greetings & Introductions",
  "titleId": "Salam & Perkenalan",
  "vocab": [
    { "word": "hello", "meaning": "halo", "example": "Hello, I'm Rina." }
  ],
  "grammar": {
    "topic": "to-be",
    "title": "To be: am / is / are",
    "explanation": "I → am, he/she/it → is, you/we/they → are.",
    "examples": ["I am a developer.", "She is my friend."]
  },
  "questions": []
}
```

### Format soal

```json
{
  "id": "a1-u01-q01",
  "level": "A1",
  "module": "vocab | grammar | practice | exam",
  "topic": "to-be",
  "exam": null,
  "skill": null,
  "type": "choice | translate | arrange | fill | listen | speak | match",
  "prompt": "I ___ a developer.",
  "options": ["am", "is", "are"],
  "answer": 0,
  "explanation": "Subjek I selalu memakai am."
}
```

Aturan per `type`:
- `choice` → `options` + `answer` (index).
- `translate` / `fill` → `answer` berupa **array** jawaban yang diterima. Bandingkan setelah normalisasi (huruf kecil, trim, hapus tanda baca akhir, `I'm` = `I am`).
- `arrange` → `words` (array kata acak, boleh ada pengecoh) + `answer` (string kalimat benar).
- `listen` → `audio` (teks yang dibacakan TTS) + `answer`.
- `speak` → `target` (kalimat yang diucapkan); nilai dengan kemiripan teks hasil STT, toleran terhadap kesalahan kecil.
  Default di aplikasi: **soal bicara dimatikan** (Profil → "Soal bicara (mic)"), sehingga `speak` ditampilkan sebagai dikte (dengar lalu ketik `target`, id sama) lewat `asDictation` di `src/lib/answer.ts`, dan bagian Speaking IELTS/TOEFL di Exam Prep disembunyikan. Alasannya: aplikasi Layar Utama iPhone tidak mendukung pengenalan suara. Dikte kalimat ≥6 kata menerima satu salah ketik kecil.
- `match` → `pairs` (array `[en, id]`).
- Soal ujian memakai `exam: "ielts" | "toefl"` dan `skill: "listening" | "reading" | "writing" | "speaking"`.

### Format Exam Prep

File di `src/content/exam/<ielts|toefl>/<id>.json` (id `ielts-reading-01`, `toefl-writing-02`, …). Field `kind` menentukan jenisnya:
- `kind: "practice"` → latihan dinilai otomatis: `{ id, exam, skill, level, order, title, titleId, intro, text?, questions }`.
  - `text` = teks bacaan (baris pertama = judul, paragraf dipisah baris kosong) atau skrip listening (`Pembicara: kalimat` per baris, dibacakan TTS dengan suara berbeda). Boleh kosong jika tiap soal punya audio sendiri (mis. TOEFL Listen and Choose a Response).
  - Soal memakai `module: "exam"`, `exam`/`skill` sama dengan set. TRUE/FALSE/NOT GIVEN = `choice`. TOEFL Build a Sentence = `arrange`. TOEFL Listen and Repeat = `speak` dengan `hideTarget: true`.
- `kind: "writing"` → `{ …, task, prompt, context?, chart?, minWords, minutes, rubric, tips, samples }`. `chart` = data grafik (bar/line) untuk IELTS Task 1.
- `kind: "speaking"` → `{ …, task, cueCard?, questions, prepSeconds, answerSeconds, rubric, tips, samples }`. Jawaban direkam (MediaRecorder) dan disimpan hanya di perangkat.
- `samples` = contoh jawaban `{ score, question?, text, comment }`; contoh untuk band ≥6 harus memenuhi `minWords`.
- Rubrik penilaian mandiri di `src/content/exam/rubrics/<exam>-<skill>.json`. IELTS: rata-rata 4 kriteria dibulatkan ke 0.5. TOEFL: skor holistik 0–5 → perkiraan skala 1–6.
- Skor latihan → perkiraan band IELTS / skor TOEFL 1–6 (`src/lib/examScore.ts`, `src/lib/ielts.ts`). Soal Exam Prep tidak masuk menu Ulang.

### Referensi (menu Kamus)

- `reference/dictionary.json` → `{ words: [{ word, pos: n|v|adj|adv|prep|conj, meaning }] }` (kata umum/akademik).
- `reference/irregular-verbs.json` → `{ note, verbs: [{ v1, v2, v3, meaning }] }`.
- `reference/grammar-formulas.json` → `{ items: [{ id, group, name, nameId, formulas: [{ label, pattern }], usage, examples, signals, related: [unitId] }] }`.
- Kamus A–Z = gabungan vocab semua unit + `dictionary.json` + V1 dari `irregular-verbs.json`, tanpa duplikat (`src/lib/reference.ts`). Semua bisa dipakai offline dan tidak dikunci level.

`id` harus unik dan stabil. Jangan mengganti `id` soal yang sudah ada, karena progres SRS tersimpan berdasarkan `id`.

## Logika belajar

- **XP**: benar = +10 per soal, bonus selesai lesson = +5. Tidak ada pengurangan XP.
- **Streak**: bertambah jika target harian XP tercapai hari itu (default 30 XP, bisa diatur).
- **Spaced repetition (SM-2)**: setiap soal/kata yang salah masuk antrian menu "Ulang". Simpan `ease`, `interval`, `due` per `id`.
- **Naik level**: unit terbuka berurutan; level berikutnya terbuka setelah lulus Ujian Level (≥80%).
- **Placement test**: 20–30 soal A1–C1, menentukan level awal.
- **Writing/Speaking IELTS/TOEFL**: tanpa AI berbayar. Tampilkan rubrik untuk menilai sendiri + contoh jawaban per band.

## Desain

Mockup ada di canvas Claude Design "Aplikasi Belajar Bahasa Inggris – UI/UX": Beranda (peta belajar), Layar Soal, Hasil.

- Font: **Nunito** (700–900 untuk judul).
- Warna: hijau utama `#2F9E44` (gelap `#1F7A35`), oranye streak/aksi `#F08C00`, biru audio `#1C7ED6`, latar `#F6F7F2`, teks `#1E2A22`, abu teks sekunder `#5B6B60`, garis `#E3E7DF`.
- Feedback benar: latar `#D3F9D8`. Feedback salah: latar `#FFE3E3`, tombol `#E03131`.
- Tombol "3D": `box-shadow: 0 4px 0 <warna lebih gelap>`, radius 16px.
- Ikon: SVG garis (mis. Lucide). Jangan pakai emoji sebagai ikon.
- Navigasi bawah: Belajar, Ulang, Kamus, Profil.

## Roadmap

1. [x] Setup project (Vite + React + TS + Tailwind + PWA), deploy pertama (workflow GitHub Pages siap; aktifkan Pages di Settings)
2. [x] Engine soal: `choice`, `translate`, `arrange`, `fill`, `listen`
3. [x] Konten **A1** dan **A2** (vocab + grammar + practice)
4. [x] XP, streak, target harian, simpan progres di IndexedDB
5. [x] Menu Ulang (SRS), Vocab Bank, Grammar Book
6. [x] Placement test + Ujian Naik Level
7. [x] Konten B1–B2 + Exam Prep IELTS Listening & Reading
8. [x] IELTS Writing/Speaking, TOEFL
9. [x] Konten C1–C2

## Konvensi kerja

- Commit kecil dan jelas, pesan commit dalam bahasa Inggris.
- Setiap menambah konten, jalankan `npm run validate:content`.
- Komponen ditulis sebagai function component + hooks, file `PascalCase.tsx`.
- Teks UI dalam bahasa Indonesia, kumpulkan di satu tempat (`src/app/strings.ts`) agar mudah diubah.
- Uji di layar HP (DevTools mode mobile) sebelum menganggap fitur selesai.
