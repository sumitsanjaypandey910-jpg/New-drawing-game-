import { useMemo, useState } from 'react';
import { Check, Volume2, VolumeX } from 'lucide-react';
import { CATEGORY_LABELS } from '../game/coloringPages';
import type { ColoringPage, PageCategory, ProgressMap } from '../game/types';
import { PageThumbnail } from './PageThumbnail';

interface BookLibraryProps {
  pages: ColoringPage[];
  progressMap: ProgressMap;
  muted: boolean;
  onSelectPage: (pageId: string) => void;
  onBackTitle: () => void;
  onToggleMute: () => void;
}

export function BookLibrary({
  pages,
  progressMap,
  muted,
  onSelectPage,
  onBackTitle,
  onToggleMute,
}: BookLibraryProps) {
  const [filter, setFilter] = useState<'all' | PageCategory | 'gallery'>('all');

  const filteredPages = useMemo(() => {
    if (filter === 'all') return pages;
    if (filter === 'gallery') return pages.filter((p) => progressMap[p.id]?.completed);
    return pages.filter((p) => p.category === filter);
  }, [pages, filter, progressMap]);

  return (
    <div className="relative flex h-full w-full flex-col overflow-hidden bg-[#fffbf2]">
      {/* Exact Royal Blue Wavy Paint-Drip Header from Screenshot 4 */}
      <div className="relative shrink-0 bg-[#5584ff]">
        <div className="relative z-10 mx-auto flex w-full max-w-4xl items-center justify-between px-4 pt-5 pb-3 sm:px-6 sm:pt-6">
          {/* Chunky Polka-Dot Lime Green Back Arrow Button */}
          <button
            type="button"
            onClick={onBackTitle}
            aria-label="Back to title"
            className="lime-dotted-btn flex h-12 w-20 items-center justify-center rounded-full transition hover:scale-105 active:scale-95"
          >
            <svg viewBox="0 0 40 28" className="h-6 w-9" aria-hidden="true">
              <path
                d="M 16 4 L 5 14 L 16 24 L 16 18 L 35 18 L 35 10 L 16 10 Z"
                fill="#ffffff"
                stroke="#141414"
                strokeWidth="3.2"
                strokeLinejoin="round"
              />
            </svg>
          </button>

          <h1 className="font-display text-3xl font-bold tracking-wide text-white sm:text-4xl">
            Gallery
          </h1>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute ASMR sounds' : 'Mute ASMR sounds'}
            className="flex h-12 w-12 items-center justify-center rounded-2xl border-[3px] border-white/70 bg-white/20 text-white transition hover:bg-white/30"
          >
            {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
          </button>
        </div>

        {/* Playful dripping paint silhouette along the bottom of the blue header */}
        <svg
          viewBox="0 0 600 96"
          preserveAspectRatio="none"
          className="block h-14 w-full bg-[#fffbf2] sm:h-[74px]"
          aria-hidden="true"
        >
          <path
            d="M0,0 L600,0 L600,48 A14,14 0 0,1 572,48 L572,22 A14,14 0 0,0 544,22 L544,62 A15,15 0 0,1 514,62 L514,20 A14,14 0 0,0 486,20 L486,44 A15,15 0 0,1 456,44 L456,28 A13,13 0 0,0 430,28 L430,70 A15,15 0 0,1 400,70 L400,24 A14,14 0 0,0 372,24 L372,82 A15,15 0 0,1 342,82 L342,26 A14,14 0 0,0 314,26 L314,52 A14,14 0 0,1 286,52 L286,22 A13,13 0 0,0 260,22 L260,68 A15,15 0 0,1 230,68 L230,28 A14,14 0 0,0 202,28 L202,50 A14,14 0 0,1 174,50 L174,18 A13,13 0 0,0 148,18 L148,66 A15,15 0 0,1 118,66 L118,24 A14,14 0 0,0 90,24 L90,56 A15,15 0 0,1 60,56 L60,22 A14,14 0 0,0 32,22 L32,46 A16,16 0 0,1 0,46 Z"
            fill="#5584ff"
          />
        </svg>
      </div>

      {/* Simple clean category tab strip */}
      <div className="mx-auto flex w-full max-w-4xl items-center justify-center px-4 pt-2 pb-3">
        <div
          role="tablist"
          aria-label="Gallery categories"
          className="no-scrollbar flex items-center gap-1.5 overflow-x-auto rounded-full border-2 border-[#d4e2eb] bg-white p-1 shadow-xs"
        >
          {CATEGORY_LABELS.map((cat) => {
            const active = filter === cat.id;
            return (
              <button
                key={cat.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setFilter(cat.id)}
                className={`whitespace-nowrap rounded-full px-4 py-1.5 text-sm font-extrabold transition ${
                  active
                    ? 'bg-[#5584ff] text-white shadow-xs'
                    : 'text-[#5c6573] hover:text-[#111111]'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable rounded-square Gallery card grid matching Screenshot 4 */}
      <div className="flex-1 overflow-y-auto px-5 pt-2 pb-10 sm:px-8">
        <div className="mx-auto max-w-4xl">
          {filteredPages.length === 0 ? (
            <div className="gallery-card mx-auto mt-8 flex max-w-sm flex-col items-center rounded-3xl px-8 py-10 text-center">
              <p className="font-display text-2xl font-bold text-[#111111]">
                Nothing here yet!
              </p>
              <p className="mt-2 text-sm font-bold text-[#6e7480]">
                Finish coloring a level to earn its bright green checkmark badge.
              </p>
              <button
                type="button"
                onClick={() => setFilter('all')}
                className="mt-5 rounded-full bg-[#5584ff] px-6 py-2.5 text-sm font-extrabold text-white"
              >
                Show All Levels
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 md:grid-cols-4 sm:gap-7">
              {filteredPages.map((page) => {
                const record = progressMap[page.id];
                const isDone = Boolean(record?.completed);

                return (
                  <button
                    key={page.id}
                    type="button"
                    onClick={() => onSelectPage(page.id)}
                    aria-label={`Level ${page.levelNumber} ${page.title}${isDone ? ' completed' : ''}`}
                    className="group relative flex flex-col items-center text-center focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#5584ff]"
                  >
                    <div className="gallery-card relative aspect-square w-full overflow-hidden rounded-[26px] p-2">
                      {record?.thumbnailUrl ? (
                        <img
                          src={record.thumbnailUrl}
                          alt={`${page.title} completed artwork`}
                          className="h-full w-full rounded-2xl object-cover"
                        />
                      ) : (
                        <PageThumbnail
                          page={page}
                          colored
                          className="h-full w-full rounded-2xl transition duration-150 group-hover:scale-[1.03]"
                        />
                      )}
                    </div>

                    {/* Big chunky bright-green checkmark sticker badge on completed cards! */}
                    {isDone && (
                      <span
                        className="absolute -bottom-1 -right-1 flex h-12 w-12 items-center justify-center rounded-full border-[3.5px] border-[#111111] bg-[#76e52a] shadow-[0_3px_0_rgba(17,17,17,0.3)] sm:h-13 sm:w-13"
                        aria-hidden="true"
                      >
                        <Check className="h-7 w-7 stroke-[#111111] stroke-[4.5]" />
                      </span>
                    )}

                    <span className="mt-2.5 text-sm font-extrabold text-[#1c1e22]">
                      <span className="text-[#5584ff]">L{page.levelNumber}</span> · {page.title}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
