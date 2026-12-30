import { Play, Volume2, VolumeX } from 'lucide-react';
import { COLORING_PAGES } from '../game/coloringPages';
import { PageThumbnail } from './PageThumbnail';
import { StickerGridIcon } from './ToolIcons';

interface TitleScreenProps {
  completedCount: number;
  totalPages: number;
  totalStars: number;
  muted: boolean;
  onStart: () => void;
  onOpenLibrary: () => void;
  onToggleMute: () => void;
}

export function TitleScreen({
  completedCount,
  totalPages,
  muted,
  onStart,
  onOpenLibrary,
  onToggleMute,
}: TitleScreenProps) {
  const penguin = COLORING_PAGES.find((p) => p.id === 'penguin') ?? COLORING_PAGES[0];
  const rainbow = COLORING_PAGES.find((p) => p.id === 'rainbow') ?? COLORING_PAGES[1];

  return (
    <div className="relative flex h-full w-full flex-col items-center justify-between overflow-hidden bg-[#fffbf2]">
      {/* Bright royal blue paint-drip wave header matching Gallery screenshot */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-0">
        <svg viewBox="0 0 1440 210" preserveAspectRatio="none" className="h-32 w-full sm:h-40">
          <path
            d="M0,0 L1440,0 L1440,95 C1390,95 1375,165 1320,165 C1265,165 1250,100 1190,100 C1130,100 1120,185 1060,185 C1000,185 985,112 925,112 C865,112 848,155 795,155 C740,155 725,95 660,95 C595,95 578,195 515,195 C450,195 438,108 375,108 C312,108 298,170 240,170 C182,170 165,98 105,98 C50,98 35,148 0,148 Z"
            fill="#5584ff"
          />
        </svg>
      </div>

      {/* Top corners: Sound toggle */}
      <div className="relative z-10 flex w-full items-center justify-end px-5 pt-4 sm:px-8 sm:pt-5">
        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? 'Unmute ASMR sounds' : 'Mute ASMR sounds'}
          className="sticker-btn flex h-12 w-12 items-center justify-center rounded-2xl border-[3px] border-[#4292e0] bg-[#d9f0ff] text-[#1a4a85]"
        >
          {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
        </button>
      </div>

      {/* Center Playful Showcase */}
      <main className="relative z-10 flex w-full max-w-4xl flex-1 flex-col items-center justify-center px-5 pb-6 text-center">
        <h1 className="font-display text-5xl font-bold tracking-tight text-[#111111] drop-shadow-[0_3px_0_rgba(255,255,255,0.9)] sm:text-6xl md:text-7xl">
          Color Draw{' '}
          <span className="text-[#5584ff]">ASMR</span>
        </h1>

        <p className="mt-2.5 max-w-md text-base font-bold text-[#5c5f66] sm:text-lg">
          Trace the dotted lines, color with cute markers, and enjoy soothing sounds!
        </p>

        {/* Cute paired illustration preview cards */}
        <div className="mt-7 flex items-center justify-center gap-4 sm:gap-7">
          <button
            type="button"
            onClick={onStart}
            aria-label={`Play ${rainbow.title}`}
            className="gallery-card -rotate-3 overflow-hidden rounded-3xl p-2 sm:p-3"
          >
            <PageThumbnail page={rainbow} colored className="h-32 w-32 sm:h-44 sm:w-44" />
          </button>
          <button
            type="button"
            onClick={onStart}
            aria-label={`Play ${penguin.title}`}
            className="gallery-card rotate-3 overflow-hidden rounded-3xl p-2 sm:p-3"
          >
            <PageThumbnail page={penguin} colored className="h-32 w-32 sm:h-44 sm:w-44" />
          </button>
        </div>

        {/* Big chunky playful CTAs */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
          <button
            type="button"
            data-start="true"
            onClick={onStart}
            className="lime-dotted-btn flex min-h-14 items-center gap-2.5 whitespace-nowrap rounded-full px-10 py-3.5 font-display text-2xl font-bold text-white shadow-[0_6px_0_#39880c] transition hover:-translate-y-0.5 hover:brightness-105 active:translate-y-0.5"
            style={{ textShadow: '0 2px 0 #141414, -1.5px -1.5px 0 #141414, 1.5px -1.5px 0 #141414, -1.5px 1.5px 0 #141414, 1.5px 1.5px 0 #141414' }}
          >
            <Play className="h-6 w-6 fill-white stroke-[#141414] stroke-[2.2]" />
            PLAY
          </button>

          <button
            type="button"
            onClick={onOpenLibrary}
            aria-label="Gallery"
            className="sticker-btn flex min-h-14 items-center gap-2.5 whitespace-nowrap rounded-full border-[3.5px] border-[#4292e0] bg-white px-6 py-2.5 font-display text-xl font-bold text-[#2b6cb0]"
          >
            <span className="-ml-1 scale-75">
              <StickerGridIcon />
            </span>
            Gallery
          </button>
        </div>

        <p className="mt-5 text-sm font-bold text-[#6e7480] tabular-nums">
          {completedCount} of {totalPages} Levels Complete
        </p>
      </main>

      <footer className="relative z-10 pb-4 text-center text-xs font-bold text-[#7f8591]">
        Drag to trace &amp; color · Z undo · M mute
      </footer>
    </div>
  );
}
