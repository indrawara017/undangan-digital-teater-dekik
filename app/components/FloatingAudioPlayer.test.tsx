import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import React from 'react';
import '@testing-library/jest-dom';
import { FloatingAudioPlayer } from './FloatingAudioPlayer';

describe('FloatingAudioPlayer (WP5 lazy audio)', () => {
  const OriginalAudio = globalThis.Audio;

  afterEach(() => {
    globalThis.Audio = OriginalAudio;
    vi.restoreAllMocks();
  });

  it('tidak memuat audio sebelum interaksi saat autoPlay=false, dan memakai preload="none" saat diputar', async () => {
    const created: Array<{ preload: string; src: string; loop: boolean; play: ReturnType<typeof vi.fn>; pause: ReturnType<typeof vi.fn>; removeAttribute: ReturnType<typeof vi.fn> }> = [];

    class MockAudio {
      preload = 'auto';
      src = '';
      loop = false;
      volume = 1;
      currentTime = 0;
      play = vi.fn().mockResolvedValue(undefined);
      pause = vi.fn();
      removeAttribute = vi.fn();
      constructor() {
        created.push(this);
      }
    }

    globalThis.Audio = MockAudio as unknown as typeof Audio;

    render(<FloatingAudioPlayer audioUrl="https://cdn.example.com/music.mp3" autoPlay={false} />);

    // Tidak ada Audio dibuat sebelum pengguna menekan tombol
    expect(created).toHaveLength(0);

    fireEvent.click(screen.getByRole('button', { name: 'Putar musik latar' }));

    await waitFor(() => {
      expect(created).toHaveLength(1);
    });
    expect(created[0].preload).toBe('none');
    expect(created[0].src).toBe('https://cdn.example.com/music.mp3');
    expect(created[0].play).toHaveBeenCalledTimes(1);
  });
});
