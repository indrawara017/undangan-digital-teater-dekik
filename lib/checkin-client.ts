import { supabase } from '@/lib/supabase';

export type CheckInStatusCode =
  | 'SUCCESS'
  | 'ALREADY_CHECKED_IN'
  | 'EVENT_MISMATCH'
  | 'INVALID_SIGNATURE'
  | 'NOT_FOUND'
  | 'UNPAID'
  | 'ERROR';

export interface CheckInApiResult {
  success: boolean;
  status?: CheckInStatusCode | string;
  message: string;
  guestName?: string;
  category?: string;
  alreadyCheckedIn?: boolean;
  checkedInAt?: string | null;
  warning?: string;
}

export interface CheckInGuidance {
  tone: 'success' | 'warning' | 'error';
  title: string;
  explanation: string;
  action: string;
}

export function getCheckInStatusGuidance(
  res: CheckInApiResult,
): CheckInGuidance {
  const normalizedStatus = (res.status || '').toUpperCase();

  if (res.alreadyCheckedIn || normalizedStatus === 'ALREADY_CHECKED_IN') {
    return {
      tone: 'warning',
      title: 'Tiket Sudah Dipakai',
      explanation:
        res.message ||
        'Tiket atau undangan ini sudah pernah dipindai masuk sebelumnya.',
      action:
        'Cocokkan identitas pengunjung atau hubungi koordinator gate sebelum mengizinkan masuk.',
    };
  }

  if (res.success) {
    return {
      tone: 'success',
      title: 'Check-In Berhasil',
      explanation: res.warning
        ? `Silakan masuk. Catatan: ${res.warning}`
        : 'Tiket sah dan berhasil dicatat hadir.',
      action: 'Persilakan penonton/tamu masuk ke area pertunjukan.',
    };
  }

  switch (normalizedStatus) {
    case 'EVENT_MISMATCH':
      return {
        tone: 'error',
        title: 'Salah Pementasan',
        explanation:
          'QR ini sah, tetapi terdaftar untuk jadwal atau judul pementasan lain.',
        action:
          'Periksa jadwal pada tiket pembeli atau ganti filter pementasan di halaman RSVP.',
      };
    case 'INVALID_SIGNATURE':
      return {
        tone: 'error',
        title: 'QR Tidak Asli / Rusak',
        explanation:
          'Tanda tangan digital pada kode QR tidak valid atau telah diubah.',
        action:
          'Minta pengunjung membuka ulang halaman E-Tiket resmi di ponselnya atau verifikasi nomor pesanan di meja panitia.',
      };
    case 'NOT_FOUND':
      return {
        tone: 'error',
        title: 'Tiket Tidak Ditemukan',
        explanation:
          'Kode tiket atau undangan ini tidak terdaftar dalam sistem.',
        action:
          'Pastikan kode yang diketik benar, atau arahkan pengunjung ke meja informasi panitia.',
      };
    case 'UNPAID':
      return {
        tone: 'warning',
        title: 'Pembayaran Belum Lunas',
        explanation:
          'Pesanan untuk tiket ini masih berstatus menunggu verifikasi atau belum lunas.',
        action:
          'Arahkan pembeli ke admin pesanan untuk konfirmasi pembayaran sebelum masuk.',
      };
    default:
      return {
        tone: 'error',
        title: 'Tiket Tidak Valid',
        explanation: res.message || 'Kode QR tidak dapat diproses oleh sistem.',
        action: 'Coba pindai ulang atau masukkan kode tiket secara manual di bawah.',
      };
  }
}

export function playCheckInAudio(type: 'chime' | 'buzz'): void {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    if (type === 'chime') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(1760, ctx.currentTime + 0.15);
      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.35);
    } else {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(160, ctx.currentTime);
      osc.frequency.setValueAtTime(130, ctx.currentTime + 0.1);
      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.3);
    }
  } catch {}
}

/**
 * Mengirim permintaan check-in tiket publik maupun undangan VIP ke API server.
 */
export async function submitTicketCheckIn(
  scannedCode: string,
  selectedEventId?: string,
): Promise<CheckInApiResult> {
  const trimmed = (scannedCode || '').trim();
  if (!trimmed) {
    playCheckInAudio('buzz');
    return { success: false, status: 'NOT_FOUND', message: 'Kode tiket kosong.' };
  }

  try {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    const token = session?.access_token;

    const res = await fetch('/api/tickets/checkin', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({
        scannedCode: trimmed,
        selectedEventId:
          selectedEventId && selectedEventId !== 'all' ? selectedEventId : undefined,
      }),
    });

    const json = (await res.json().catch(() => ({}))) as {
      success?: boolean;
      status?: string;
      code?: string;
      message?: string;
      error?: string;
      guestName?: string;
      category?: string;
      checkedInAt?: string | null;
      warning?: string;
    };

    if (res.ok && json.success) {
      playCheckInAudio('chime');
      return {
        success: true,
        status: 'SUCCESS',
        message: json.message || 'Check-in Berhasil!',
        guestName: json.guestName,
        category: json.category,
        warning: json.warning,
      };
    }

    if (json.status === 'ALREADY_CHECKED_IN') {
      playCheckInAudio('buzz');
      return {
        success: true,
        status: 'ALREADY_CHECKED_IN',
        alreadyCheckedIn: true,
        checkedInAt: json.checkedInAt,
        message: json.message || 'Tiket sudah pernah di-scan sebelumnya.',
        guestName: json.guestName,
        category: json.category,
      };
    }

    playCheckInAudio('buzz');
    return {
      success: false,
      status: json.status || json.code || (res.status === 404 ? 'NOT_FOUND' : 'ERROR'),
      message: json.message || json.error || 'Tiket tidak valid atau tidak terdaftar.',
      guestName: json.guestName,
      category: json.category,
    };
  } catch (err: unknown) {
    playCheckInAudio('buzz');
    return {
      success: false,
      status: 'ERROR',
      message:
        'Gagal menghubungi server check-in: ' +
        (err instanceof Error ? err.message : 'Coba lagi'),
    };
  }
}
