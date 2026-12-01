'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { Music, Pause } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export function FloatingAudioPlayer({
  audioUrl,
  autoPlay = false,
}: {
  audioUrl: string;
  autoPlay?: boolean;
}) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasInteracted, setHasInteracted] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fadeIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const ensureAudio = useCallback(() => {
    if (!audioRef.current) {
      const audio = new Audio();
      audio.preload = 'none';
      audio.loop = true;
      audio.src = audioUrl;
      audioRef.current = audio;
    } else if (audioRef.current.src !== audioUrl) {
      audioRef.current.src = audioUrl;
    }
    return audioRef.current;
  }, [audioUrl]);

  useEffect(() => {
    if (!autoPlay) {
      return;
    }

    const audio = ensureAudio();
    audio.currentTime = 0;
    audio.volume = 0;

    const playPromise = audio.play();
    if (playPromise !== undefined) {
      playPromise
        .then(() => {
          setIsPlaying(true);
          setHasInteracted(true);

          let vol = 0;
          fadeIntervalRef.current = setInterval(() => {
            if (vol < 1) {
              vol = Math.min(1, vol + 0.02);
              if (audioRef.current) audioRef.current.volume = vol;
            } else if (fadeIntervalRef.current) {
              clearInterval(fadeIntervalRef.current);
              fadeIntervalRef.current = null;
            }
          }, 50);
        })
        .catch(() => {
          setIsPlaying(false);
        });
    }

    return () => {
      if (fadeIntervalRef.current) {
        clearInterval(fadeIntervalRef.current);
        fadeIntervalRef.current = null;
      }
      audio.pause();
      audio.removeAttribute('src');
      audioRef.current = null;
    };
  }, [audioUrl, autoPlay, ensureAudio]);

  useEffect(() => {
    return () => {
      if (fadeIntervalRef.current) {
        clearInterval(fadeIntervalRef.current);
      }
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.removeAttribute('src');
        audioRef.current = null;
      }
    };
  }, []);

  const togglePlay = () => {
    const audio = ensureAudio();

    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      audio.volume = 1;
      const playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise
          .then(() => setIsPlaying(true))
          .catch(() => setIsPlaying(false));
      } else {
        setIsPlaying(true);
      }
    }

    if (!hasInteracted) setHasInteracted(true);
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 flex items-center gap-3 pb-[env(safe-area-inset-bottom)]">
      <AnimatePresence>
        {!hasInteracted && (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 10, filter: 'blur(4px)' }}
            className="mac-glass-elevated px-3 py-1.5 text-content text-nano uppercase tracking-widest font-medium rounded-pill pointer-events-none"
          >
            Putar Musik
          </motion.div>
        )}
      </AnimatePresence>

      <button
        type="button"
        onClick={togglePlay}
        aria-label={isPlaying ? 'Jeda musik latar' : 'Putar musik latar'}
        className={`w-12 h-12 flex items-center justify-center rounded-pill shadow-elevated transition-all duration-200 border cursor-pointer ${
          isPlaying
            ? 'bg-primary text-primary-foreground border-primary'
            : 'mac-glass text-content hover:bg-glass-hover hover:border-line-strong'
        }`}
      >
        {isPlaying ? (
          <Pause className="w-5 h-5 fill-current" />
        ) : (
          <div className="relative flex items-center justify-center w-full h-full">
            <Music className="w-5 h-5 relative z-10" />
            {!hasInteracted && (
              <span className="absolute inset-0 rounded-pill border border-primary-border motion-safe:animate-ping" />
            )}
          </div>
        )}
      </button>
    </div>
  );
}
