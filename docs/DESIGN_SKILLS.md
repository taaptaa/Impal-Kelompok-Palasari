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

## Penerapan di seluruh peran

- **Pengguna:** katalog, pencarian, peta, galeri, formulir, keranjang, dan status pengajuan harus mudah dipindai dan dipakai di ponsel.
- **Admin:** dahulukan keterbacaan tabel, filter, status, tindakan massal, dan konfirmasi tindakan penting. Angka harus berasal dari data nyata.
- **Petugas:** prioritaskan urutan kerja, kejelasan status, formulir, dan umpan balik setelah tindakan.
- **Semua layar:** pertahankan merah Telkom University, ukuran teks yang layak, kontras, fokus keyboard, target sentuh, reduced motion, dan istilah yang konsisten. Uji pada desktop serta mobile sebelum mengirim perubahan.

Pilih beberapa skill yang cocok dengan tugas, bukan semuanya sekaligus. Skill tidak mengubah UI tanpa perubahan kode dan pengujian. Jangan menambah statistik, harga, atau ketersediaan yang tidak didukung data.
