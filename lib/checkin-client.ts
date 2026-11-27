import { supabase } from '@/lib/supabase';

export interface CheckInApiResult {
  success: boolean;
  message: string;
  guestName?: string;
  category?: string;
  alreadyCheckedIn?: boolean;
  warning?: string;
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
  selectedEventId?: string
): Promise<CheckInApiResult> {
  const trimmed = (scannedCode || '').trim();
  if (!trimmed) {
    playCheckInAudio('buzz');
    return { success: false, message: 'Kode tiket kosong.' };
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
      message?: string;
      error?: string;
      guestName?: string;
      category?: string;
      warning?: string;
    };

    if (res.ok && json.success) {
      playCheckInAudio('chime');
      return {
        success: true,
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
        alreadyCheckedIn: true,
        message: json.message || 'Tiket sudah pernah di-scan sebelumnya.',
        guestName: json.guestName,
        category: json.category,
      };
    }

    playCheckInAudio('buzz');
    return {
      success: false,
      message: json.message || json.error || 'Tiket tidak valid atau tidak terdaftar.',
    };
  } catch (err: unknown) {
    playCheckInAudio('buzz');
    return {
      success: false,
      message:
        'Gagal menghubungi server check-in: ' +
        (err instanceof Error ? err.message : 'Coba lagi'),
    };
  }
}
