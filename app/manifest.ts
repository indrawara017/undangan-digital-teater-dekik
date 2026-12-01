import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Teater Dekik SMAN 1 Kraksaan',
    short_name: 'Teater Dekik',
    description:
      'Teater Dekik adalah komunitas teater SMA Negeri 1 Kraksaan sejak 18 Juli 2010. Lihat jadwal pementasan, pesan tiket, galeri, merchandise, dan arsip naskah.',
    start_url: '/',
    display: 'standalone',
    background_color: '#000000',
    theme_color: '#000000',
    icons: [
      {
        src: '/icon-48.png',
        sizes: '48x48',
        type: 'image/png',
      },
      {
        src: '/icon-96.png',
        sizes: '96x96',
        type: 'image/png',
      },
      {
        src: '/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
      },
      {
        src: '/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
      },
    ],
  };
}
