'use client';

import { useState, useEffect, useSyncExternalStore } from 'react';
import { motion } from 'framer-motion';

interface CountdownProps {
  targetDate: string | null;
}

const emptySubscribe = () => () => {};

export function Countdown({ targetDate }: CountdownProps) {
  const [timeLeft, setTimeLeft] = useState({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
  });
  const [isFinished, setIsFinished] = useState(false);
  const isMounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  useEffect(() => {
    if (!targetDate) return;

    const date = new Date(targetDate).getTime();
    if (isNaN(date)) return;

    const interval = setInterval(() => {
      const now = new Date().getTime();
      const distance = date - now;

      if (distance < 0) {
        clearInterval(interval);
        setIsFinished(true);
      } else {
        setTimeLeft({
          days: Math.floor(distance / (1000 * 60 * 60 * 24)),
          hours: Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
          minutes: Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60)),
          seconds: Math.floor((distance % (1000 * 60)) / 1000),
        });
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [targetDate]);

  if (!isMounted || !targetDate || isFinished) return null;

  const timeUnits = [
    { label: 'Hari', value: timeLeft.days },
    { label: 'Jam', value: timeLeft.hours },
    { label: 'Menit', value: timeLeft.minutes },
    { label: 'Detik', value: timeLeft.seconds },
  ];

  return (
    <div className="flex items-center justify-center gap-3 md:gap-6 mt-8 mb-4">
      {timeUnits.map((unit, idx) => (
        <motion.div
          key={unit.label}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 + idx * 0.1, duration: 0.5 }}
          className="mac-glass flex flex-col items-center justify-center w-16 h-16 md:w-20 md:h-20 rounded-control md:rounded-panel"
        >
          <span className="text-xl md:text-2xl font-semibold font-inter text-content tabular-nums">
            {String(unit.value).padStart(2, '0')}
          </span>
          <span className="text-nano md:text-xs text-content-muted uppercase tracking-widest mt-1">
            {unit.label}
          </span>
        </motion.div>
      ))}
    </div>
  );
}
