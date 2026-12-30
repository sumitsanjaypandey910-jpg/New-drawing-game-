import { Home, Play, RotateCcw } from 'lucide-react';

interface PauseModalProps {
  levelNumber: number;
  pageTitle: string;
  onResume: () => void;
  onRestart: () => void;
  onLibrary: () => void;
  onTitle: () => void;
}

export function PauseModal({
  levelNumber,
  pageTitle,
  onResume,
  onRestart,
  onLibrary,
  onTitle,
}: PauseModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#141414]/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-title"
    >
      <div className="gallery-card flex w-full max-w-xs flex-col items-center rounded-[28px] border-[4px] border-[#ffd257] bg-white p-6 text-center">
        <h2 id="pause-title" className="font-display text-3xl font-bold text-[#111111]">
          Paused
        </h2>
        <p className="mt-1 text-sm font-extrabold text-[#5c6573]">
          LEVEL {levelNumber} · {pageTitle}
        </p>

        <div className="mt-5 flex w-full flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="lime-dotted-btn flex min-h-12 w-full items-center justify-center gap-2 rounded-full font-display text-lg font-bold text-white"
            style={{ textShadow: '0 2px 0 #141414, -1px -1px 0 #141414, 1px -1px 0 #141414, -1px 1px 0 #141414, 1px 1px 0 #141414' }}
          >
            <Play className="h-5 w-5 fill-white stroke-[#141414] stroke-[2.2]" />
            Resume
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="sticker-btn flex min-h-11 w-full items-center justify-center gap-2 rounded-full border-[3px] border-[#e05252] bg-[#ffdcdc] font-extrabold text-[#a82424]"
          >
            <RotateCcw className="h-4 w-4" />
            Restart Level
          </button>
          <button
            type="button"
            onClick={onLibrary}
            className="sticker-btn flex min-h-11 w-full items-center justify-center gap-2 rounded-full border-[3px] border-[#4292e0] bg-[#d9f0ff] font-extrabold text-[#1a4a85]"
          >
            Gallery
          </button>
          <button
            type="button"
            onClick={onTitle}
            className="mt-1 flex min-h-10 w-full items-center justify-center gap-1.5 rounded-full font-extrabold text-[#5c6573] hover:bg-[#f4f5f7]"
          >
            <Home className="h-4 w-4" />
            Home
          </button>
        </div>
      </div>
    </div>
  );
}
