import type { PenThemeId, ToolId } from '../game/types';

/** Chunky yellow-orange Gear icon matching Screenshot 1-6 top-left */
export function StickerGearIcon() {
  return (
    <svg viewBox="0 0 48 48" className="h-11 w-11" aria-hidden="true">
      <rect x="4" y="4" width="40" height="40" rx="10" fill="#ffe794" stroke="#df9726" strokeWidth="3.5" />
      <rect x="8" y="8" width="32" height="32" rx="7" fill="#ffd257" opacity="0.55" />
      <path
        d="M24 14l2.4 2.8 3.6-.6 1 3.5 3.4 1.2-1 3.5 1 3.5-3.4 1.2-1 3.5-3.6-.6L24 34.8l-2.4-2.8-3.6.6-1-3.5-3.4-1.2 1-3.5-1-3.5 3.4-1.2 1-3.5 3.6.6z"
        fill="#fff8e0"
        stroke="#c97b14"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <circle cx="24" cy="24.4" r="4.5" fill="#ffd257" stroke="#c97b14" strokeWidth="2.5" />
    </svg>
  );
}

/** Chunky sky-blue 2x2 Gallery grid icon matching Screenshot 1-6 left stack */
export function StickerGridIcon() {
  return (
    <svg viewBox="0 0 48 48" className="h-11 w-11" aria-hidden="true">
      <rect x="4" y="4" width="40" height="40" rx="10" fill="#d9f0ff" stroke="#4292e0" strokeWidth="3" />
      <rect x="9" y="9" width="13" height="13" rx="3.5" fill="#70bfff" stroke="#2d74c4" strokeWidth="2.5" />
      <rect x="26" y="9" width="13" height="13" rx="3.5" fill="#70bfff" stroke="#2d74c4" strokeWidth="2.5" />
      <rect x="9" y="26" width="13" height="13" rx="3.5" fill="#70bfff" stroke="#2d74c4" strokeWidth="2.5" />
      <rect x="26" y="26" width="13" height="13" rx="3.5" fill="#70bfff" stroke="#2d74c4" strokeWidth="2.5" />
      <circle cx="15" cy="14" r="3" fill="#fff" opacity="0.6" />
      <circle cx="32" cy="31" r="3" fill="#fff" opacity="0.6" />
    </svg>
  );
}

/** Chunky tilted yellow Pencil icon matching Screenshot 1-6 left stack */
export function StickerPencilIcon() {
  return (
    <svg viewBox="0 0 48 48" className="h-11 w-11" aria-hidden="true">
      <g transform="rotate(36 24 24)">
        <rect x="16" y="6" width="16" height="26" rx="4" fill="#ffd257" stroke="#c97b14" strokeWidth="3" />
        <line x1="21" y1="7" x2="21" y2="31" stroke="#fff4c4" strokeWidth="2.5" />
        <line x1="27" y1="7" x2="27" y2="31" stroke="#e89a25" strokeWidth="2" />
        <path d="M16 32 L32 32 L24 44 Z" fill="#ffedc7" stroke="#c97b14" strokeWidth="3" strokeLinejoin="round" />
        <path d="M21 39.5 L27 39.5 L24 44 Z" fill="#1d1d1d" />
      </g>
    </svg>
  );
}

/** Chunky coral-red Undo arrow icon matching Screenshot 1-6 top-right */
export function StickerUndoIcon() {
  return (
    <svg viewBox="0 0 48 48" className="h-11 w-11" aria-hidden="true">
      <rect x="4" y="4" width="40" height="40" rx="10" fill="#ffb0b0" stroke="#e05252" strokeWidth="3.5" />
      <path
        d="M 15 21 C 17 15 24 12.5 30 15.5 C 35 18 37 24.5 34.5 30 C 32 35 25.5 37 20 34"
        fill="none"
        stroke="#fff5f5"
        strokeWidth="5.5"
        strokeLinecap="round"
      />
      <path
        d="M 14 14 L 14.5 23 L 23.5 21.5"
        fill="none"
        stroke="#fff5f5"
        strokeWidth="5.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M 15 21 C 17 15 24 12.5 30 15.5 C 35 18 37 24.5 34.5 30 C 32 35 25.5 37 20 34"
        fill="none"
        stroke="#cc3737"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Chunky pink double fast-forward icon matching Screenshot 1-6 right stack */
export function StickerSkipIcon() {
  return (
    <svg viewBox="0 0 48 48" className="h-11 w-11" aria-hidden="true">
      <path
        d="M 9 11 L 26 24 L 9 37 Z"
        fill="#ffa3cf"
        stroke="#e04f96"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <path
        d="M 22 11 L 39 24 L 22 37 Z"
        fill="#ffb8da"
        stroke="#e04f96"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <path d="M 12 16 L 21 23" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" opacity="0.7" />
      <path d="M 25 16 L 34 23" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" opacity="0.7" />
    </svg>
  );
}

interface ToolIconProps {
  tool: ToolId;
  color: string;
  active?: boolean;
}

export function ToolIcon({ tool, color, active = false }: ToolIconProps) {
  const accent = tool === 'eraser' ? '#ff9db0' : color;
  const stroke = active ? '#111111' : '#333333';

  return (
    <svg viewBox="0 0 36 36" className="h-7 w-7 shrink-0" aria-hidden="true">
      {tool === 'marker' && (
        <g transform="rotate(-32 18 18)">
          <rect x="12" y="4" width="12" height="19" rx="4" fill="#ffffff" stroke={stroke} strokeWidth="2.4" />
          <rect x="12" y="13" width="12" height="6" fill={accent} />
          <path d="M 13.5 23 L 22.5 23 L 20.5 28 L 15.5 28 Z" fill="#141414" />
          <path d="M 15.5 28 L 20.5 28 L 18 33 Z" fill={accent} stroke={stroke} strokeWidth="1.5" strokeLinejoin="round" />
        </g>
      )}
      {tool === 'pencil' && (
        <g transform="rotate(-32 18 18)">
          <rect x="13.5" y="4" width="9" height="20" rx="2" fill={accent} stroke={stroke} strokeWidth="2.4" />
          <path d="M 13.5 24 L 22.5 24 L 18 32 Z" fill="#ffedc7" stroke={stroke} strokeWidth="2" strokeLinejoin="round" />
          <path d="M 16.5 29 L 19.5 29 L 18 32 Z" fill={accent} />
        </g>
      )}
      {tool === 'crayon' && (
        <g transform="rotate(-32 18 18)">
          <rect x="12" y="6" width="12" height="22" rx="3" fill={accent} stroke={stroke} strokeWidth="2.4" />
          <rect x="12" y="13" width="12" height="8" fill="#ffffff" stroke={stroke} strokeWidth="1.8" />
          <path d="M 13.5 28 L 22.5 28 L 20.5 33 L 15.5 33 Z" fill={accent} stroke={stroke} strokeWidth="1.8" strokeLinejoin="round" />
        </g>
      )}
      {tool === 'watercolor' && (
        <g transform="rotate(-32 18 18)">
          <rect x="15" y="3" width="6" height="17" rx="3" fill="#b07c4f" stroke={stroke} strokeWidth="2" />
          <rect x="14" y="20" width="8" height="4.5" rx="1" fill="#d9dfe6" stroke={stroke} strokeWidth="1.8" />
          <path d="M 14 24.5 C 12.5 29 15 32.5 18 33.5 C 21 32.5 23.5 29 22 24.5 Z" fill={accent} stroke={stroke} strokeWidth="2" />
        </g>
      )}
      {tool === 'glitter' && (
        <g transform="rotate(-32 18 18)">
          <rect x="12.5" y="5" width="11" height="18" rx="4" fill="#4f9eff" stroke={stroke} strokeWidth="2.4" />
          <circle cx="16" cy="11" r="1.6" fill="#ffe047" />
          <circle cx="20" cy="16" r="1.6" fill="#ff7fb0" />
          <path d="M 14 23 L 22 23 L 18 31 Z" fill={accent} stroke={stroke} strokeWidth="2" strokeLinejoin="round" />
        </g>
      )}
      {tool === 'bucket' && (
        <g>
          <path d="M 12 11 L 24 19 L 17 28 L 5 20 Z" fill="#ffffff" stroke={stroke} strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M 14 14 L 22 19 L 18 24 L 10 19 Z" fill={accent} />
          <path d="M 25 22 C 25 22 29.5 27 29.5 29.5 C 29.5 31.8 27.5 33 25 33 C 22.5 33 20.5 31.8 20.5 29.5 C 20.5 27 25 22 25 22 Z" fill={accent} stroke={stroke} strokeWidth="1.8" />
        </g>
      )}
      {tool === 'eraser' && (
        <g transform="rotate(-24 18 18)">
          <rect x="8.5" y="13" width="19" height="12" rx="3.5" fill="#ffb0c0" stroke={stroke} strokeWidth="2.4" />
          <rect x="19" y="13" width="8.5" height="12" rx="2.5" fill="#8ad2ff" stroke={stroke} strokeWidth="2.2" />
        </g>
      )}
    </svg>
  );
}

interface FloatingToolCursorProps {
  visible: boolean;
  x: number;
  y: number;
  tiltDeg: number;
  pressed: boolean;
  tool: ToolId | 'fineliner';
  color: string;
  penTheme: PenThemeId;
}

/**
 * Large playful illustrated marker cursor matching the exact style of the reference screenshots
 * (Classic White Barrel, Bee & Sunflower, and Space Rocket Glitter!).
 */
export function FloatingToolCursor({
  visible,
  x,
  y,
  tiltDeg,
  pressed,
  tool,
  color,
  penTheme,
}: FloatingToolCursorProps) {
  if (!visible) return null;

  const isEraser = tool === 'eraser';
  const tipColor = tool === 'fineliner' ? '#0f0f0f' : isEraser ? '#ff9db0' : color;
  const barrelBand = tool === 'fineliner' ? '#38b6ff' : color;
  const scale = pressed ? 0.94 : 1;

  return (
    <div
      className="pointer-events-none absolute left-0 top-0 z-30 will-change-transform"
      style={{ transform: `translate3d(${x}px, ${y}px, 0)` }}
      aria-hidden="true"
    >
      <div
        className="absolute -left-1.5 -top-1 rounded-full"
        style={{
          width: pressed ? 12 : 18,
          height: pressed ? 6 : 10,
          background: 'rgba(0, 0, 0, 0.14)',
          transform: `translate(${pressed ? 2 : 7}px, ${pressed ? 2 : 8}px)`,
        }}
      />
      <div
        style={{
          transformOrigin: '0px 0px',
          transform: `rotate(${tiltDeg + 42}deg) scale(${scale})`,
          transition: 'transform 60ms ease-out',
        }}
      >
        {tool === 'bucket' ? (
          <svg width="56" height="56" viewBox="0 0 56 56" style={{ transform: 'translate(-8px, -46px)' }}>
            <path d="M 12 42 C 12 42 7 48 7 50.5 C 7 53 9 54.5 12 54.5 C 15 54.5 17 53 17 50.5 C 17 48 12 42 12 42 Z" fill={tipColor} stroke="#111" strokeWidth="2.8" />
            <path d="M 24 12 L 46 25 L 33 44 L 11 31 Z" fill="#ffffff" stroke="#111" strokeWidth="3.2" strokeLinejoin="round" />
            <path d="M 26 19 L 41 28 L 34 38 L 19 29 Z" fill={tipColor} />
          </svg>
        ) : isEraser ? (
          <svg width="60" height="60" viewBox="0 0 60 60" style={{ transform: 'translate(-10px, -50px)' }}>
            <rect x="8" y="16" width="22" height="36" rx="5" fill="#ffb0c0" stroke="#111" strokeWidth="3.2" />
            <rect x="8" y="16" width="22" height="14" rx="4" fill="#8ad2ff" stroke="#111" strokeWidth="3.2" />
          </svg>
        ) : (
          <svg width="76" height="168" viewBox="0 0 76 168" style={{ transform: 'translate(-38px, -166px)' }}>
            {/* Tip aligns cleanly at (38, 166) */}
            {penTheme === 'bee' && tool !== 'fineliner' ? (
              <>
                <rect x="16" y="4" width="44" height="114" rx="22" fill="#35c2f2" stroke="#158db8" strokeWidth="2.5" />
                <rect x="22" y="10" width="9" height="96" rx="4.5" fill="rgba(255,255,255,0.3)" />
                {/* Sunflower */}
                <g transform="translate(38, 34)">
                  {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
                    <ellipse key={a} cx="0" cy="-14" rx="4.5" ry="8" fill="#ffd92e" transform={`rotate(${a})`} />
                  ))}
                  <circle cx="0" cy="0" r="8" fill="#5b3416" />
                </g>
                {/* Dotted bee trail */}
                <path d="M 38 62 C 26 70 50 78 36 88" fill="none" stroke="#141414" strokeWidth="3.5" strokeDasharray="5 6" strokeLinecap="round" />
                {/* Tiny cute bee */}
                <g transform="translate(38, 102)">
                  <ellipse cx="-12" cy="-7" rx="9" ry="5" fill="#e6f9ff" opacity="0.9" transform="rotate(-25 -12 -7)" />
                  <ellipse cx="12" cy="-7" rx="9" ry="5" fill="#e6f9ff" opacity="0.9" transform="rotate(25 12 -7)" />
                  <ellipse cx="0" cy="0" rx="12" ry="9" fill="#ffd92e" stroke="#111" strokeWidth="2" />
                  <rect x="-5" y="-8.5" width="3.5" height="17" fill="#111" />
                  <rect x="2" y="-8" width="3.5" height="16" fill="#111" />
                </g>
                {/* Marker cone & tip */}
                <path d="M 20 118 L 56 118 L 48 148 L 28 148 Z" fill="#f7f9fc" stroke="#cbd5e1" strokeWidth="2" />
                <path d="M 32 148 L 44 148 L 40 166 L 36 166 Z" fill={tipColor} stroke="#111" strokeWidth="1.5" strokeLinejoin="round" />
              </>
            ) : penTheme === 'space' && tool !== 'fineliner' ? (
              <>
                <rect x="16" y="4" width="44" height="110" rx="18" fill="#587ee6" stroke="#3657ba" strokeWidth="2.5" />
                <circle cx="28" cy="26" r="5" fill="#ffe047" />
                <circle cx="49" cy="52" r="4" fill="#ff7fb0" />
                <circle cx="27" cy="74" r="3.5" fill="#89e8ff" />
                <path d="M 44 26 L 47 32 L 53 34 L 47 36 L 44 42 L 41 36 L 35 34 L 41 32 Z" fill="#ffe047" />
                {/* Clear glitter cone */}
                <path d="M 18 114 L 58 114 L 48 148 L 28 148 Z" fill="rgba(255,255,255,0.86)" stroke="#cbd5e1" strokeWidth="2.5" />
                <circle cx="32" cy="128" r="3" fill="#ff6496" />
                <circle cx="44" cy="125" r="2.8" fill="#ffe047" />
                <circle cx="38" cy="138" r="2.8" fill="#4dc3ff" />
                <path d="M 32 148 L 44 148 L 40 166 L 36 166 Z" fill={tipColor} stroke="#111" strokeWidth="1.5" strokeLinejoin="round" />
              </>
            ) : (
              <>
                {/* Classic chunky white barrel marker from Earth Globe & Penguin screenshots! */}
                <rect x="16" y="4" width="44" height="106" rx="14" fill="#f7f7f7" stroke="#d4d4d4" strokeWidth="2.5" />
                <rect x="33" y="20" width="10" height="68" rx="5" fill={barrelBand} />
                {/* Black ring + active color band */}
                <rect x="16" y="102" width="44" height="11" fill="#141414" />
                <rect x="18" y="113" width="40" height="13" fill={barrelBand} />
                {/* Tapered white nose cone */}
                <path d="M 20 126 L 56 126 L 46 149 L 30 149 Z" fill="#f9f9f9" stroke="#d4d4d4" strokeWidth="2" />
                {/* Broad marker nib */}
                <path d="M 32 149 L 44 149 L 41 166 L 35 166 Z" fill={tipColor} stroke="#111" strokeWidth="1.5" strokeLinejoin="round" />
              </>
            )}
          </svg>
        )}
      </div>
    </div>
  );
}
