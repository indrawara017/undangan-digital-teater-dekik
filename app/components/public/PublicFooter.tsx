import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Mail, Phone } from 'lucide-react';
import { Instagram, Tiktok, Youtube } from '@/app/components/icons/SocialIcons';
import { getGlobalConfig, type GlobalConfig } from '@/lib/config';

const footerLinks = [
  {
    title: 'Navigasi',
    links: [
      { label: 'Beranda', href: '/' },
      { label: 'Pementasan', href: '/events' },
      { label: 'Merchandise', href: '/merchandise' },
      { label: 'Galeri', href: '/galeri' },
      { label: 'Keturunan Anggota', href: '/keturunan' },
      { label: 'Tentang Kami', href: '/tentang' },
    ],
  },
  {
    title: 'Layanan',
    links: [
      { label: 'Cek Pesanan', href: '/orders' },
      { label: 'FAQ', href: '/faq' },
      { label: 'Kontak', href: '/faq#kontak' },
      { label: 'Syarat & Ketentuan', href: '/faq#syarat' },
    ],
  },
];

export function PublicFooterContent({ config }: { config: GlobalConfig }) {
  const igHandle = (config.instagram || 'teater_dekik').replace(/^@/, '');
  const ytUrl = config.youtube
    ? config.youtube.startsWith('http')
      ? config.youtube
      : `https://youtube.com/@${config.youtube}`
    : 'https://youtube.com/@teaterdekik';
  const tiktokRaw = (config.tiktok || '').trim();
  const tiktokUrl = tiktokRaw
    ? tiktokRaw.startsWith('http')
      ? tiktokRaw
      : `https://tiktok.com/@${tiktokRaw.replace(/^@/, '')}`
    : null;
  const emailAddr = config.email || 'teaterdekik@gmail.com';
  const waNum = config.whatsapp || '6281234567890';

  const socialLinks = [
    { label: 'Instagram', href: `https://instagram.com/${igHandle}`, icon: Instagram },
    { label: 'YouTube', href: ytUrl, icon: Youtube },
    ...(tiktokUrl ? [{ label: 'TikTok', href: tiktokUrl, icon: Tiktok }] : []),
    { label: 'WhatsApp', href: `https://wa.me/${waNum}`, icon: Phone },
    { label: 'Email', href: `mailto:${emailAddr}`, icon: Mail },
  ];

  return (
    <footer className="relative bg-stage-noir text-stage-noir-ink border-t border-stage-noir-line">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-12">
          {/* Editorial Manifesto & Direct Contact */}
          <div className="md:col-span-2 lg:col-span-5 flex flex-col justify-between gap-8">
            <div>
              <Link
                href="/tentang"
                className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-stage-noir-ink hover:text-primary transition-colors"
              >
                <ArrowRight className="w-3.5 h-3.5" />
                <span>Tentang Teater Dekik</span>
              </Link>
              <p className="font-serif-editorial text-xl sm:text-2xl text-stage-noir-ink mt-4 max-w-md leading-snug">
                Laboratorium kreatif seni peran, sastra, dan tata panggung SMA Negeri 1 Kraksaan — membangun kepekaan sosial dan merawat nilai budaya di atas pentas.
              </p>
            </div>

            <div className="space-y-2 text-xs font-mono text-stage-noir-muted">
              <p>
                <a href={`mailto:${emailAddr}`} className="hover:text-stage-noir-ink transition-colors">
                  {emailAddr}
                </a>
              </p>
              <p>
                <a
                  href={`https://wa.me/${waNum}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-stage-noir-ink transition-colors"
                >
                  +{waNum}
                </a>
              </p>
            </div>
          </div>

          {/* Navigation Directories */}
          <div className="lg:col-span-4 grid grid-cols-2 gap-8">
            {footerLinks.map((group) => (
              <div key={group.title}>
                <h4 className="text-micro font-mono text-stage-noir-muted uppercase tracking-[0.2em] mb-4">
                  {group.title}
                </h4>
                <ul className="space-y-2.5">
                  {group.links.map((link) => (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        className="text-sm text-stage-noir-ink/85 hover:text-primary transition-colors"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          {/* Stacked Architectural Wordmark & Social */}
          <div className="lg:col-span-3 flex flex-col md:items-end justify-between gap-8">
            <div className="flex flex-row md:flex-row-reverse items-center gap-3.5 sm:gap-4 select-none">
              <Image
                src="/logo.png"
                alt="Logo Teater Dekik"
                width={64}
                height={64}
                className="size-12 sm:size-16 rounded-pill object-cover shrink-0 border-0 ring-0"
              />
              <div className="md:text-right leading-[0.88] tracking-tighter">
                <p className="text-3xl sm:text-4xl font-extrabold uppercase">Teater</p>
                <p className="text-3xl sm:text-4xl font-extrabold uppercase italic font-serif-editorial text-primary">
                  Dekik
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              {socialLinks.map((social) => (
                <a
                  key={social.label}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-[0.14em] text-stage-noir-muted hover:text-stage-noir-ink transition-colors"
                  aria-label={social.label}
                >
                  <social.icon className="w-3.5 h-3.5" />
                  <span>{social.label}</span>
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Gorki Chromatic Orchid Legal Strip */}
      <div className="bg-stage-orchid text-paper-ink px-4 sm:px-6 lg:px-8 pt-3.5 pb-20 lg:pb-4">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs font-medium">
          <p>&copy; {new Date().getFullYear()} Teater Dekik — Bersatu, Bersama dan Terus Berkarya</p>
          <p>Development by Indra Wardana</p>
        </div>
      </div>
    </footer>
  );
}

export async function PublicFooter({ config: passedConfig }: { config?: GlobalConfig }) {
  const config = passedConfig || (await getGlobalConfig());
  return <PublicFooterContent config={config} />;
}
