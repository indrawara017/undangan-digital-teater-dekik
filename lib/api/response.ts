import { NextResponse } from 'next/server';

export type ApiErrorStatus = 400 | 401 | 403 | 404 | 409 | 429 | 500;

export interface ApiErrorBody {
  success: false;
  code: string;
  message: string;
  /** Alias kompatibilitas mundur untuk klien lama yang membaca `error`. */
  error: string;
  [key: string]: unknown;
}

export function apiError(
  code: string,
  message: string,
  status: ApiErrorStatus,
  extra?: Record<string, unknown>,
): NextResponse<ApiErrorBody> {
  return NextResponse.json(
    {
      success: false,
      code,
      message,
      error: message,
      ...extra,
    },
    { status },
  );
}
