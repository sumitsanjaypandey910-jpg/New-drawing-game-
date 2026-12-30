import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Eraser, Home, RotateCcw, Volume2, VolumeX, X } from 'lucide-react';
import { asmrAudio } from '../game/asmrAudio';
import {
  advanceTraceProgress,
  BRUSH_SIZE_MULTIPLIER,
  calculatePageProgress,
  calculateStars,
  CANVAS_LOGICAL_SIZE,
  computeBrushRadius,
  computeCursorTilt,
  distanceBetween,
  hexToRgba,
  interpolateSegment,
  isRegionComplete,
  TOOLS,
} from '../game/engine';
import type {
  BrushSizeId,
  ColoringPage,
  ColoringPhase,
  CompletionSnapshot,
  PenThemeId,
  Point2D,
  ToolId,
} from '../game/types';
import { PageThumbnail } from './PageThumbnail';
import {
  FloatingToolCursor,
  StickerGearIcon,
  StickerGridIcon,
  StickerPencilIcon,
  StickerSkipIcon,
  StickerUndoIcon,
  ToolIcon,
} from './ToolIcons';

interface ColoringStudioProps {
  page: ColoringPage;
  muted: boolean;
  onToggleMute: () => void;
  onBackLibrary: () => void;
  onPause: () => void;
  onComplete: (snapshot: CompletionSnapshot) => void;
}

interface RegionCache {
  id: string;
  path2d: Path2D;
  totalLength: number;
  maskArea: number;
  centroid: Point2D;
  sampledPoints: Point2D[];
}

interface UndoEntry {
  regionIdx: number;
  paintData: ImageData;
  completedIds: string[];
}

interface BloomAnim {
  active: boolean;
  regionIdx: number;
  cx: number;
  cy: number;
  color: string;
  radius: number;
  maxRadius: number;
  alpha: number;
}

interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  shape: 'circle' | 'heart' | 'star';
}

const PARTICLE_POOL_SIZE = 96;
const MAX_UNDO = 12;
const MASK_SIZE = 120;
const BRUSH_SIZES: { id: BrushSizeId; label: string; dotPx: number }[] = [
  { id: 'sm', label: 'Small', dotPx: 8 },
  { id: 'md', label: 'Medium', dotPx: 12 },
  { id: 'lg', label: 'Large', dotPx: 18 },
];

const PEN_THEMES: { id: PenThemeId; label: string; dot: string }[] = [
  { id: 'classic', label: 'Classic', dot: '#ff9c38' },
  { id: 'bee', label: 'Bee', dot: '#35c2f2' },
  { id: 'space', label: 'Space', dot: '#587ee6' },
];

export function ColoringStudio({
  page,
  muted,
  onToggleMute,
  onBackLibrary,
  onPause,
  onComplete,
}: ColoringStudioProps) {
  const [phase, setPhase] = useState<ColoringPhase>('trace');
  const [tracePercent, setTracePercent] = useState(0);
  const [activeTool, setActiveTool] = useState<ToolId>('marker');
  const [activeColor, setActiveColor] = useState<string>(page.quickSwatches[0]);
  const [brushSize, setBrushSize] = useState<BrushSizeId>('md');
  const [penTheme, setPenTheme] = useState<PenThemeId>(page.defaultPenTheme ?? 'classic');
  const [completedCount, setCompletedCount] = useState(0);
  const [canUndo, setCanUndo] = useState(false);

  // Compact popovers triggered by the left sticker icons
  const [showToolsMenu, setShowToolsMenu] = useState(false);
  const [showSettingsMenu, setShowSettingsMenu] = useState(false);

  // Celebratory floating "amazing" text popup (matches Rainbow screenshot!)
  const [amazingBurstKey, setAmazingBurstKey] = useState<number>(0);

  const [cursorState, setCursorState] = useState({
    visible: false,
    x: 0,
    y: 0,
    tilt: -14,
    pressed: false,
  });

  const displayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const regionCanvasesRef = useRef<HTMLCanvasElement[]>([]);
  const hitCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const maskCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const regionCachesRef = useRef<RegionCache[]>([]);
  const detailPathsRef = useRef<
    { path2d: Path2D; strokeWidth: number; fill?: string; stroke?: string; opacity: number }[]
  >([]);
  const totalGuideLenRef = useRef(1200);
  const phaseRef = useRef<ColoringPhase>('trace');
  const traceProgressRef = useRef(0);
  const didTraceAllRef = useRef(false);
  const activeToolRef = useRef<ToolId>('marker');
  const activeColorRef = useRef<string>(page.quickSwatches[0]);
  const brushSizeRef = useRef<BrushSizeId>('md');
  const completedIdsRef = useRef<Set<string>>(new Set());
  const hoveredRegionIdxRef = useRef<number>(-1);
  const lockedRegionIdxRef = useRef<number>(-1);
  const isDrawingRef = useRef(false);
  const lastLogicalPosRef = useRef<Point2D | null>(null);
  const prevMidRef = useRef<Point2D | null>(null);
  const lastMoveTimeRef = useRef(0);
  const undoStackRef = useRef<UndoEntry[]>([]);
  const startTimeRef = useRef(Date.now());
  const finishTimerRef = useRef<number | null>(null);
  const dirtyRef = useRef(true);
  const rafRef = useRef<number | null>(null);
  const lastFrameRef = useRef(0);
  const bloomRef = useRef<BloomAnim>({
    active: false,
    regionIdx: -1,
    cx: 300,
    cy: 300,
    color: '#5584ff',
    radius: 0,
    maxRadius: 420,
    alpha: 0,
  });

  const particlesRef = useRef<Particle[]>(
    Array.from({ length: PARTICLE_POOL_SIZE }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      size: 6,
      life: 0,
      maxLife: 1,
      color: '#ff64c8',
      shape: 'heart',
    }))
  );
  const particleCursorRef = useRef(0);

  useEffect(() => {
    activeToolRef.current = activeTool;
  }, [activeTool]);
  useEffect(() => {
    activeColorRef.current = activeColor;
  }, [activeColor]);
  useEffect(() => {
    brushSizeRef.current = brushSize;
  }, [brushSize]);
  useEffect(() => {
    phaseRef.current = phase;
    dirtyRef.current = true;
  }, [phase]);

  const spawnCelebrationBurst = useCallback((x: number, y: number, color: string, count = 18) => {
    const pool = particlesRef.current;
    for (let i = 0; i < count; i++) {
      const idx = particleCursorRef.current;
      particleCursorRef.current = (idx + 1) % PARTICLE_POOL_SIZE;
      const p = pool[idx];
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const speed = 50 + Math.random() * 140;
      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed - 35;
      p.size = 5 + Math.random() * 6;
      p.life = 0;
      p.maxLife = 0.55 + Math.random() * 0.45;
      const palette = ['#ff55c4', '#a56eff', '#ffe047', '#ff80d0', color];
      p.color = palette[i % palette.length];
      p.shape = i % 3 === 0 ? 'heart' : i % 3 === 1 ? 'star' : 'circle';
    }
    dirtyRef.current = true;
  }, []);

  const buildArtworkDataUrl = useCallback((): string => {
    const out = document.createElement('canvas');
    out.width = CANVAS_LOGICAL_SIZE;
    out.height = CANVAS_LOGICAL_SIZE;
    const ctx = out.getContext('2d');
    if (!ctx) return '';

    ctx.fillStyle = page.backdropColor;
    ctx.fillRect(0, 0, CANVAS_LOGICAL_SIZE, CANVAS_LOGICAL_SIZE);

    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.lineWidth = 10;
    const caches = regionCachesRef.current;
    const canvases = regionCanvasesRef.current;

    for (let i = 0; i < caches.length; i++) {
      const rc = caches[i];
      ctx.save();
      ctx.fillStyle = page.backdropColor;
      ctx.fill(rc.path2d);
      const rCanvas = canvases[i];
      if (rCanvas) {
        ctx.clip(rc.path2d);
        ctx.drawImage(rCanvas, 0, 0, CANVAS_LOGICAL_SIZE, CANVAS_LOGICAL_SIZE);
      }
      ctx.restore();
      ctx.strokeStyle = page.inkColor;
      ctx.stroke(rc.path2d);
    }

    for (const d of detailPathsRef.current) {
      ctx.save();
      ctx.globalAlpha = d.opacity;
      if (d.fill) {
        ctx.fillStyle = d.fill;
        ctx.fill(d.path2d);
      }
      if (d.strokeWidth > 0) {
        ctx.strokeStyle = d.stroke ?? page.inkColor;
        ctx.lineWidth = d.strokeWidth;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.stroke(d.path2d);
      }
      ctx.restore();
    }

    return out.toDataURL('image/png');
  }, [page]);

  const finishAndShowcase = useCallback(() => {
    asmrAudio.stopStroke();
    asmrAudio.playPageComplete();
    const count = completedIdsRef.current.size;
    const total = page.regions.length;
    const timeSeconds = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000));
    onComplete({
      pageId: page.id,
      levelNumber: page.levelNumber,
      pageTitle: page.title,
      category: page.category,
      stars: calculateStars(count, total, didTraceAllRef.current),
      regionsCompleted: count,
      totalRegions: total,
      timeSeconds,
      dataUrl: buildArtworkDataUrl(),
    });
  }, [buildArtworkDataUrl, onComplete, page]);

  const measureRegionCoverage = useCallback((regionIdx: number): number => {
    const rCanvas = regionCanvasesRef.current[regionIdx];
    const maskCanvas = maskCanvasRef.current;
    const rc = regionCachesRef.current[regionIdx];
    if (!rCanvas || !maskCanvas || !rc || rc.maskArea < 8) return 0;

    const mctx = maskCanvas.getContext('2d', { willReadFrequently: true });
    if (!mctx) return 0;

    const scale = MASK_SIZE / CANVAS_LOGICAL_SIZE;
    mctx.clearRect(0, 0, MASK_SIZE, MASK_SIZE);
    mctx.save();
    mctx.scale(scale, scale);
    mctx.clip(rc.path2d);
    mctx.drawImage(rCanvas, 0, 0, CANVAS_LOGICAL_SIZE, CANVAS_LOGICAL_SIZE);
    mctx.restore();

    const img = mctx.getImageData(0, 0, MASK_SIZE, MASK_SIZE).data;
    let painted = 0;
    for (let i = 3; i < img.length; i += 4) {
      if (img[i] > 35) painted++;
    }
    return painted / rc.maskArea;
  }, []);

  useEffect(() => {
    if (finishTimerRef.current !== null) {
      window.clearTimeout(finishTimerRef.current);
      finishTimerRef.current = null;
    }

    const hitCanvas = document.createElement('canvas');
    hitCanvas.width = CANVAS_LOGICAL_SIZE;
    hitCanvas.height = CANVAS_LOGICAL_SIZE;
    hitCanvasRef.current = hitCanvas;

    const maskCanvas = document.createElement('canvas');
    maskCanvas.width = MASK_SIZE;
    maskCanvas.height = MASK_SIZE;
    maskCanvasRef.current = maskCanvas;

    regionCanvasesRef.current = page.regions.map(() => {
      const c = document.createElement('canvas');
      c.width = CANVAS_LOGICAL_SIZE;
      c.height = CANVAS_LOGICAL_SIZE;
      return c;
    });

    const mctx = maskCanvas.getContext('2d', { willReadFrequently: true });
    const tempSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const tempPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    tempSvg.appendChild(tempPath);

    const caches: RegionCache[] = [];
    let totalLen = 0;
    const scale = MASK_SIZE / CANVAS_LOGICAL_SIZE;

    for (const region of page.regions) {
      const p2d = new Path2D(region.path);
      tempPath.setAttribute('d', region.path);
      let len = 400;
      try {
        len = Math.max(40, tempPath.getTotalLength());
      } catch {
        len = 400;
      }

      const samples: Point2D[] = [];
      const sampleCount = Math.max(16, Math.min(200, Math.ceil(len / 7)));
      let cx = 0;
      let cy = 0;
      for (let i = 0; i <= sampleCount; i++) {
        const pt = tempPath.getPointAtLength((len * i) / sampleCount);
        samples.push({ x: pt.x, y: pt.y });
        cx += pt.x;
        cy += pt.y;
      }
      cx /= samples.length;
      cy /= samples.length;

      let maskArea = 100;
      if (mctx) {
        mctx.clearRect(0, 0, MASK_SIZE, MASK_SIZE);
        mctx.save();
        mctx.scale(scale, scale);
        mctx.fillStyle = '#000';
        mctx.fill(p2d);
        mctx.restore();
        const data = mctx.getImageData(0, 0, MASK_SIZE, MASK_SIZE).data;
        let area = 0;
        for (let i = 3; i < data.length; i += 4) {
          if (data[i] > 127) area++;
        }
        maskArea = Math.max(8, area);
      }

      caches.push({
        id: region.id,
        path2d: p2d,
        totalLength: len,
        maskArea,
        centroid: { x: cx, y: cy },
        sampledPoints: samples,
      });
      totalLen += len;
    }

    regionCachesRef.current = caches;
    totalGuideLenRef.current = Math.max(400, totalLen);

    detailPathsRef.current = page.details.map((d) => ({
      path2d: new Path2D(d.path),
      strokeWidth: d.strokeWidth ?? 6,
      fill: d.fill,
      stroke: d.stroke,
      opacity: d.opacity ?? 1,
    }));

    phaseRef.current = 'trace';
    setPhase('trace');
    traceProgressRef.current = 0;
    setTracePercent(0);
    didTraceAllRef.current = false;
    completedIdsRef.current = new Set();
    setCompletedCount(0);
    undoStackRef.current = [];
    setCanUndo(false);
    hoveredRegionIdxRef.current = -1;
    lockedRegionIdxRef.current = -1;
    setActiveColor(page.quickSwatches[0]);
    activeColorRef.current = page.quickSwatches[0];
    setPenTheme(page.defaultPenTheme ?? 'classic');
    setShowToolsMenu(false);
    setShowSettingsMenu(false);
    startTimeRef.current = Date.now();
    dirtyRef.current = true;

    return () => {
      asmrAudio.stopStroke();
      if (finishTimerRef.current !== null) {
        window.clearTimeout(finishTimerRef.current);
      }
    };
  }, [page]);

  const handleClearCanvas = useCallback(() => {
    asmrAudio.playPaperTurn();
    for (const c of regionCanvasesRef.current) {
      const pctx = c.getContext('2d', { willReadFrequently: true });
      pctx?.clearRect(0, 0, CANVAS_LOGICAL_SIZE, CANVAS_LOGICAL_SIZE);
    }
    undoStackRef.current = [];
    setCanUndo(false);
    completedIdsRef.current = new Set();
    setCompletedCount(0);
    setShowSettingsMenu(false);
    if (finishTimerRef.current !== null) {
      window.clearTimeout(finishTimerRef.current);
      finishTimerRef.current = null;
    }
    dirtyRef.current = true;
  }, []);

  const pushUndoSnapshot = useCallback((regionIdx: number) => {
    const rCanvas = regionCanvasesRef.current[regionIdx];
    if (!rCanvas) return;
    const pctx = rCanvas.getContext('2d', { willReadFrequently: true });
    if (!pctx) return;
    const paintData = pctx.getImageData(0, 0, CANVAS_LOGICAL_SIZE, CANVAS_LOGICAL_SIZE);
    const stack = undoStackRef.current;
    stack.push({
      regionIdx,
      paintData,
      completedIds: Array.from(completedIdsRef.current),
    });
    if (stack.length > MAX_UNDO) {
      stack.shift();
    }
    setCanUndo(stack.length > 0);
  }, []);

  const handleUndo = useCallback(() => {
    const stack = undoStackRef.current;
    if (!stack.length) return;
    const entry = stack.pop()!;
    const rCanvas = regionCanvasesRef.current[entry.regionIdx];
    const pctx = rCanvas?.getContext('2d', { willReadFrequently: true });
    pctx?.putImageData(entry.paintData, 0, 0);
    completedIdsRef.current = new Set(entry.completedIds);
    setCompletedCount(completedIdsRef.current.size);
    setCanUndo(stack.length > 0);
    asmrAudio.playPaperTurn();
    dirtyRef.current = true;
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.key === 'z' || e.key === 'Z') && (e.ctrlKey || e.metaKey || (!e.altKey && !e.shiftKey))) {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA') return;
        e.preventDefault();
        handleUndo();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleUndo]);

  const hitTestRegion = useCallback((x: number, y: number): number => {
    const hitCanvas = hitCanvasRef.current;
    const ctx = hitCanvas?.getContext('2d');
    if (!ctx) return -1;
    const caches = regionCachesRef.current;
    for (let i = caches.length - 1; i >= 0; i--) {
      if (ctx.isPointInPath(caches[i].path2d, x, y)) {
        return i;
      }
    }
    return -1;
  }, []);

  const stampBrushPoint = useCallback((x: number, y: number, radius: number, regionIdx: number) => {
    const rCanvas = regionCanvasesRef.current[regionIdx];
    const rc = regionCachesRef.current[regionIdx];
    if (!rCanvas || !rc) return;
    const ctx = rCanvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    const tool = activeToolRef.current;
    const color = activeColorRef.current;

    ctx.save();
    ctx.clip(rc.path2d);

    if (tool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = 'rgba(0,0,0,1)';
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
    } else if (tool === 'marker') {
      // Vivid juicy marker fill just like the screenshots!
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(x, y, radius * 1.15, radius * 0.9, -0.4, 0, Math.PI * 2);
      ctx.fill();
    } else if (tool === 'pencil') {
      ctx.fillStyle = hexToRgba(color, 0.36);
      for (let i = 0; i < 6; i++) {
        const ang = Math.random() * Math.PI * 2;
        const dist = Math.random() * radius;
        ctx.fillRect(x + Math.cos(ang) * dist, y + Math.sin(ang) * dist, 2.5, 2.2);
      }
      ctx.fillStyle = hexToRgba(color, 0.32);
      ctx.beginPath();
      ctx.arc(x, y, radius * 0.6, 0, Math.PI * 2);
      ctx.fill();
    } else if (tool === 'crayon') {
      ctx.fillStyle = hexToRgba(color, 0.56);
      for (let i = 0; i < 8; i++) {
        const ox = (Math.random() - 0.5) * radius * 1.4;
        const oy = (Math.random() - 0.5) * radius * 1.4;
        ctx.beginPath();
        ctx.arc(x + ox, y + oy, 2 + Math.random() * 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (tool === 'watercolor') {
      const grad = ctx.createRadialGradient(x, y, radius * 0.12, x, y, radius * 1.2);
      grad.addColorStop(0, hexToRgba(color, 0.22));
      grad.addColorStop(0.7, hexToRgba(color, 0.12));
      grad.addColorStop(1, hexToRgba(color, 0));
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, radius * 1.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (tool === 'glitter') {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, y, radius * 0.78, 0, Math.PI * 2);
      ctx.fill();
      for (let i = 0; i < 4; i++) {
        const ang = Math.random() * Math.PI * 2;
        const d = Math.random() * radius * 0.95;
        ctx.fillStyle = i % 2 === 0 ? '#ffffff' : '#ffe047';
        ctx.fillRect(x + Math.cos(ang) * d, y + Math.sin(ang) * d, 3, 3);
      }
    }

    ctx.restore();
    dirtyRef.current = true;
  }, []);

  const markRegionComplete = useCallback(
    (regionIdx: number, fillColor?: string, origin?: Point2D) => {
      const rc = regionCachesRef.current[regionIdx];
      const rCanvas = regionCanvasesRef.current[regionIdx];
      if (!rc || !rCanvas) return;

      const wasDone = completedIdsRef.current.has(rc.id);
      if (fillColor) {
        const ctx = rCanvas.getContext('2d', { willReadFrequently: true });
        if (ctx) {
          ctx.save();
          ctx.clip(rc.path2d);
          ctx.fillStyle = fillColor;
          ctx.fillRect(0, 0, CANVAS_LOGICAL_SIZE, CANVAS_LOGICAL_SIZE);
          ctx.restore();
        }
      }

      if (!wasDone) {
        completedIdsRef.current.add(rc.id);
        const newCount = completedIdsRef.current.size;
        setCompletedCount(newCount);
        asmrAudio.playRegionComplete();
        const cx = origin?.x ?? rc.centroid.x;
        const cy = origin?.y ?? rc.centroid.y;
        spawnCelebrationBurst(cx, cy, fillColor ?? activeColorRef.current, 18);

        if (newCount === Math.ceil(page.regions.length / 2) || newCount === page.regions.length) {
          setAmazingBurstKey((k) => k + 1);
        }

        if (newCount >= page.regions.length && finishTimerRef.current === null) {
          finishTimerRef.current = window.setTimeout(() => {
            finishTimerRef.current = null;
            finishAndShowcase();
          }, 950);
        }
      }
      dirtyRef.current = true;
    },
    [finishAndShowcase, page.regions.length, spawnCelebrationBurst]
  );

  const getPointerCoords = useCallback((clientX: number, clientY: number) => {
    const canvas = displayCanvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const cssX = clientX - rect.left;
    const cssY = clientY - rect.top;
    return {
      cssX,
      cssY,
      lx: (cssX / rect.width) * CANVAS_LOGICAL_SIZE,
      ly: (cssY / rect.height) * CANVAS_LOGICAL_SIZE,
    };
  }, []);

  const advanceTrace = useCallback(
    (travelDist: number) => {
      const next = advanceTraceProgress(
        traceProgressRef.current,
        travelDist,
        totalGuideLenRef.current
      );
      traceProgressRef.current = next;
      setTracePercent(Math.round(next * 100));
      dirtyRef.current = true;

      if (next >= 1 && phaseRef.current === 'trace') {
        phaseRef.current = 'color';
        setPhase('color');
        didTraceAllRef.current = true;
        asmrAudio.stopStroke();
        asmrAudio.playTraceComplete();
        spawnCelebrationBurst(300, 300, '#ff64c8', 24);
        setAmazingBurstKey((k) => k + 1);
        isDrawingRef.current = false;
      }
    },
    [spawnCelebrationBurst]
  );

  const handleSkipAction = useCallback(() => {
    if (phaseRef.current === 'trace') {
      traceProgressRef.current = 1;
      setTracePercent(100);
      phaseRef.current = 'color';
      setPhase('color');
      asmrAudio.playTraceComplete();
      dirtyRef.current = true;
    } else {
      finishAndShowcase();
    }
  }, [finishAndShowcase]);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      setShowToolsMenu(false);
      setShowSettingsMenu(false);
      const coords = getPointerCoords(e.clientX, e.clientY);
      if (!coords) return;
      e.currentTarget.setPointerCapture(e.pointerId);

      isDrawingRef.current = true;
      lastLogicalPosRef.current = { x: coords.lx, y: coords.ly };
      prevMidRef.current = { x: coords.lx, y: coords.ly };
      lastMoveTimeRef.current = performance.now();

      setCursorState({
        visible: true,
        x: coords.cssX,
        y: coords.cssY,
        tilt: -10,
        pressed: true,
      });

      if (phaseRef.current === 'trace') {
        asmrAudio.startStroke('fineliner');
        advanceTrace(36);
        return;
      }

      const regionIdx = hitTestRegion(coords.lx, coords.ly);
      lockedRegionIdxRef.current = regionIdx;
      hoveredRegionIdxRef.current = regionIdx;
      if (regionIdx < 0) return;

      pushUndoSnapshot(regionIdx);

      if (activeToolRef.current === 'bucket') {
        bloomRef.current = {
          active: true,
          regionIdx,
          cx: coords.lx,
          cy: coords.ly,
          color: activeColorRef.current,
          radius: 12,
          maxRadius: 420,
          alpha: 1,
        };
        asmrAudio.playBucketFill();
        markRegionComplete(regionIdx, activeColorRef.current, { x: coords.lx, y: coords.ly });
        isDrawingRef.current = false;
        return;
      }

      asmrAudio.startStroke(activeToolRef.current);
      const r = computeBrushRadius(activeToolRef.current, brushSizeRef.current, 0.2);
      stampBrushPoint(coords.lx, coords.ly, r, regionIdx);
    },
    [advanceTrace, getPointerCoords, hitTestRegion, markRegionComplete, pushUndoSnapshot, stampBrushPoint]
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      const coords = getPointerCoords(e.clientX, e.clientY);
      if (!coords) return;

      const now = performance.now();
      const prev = lastLogicalPosRef.current;
      const dx = prev ? coords.lx - prev.x : 0;
      const dy = prev ? coords.ly - prev.y : 0;
      const dt = Math.max(1, now - lastMoveTimeRef.current);
      const dist = prev ? distanceBetween(prev, { x: coords.lx, y: coords.ly }) : 0;
      const speed = dist / dt;

      setCursorState({
        visible: true,
        x: coords.cssX,
        y: coords.cssY,
        tilt: computeCursorTilt(dx, dy, isDrawingRef.current),
        pressed: isDrawingRef.current,
      });

      if (!isDrawingRef.current) {
        if (phaseRef.current === 'color') {
          const hit = hitTestRegion(coords.lx, coords.ly);
          if (hit !== hoveredRegionIdxRef.current) {
            hoveredRegionIdxRef.current = hit;
            dirtyRef.current = true;
          }
        }
        return;
      }

      lastLogicalPosRef.current = { x: coords.lx, y: coords.ly };
      lastMoveTimeRef.current = now;

      if (phaseRef.current === 'trace') {
        asmrAudio.updateStroke(speed, dist);
        advanceTrace(dist * 1.55);
        return;
      }

      const regionIdx = lockedRegionIdxRef.current;
      if (regionIdx < 0) return;

      asmrAudio.updateStroke(speed, dist);
      const radius = computeBrushRadius(activeToolRef.current, brushSizeRef.current, speed);
      const mid: Point2D = prev
        ? { x: (prev.x + coords.lx) * 0.5, y: (prev.y + coords.ly) * 0.5 }
        : { x: coords.lx, y: coords.ly };
      const from = prevMidRef.current ?? prev ?? { x: coords.lx, y: coords.ly };
      const step = Math.max(2.2, radius * 0.24);
      const pts = interpolateSegment(from, mid, step, prev ?? undefined);
      for (const pt of pts) {
        stampBrushPoint(pt.x, pt.y, radius, regionIdx);
      }
      prevMidRef.current = mid;
    },
    [advanceTrace, getPointerCoords, hitTestRegion, stampBrushPoint]
  );

  const handlePointerUp = useCallback(() => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    asmrAudio.stopStroke();
    setCursorState((prev) => ({ ...prev, pressed: false }));

    if (phaseRef.current === 'color' && lockedRegionIdxRef.current >= 0) {
      const idx = lockedRegionIdxRef.current;
      const rc = regionCachesRef.current[idx];
      if (rc) {
        if (activeToolRef.current === 'eraser') {
          const cov = measureRegionCoverage(idx);
          if (!isRegionComplete(cov) && completedIdsRef.current.has(rc.id)) {
            completedIdsRef.current.delete(rc.id);
            setCompletedCount(completedIdsRef.current.size);
          }
        } else {
          const cov = measureRegionCoverage(idx);
          if (isRegionComplete(cov) && !completedIdsRef.current.has(rc.id)) {
            markRegionComplete(idx, activeColorRef.current);
          }
        }
      }
    }
    lockedRegionIdxRef.current = -1;
    lastLogicalPosRef.current = null;
    prevMidRef.current = null;
  }, [markRegionComplete, measureRegionCoverage]);

  const handlePointerLeave = useCallback(() => {
    hoveredRegionIdxRef.current = -1;
    setCursorState((prev) => ({ ...prev, visible: false, pressed: false }));
    dirtyRef.current = true;
    if (isDrawingRef.current) handlePointerUp();
  }, [handlePointerUp]);

  // Render loop on pure crisp white canvas with thick cartoon outlines & heart/star bursts
  useEffect(() => {
    const canvas = displayCanvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = CANVAS_LOGICAL_SIZE * dpr;
    canvas.height = CANVAS_LOGICAL_SIZE * dpr;

    const drawHeart = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number) => {
      ctx.beginPath();
      ctx.moveTo(x, y + r * 0.45);
      ctx.bezierCurveTo(x - r, y - r * 0.2, x - r * 0.85, y - r, x, y - r * 0.45);
      ctx.bezierCurveTo(x + r * 0.85, y - r, x + r, y - r * 0.2, x, y + r * 0.45);
      ctx.fill();
    };

    const drawStar = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number) => {
      ctx.beginPath();
      for (let k = 0; k < 10; k++) {
        const rad = k % 2 === 0 ? r : r * 0.45;
        const ang = (Math.PI * k) / 5 - Math.PI / 2;
        const px = x + Math.cos(ang) * rad;
        const py = y + Math.sin(ang) * rad;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    };

    const render = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - (lastFrameRef.current || now)) / 1000));
      lastFrameRef.current = now;

      let animActive = false;
      const pool = particlesRef.current;
      for (let i = 0; i < pool.length; i++) {
        const p = pool[i];
        if (!p.active) continue;
        p.life += dt;
        if (p.life >= p.maxLife) {
          p.active = false;
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 120 * dt;
        p.vx *= 0.96;
        animActive = true;
      }

      const bloom = bloomRef.current;
      if (bloom.active) {
        bloom.radius += 1200 * dt;
        bloom.alpha = Math.max(0, 1 - bloom.radius / bloom.maxRadius);
        if (bloom.radius >= bloom.maxRadius) bloom.active = false;
        animActive = true;
      }

      if (dirtyRef.current || animActive) {
        dirtyRef.current = false;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.save();
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, CANVAS_LOGICAL_SIZE, CANVAS_LOGICAL_SIZE);

          const caches = regionCachesRef.current;
          const rCanvases = regionCanvasesRef.current;
          ctx.lineJoin = 'round';
          ctx.lineCap = 'round';

          if (phaseRef.current === 'trace') {
            // Iconic round grey dotted trace guide matching Earth Globe screenshot!
            for (const rc of caches) {
              ctx.save();
              ctx.fillStyle = '#ffffff';
              ctx.fill(rc.path2d);
              ctx.setLineDash([0.5, 22]);
              ctx.strokeStyle = '#bcbcbc';
              ctx.lineWidth = 10;
              ctx.stroke(rc.path2d);
              ctx.restore();
            }

            // Bold solid black ink tracing smoothly as you drag
            let budget = traceProgressRef.current * totalGuideLenRef.current;
            let nibPos: Point2D | null = null;
            ctx.strokeStyle = page.inkColor;
            ctx.lineWidth = 10;

            for (const rc of caches) {
              if (budget <= 0) break;
              if (budget >= rc.totalLength) {
                ctx.fillStyle = '#ffffff';
                ctx.fill(rc.path2d);
                ctx.stroke(rc.path2d);
                budget -= rc.totalLength;
                nibPos = rc.sampledPoints[rc.sampledPoints.length - 1] ?? null;
              } else {
                const ratio = budget / rc.totalLength;
                const count = Math.max(2, Math.floor(ratio * rc.sampledPoints.length));
                ctx.beginPath();
                ctx.moveTo(rc.sampledPoints[0].x, rc.sampledPoints[0].y);
                for (let i = 1; i < count; i++) {
                  ctx.lineTo(rc.sampledPoints[i].x, rc.sampledPoints[i].y);
                }
                ctx.stroke();
                nibPos = rc.sampledPoints[count - 1];
                budget = 0;
              }
            }

            // Small sky-blue indicator dot at start / leading edge
            const dotPt = nibPos ?? caches[0]?.sampledPoints[0];
            if (dotPt) {
              ctx.fillStyle = '#2ec3ff';
              ctx.beginPath();
              ctx.arc(dotPt.x, dotPt.y, 10, 0, Math.PI * 2);
              ctx.fill();
              ctx.strokeStyle = '#ffffff';
              ctx.lineWidth = 3.5;
              ctx.stroke();
            }
          } else {
            // Color phase: razor-sharp back-to-front layered regions with thick bold black outlines
            for (let i = 0; i < caches.length; i++) {
              const rc = caches[i];
              ctx.save();
              ctx.fillStyle = '#ffffff';
              ctx.fill(rc.path2d);

              if (i === hoveredRegionIdxRef.current) {
                ctx.fillStyle = hexToRgba(activeColorRef.current, 0.08);
                ctx.fill(rc.path2d);
              }

              const rCanvas = rCanvases[i];
              if (rCanvas) {
                ctx.save();
                ctx.clip(rc.path2d);
                ctx.drawImage(rCanvas, 0, 0, CANVAS_LOGICAL_SIZE, CANVAS_LOGICAL_SIZE);
                if (bloom.active && bloom.regionIdx === i) {
                  ctx.strokeStyle = hexToRgba('#ffffff', bloom.alpha * 0.65);
                  ctx.lineWidth = 12;
                  ctx.beginPath();
                  ctx.arc(bloom.cx, bloom.cy, bloom.radius, 0, Math.PI * 2);
                  ctx.stroke();
                }
                ctx.restore();
              }

              ctx.strokeStyle = page.inkColor;
              ctx.lineWidth = 10;
              ctx.stroke(rc.path2d);
              ctx.restore();
            }
          }

          // Decorative eyes, cheeks, highlights, veins drawn on top
          const detailsAlpha = phaseRef.current === 'trace' ? 0.25 + traceProgressRef.current * 0.75 : 1;
          for (const d of detailPathsRef.current) {
            ctx.save();
            ctx.globalAlpha = d.opacity * detailsAlpha;
            if (d.fill) {
              ctx.fillStyle = d.fill;
              ctx.fill(d.path2d);
            }
            if (d.strokeWidth > 0) {
              ctx.strokeStyle = d.stroke ?? page.inkColor;
              ctx.lineWidth = d.strokeWidth;
              ctx.lineCap = 'round';
              ctx.lineJoin = 'round';
              ctx.stroke(d.path2d);
            }
            ctx.restore();
          }

          // Pink & purple hearts/stars celebration burst matching Rainbow screenshot!
          for (let i = 0; i < pool.length; i++) {
            const p = pool[i];
            if (!p.active) continue;
            const t = p.life / p.maxLife;
            ctx.save();
            ctx.globalAlpha = 1 - t;
            ctx.fillStyle = p.color;
            const sz = p.size * (1 - t * 0.35);
            if (p.shape === 'heart') drawHeart(ctx, p.x, p.y, sz);
            else if (p.shape === 'star') drawStar(ctx, p.x, p.y, sz);
            else {
              ctx.beginPath();
              ctx.arc(p.x, p.y, sz * 0.5, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.restore();
          }

          ctx.restore();
        }
      }

      rafRef.current = window.requestAnimationFrame(render);
    };

    rafRef.current = window.requestAnimationFrame(render);
    return () => {
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
    };
  }, [page]);

  const colorProgressPct = calculatePageProgress(completedCount, page.regions.length);

  return (
    <div
      className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-[#ffffff]"
      data-phase={phase}
      data-progress={phase === 'trace' ? tracePercent : colorProgressPct}
    >
      {/* Top Center Header: LEVEL X + White Speech-Bubble Reference Pill */}
      <div className="pointer-events-none relative z-20 flex w-full flex-col items-center pt-5 sm:pt-6">
        <h1 className="font-display text-2xl font-bold tracking-wide text-[#0f0f0f] sm:text-3xl">
          LEVEL {page.levelNumber}
        </h1>
        <div className="speech-pill mt-2.5 flex items-center gap-3 rounded-full border border-[#eef0f3] px-5 py-1.5 sm:gap-4 sm:px-6 sm:py-2">
          <span className="font-display text-lg font-semibold text-[#111111] sm:text-xl">
            {page.title}
          </span>
          <PageThumbnail
            page={page}
            colored
            className="h-11 w-11 shrink-0 sm:h-12 sm:w-12"
          />
        </div>
      </div>

      {/* Left Vertical Sticker Icon Stack (Gear, Grid Gallery, Pencil/Marker Picker) */}
      <div className="absolute left-3 top-5 z-30 flex flex-col gap-3 sm:left-6 sm:top-6 sm:gap-3.5">
        <button
          type="button"
          onClick={() => {
            setShowSettingsMenu((v) => !v);
            setShowToolsMenu(false);
          }}
          aria-label="Settings"
          aria-expanded={showSettingsMenu}
          className="sticker-btn flex h-13 w-13 items-center justify-center rounded-2xl p-1"
        >
          <StickerGearIcon />
        </button>

        <button
          type="button"
          onClick={onBackLibrary}
          aria-label="Gallery"
          className="sticker-btn flex h-13 w-13 items-center justify-center rounded-2xl p-1"
        >
          <StickerGridIcon />
        </button>

        <button
          type="button"
          onClick={() => {
            setShowToolsMenu((v) => !v);
            setShowSettingsMenu(false);
          }}
          aria-label="Brushes and pens"
          aria-expanded={showToolsMenu}
          className="sticker-btn flex h-13 w-13 items-center justify-center rounded-2xl p-1"
        >
          <StickerPencilIcon />
        </button>
      </div>

      {/* Right Vertical Sticker Icon Stack (Undo, Skip >>) */}
      <div className="absolute right-3 top-5 z-30 flex flex-col gap-3 sm:right-6 sm:top-6 sm:gap-3.5">
        <button
          type="button"
          onClick={handleUndo}
          disabled={phase === 'trace' || !canUndo}
          aria-label="Undo last stroke"
          className="sticker-btn flex h-13 w-13 items-center justify-center rounded-2xl p-1 disabled:opacity-45"
        >
          <StickerUndoIcon />
        </button>

        <button
          type="button"
          onClick={handleSkipAction}
          aria-label={phase === 'trace' ? 'Skip to Color' : 'Finish Level'}
          className="sticker-btn flex h-13 w-13 items-center justify-center rounded-2xl p-1"
        >
          <StickerSkipIcon />
        </button>
      </div>

      {/* Settings Popover (anchored cleanly beside Gear icon) */}
      {showSettingsMenu && (
        <div
          className="gallery-card absolute left-20 top-5 z-40 flex w-56 flex-col gap-2 rounded-3xl border-[3px] border-[#ffd257] bg-white p-3.5 sm:left-24"
          role="dialog"
          aria-label="Settings menu"
        >
          <div className="flex items-center justify-between px-1">
            <span className="font-display text-lg font-bold text-[#111111]">Options</span>
            <button
              type="button"
              onClick={() => setShowSettingsMenu(false)}
              aria-label="Close settings"
              className="rounded-full p-1 text-[#666] hover:bg-[#f2f4f7]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <button
            type="button"
            onClick={onToggleMute}
            className="flex min-h-10 items-center justify-between rounded-2xl bg-[#f5f7fa] px-3.5 text-sm font-extrabold text-[#1c1e22] hover:bg-[#e9edf2]"
          >
            <span>ASMR Sound</span>
            {muted ? <VolumeX className="h-4 w-4 text-[#e05252]" /> : <Volume2 className="h-4 w-4 text-[#4091d9]" />}
          </button>
          <button
            type="button"
            onClick={handleClearCanvas}
            className="flex min-h-10 items-center justify-between rounded-2xl bg-[#fff0f0] px-3.5 text-sm font-extrabold text-[#c43030] hover:bg-[#ffe1e1]"
          >
            <span>Clear Colors</span>
            <RotateCcw className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onPause}
            className="flex min-h-10 items-center justify-between rounded-2xl bg-[#f5f7fa] px-3.5 text-sm font-extrabold text-[#1c1e22] hover:bg-[#e9edf2]"
          >
            <span>Pause / Home</span>
            <Home className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Brush, Marker Theme & Extra Colors Popover (anchored cleanly beside Pencil icon) */}
      {showToolsMenu && (
        <div
          className="gallery-card absolute left-20 top-36 z-40 flex w-[280px] flex-col gap-3 rounded-3xl border-[3px] border-[#ffd257] bg-white p-4 sm:left-24 sm:w-[308px]"
          role="dialog"
          aria-label="Brushes and marker styles"
        >
          <div className="flex items-center justify-between">
            <span className="font-display text-lg font-bold text-[#111111]">Brushes &amp; Pens</span>
            <button
              type="button"
              onClick={() => setShowToolsMenu(false)}
              aria-label="Close brushes"
              className="rounded-full p-1 text-[#666] hover:bg-[#f2f4f7]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-4 gap-1.5" role="radiogroup" aria-label="Drawing tools">
            {TOOLS.map((tool) => {
              const selected = activeTool === tool.id;
              return (
                <button
                  key={tool.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  aria-label={tool.label}
                  onClick={() => {
                    setActiveTool(tool.id);
                    asmrAudio.playToolSelect();
                  }}
                  className={`flex flex-col items-center gap-0.5 rounded-2xl px-1 py-1.5 text-[10px] font-extrabold transition ${
                    selected
                      ? 'bg-[#e6f2ff] text-[#1a4a85] ring-2 ring-[#5584ff]'
                      : 'bg-[#f7f8fa] text-[#5c6573] hover:bg-[#eef0f5]'
                  }`}
                >
                  {tool.id === 'eraser' ? (
                    <Eraser className="h-6 w-6 text-[#e05252]" />
                  ) : (
                    <ToolIcon tool={tool.id} color={activeColor} active={selected} />
                  )}
                  <span className="truncate">{tool.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2 rounded-2xl bg-[#f4f6f9] px-2.5 py-1.5">
              <span className="text-[11px] font-bold text-[#5c6573]">Size</span>
              <div className="flex items-center gap-1.5">
                {BRUSH_SIZES.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    aria-label={`${s.label} brush`}
                    onClick={() => {
                      setBrushSize(s.id);
                      asmrAudio.playColorTap(BRUSH_SIZE_MULTIPLIER[s.id] * 4);
                    }}
                    className={`flex h-8 w-8 items-center justify-center rounded-full transition ${
                      brushSize === s.id ? 'bg-white shadow-xs ring-2 ring-[#5584ff]' : 'hover:bg-white/70'
                    }`}
                  >
                    <span className="rounded-full bg-[#111111]" style={{ width: s.dotPx, height: s.dotPx }} />
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {PEN_THEMES.map((pt) => (
                <button
                  key={pt.id}
                  type="button"
                  onClick={() => {
                    setPenTheme(pt.id);
                    asmrAudio.playToolSelect();
                  }}
                  className={`flex items-center justify-center gap-1 rounded-full px-2 py-1.5 text-[11px] font-extrabold transition ${
                    penTheme === pt.id
                      ? 'bg-[#e6f2ff] text-[#1a4a85] ring-2 ring-[#5584ff]'
                      : 'bg-[#f4f6f9] text-[#5c6573] hover:bg-[#eaedf3]'
                  }`}
                >
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: pt.dot }} />
                  <span>{pt.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Full 12-color palette */}
          <div className="grid grid-cols-6 gap-2 pt-1">
            {page.palette.map((hex, i) => (
              <button
                key={hex}
                type="button"
                aria-label={`Color ${hex}`}
                onClick={() => {
                  setActiveColor(hex);
                  if (activeTool === 'eraser') setActiveTool('marker');
                  asmrAudio.playColorTap(i);
                }}
                className={`h-8 w-8 rounded-xl border-2 transition ${
                  activeColor.toLowerCase() === hex.toLowerCase()
                    ? 'scale-110 border-[#111111] ring-2 ring-[#85c3ff]'
                    : 'border-[#111111]/40'
                }`}
                style={{ backgroundColor: hex }}
              />
            ))}
          </div>
        </div>
      )}

      {/* Main Centered Drawing Canvas Stage (strict 1:1 square on pure white) */}
      <div className="relative z-10 flex min-h-0 flex-1 items-center justify-center px-3 py-1">
        <div className="relative aspect-square w-full max-w-[min(calc(100vw-20px),calc(100dvh-250px))]">
          <canvas
            ref={displayCanvasRef}
            data-testid="coloring-canvas"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onPointerLeave={handlePointerLeave}
            style={{ touchAction: 'none', cursor: cursorState.visible ? 'none' : 'crosshair' }}
            className="block h-full w-full"
          />

          {/* Floating playful "amazing" word burst matching Rainbow screenshot! */}
          {amazingBurstKey > 0 && (
            <div
              key={amazingBurstKey}
              className="animate-amazing pointer-events-none absolute left-1/2 top-1/2 z-40 font-display text-5xl font-bold tracking-tight text-[#6669ff] drop-shadow-[0_4px_0_rgba(255,255,255,0.95)] sm:text-6xl"
              aria-hidden="true"
            >
              amazing
            </div>
          )}

          <FloatingToolCursor
            visible={cursorState.visible}
            x={cursorState.x}
            y={cursorState.y}
            tiltDeg={cursorState.tilt}
            pressed={cursorState.pressed}
            tool={phase === 'trace' ? 'fineliner' : activeTool}
            color={activeColor}
            penTheme={penTheme}
          />
        </div>
      </div>

      {/* Bottom Exact 3-Big-Color-Swatch Palette Dock matching Screenshots 1, 2, 3, 5, 6! */}
      <div className="relative z-20 flex w-full flex-col items-center justify-center px-4 pb-6 pt-1 sm:pb-8">
        <div
          className="flex items-center justify-center gap-4 sm:gap-6"
          role="group"
          aria-label="Color swatches"
        >
          {page.quickSwatches.map((hex, idx) => {
            const isSelected =
              phase === 'color' &&
              activeTool !== 'eraser' &&
              activeColor.toLowerCase() === hex.toLowerCase();
            return (
              <div
                key={hex}
                className={`rounded-[24px] p-1.5 transition duration-150 ${
                  isSelected
                    ? 'border-[4px] border-dashed border-[#85c3ff]'
                    : 'border-[4px] border-transparent'
                }`}
              >
                <button
                  type="button"
                  aria-label={`Select color ${hex}`}
                  aria-pressed={isSelected}
                  onClick={() => {
                    if (phase === 'trace') {
                      handleSkipAction();
                    }
                    setActiveColor(hex);
                    if (activeTool === 'eraser') setActiveTool('marker');
                    asmrAudio.playColorTap(idx);
                  }}
                  className={`block h-17 w-17 rounded-[18px] border-[4px] border-[#111111] shadow-[0_4px_0_rgba(17,17,17,0.16)] transition active:scale-95 sm:h-20 sm:w-20 ${
                    isSelected ? 'scale-105' : 'hover:scale-105'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
