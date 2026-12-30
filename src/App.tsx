import { useCallback, useEffect, useState } from 'react';
import { BookLibrary } from './components/BookLibrary';
import { ColoringStudio } from './components/ColoringStudio';
import { CompletionModal } from './components/CompletionModal';
import { PauseModal } from './components/PauseModal';
import { TitleScreen } from './components/TitleScreen';
import { asmrAudio } from './game/asmrAudio';
import { COLORING_PAGES } from './game/coloringPages';
import {
  getCompletedPageCount,
  getNextPage,
  getTotalStars,
  loadProgressMap,
  saveProgressMap,
  screenToBodyState,
  STORAGE_KEY_AUDIO,
} from './game/engine';
import type { CompletionSnapshot, GameScreen, ProgressMap } from './game/types';

function readInitialAutostart(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('autostart') === '1';
}

function readInitialMuted(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(STORAGE_KEY_AUDIO) === 'muted';
  } catch {
    return false;
  }
}

export default function App() {
  const [screen, setScreen] = useState<GameScreen>(() =>
    readInitialAutostart() ? 'playing' : 'title'
  );
  const [activePageId, setActivePageId] = useState<string>(COLORING_PAGES[0].id);
  const [progressMap, setProgressMap] = useState<ProgressMap>(() => loadProgressMap());
  const [muted, setMuted] = useState<boolean>(() => readInitialMuted());
  const [completionSnapshot, setCompletionSnapshot] = useState<CompletionSnapshot | null>(null);
  const [studioKey, setStudioKey] = useState(0);

  const activePage =
    COLORING_PAGES.find((p) => p.id === activePageId) ?? COLORING_PAGES[0];

  // Mirror state machine to document.body.dataset.state
  useEffect(() => {
    document.body.dataset.state = screenToBodyState(screen);
  }, [screen]);

  // Sync audio mute state
  useEffect(() => {
    asmrAudio.setMuted(muted);
    try {
      window.localStorage.setItem(STORAGE_KEY_AUDIO, muted ? 'muted' : 'on');
    } catch {
      // Ignore storage errors
    }
  }, [muted]);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => !prev);
  }, []);

  const handleStart = useCallback(() => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    asmrAudio.playPaperTurn();
    setCompletionSnapshot(null);
    setScreen('playing');
  }, []);

  const handleOpenLibrary = useCallback(() => {
    asmrAudio.stopStroke();
    asmrAudio.playPaperTurn();
    setCompletionSnapshot(null);
    setScreen('library');
  }, []);

  const handleSelectPage = useCallback((pageId: string) => {
    asmrAudio.playPaperTurn();
    setActivePageId(pageId);
    setCompletionSnapshot(null);
    setStudioKey((k) => k + 1);
    setScreen('playing');
  }, []);

  const handlePause = useCallback(() => {
    asmrAudio.stopStroke();
    setScreen('paused');
  }, []);

  const handleResume = useCallback(() => {
    setScreen('playing');
  }, []);

  const handleRestartPage = useCallback(() => {
    asmrAudio.stopStroke();
    asmrAudio.playPaperTurn();
    setCompletionSnapshot(null);
    setStudioKey((k) => k + 1);
    setScreen('playing');
  }, []);

  const handleBackTitle = useCallback(() => {
    asmrAudio.stopStroke();
    asmrAudio.playPaperTurn();
    setCompletionSnapshot(null);
    setScreen('title');
  }, []);

  const handleComplete = useCallback(
    (snapshot: CompletionSnapshot) => {
      setCompletionSnapshot(snapshot);
      setProgressMap((prev) => {
        const existing = prev[snapshot.pageId];
        const next: ProgressMap = {
          ...prev,
          [snapshot.pageId]: {
            pageId: snapshot.pageId,
            completed: true,
            stars: Math.max(existing?.stars ?? 0, snapshot.stars),
            progress: Math.round((snapshot.regionsCompleted / Math.max(1, snapshot.totalRegions)) * 100),
            regionsCompleted: snapshot.regionsCompleted,
            totalRegions: snapshot.totalRegions,
            timeSeconds: snapshot.timeSeconds,
            completedAt: Date.now(),
            thumbnailUrl: snapshot.dataUrl,
          },
        };
        saveProgressMap(next);
        return next;
      });
      setScreen('gameover');
    },
    []
  );

  const handleNextPage = useCallback(() => {
    const next = getNextPage(COLORING_PAGES, activePageId);
    handleSelectPage(next.id);
  }, [activePageId, handleSelectPage]);

  // Global keyboard shortcuts: Enter/Space on title, Escape/P pause, M mute
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        handleToggleMute();
        return;
      }

      if (screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        handleStart();
        return;
      }

      if (screen === 'playing' && (e.key === 'Escape' || e.key === 'p' || e.key === 'P')) {
        e.preventDefault();
        handlePause();
        return;
      }

      if (screen === 'paused' && (e.key === 'Escape' || e.key === 'p' || e.key === 'P')) {
        e.preventDefault();
        handleResume();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handlePause, handleResume, handleStart, handleToggleMute, screen]);

  const completedCount = getCompletedPageCount(progressMap);
  const totalStars = getTotalStars(progressMap);

  return (
    <div className="h-full w-full overflow-hidden">
      {screen === 'title' && (
        <TitleScreen
          completedCount={completedCount}
          totalPages={COLORING_PAGES.length}
          totalStars={totalStars}
          muted={muted}
          onStart={handleStart}
          onOpenLibrary={handleOpenLibrary}
          onToggleMute={handleToggleMute}
        />
      )}

      {screen === 'library' && (
        <BookLibrary
          pages={COLORING_PAGES}
          progressMap={progressMap}
          muted={muted}
          onSelectPage={handleSelectPage}
          onBackTitle={handleBackTitle}
          onToggleMute={handleToggleMute}
        />
      )}

      {(screen === 'playing' || screen === 'paused' || screen === 'gameover') && (
        <ColoringStudio
          key={`${activePage.id}-${studioKey}`}
          page={activePage}
          muted={muted}
          onToggleMute={handleToggleMute}
          onBackLibrary={handleOpenLibrary}
          onPause={handlePause}
          onComplete={handleComplete}
        />
      )}

      {screen === 'paused' && (
        <PauseModal
          levelNumber={activePage.levelNumber}
          pageTitle={activePage.title}
          onResume={handleResume}
          onRestart={handleRestartPage}
          onLibrary={handleOpenLibrary}
          onTitle={handleBackTitle}
        />
      )}

      {screen === 'gameover' && completionSnapshot && (
        <CompletionModal
          snapshot={completionSnapshot}
          onNextPage={handleNextPage}
          onColorAgain={handleRestartPage}
          onOpenLibrary={handleOpenLibrary}
        />
      )}
    </div>
  );
}
