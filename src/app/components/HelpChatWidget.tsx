import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Bot, MessageCircle, Send, Sparkles, X } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageProvider';
import './help-chat-widget.css';

type Message = { id: number; from: 'assistant' | 'user'; text: string };

const prompts = [
  'Bagaimana cara meminjam barang?',
  'Bagaimana cara mengajukan peminjaman ruangan?',
  'Apakah masyarakat umum bisa menyewa ruangan?',
];

function answerFor(question: string, english: boolean) {
  const q = question.toLowerCase();
  if (/bahasa|language|english|inggris/.test(q)) return english
    ? 'Use the ID / EN switch in the top navigation to change the website language. This draft assistant follows the selected language.'
    : 'Gunakan tombol ID / EN di navigasi atas untuk mengganti bahasa website. Asisten draft ini mengikuti bahasa yang sedang dipilih.';
  if (/telat|terlambat|overdue|late|perpanjang/.test(q)) return english
    ? 'If you expect to return an item late, contact the manager before the due time. An extension only applies after staff approve and record it. Late returns without approval may temporarily suspend future item requests; the duration follows the manager’s official policy.'
    : 'Jika memperkirakan terlambat mengembalikan barang, hubungi pengelola sebelum batas waktu. Perpanjangan hanya berlaku setelah disetujui dan dicatat pengelola. Keterlambatan tanpa persetujuan dapat membekukan sementara hak pengajuan berikutnya; durasinya mengikuti kebijakan resmi pengelola.';
  if (/rusak|hilang|damage|broken|lost|repair/.test(q)) return english
    ? 'Report damage or loss to the warehouse staff as soon as possible. Responsibility is assessed by comparing the recorded condition before and after the loan. Verified repair or replacement costs may apply for damage from misuse or negligence, or for lost items. The cost is not set automatically by this chatbot; ask staff for the inspection and calculation basis.'
    : 'Segera laporkan kerusakan atau kehilangan kepada Petugas Gudang. Tanggung jawab ditentukan setelah kondisi awal dan kondisi saat pengembalian diperiksa. Biaya perbaikan atau penggantian yang terverifikasi dapat berlaku untuk kerusakan akibat kelalaian/penggunaan tidak sesuai atau barang hilang. Chatbot tidak menetapkan nominal otomatis; minta hasil pemeriksaan dan dasar perhitungannya kepada petugas.';
  if (/harga|tarif|biaya|price|cost|rate/.test(q)) return english
    ? 'Public rental rates shown in this draft catalog: TULT auditorium Rp3,000,000/request and BTP MULMED Rp2,700,000/request (fixed rates); GSG Rp18,000,000, TUCH Rp35,000,000, Damar Rp5,000,000, Kawalusu Rp5,000,000, Selaru Rp15,000,000/request (estimates); futsal/basket from Rp250,000, volleyball from Rp175,000, badminton Rp100,000/court, and tennis Rp150,000/court (estimates). Confirm the current rate with staff before payment. Student room requests are free and still require review.'
    : 'Tarif sewa umum yang ditampilkan di katalog: Auditorium TULT Rp3.000.000/pengajuan dan MULMED BTP Rp2.700.000/pengajuan (tarif tetap); GSG Rp18.000.000, TUCH Rp35.000.000, Damar Rp5.000.000, Kawalusu Rp5.000.000, Selaru Rp15.000.000/pengajuan (estimasi); futsal/basket mulai Rp250.000, voli mulai Rp175.000, bulutangkis Rp100.000/lapangan, dan tenis Rp150.000/lapangan (estimasi). Konfirmasi tarif terbaru kepada pengelola sebelum pembayaran. Pengajuan ruangan mahasiswa tanpa biaya dan tetap ditinjau.';
  if (/gedung|fasilitas|ruang apa|daftar ruang|room list|which rooms|which building/.test(q)) return english
    ? 'The catalog includes TUCH, TULT, BTP, Damar, GSG, Sport Center, Student Center, Tennis Hall, Kawalusu, and Selaru. Explicit request choices include the TULT Level 16 auditorium (public and student), TULT Level 7 rooms TULT-07-07 / 07-09 / 07-10 (students), GSG Level 1 main hall (public and student) and ceremony field (student), BTP MULMED A/C, futsal/basket/volleyball courts, badminton courts A/B, and tennis courts A/B. Some venues do not list every room; staff confirm the exact room and availability.'
    : 'Katalog memuat TUCH, TULT, BTP, Damar, GSG, Sport Center, Student Center, Tennis Hall, Kawalusu, dan Selaru. Pilihan pengajuan yang tercantum eksplisit meliputi Aula TULT Lt 16 (umum dan mahasiswa), ruang TULT Lt 7 TULT-07-07 / 07-09 / 07-10 (mahasiswa), Aula Besar GSG Lt 1 (umum dan mahasiswa) dan Lapangan Upacara (mahasiswa), MULMED BTP A/C, lapangan futsal/basket/voli, lapangan bulutangkis A/B, serta lapangan tenis A/B. Beberapa gedung belum merinci semua ruang; pengelola mengonfirmasi ruang tepat dan ketersediaannya.';
  if (/umum|publik|masyarakat|civitas|dosen|pegawai|staff|mahasiswa|student|public/.test(q) && /barang|item|alat|equipment/.test(q)) return english
    ? 'Items can be requested by Tel-U students and faculty/staff; the public cannot borrow items through SmartLend. The Room Catalog supports public rental and student requests, with eligible rooms differing by venue. Student room requests are free and reviewed by staff.'
    : 'Barang dapat diajukan oleh mahasiswa serta dosen/pegawai Tel-U; masyarakat umum belum dapat meminjam barang lewat SmartLend. Katalog Ruangan mendukung sewa umum dan pengajuan mahasiswa, dengan pilihan ruang yang berbeda di tiap gedung. Pengajuan ruangan mahasiswa tanpa biaya dan ditinjau pengelola.';
  if (/proses|tahapan|setelah diajukan|how does|process/.test(q) && /ruang|sewa|room|rent/.test(q)) return english
    ? 'Choose a venue and eligible room in Room Catalog, enter the contact details, event purpose, date/time and requested capacity, then submit the form (and required supporting documents where shown). Staff review completeness, schedule, and availability. Wait for the decision and official payment directions if it is a public rental. A submitted request is not a confirmed reservation.'
    : 'Pilih gedung dan ruangan yang sesuai di Katalog Ruangan, isi kontak, keperluan kegiatan, tanggal/jam dan kapasitas, lalu kirim formulir (serta dokumen pendukung yang diminta). Pengelola meninjau kelengkapan, jadwal, dan ketersediaan. Tunggu keputusan dan arahan pembayaran resmi jika sewa umum. Pengajuan yang dikirim belum berarti reservasi telah disetujui.';
  if (/umum|publik|masyarakat|public/.test(q) && /ruang|sewa|room|rent/.test(q)) return english
    ? 'Yes, public rental is offered for selected facilities in Room Catalog. Examples include the TULT Level 16 auditorium and GSG Level 1 main hall; TULT classrooms and other GSG rooms are not available for public rental. Other listed venues have request options shown in the catalog. Staff confirm the final room and schedule.'
    : 'Bisa, sewa umum tersedia untuk fasilitas tertentu di Katalog Ruangan. Contohnya Auditorium TULT Lantai 16 dan Aula Besar GSG Lantai 1; kelas TULT dan ruang GSG lainnya tidak disewakan untuk umum. Gedung lain menampilkan pilihan pengajuan masing-masing di katalog. Pengelola mengonfirmasi ruangan dan jadwal akhirnya.';
  if (/mahasiswa|student/.test(q) && /ruang|sewa|room|rent|pinjam/.test(q)) return english
    ? 'Yes. Students can request rooms listed for student use. At TULT this includes the Level 16 auditorium and classrooms TULT-07-07, TULT-07-09, and TULT-07-10 on Level 7. Student requests are free, require staff review, and depend on the class schedule and availability.'
    : 'Bisa. Mahasiswa dapat mengajukan ruangan yang tersedia untuk peminjaman mahasiswa. Di TULT termasuk Aula Lantai 16 serta kelas TULT-07-07, TULT-07-09, dan TULT-07-10 di Lantai 7. Pengajuan mahasiswa tanpa biaya, ditinjau pengelola, dan mengikuti jadwal kuliah serta ketersediaan.';
  if (/aturan|syarat|ketentuan|rules|requirement/.test(q)) return english
    ? 'For items: use them only for the approved purpose, do not pass them to another person, inspect them with warehouse staff at pickup and return, and return them on time with all parts. Report damage or likely lateness promptly. For rooms: follow the approved use and schedule; a request is not confirmed until staff approve it. Ask staff about room-specific rules.'
    : 'Untuk barang: gunakan hanya untuk keperluan yang disetujui, jangan memindahtangankan, periksa bersama Petugas Gudang saat pengambilan dan pengembalian, serta kembalikan tepat waktu dengan kelengkapannya. Segera laporkan kerusakan atau kemungkinan terlambat. Untuk ruangan: ikuti keperluan dan jadwal yang disetujui; pengajuan belum terkonfirmasi sebelum disetujui pengelola. Aturan khusus ruangan dapat ditanyakan kepada pengelola.';
  if (/ruang|room|kapasitas|jadwal|(?:^|\W)jam(?:\W|$)|slot/.test(q)) return english
    ? 'Open Room Catalog to review the listed rooms, then choose a room to start a request. Availability and approval depend on the current schedule and staff review. I can’t confirm a free time slot from this draft.'
    : 'Buka Katalog Ruangan untuk melihat daftar ruangan, lalu pilih ruangan untuk memulai pengajuan. Ketersediaan dan persetujuan bergantung pada jadwal terbaru serta pemeriksaan petugas. Draft ini belum bisa memastikan slot yang kosong.';
  if (/barang|item|alat|equipment|pinjam|borrow|loan/.test(q)) return english
    ? 'Open Item Catalog, add the items you need to your cart, then continue to the loan request form. The catalog shows the available item data; the final quantity and approval are confirmed through the request process.'
    : 'Buka Katalog Barang, tambahkan barang yang dibutuhkan ke keranjang, lalu lanjutkan ke formulir pengajuan. Katalog menampilkan data barang yang tersedia; jumlah akhir dan persetujuan dikonfirmasi melalui proses pengajuan.';
  return english
    ? 'I can help with item loans, room requests, and loan terms. For a quantity estimate, tell me the event type and what each person needs; this draft can’t verify stock or make an official recommendation yet.'
    : 'Saya bisa membantu soal peminjaman barang, pengajuan ruangan, dan ketentuan. Untuk perkiraan jumlah, ceritakan jenis acara dan kebutuhan tiap orang; draft ini belum bisa memeriksa stok atau memberi rekomendasi resmi.';
}

export function HelpChatWidget() {
  const { locale } = useLanguage();
  const english = locale === 'en';
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [typing, setTyping] = useState(false);
  const [messages, setMessages] = useState<Message[]>([{ id: 1, from: 'assistant', text: english
    ? 'Hi! I can guide you around SmartLend. What would you like to know?'
    : 'Halo! Saya bisa membantu menjelaskan alur di SmartLend. Mau tanya apa?' }]);
  const nextId = useRef(2);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const messagesRef = useRef<HTMLDivElement>(null);

  function closeChat() {
    setOpen(false);
    window.requestAnimationFrame(() => launcherRef.current?.focus());
  }

  useEffect(() => {
    const messagesElement = messagesRef.current;
    if (messagesElement) messagesElement.scrollTop = messagesElement.scrollHeight;
  }, [messages, typing, open]);
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') closeChat(); };
    window.addEventListener('keydown', onKeyDown);
    inputRef.current?.focus({ preventScroll: true });
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  function send(text: string) {
    const question = text.trim();
    if (!question || typing) return;
    setMessages(previous => [...previous, { id: nextId.current++, from: 'user', text: question }]);
    setDraft('');
    setTyping(true);
    window.setTimeout(() => {
      setMessages(previous => [...previous, { id: nextId.current++, from: 'assistant', text: answerFor(question, english) }]);
      setTyping(false);
    }, 520);
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) { event.preventDefault(); send(draft); }

  return <div className="sl-help-chat">
    {open && <section id="sl-chat-panel" className="sl-chat-panel" aria-label={english ? 'SmartLend help chat' : 'Chat bantuan SmartLend'}>
      <header className="sl-chat-header">
        <span className="sl-chat-bot"><Bot size={20} aria-hidden="true" /></span>
        <div className="sl-chat-heading"><strong>{english ? 'SmartLend assistant' : 'Asisten SmartLend'}</strong><span><i />{english ? 'Draft guide' : 'Panduan draft'}</span></div>
        <button type="button" className="sl-chat-close" aria-label={english ? 'Close chat' : 'Tutup chat'} onClick={closeChat}><X size={19} /></button>
      </header>
      <div className="sl-chat-draft-note"><Sparkles size={14} aria-hidden="true" />{english ? 'Early draft · answers are not AI-generated' : 'Draft awal · jawaban belum dibuat oleh AI'}</div>
      <div ref={messagesRef} className="sl-chat-messages" role="log" aria-live="polite" aria-relevant="additions text" tabIndex={0} aria-label={english ? 'Conversation messages' : 'Pesan percakapan'}>
        {messages.map(message => <div key={message.id} className={`sl-chat-row ${message.from === 'user' ? 'is-user' : ''}`}>
          {message.from === 'assistant' && <span className="sl-chat-avatar"><Bot size={15} aria-hidden="true" /></span>}
          <p className="sl-chat-bubble">{message.text}</p>
        </div>)}
        {messages.length === 1 && <div className="sl-chat-suggestions">{prompts.map((prompt, index) => <button key={prompt} type="button" onClick={() => send(english ? [
          'How do I borrow items?', 'How do I request a room?', 'Can the public rent a room?',
        ][index] : prompt)}>{english ? ['Borrow items', 'Request a room', 'Public room rental'][index] : prompt}</button>)}</div>}
        {messages.length > 1 && messages[messages.length - 1].from === 'assistant' && !typing && <div className="sl-chat-followups" aria-label={english ? 'Suggested questions' : 'Pertanyaan lanjutan'}>
          {(english ? ['How do I request a room?', 'What if an item is late or damaged?'] : ['Bagaimana cara mengajukan ruangan?', 'Apa konsekuensi jika barang terlambat atau rusak?']).map(prompt => <button key={prompt} type="button" onClick={() => send(prompt)}>{prompt}</button>)}
        </div>}
        {typing && <div className="sl-chat-row"><span className="sl-chat-avatar"><Bot size={15} aria-hidden="true" /></span><div className="sl-chat-typing" role="status" aria-label={english ? 'Preparing a draft reply' : 'Menyiapkan jawaban draft'}><i /><i /><i /></div></div>}
      </div>
      <form className="sl-chat-composer" onSubmit={onSubmit}>
        <label className="sr-only" htmlFor="sl-chat-input">{english ? 'Ask SmartLend' : 'Tanya SmartLend'}</label>
        <input id="sl-chat-input" ref={inputRef} value={draft} onChange={event => setDraft(event.target.value)} placeholder={english ? 'Ask about borrowing…' : 'Tanya soal peminjaman…'} maxLength={500} />
        <button type="submit" disabled={!draft.trim() || typing} aria-label={english ? 'Send message' : 'Kirim pesan'}><Send size={17} aria-hidden="true" /></button>
      </form>
    </section>}
    <button ref={launcherRef} type="button" className={`sl-chat-launcher ${open ? 'is-open' : ''}`} aria-label={english ? (open ? 'Close SmartLend chat' : 'Ask SmartLend') : (open ? 'Tutup chat SmartLend' : 'Tanya SmartLend')} aria-expanded={open} aria-controls="sl-chat-panel" onClick={() => open ? closeChat() : setOpen(true)}>
      {open ? <X size={21} aria-hidden="true" /> : <MessageCircle size={21} aria-hidden="true" />}
      <span>{open ? (english ? 'Close' : 'Tutup') : (english ? 'Ask SmartLend' : 'Tanya SmartLend')}</span>
    </button>
  </div>;
}
