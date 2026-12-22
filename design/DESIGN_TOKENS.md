# Token visual SmartLend

Sumber tunggal token: [theme.css](../../src/styles/theme.css), melalui `@theme` Tailwind CSS 4. Font dimuat oleh [fonts.css](../../src/styles/fonts.css). [Design System](DESIGN_SYSTEM.md) menjelaskan penggunaan.

## Warna

Primitive brand yang dipakai: `--color-brand-50` #FDECEF, `--color-brand-700` #BE1E2D, `--color-brand-800` #991B2B, `--color-brand-900` #7D1825. Semantic merujuk primitive, bukan palet kedua.

| Semantic CSS | HEX | RGB | Fungsi |
|---|---|---|---|
| --color-primary | #BE1E2D | 190, 30, 45 | Aksi utama, focus |
| --color-primary-hover | #991B2B | 153, 27, 43 | Hover utama |
| --color-primary-active | #7D1825 | 125, 24, 37 | Tekan utama |
| --color-primary-soft | #FDECEF | 253, 236, 239 | Selected/subtle |
| --color-surface | #FFFFFF | 255, 255, 255 | Permukaan |
| --color-surface-muted | #F8FAFC | 248, 250, 252 | Bidang lembut |
| --color-surface-secondary | #F1F5F9 | 241, 245, 249 | Bidang pendukung |
| --color-text-primary | #172033 | 23, 32, 51 | Teks utama |
| --color-text-secondary | #475569 | 71, 85, 105 | Teks pendukung |
| --color-text-muted | #526176 | 82, 97, 118 | Metadata tetap terbaca |
| --color-border | #E2E8F0 | 226, 232, 240 | Separator noninteraktif |
| --color-border-strong | #7C899B | 124, 137, 155 | Batas field/outline |
| --color-success-foreground | #166044 | 22, 96, 68 | Sukses pada #EAF5EE |
| --color-warning-foreground | #85500B | 133, 80, 11 | Peringatan pada #FFF4DD |
| --color-error-foreground | #9F2435 | 159, 36, 53 | Error pada #FFF0F2 |
| --color-info-foreground | #24539A | 36, 83, 154 | Informasi pada #ECF3FD |

Utility: `bg-primary`, `text-text-primary`, `border-border-strong`, `bg-success-soft`. Alias `--primary`, `--surface`, dan lainnya tetap tersedia untuk komponen lama. Error selalu disertai teks, bukan hanya merah.

## Ukuran dan ritme

| Token | Nilai / aturan |
|---|---|
| --font-sans, --font-display | Plus Jakarta Sans, system-ui, Segoe UI, sans-serif |
| --text-hero | clamp(2.5rem, 1.5rem + 3.4vw, 4rem), line-height 1.1 |
| --text-page | clamp(2.25rem, 1.75rem + 2vw, 3rem) |
| --text-section | clamp(1.75rem, 1.25rem + 2vw, 2.5rem) |
| --text-subheading | clamp(1.375rem, 1.125rem + 1vw, 1.75rem) |
| --text-intro | 1.125rem |
| --spacing | 0.25rem, dasar utility Tailwind |
| --spacing-page-section | 3.5rem mobile, 6rem mulai 1024px |
| --spacing-page-gutter | 1.25rem, 2rem mulai 768px, 2.5rem mulai 1024px |
| --spacing-container-max | 78rem / 1248px |
| --radius-sm / md / lg | 8 / 10 / 12px |
| --radius-xl / 2xl | 16 / 24px |
| --shadow-sm | 0 1px 2px rgb(15 23 42 / .05) |
| --shadow-md | 0 4px 6px -1px rgb(15 23 42 / .06), 0 2px 4px -2px rgb(15 23 42 / .04) |
| --motion-fast / press / component | 120 / 160 / 220ms |
| --ease-out | cubic-bezier(.23, 1, .32, 1) |

Spacing yang digunakan: 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96px. Nilai 56px adalah jarak section mobile; kontrol minimal 44px. Font default body 16px, label/navigasi 14px/500–600, tombol 14–16px/600, heading 600–800. Monospace hanya untuk konten kode, bukan identitas UI.

Token warna/radius lama tetap tersedia. Styling khusus komposisi landing berada di [landing.css](../../src/styles/landing.css); layar internal berada di [internal.css](../../src/styles/internal.css). Keduanya memakai token global yang sama.

## Penerapan internal, 10 November 2026

Nilai berikut adalah spesifikasi komposisi komponen, bukan namespace token warna baru.

| Komponen | Ukuran / perilaku |
|---|---|
| `.app-container` | Maksimum 78rem; gutter mengikuti `--spacing-page-gutter`. |
| `.app-heading h1` | `clamp(1.75rem, 1.4rem + 1.3vw, 2.5rem)`; tracking −.045em. |
| `.auth-form-panel h1` | `clamp(1.75rem, 1.5rem + 1vw, 2.25rem)`; tracking −.04em. |
| `.work-panel`, `.inventory-card` | Radius `--radius-xl`; border `--color-border`; permukaan putih. Panel padding 1.25rem, 1.5rem mulai 768px. |
| `.operations-summary` | Angka 1.75rem/700 tabular; label .8125rem; 2 kolom, 4 mulai 768px. |
| Katalog | 1 kolom, 2 mulai 640px, 3 mulai 1024px; gap 1.5rem; media 16:10. |
| Detail | Media 4:3; grid 2 kolom mulai 640px; gutter 1.5rem. |
| Dialog | Lebar viewport dikurangi 2rem; maksimum 36rem atau 52rem untuk detail lebar; tinggi maksimum `100dvh - 2rem`; scroll internal. |
| Form | Kontrol minimal 3rem; label .875rem/600; satu kolom, pasangan field 2 kolom mulai 640px; `minmax(0, 1fr)`. |
| Aksi password | Slot kanan input, bukan offset dari label; padding kanan 3.5rem. |
| Navigasi mahasiswa | Bawah viewport <768px, min-height tombol 3rem, inset safe area; baris atas ≥768px, min-height 2.75rem. |
| Tabel inventaris | Container inline-size; ≤60rem menjadi baris dua kolom dengan label sel; kolom barang dan aksi selebar baris. |
| Status / blocker | Token foreground dan soft semantik; teks menjelaskan makna, tidak mengandalkan warna. |
| Motion internal | Dialog, pergantian layar, filter dan simulasi langsung; feedback tombol memakai token press/fast yang sudah ada. |

Pembesaran teks tidak dikunci dengan viewport `maximum-scale`. Uji 200% memakai root font-size; hasil dan batas pengujian dicatat pada audit fase kedua.
