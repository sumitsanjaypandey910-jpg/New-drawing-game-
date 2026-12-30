import { ArrowRight, Download, RotateCcw, Star } from 'lucide-react';
import { formatDuration } from '../game/engine';
import type { CompletionSnapshot } from '../game/types';
import { StickerGridIcon } from './ToolIcons';

interface CompletionModalProps {
  snapshot: CompletionSnapshot;
  onNextPage: () => void;
  onColorAgain: () => void;
  onOpenLibrary: () => void;
}

export function CompletionModal({
  snapshot,
  onNextPage,
  onColorAgain,
  onOpenLibrary,
}: CompletionModalProps) {
  const handleDownload = () => {
    const a = document.createElement('a');
    a.href = snapshot.dataUrl;
    a.download = `level-${snapshot.levelNumber}-${snapshot.pageId}.png`;
    a.click();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#141414]/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="completion-title"
    >
      <div className="gallery-card flex w-full max-w-lg flex-col items-center rounded-[32px] border-[4px] border-[#5584ff] bg-white p-6 text-center sm:p-7">
        <div className="flex items-center gap-1.5" aria-label={`${snapshot.stars} out of 3 stars`}>
          {[1, 2, 3].map((n) => (
            <Star
              key={n}
              className={`h-8 w-8 ${
                n <= snapshot.stars
                  ? 'fill-[#ffd23b] stroke-[#d48b11] stroke-[2]'
                  : 'fill-[#f0f2f5] stroke-[#cbd5e1] stroke-[2]'
              }`}
            />
          ))}
        </div>

        <h2
          id="completion-title"
          className="mt-2 font-display text-3xl font-bold text-[#6669ff]"
        >
          amazing!
        </h2>
        <p className="text-base font-extrabold text-[#111111]">
          LEVEL {snapshot.levelNumber} · {snapshot.pageTitle}
        </p>

        {/* Preview */}
        <div className="mt-4 w-56 rounded-3xl border-[3.5px] border-[#cbdbe5] bg-white p-2 shadow-sm">
          <img
            src={snapshot.dataUrl}
            alt={`Finished ${snapshot.pageTitle} artwork`}
            className="block aspect-square w-full rounded-2xl object-contain"
          />
        </div>

        <div className="mt-4 flex items-center gap-5 text-sm font-extrabold text-[#5c6573] tabular-nums">
          <span>
            {snapshot.regionsCompleted}/{snapshot.totalRegions} Parts
          </span>
          <span aria-hidden="true">·</span>
          <span>{formatDuration(snapshot.timeSeconds)}</span>
        </div>

        <div className="mt-5 flex w-full flex-nowrap items-center justify-center gap-2">
          <button
            type="button"
            data-start="true"
            onClick={onNextPage}
            className="lime-dotted-btn flex min-h-12 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-5 py-2.5 font-display text-base font-bold text-white sm:text-lg"
            style={{ textShadow: '0 2px 0 #141414, -1px -1px 0 #141414, 1px -1px 0 #141414, -1px 1px 0 #141414, 1px 1px 0 #141414' }}
          >
            Next Level
            <ArrowRight className="h-4 w-4 stroke-[#141414] stroke-[3] sm:h-5 sm:w-5" />
          </button>

          <button
            type="button"
            onClick={handleDownload}
            className="sticker-btn flex min-h-12 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border-[3px] border-[#4292e0] bg-[#d9f0ff] px-3.5 py-2 text-sm font-extrabold text-[#1a4a85]"
          >
            <Download className="h-4 w-4" />
            Save
          </button>

          <button
            type="button"
            onClick={onColorAgain}
            className="sticker-btn flex min-h-12 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border-[3px] border-[#e05252] bg-[#ffdcdc] px-3.5 py-2 text-sm font-extrabold text-[#a82424]"
          >
            <RotateCcw className="h-4 w-4" />
            Redo
          </button>

          <button
            type="button"
            onClick={onOpenLibrary}
            aria-label="Open gallery"
            className="sticker-btn flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl"
          >
            <StickerGridIcon />
          </button>
        </div>
      </div>
    </div>
  );
}
