import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Bot, MessageCircle, Send, Sparkles, X } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageProvider';
import './help-chat-widget.css';

type Message = { id: number; from: 'assistant' | 'user'; text: string };

const prompts = [
  'Bagaimana cara meminjam barang?',
  'Bagaimana cara mengajukan peminjaman ruangan?',
  'Apa saja aturan peminjaman?',
];

function answerFor(question: string, english: boolean) {
  const q = question.toLowerCase();
  if (/aturan|syarat|ketentuan|rules|requirement/.test(q)) return english
    ? 'Check the current loan terms shown in the request form and follow the instructions for each item or room. This draft does not yet have an approved policy knowledge base, so please confirm specific rules with the SmartLend team.'
    : 'Periksa ketentuan terbaru yang tampil di formulir pengajuan dan ikuti instruksi untuk tiap barang atau ruangan. Draft ini belum terhubung ke basis pengetahuan kebijakan yang disahkan, jadi konfirmasi aturan khusus kepada pengelola SmartLend.';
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
  const inputRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => { endRef.current?.scrollIntoView({ block: 'end' }); }, [messages, typing, open]);
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKeyDown);
    inputRef.current?.focus();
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
        <button type="button" className="sl-chat-close" aria-label={english ? 'Close chat' : 'Tutup chat'} onClick={() => setOpen(false)}><X size={19} /></button>
      </header>
      <div className="sl-chat-draft-note"><Sparkles size={14} aria-hidden="true" />{english ? 'Early draft · answers are not AI-generated' : 'Draft awal · jawaban belum dibuat oleh AI'}</div>
      <div className="sl-chat-messages" role="log" aria-live="polite" aria-relevant="additions text">
        {messages.map(message => <div key={message.id} className={`sl-chat-row ${message.from === 'user' ? 'is-user' : ''}`}>
          {message.from === 'assistant' && <span className="sl-chat-avatar"><Bot size={15} aria-hidden="true" /></span>}
          <p className="sl-chat-bubble">{message.text}</p>
        </div>)}
        {messages.length === 1 && <div className="sl-chat-suggestions">{prompts.map((prompt, index) => <button key={prompt} type="button" onClick={() => send(english ? [
          'How do I borrow items?', 'How do I request a room?', 'What are the loan rules?',
        ][index] : prompt)}>{english ? ['Borrow items', 'Request a room', 'Loan rules'][index] : prompt}</button>)}</div>}
        {typing && <div className="sl-chat-row"><span className="sl-chat-avatar"><Bot size={15} aria-hidden="true" /></span><div className="sl-chat-typing" role="status" aria-label={english ? 'Preparing a draft reply' : 'Menyiapkan jawaban draft'}><i /><i /><i /></div></div>}
        <div ref={endRef} />
      </div>
      <form className="sl-chat-composer" onSubmit={onSubmit}>
        <label className="sr-only" htmlFor="sl-chat-input">{english ? 'Ask SmartLend' : 'Tanya SmartLend'}</label>
        <input id="sl-chat-input" ref={inputRef} value={draft} onChange={event => setDraft(event.target.value)} placeholder={english ? 'Ask about borrowing…' : 'Tanya soal peminjaman…'} maxLength={500} />
        <button type="submit" disabled={!draft.trim() || typing} aria-label={english ? 'Send message' : 'Kirim pesan'}><Send size={17} aria-hidden="true" /></button>
      </form>
    </section>}
    <button type="button" className={`sl-chat-launcher ${open ? 'is-open' : ''}`} aria-expanded={open} aria-controls="sl-chat-panel" onClick={() => setOpen(value => !value)}>
      {open ? <X size={21} aria-hidden="true" /> : <MessageCircle size={21} aria-hidden="true" />}
      <span>{open ? (english ? 'Close' : 'Tutup') : (english ? 'Ask SmartLend' : 'Tanya SmartLend')}</span>
    </button>
  </div>;
}
