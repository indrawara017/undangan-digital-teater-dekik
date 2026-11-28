import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Teater Dekik — SMA Negeri 1 Kraksaan',
    short_name: 'Teater Dekik',
    description:
      'Portal resmi Teater Dekik (SMA Negeri 1 Kraksaan, berdiri 18 Juli 2010): jadwal pementasan, pemesanan tiket, galeri, dan merchandise.',
    start_url: '/',
    display: 'standalone',
    background_color: '#000000',
    theme_color: '#000000',
    icons: [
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
