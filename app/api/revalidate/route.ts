import { revalidatePath, revalidateTag } from 'next/cache';
import { NextResponse } from 'next/server';
import { apiError, withAdminAuth } from '@/lib/api';
import {
  ALL_CACHE_TAGS,
  getRevalidateTargetsForTags,
  isCacheTag,
  type CacheTag,
} from '@/lib/cache-tags';
import { resetGlobalConfigCache } from '@/lib/config';
import { resetPublicDataCaches } from '@/lib/public-data';

async function resolveRequestTags(
  request: Request,
): Promise<{ ok: true; tags: CacheTag[] } | { ok: false; response: NextResponse }> {
  const contentLength = request.headers.get('content-length');
  const contentType = request.headers.get('content-type') || '';

  if (contentLength === '0' || !contentType.toLowerCase().includes('application/json')) {
    return { ok: true, tags: [...ALL_CACHE_TAGS] };
  }

  let body: unknown = null;
  try {
    const raw = await request.text();
    if (!raw.trim()) {
      return { ok: true, tags: [...ALL_CACHE_TAGS] };
    }
    body = JSON.parse(raw);
  } catch {
    return {
      ok: false,
      response: apiError('INVALID_JSON', 'Format payload revalidasi tidak valid.', 400),
    };
  }

  if (!body || typeof body !== 'object' || !('tags' in body) || body.tags === undefined) {
    return { ok: true, tags: [...ALL_CACHE_TAGS] };
  }

  const rawTags = (body as { tags: unknown }).tags;
  if (!Array.isArray(rawTags)) {
    return {
      ok: false,
      response: apiError('INVALID_TAGS', 'Parameter tags harus berupa array string.', 400),
    };
  }

  if (rawTags.length === 0) {
    return { ok: true, tags: [...ALL_CACHE_TAGS] };
  }

  const validTags = Array.from(new Set(rawTags.filter(isCacheTag)));
  if (validTags.length === 0) {
    return {
      ok: false,
      response: apiError(
        'INVALID_TAGS',
        `Tag cache tidak dikenali. Gunakan salah satu dari: ${ALL_CACHE_TAGS.join(', ')}.`,
        400,
      ),
    };
  }

  return { ok: true, tags: validTags };
}

export const POST = withAdminAuth(async (request) => {
  try {
    const resolved = await resolveRequestTags(request);
    if (!resolved.ok) {
      return resolved.response;
    }

    const { tags } = resolved;

    resetGlobalConfigCache(tags);
    resetPublicDataCaches(tags);

    for (const tag of tags) {
      revalidateTag(tag, { expire: 0 });
    }

    for (const target of getRevalidateTargetsForTags(tags)) {
      if (target.type) {
        revalidatePath(target.path, target.type);
      } else {
        revalidatePath(target.path);
      }
    }

    return NextResponse.json({
      success: true,
      revalidatedTags: tags,
    });
  } catch (err) {
    console.error('[Revalidate API Error]:', err);
    return apiError('REVALIDATE_FAILED', 'Gagal menyegarkan cache publik.', 500);
  }
});
