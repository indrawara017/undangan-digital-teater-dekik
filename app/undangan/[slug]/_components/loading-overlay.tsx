'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

function SubtleTypingWord({ text, className }: { text: string; className: string }) {
  return (
    <motion.p
      initial={{ opacity: 0, scale: 0.96, filter: 'blur(8px)', y: 4 }}
      animate={{ opacity: 1, scale: 1, filter: 'blur(0px)', y: 0 }}
      exit={{ opacity: 0, scale: 1.04, filter: 'blur(6px)', y: -4 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className={`${className} uppercase`}
    >
      {text}
    </motion.p>
  );
}

export function TeaterSubtleTypingLoader() {
  const steps = [
    {
      text: 'Bersatu, Bersama dan Terus Berkarya',
      size: 'text-sm sm:text-xl md:text-2xl font-light tracking-[0.24em] text-content-secondary text-center',
    },
    {
      text: 'Teater Dekik',
      size: 'text-4xl sm:text-5xl md:text-6xl font-semibold font-cormorant tracking-[0.22em] text-transparent bg-clip-text bg-gradient-to-b from-content to-primary-content drop-shadow-[0_0_35px_var(--app-border-strong)]',
    },
  ];

  const [currentStep, setCurrentStep] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      setCurrentStep(1);
    }, 550);

    return () => clearTimeout(timer);
  }, []);

  const step = steps[currentStep];

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-page text-content p-6 overflow-hidden select-none">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,var(--app-border-strong)_0%,transparent_75%)] opacity-35 pointer-events-none" />

      <AnimatePresence mode="wait">
        <div key={currentStep} className="relative z-10 text-center px-4">
          <SubtleTypingWord text={step.text} className={step.size} />
        </div>
      </AnimatePresence>
    </div>
  );
}
