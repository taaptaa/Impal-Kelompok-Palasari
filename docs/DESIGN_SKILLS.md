# Panduan desain SmartLend

Skill di `.agents/skills/` adalah panduan kerja untuk pengembang dan agen; aplikasi tidak memuatnya saat runtime. Saat mengubah UI, pakai panduan yang sesuai dan selalu periksa hasilnya di browser. Sumber di bawah diambil dari GitHub pada 23 Desember 2026. Jumlah bintang tidak dicantumkan karena berubah dan tidak mengukur kecocokan skill untuk proyek ini.

| Sumber | Skill terpasang | Pemakaian di SmartLend |
| --- | --- | --- |
| [Anthropic](https://github.com/anthropics/skills/tree/main/skills/frontend-design) | `frontend-design` | Arah visual, tipografi, dan hierarki yang khas |
| [Vercel](https://github.com/vercel-labs/agent-skills/tree/main/skills) | `web-design-guidelines`, `react-best-practices`, `composition-patterns`, `writing-guidelines` | Audit UI, React, komposisi, dan teks antarmuka |
| [ibelick/skills](https://github.com/ibelick/skills/tree/main/skills) | `baseline-ui`, `fixing-accessibility`, `fixing-motion-performance`, `improve-ui`, `find-references`, `refine-taste` | Kerapian dasar, aksesibilitas, performa motion, dan referensi |
| [wshobson/agents](https://github.com/wshobson/agents) | `design-system-patterns`, `responsive-design`, `visual-design-foundations`, `interaction-design`, `wcag-audit-patterns`, `kpi-dashboard-design` | Sistem desain, layar kecil, interaksi, WCAG, dan dashboard admin |
| [shadcn-ui/ui](https://github.com/shadcn-ui/ui/tree/main/skills/shadcn) | `shadcn` | Konsistensi komponen yang sudah dipakai |
| [pbakaus/impeccable](https://github.com/pbakaus/impeccable/tree/main/.agents/skills/impeccable) | `impeccable` | Kritik dan penyempurnaan layar |
| [Leonxlnx/taste-skill](https://github.com/Leonxlnx/taste-skill/tree/main/skills/taste-copywriting) | `taste-copywriting` | Teks singkat yang spesifik dan mudah dipahami |
| [nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/tree/main/.claude/skills/ui-ux-pro-max) | `ui-ux-pro-max` | Referensi pola UI dan pilihan visual |

## Referensi skill tambahan

Skill berikut ditemukan di skills.sh dan belum dipasang di repo saat daftar ini diperbarui. Gunakan sesuai layar dan tugas; daftar ini bukan instruksi untuk memuat semua skill sekaligus. Periksa ulang sumber dan isi `SKILL.md` sebelum memasang karena kualitas dan instruksi tiap repo berbeda.

| Sumber | Skill | Kegunaan |
| --- | --- | --- |
| [Emil Kowalski](https://github.com/emilkowalski/skills) | `ui-research`, `prototype`, `learn-taste`, `break-ui`, `fix-layout-shift`, `emil-design-eng`, `review-animations`, `animation-performance`, `remove-animations`, `choreograph`, `interrupt-ui`, `ask-sonner`, `pick-ui-library`, `improve-animations` | Riset produk, bandingkan alternatif, data ekstrem, stabilitas layout, detail interaksi dan motion. |
| [Addy Osmani](https://github.com/addyosmani/agent-skills) | `frontend-ui-engineering`, `accessibility-engineering`, `performance-optimization`, `browser-testing-with-devtools`, `code-review-and-quality` | Implementasi UI, audit aksesibilitas, ukur performa, pemeriksaan runtime dan code review. |
| [Addy Osmani Web Quality](https://github.com/addyosmani/web-quality-skills) | `accessibility`, `performance`, `web-quality-audit`, `core-web-vitals`, `best-practices` | Audit kualitas web berbasis bukti browser dan metrik. |
| [Anthropic](https://github.com/anthropics/skills) / [Microsoft Playwright](https://github.com/microsoft/playwright-cli) / [Currents](https://github.com/currents-dev/playwright-best-practices-skill) | `webapp-testing`, `playwright-cli`, `playwright-best-practices` | Pengujian alur aplikasi dan viewport di browser. |
| [Community Access](https://github.com/community-access/accessibility-agents) | `playwright-testing` | Scan keyboard, contrast, accessibility tree dan viewport dengan Playwright. |
| [UXcel](https://github.com/uxcel-lab/product-skills) | `ux-heuristics-audit`, `ux-mobile-responsiveness-audit`, `ux-design-review`, `ux-dashboard`, `ux-information-architecture-audit`, `ux-layout-spacing-grids`, `ux-microcopy-audit`, `ux-accessibility-audit`, `ux-inputs-and-forms`, `ux-navigation`, `ux-tables`, `ux-aesthetics-audit`, `ux-color`, `ux-iconography`, `ux-typography`, `ux-dark-patterns-audit`, `ux-error-recovery`, `ux-empty-states`, `ux-search`, `ux-modals-and-dialogs`, `ux-notifications-and-toasts`, `ux-loaders-and-progress` | Audit dan pola UX untuk dashboard, tabel, form, navigasi, copy, keadaan dan aksesibilitas. Koleksi komunitas; verifikasi aturan sebelum digunakan. |
| [UX Patterns for Developers](https://github.com/thedaviddias/ux-patterns-for-developers) | `ux-patterns`, `form-validation`, `wizard`, `filter-panel`, `date-range`, `calendar`, `pagination`, `skeleton`, `table`, `empty-states`, `search-results`, `product-card`, `tabs`, `sidebar`, `date-picker`, `date-input`, `shopping-cart` | Referensi pola per komponen/alur. Instal pola yang sedang dikerjakan saja. |
| [Humbleteam](https://github.com/humbleteam/ux-writing) | `ux-writing` | Menulis dan mengaudit copy UI agar spesifik pada layar. |
| [NV Labs](https://github.com/nvlabs/skill2env) | `form-design` | Struktur field, label, petunjuk, dan validasi form. Popularitas katalog masih rendah. |
| [Jakub Krehel](https://github.com/jakubkrehel/make-interfaces-feel-better) | `make-interfaces-feel-better` | Detail visual dan interaksi komponen. |

Jangan memasang beberapa skill yang mengaudit aspek sama sekaligus sebagai aturan wajib. Pertahankan data aplikasi asli, identitas Telkom University, pustaka komponen yang sudah ada, dan batasan di bagian penerapan di bawah.

## Penerapan di seluruh peran

- **Pengguna:** katalog, pencarian, peta, galeri, formulir, keranjang, dan status pengajuan harus mudah dipindai dan dipakai di ponsel.
- **Admin:** dahulukan keterbacaan tabel, filter, status, tindakan massal, dan konfirmasi tindakan penting. Angka harus berasal dari data nyata.
- **Petugas:** prioritaskan urutan kerja, kejelasan status, formulir, dan umpan balik setelah tindakan.
- **Semua layar:** pertahankan merah Telkom University, ukuran teks yang layak, kontras, fokus keyboard, target sentuh, reduced motion, dan istilah yang konsisten. Uji pada desktop serta mobile sebelum mengirim perubahan.

Pilih beberapa skill yang cocok dengan tugas, bukan semuanya sekaligus. Skill tidak mengubah UI tanpa perubahan kode dan pengujian. Jangan menambah statistik, harga, atau ketersediaan yang tidak didukung data.
