export const CACHE_TAGS = {
  events: 'events',
  merch: 'merch',
  members: 'members',
  sponsors: 'sponsors',
  settings: 'settings',
} as const;

export type CacheTag = (typeof CACHE_TAGS)[keyof typeof CACHE_TAGS];

export const ALL_CACHE_TAGS: readonly CacheTag[] = [
  CACHE_TAGS.events,
  CACHE_TAGS.merch,
  CACHE_TAGS.members,
  CACHE_TAGS.sponsors,
  CACHE_TAGS.settings,
];

export interface RevalidatePathTarget {
  path: string;
  type?: 'layout' | 'page';
}

const TAG_PATH_TARGETS: Record<CacheTag, readonly RevalidatePathTarget[]> = {
  events: [
    { path: '/' },
    { path: '/events' },
    { path: '/events/[slug]', type: 'page' },
    { path: '/events/[slug]/checkout', type: 'page' },
    { path: '/galeri' },
    { path: '/tentang' },
    { path: '/undangan/[slug]', type: 'page' },
    { path: '/sitemap.xml' },
  ],
  merch: [
    { path: '/' },
    { path: '/merchandise' },
    { path: '/merchandise/[slug]', type: 'page' },
    { path: '/events/[slug]', type: 'page' },
    { path: '/sitemap.xml' },
  ],
  members: [
    { path: '/' },
    { path: '/keturunan' },
    { path: '/events/[slug]', type: 'page' },
    { path: '/undangan/[slug]', type: 'page' },
  ],
  sponsors: [
    { path: '/' },
    { path: '/events/[slug]', type: 'page' },
    { path: '/undangan/[slug]', type: 'page' },
  ],
  settings: [
    { path: '/', type: 'layout' },
    { path: '/' },
    { path: '/tentang' },
    { path: '/faq' },
    { path: '/events/[slug]', type: 'page' },
    { path: '/events/[slug]/checkout', type: 'page' },
    { path: '/orders/[orderNumber]', type: 'page' },
    { path: '/merchandise' },
    { path: '/merchandise/[slug]', type: 'page' },
    { path: '/undangan/[slug]', type: 'page' },
  ],
};

export function isCacheTag(value: unknown): value is CacheTag {
  return (
    typeof value === 'string' &&
    (ALL_CACHE_TAGS as readonly string[]).includes(value)
  );
}

export function normalizeCacheTags(
  tags?: CacheTag | readonly CacheTag[] | null,
): CacheTag[] {
  if (!tags) return [...ALL_CACHE_TAGS];
  const list = Array.isArray(tags) ? tags : [tags];
  const unique = Array.from(new Set(list.filter(isCacheTag)));
  return unique.length > 0 ? unique : [...ALL_CACHE_TAGS];
}

export function getRevalidateTargetsForTags(
  tags: readonly CacheTag[],
): RevalidatePathTarget[] {
  const seen = new Set<string>();
  const targets: RevalidatePathTarget[] = [];

  for (const tag of tags) {
    for (const target of TAG_PATH_TARGETS[tag]) {
      const key = `${target.path}::${target.type ?? 'default'}`;
      if (!seen.has(key)) {
        seen.add(key);
        targets.push(target);
      }
    }
  }

  return targets;
}
