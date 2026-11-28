import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Teater Dekik — SMA Negeri 1 Kraksaan',
    short_name: 'Teater Dekik',
    description:
      'Portal resmi Seni Drama Teater Dekik (SMA Negeri 1 Kraksaan, berdiri 18 Juli 2010): laboratorium kreatif seni peran, sastra, tata panggung, jadwal pementasan, dan e-tiket.',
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
