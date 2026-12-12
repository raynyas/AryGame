# AryGame

Enam permainan klasik yang berjalan sepenuhnya di browser. Tanpa backend, tanpa akun, tanpa
aset eksternal — semua grafik digambar di canvas atau DOM, dan efek suara disintesis dengan Web Audio
API.

| Game | Jenis | Inti permainan |
| --- | --- | --- |
| Snake | Arcade | Makan buah, memanjang, jangan menabrak |
| Tetris | Arcade | Susun tetromino dan bersihkan baris |
| Breakout | Aksi | Pantulkan bola, hancurkan semua bata |
| Space Shooter | Aksi | Tembak gelombang musuh yang turun |
| 2048 | Puzzle | Gabungkan ubin sampai 2048 |
| Memory Match | Puzzle | Temukan pasangan simbol dalam 3 ronde |

## Menjalankan

Butuh Node.js 20 atau lebih baru.

```powershell
npm.cmd install
npm.cmd run dev
```

Buka `http://localhost:5173`.

> **Catatan Windows:** jika PowerShell memblokir `npm` dengan pesan *running scripts is disabled on
> this system*, pakai `npm.cmd` seperti contoh di atas. Penyebabnya adalah Execution Policy
> PowerShell, bukan proyek ini. Alternatif permanen (jalankan di PowerShell sebagai pengguna biasa):
>
> ```powershell
> Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
> ```

Perintah lain:

| Perintah | Fungsi |
| --- | --- |
| `npm.cmd run dev` | Server pengembangan dengan hot reload |
| `npm.cmd run build` | Build produksi ke folder `dist/` |
| `npm.cmd run preview` | Menyajikan hasil build secara lokal |
| `npm.cmd run test` | Menjalankan unit test logika game (Vitest) |
| `npm.cmd run test:watch` | Unit test dalam mode watch |

## Kontrol

| Aksi | Keyboard | Sentuh |
| --- | --- | --- |
| Gerak / geser | Panah atau WASD | Geser layar, atau tombol di bawah arena |
| Aksi (tembak / luncurkan) | Spasi | Tombol aksi / ketuk arena |
| Putar tetromino | X atau panah atas | Tombol ⟳ |
| Jatuhkan tetromino | Spasi | Tombol ⤓ |
| Jeda / lanjutkan | Esc atau P | Tombol ❚❚ di bilah atas |

Tombol sentuh muncul otomatis pada layar sempit atau perangkat berpointer kasar. Paddle Breakout
mengikuti posisi jari/mouse secara langsung.

## Fitur

- **Rekor tersimpan otomatis** per game di `localStorage` (`arygame:highscore:<id>`), tampil di menu
  dan HUD. Badge “Rekor baru” muncul saat rekor pecah.
- **Jeda** manual lewat tombol atau Esc, plus jeda otomatis saat tab kehilangan fokus.
- **Responsif** pada lebar 360 px, 768 px, dan 1280 px. Saat bermain, halaman dikunci tanpa
  scroll dan arena diskalakan otomatis agar seluruh permainan plus kontrol muat dalam satu layar;
  di layar pendek (mode lanskap) tombol sentuh pindah ke samping arena.
- **Tema terang & gelap** dengan tombol di header. Kunjungan pertama mengikuti setelan sistem;
  pilihan manual disimpan di `arygame:settings` dan dipakai pada kunjungan berikutnya. Palet kanvas
  semua game ikut berganti tanpa memuat ulang halaman.
- **Efek suara sintetis stereo** dengan toggle mute yang ikut tersimpan (`arygame:settings`).
  Setiap game punya karakter suara sendiri — Snake lembut, Tetris chiptune, Breakout bening,
  Space Shooter laser retro, 2048 hangat, Memory seperti lonceng kaca — dan UI punya bunyi hover,
  klik, tombol utama, jeda, lanjut, serta rekor baru. Nada-nada dalam satu efek disebar halus ke
  kiri/kanan supaya terasa lebar, dan keluaran selalu 2 kanal (bukan mono di satu sisi). Semua
  dibuat dengan Web Audio, tanpa file audio.
- **Aksesibilitas**: menu navigable keyboard, dialog dengan focus trap, `aria-label` pada kartu
  Memory dan papan 2048, serta dukungan `prefers-reduced-motion`.
- **Fallback storage**: bila `localStorage` diblokir (mode privat), permainan tetap berjalan dengan
  penyimpanan in-memory.

## Struktur proyek

```
src/
├─ core/          # engine loop, input, audio, storage, overlay, HUD, router
├─ games/         # satu folder per game
│  ├─ snake/      # logic.js (murni, diuji) + index.js (render & kontrol)
│  ├─ tetris/
│  ├─ breakout/
│  ├─ shooter/
│  ├─ p2048/
│  └─ memory/
├─ views/         # menu dan halaman bermain
└─ styles/        # design token, layout, komponen
```

Setiap game mengekspor `meta` dan `createGame(ctx)` dengan siklus hidup seragam:
`mount → start → pause/resume → restart → destroy`. Logika permainan dipisahkan dari rendering
sehingga bisa diuji tanpa DOM.

## Test

Unit test mencakup logika murni: langkah dan tabrakan Snake, rotasi serta line clear Tetris, merge
2048, pencocokan Memory, pantulan bola Breakout, penembakan Shooter, wrapper penyimpanan skor, dan
validasi bank efek suara (setiap game serta UI harus punya cue dengan parameter yang sah).

```powershell
npm.cmd run test
```

Rendering dan rasa permainan tetap diverifikasi manual karena butuh mata manusia.

## Deploy

Situs live: <https://raynyas.github.io/AryGame/>

Setiap push ke `main` otomatis diuji, di-build, lalu dipublikasikan oleh GitHub Actions
(`.github/workflows/deploy.yml`). Tidak perlu build manual.

```powershell
git push origin main
```

Sekali saja, aktifkan di repo: **Settings → Pages → Source: GitHub Actions**. Workflow akan menolak
deploy jika unit test gagal.

`vite.config.js` memakai `base: './'` agar aset tetap benar di subpath GitHub Pages (`/AryGame/`)
maupun di domain sendiri. Karena router berbasis hash, tautan seperti `#/play/snake` bisa dibuka
langsung tanpa aturan rewrite di server.

## Catatan teknis

- Tidak ada dependency runtime. Hanya Vite dan Vitest sebagai devDependency.
- Semua state permainan hilang saat halaman di-reload; hanya rekor, tema, dan pengaturan suara yang
  disimpan.
- Grafis game aksi tidak dapat dibaca screen reader sepenuhnya. HUD berbasis teks tetap
  menyampaikan skor dan status.
