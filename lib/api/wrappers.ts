import type { User } from '@supabase/supabase-js';
import type { NextRequest, NextResponse } from 'next/server';
import type { z } from 'zod';
import { supabase } from '@/lib/supabase';
import {
  checkRateLimit,
  extractClientIp,
  verifyAdminAccess,
} from '@/lib/supabase-server';
import { apiError } from './response';

export interface RateLimitOptions {
  namespace: string;
  maxRequests: number;
  windowMs: number;
  message?: string;
  keyResolver?: (req: Request | NextRequest) => string;
}

export interface AdminAuthContext {
  user: User;
  token: string;
}

export function withRateLimit<Args extends unknown[]>(
  options: RateLimitOptions,
  handler: (req: Request | NextRequest, ...args: Args) => Promise<NextResponse>,
) {
  return async (req: Request | NextRequest, ...args: Args): Promise<NextResponse> => {
    const key = options.keyResolver
      ? options.keyResolver(req)
      : extractClientIp(req.headers);

    if (!checkRateLimit(options.namespace, key, options.maxRequests, options.windowMs)) {
      return apiError(
        'RATE_LIMITED',
        options.message || 'Terlalu banyak permintaan. Mohon tunggu sebentar.',
        429,
      );
    }

    return handler(req, ...args);
  };
}

export function withAdminAuth<Args extends unknown[]>(
  handler: (
    req: Request | NextRequest,
    auth: AdminAuthContext,
    ...args: Args
  ) => Promise<NextResponse>,
) {
  return async (req: Request | NextRequest, ...args: Args): Promise<NextResponse> => {
    const authHeader = req.headers.get('authorization');
    const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : undefined;

    if (!token) {
      return apiError(
        'UNAUTHORIZED',
        'Unauthorized: Sesi admin terautentikasi diperlukan.',
        401,
      );
    }

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser(token);

    if (authError || !user) {
      return apiError(
        'UNAUTHORIZED',
        'Unauthorized: Sesi admin terautentikasi diperlukan.',
        401,
      );
    }

    const adminCheck = await verifyAdminAccess(user);
    if (!adminCheck.allowed) {
      return apiError(
        'FORBIDDEN',
        `Forbidden: ${adminCheck.reason || 'Akses ditolak.'}`,
        403,
      );
    }

    return handler(req, { user, token }, ...args);
  };
}

export function withValidation<TSchema extends z.ZodType, Args extends unknown[]>(
  schema: TSchema,
  handler: (
    req: Request | NextRequest,
    data: z.infer<TSchema>,
    ...args: Args
  ) => Promise<NextResponse>,
) {
  return async (req: Request | NextRequest, ...args: Args): Promise<NextResponse> => {
    const rawBody = await req.json().catch(() => ({}));
    const parsed = schema.safeParse(rawBody);

    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return apiError(
        'VALIDATION_ERROR',
        firstIssue?.message || 'Input permintaan tidak valid.',
        400,
      );
    }

    return handler(req, parsed.data, ...args);
  };
}
