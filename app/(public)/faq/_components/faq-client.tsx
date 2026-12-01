'use client';

import { useState } from 'react';
import { MessageCircle, Mail, ChevronDown } from 'lucide-react';
import { Instagram } from '@/app/components/icons/SocialIcons';
import type { GlobalConfig } from '@/lib/config';

const faqData = [
  {
    category: 'Tiket & Pembayaran',
    items: [
      {
        q: 'Bagaimana cara membeli tiket?',
        a: 'Pilih pertunjukan di halaman Pementasan, klik Pesan Tiket, lalu lengkapi data pemesan untuk mendapatkan instruksi transfer bank.',
      },
      {
        q: 'Berapa batas waktu pembayaran?',
        a: 'Pesanan berlaku 24 jam. Jika melewati batas waktu, kuota tiket otomatis dikembalikan.',
      },
      {
        q: 'Bagaimana cara mengunggah bukti bayar dan mengambil E-Tiket?',
        a: 'Buka menu Cek Tiket menggunakan nomor pesanan Anda untuk mengunggah bukti transfer. Setelah diverifikasi admin, kode QR E-Tiket langsung aktif di halaman yang sama.',
      },
      {
        q: 'Apakah tiket bisa dialihkan atau direfund?',
        a: 'Tiket terkonfirmasi tidak dapat direfund, namun dapat dialihkan ke orang lain dengan menghubungi panitia.',
      },
    ],
  },
  {
    category: 'Saat Pertunjukan',
    items: [
      {
        q: 'Apa yang perlu ditunjukkan saat masuk venue?',
        a: 'Tunjukkan QR E-Tiket di ponsel Anda (baik pembeli tiket publik maupun tamu undangan digital) kepada panitia di pintu masuk.',
      },
      {
        q: 'Apakah boleh memotret atau merekam selama pementasan?',
        a: 'Demi kekhusyukan pertunjukan, pengambilan foto dan video tidak diperbolehkan. Dokumentasi resmi akan dibagikan di halaman Galeri.',
      },
    ],
  },
  {
    id: 'syarat',
    category: 'Syarat & Ketentuan',
    items: [
      {
        q: 'Ketentuan masuk ruangan pertunjukan',
        a: 'Satu kode QR hanya berlaku untuk satu kali pindai (single entry). Mohon hadir tepat waktu sebelum pintu teater ditutup.',
      },
    ],
  },
];

function AccordionItem({ question, answer }: { question: string; answer: string }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="border-b border-cobalt-line last:border-b-0">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="flex items-center justify-between gap-4 w-full py-4 text-left cursor-pointer group"
      >
        <span className="text-sm sm:text-base font-semibold text-paper-ink group-hover:text-cobalt transition-colors">
          {question}
        </span>
        <ChevronDown
          className={`w-4 h-4 text-cobalt shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>
      {open && (
        <p className="text-xs sm:text-sm text-paper-muted leading-relaxed pb-4 max-w-2xl">
          {answer}
        </p>
      )}
    </div>
  );
}

interface FAQClientProps {
  config?: GlobalConfig;
}

export function FAQClient({ config }: FAQClientProps) {
  const waNum = config?.whatsapp || '6281234567890';
  const igHandle = (config?.instagram || 'teater_dekik').replace(/^@/, '');
  const emailAddr = config?.email || 'teaterdekik@gmail.com';

  return (
    <div className="min-h-dvh">
      <section className="bg-stage-noir text-stage-noir-ink pt-28 sm:pt-36 pb-12 sm:pb-16 px-4 sm:px-8 border-b border-stage-noir-line">
        <div className="max-w-4xl mx-auto">
          <p className="text-micro font-mono tracking-[0.24em] text-primary uppercase mb-3">
            Pusat Bantuan
          </p>
          <h1 className="text-[clamp(2rem,5vw,3.75rem)] font-extrabold uppercase tracking-tight leading-[0.95]">
            Pertanyaan{' '}
            <span className="font-serif-editorial italic font-normal lowercase">
              umum
            </span>
          </h1>
        </div>
      </section>

      <section className="bg-paper text-paper-ink py-14 sm:py-20 px-4 sm:px-8">
        <div className="max-w-4xl mx-auto space-y-12">
          {faqData.map((section, sIdx) => (
            <section key={sIdx} id={section.id || undefined}>
              <h2 className="text-micro font-mono font-semibold text-cobalt uppercase tracking-[0.22em] pb-2 border-b border-cobalt-line">
                {section.category}
              </h2>
              <div>
                {section.items.map((item, idx) => (
                  <AccordionItem key={idx} question={item.q} answer={item.a} />
                ))}
              </div>
            </section>
          ))}

          {/* Contact Strip */}
          <section
            id="kontak"
            className="bg-stage-canary text-stage-block-ink p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6"
          >
            <div>
              <h2 className="font-serif-editorial text-2xl sm:text-3xl font-normal">
                Butuh Bantuan Langsung?
              </h2>
              <p className="text-xs sm:text-sm mt-1 opacity-85">
                Hubungi panitia Teater Dekik melalui kanal resmi.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <a
                href={`https://wa.me/${waNum}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-stage-noir text-stage-noir-ink text-xs font-mono uppercase tracking-[0.12em] hover:opacity-90 transition-opacity"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>WhatsApp</span>
              </a>
              <a
                href={`https://instagram.com/${igHandle}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 border border-stage-block-ink text-xs font-mono uppercase tracking-[0.12em] hover:bg-stage-noir hover:text-stage-noir-ink transition-colors"
              >
                <Instagram className="w-3.5 h-3.5" />
                <span>@{igHandle}</span>
              </a>
              <a
                href={`mailto:${emailAddr}`}
                className="inline-flex items-center gap-1.5 px-4 py-2 border border-stage-block-ink text-xs font-mono uppercase tracking-[0.12em] hover:bg-stage-noir hover:text-stage-noir-ink transition-colors"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>Email</span>
              </a>
            </div>
          </section>
        </div>
      </section>
    </div>
  );
}
