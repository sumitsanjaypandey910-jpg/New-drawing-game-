export type GameScreen = 'title' | 'library' | 'playing' | 'paused' | 'gameover';

export type ColoringPhase = 'trace' | 'color';

export type PageCategory = 'cozy' | 'nature' | 'food' | 'zen';

export type ToolId =
  | 'marker'
  | 'pencil'
  | 'crayon'
  | 'watercolor'
  | 'glitter'
  | 'bucket'
  | 'eraser';

export type PenThemeId = 'classic' | 'bee' | 'space';

export type BrushSizeId = 'sm' | 'md' | 'lg';

export interface Point2D {
  x: number;
  y: number;
}

export interface ColoringRegion {
  id: string;
  label: string;
  /** Closed SVG path in 600x600 coordinate space */
  path: string;
  /** Recommended harmonious color for the reference guide & quick tint */
  suggestedColor: string;
  /** Optional stroke weight multiplier relative to base outline */
  strokeScale?: number;
}

export interface DetailStroke {
  /** Non-fillable decorative ink path drawn above the color layer (eyes, whiskers, cheeks, highlights) */
  path: string;
  strokeWidth?: number;
  /** Optional fill color for tiny solid details like eye pupils */
  fill?: string;
  /** Optional stroke color (defaults to page ink color) */
  stroke?: string;
  linecap?: 'round' | 'butt' | 'square';
  opacity?: number;
}

export interface ColoringPage {
  id: string;
  levelNumber: number;
  title: string;
  subtitle: string;
  category: PageCategory;
  difficulty: 'Easy' | 'Relaxing' | 'Detailed';
  /** Base paper tint inside the illustration frame */
  backdropColor: string;
  /** Ink outline color (bold dark black cartoon outline) */
  inkColor: string;
  /** Ordered back-to-front colorable regions */
  regions: ColoringRegion[];
  /** Optional decorative strokes drawn above paint layer */
  details: DetailStroke[];
  /** Primary 3 big rounded-square color swatches shown directly under the illustration */
  quickSwatches: [string, string, string];
  /** Extended curated palette inside the extra picker */
  palette: string[];
  /** Default playful marker skin for this level */
  defaultPenTheme?: PenThemeId;
}

export interface SavedArtwork {
  pageId: string;
  completed: boolean;
  stars: number;
  progress: number;
  regionsCompleted: number;
  totalRegions: number;
  timeSeconds: number;
  completedAt: number;
  /** Lightweight JPEG/PNG dataURL snapshot of the finished artwork */
  thumbnailUrl?: string;
}

export type ProgressMap = Record<string, SavedArtwork>;

export interface ToolMeta {
  id: ToolId;
  label: string;
  shortRole: string;
  baseRadius: number;
  opacity: number;
}

export interface CompletionSnapshot {
  pageId: string;
  levelNumber: number;
  pageTitle: string;
  category: PageCategory;
  stars: number;
  regionsCompleted: number;
  totalRegions: number;
  timeSeconds: number;
  dataUrl: string;
}
