'use client';

export function Loader({ text = 'Membuka Tirai...' }: { text?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-5 min-h-[45vh] w-full text-center animate-in fade-in duration-500">
      <div className="relative flex items-center justify-center w-14 h-14">
        <div className="absolute inset-0 rounded-pill border-t-2 border-l border-primary animate-[spin_1.6s_linear_infinite]" />
        <div className="absolute inset-2 rounded-pill border-r-2 border-b border-line-strong animate-[spin_2.2s_linear_reverse_infinite]" />
        <div className="h-2 w-2 rounded-pill bg-primary animate-pulse" />
      </div>
      <p className="text-xs sm:text-sm text-content-muted tracking-[0.18em] uppercase font-medium">
        {text}
      </p>
    </div>
  );
}

export function FullScreenLoader({ text }: { text?: string }) {
  return (
    <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-page">
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[360px] h-[360px] rounded-pill bg-primary-soft blur-[110px] pointer-events-none opacity-40" />
      <Loader text={text} />
    </div>
  );
}
