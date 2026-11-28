import { useEffect, useRef, useState } from 'react';

interface HSV {
  h: number;
  s: number;
  v: number;
}

const clamp = (n: number, min = 0, max = 1) => Math.min(max, Math.max(min, n));

export function hexToHsv(hex: string): HSV {
  const clean = hex.replace('#', '');
  if (!/^[0-9a-f]{6}$/i.test(clean)) return { h: 210, s: 0.4, v: 0.6 };
  const int = parseInt(clean, 16);
  const r = ((int >> 16) & 255) / 255;
  const g = ((int >> 8) & 255) / 255;
  const b = (int & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return { h, s: max === 0 ? 0 : d / max, v: max };
}

export function hsvToHex({ h, s, v }: HSV): string {
  const c = v * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = v - c;
  let r = 0;
  let g = 0;
  let b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  const toHex = (n: number) =>
    Math.round((n + m) * 255)
      .toString(16)
      .padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

interface CustomColorPickerProps {
  value: string;
  onChange: (hex: string) => void;
}

/**
 * Apple 风格内嵌取色器：明度/饱和度面板 + 柔和色相滑轨 + 十六进制输入
 */
export function CustomColorPicker({ value, onChange }: CustomColorPickerProps) {
  const [hsv, setHsv] = useState<HSV>(() => hexToHsv(value));
  const [hexDraft, setHexDraft] = useState(value.replace('#', '').toUpperCase());
  const svRef = useRef<HTMLDivElement>(null);
  const hueRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setHexDraft(value.replace('#', '').toUpperCase());
    setHsv((prev) =>
      hsvToHex(prev).toLowerCase() === value.toLowerCase() ? prev : hexToHsv(value)
    );
  }, [value]);

  const commit = (next: HSV) => {
    setHsv(next);
    onChange(hsvToHex(next));
  };

  const updateSv = (clientX: number, clientY: number) => {
    const el = svRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    commit({
      h: hsv.h,
      s: clamp((clientX - r.left) / r.width),
      v: 1 - clamp((clientY - r.top) / r.height),
    });
  };

  const updateHue = (clientX: number) => {
    const el = hueRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    commit({ ...hsv, h: clamp((clientX - r.left) / r.width) * 359.9 });
  };

  const applyHexDraft = () => {
    const clean = hexDraft.trim().replace('#', '');
    if (/^[0-9a-f]{6}$/i.test(clean)) {
      onChange(`#${clean.toUpperCase()}`);
    } else {
      setHexDraft(value.replace('#', '').toUpperCase());
    }
  };

  const currentHex = hsvToHex(hsv);

  return (
    <div className="space-y-3 select-none">
      {/* 饱和度 / 明度面板 */}
      <div
        ref={svRef}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          updateSv(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) {
            updateSv(e.clientX, e.clientY);
          }
        }}
        className="relative h-[112px] rounded-xl cursor-crosshair touch-none"
        style={{
          background: `linear-gradient(to top, #000000, rgba(0, 0, 0, 0)), linear-gradient(to right, #FFFFFF, hsl(${hsv.h}, 100%, 50%))`,
          boxShadow: 'inset 0 0 0 1px rgba(0, 0, 0, 0.06)',
        }}
      >
        <span
          className="absolute w-4 h-4 rounded-full pointer-events-none"
          style={{
            left: `${hsv.s * 100}%`,
            top: `${(1 - hsv.v) * 100}%`,
            transform: 'translate(-50%, -50%)',
            backgroundColor: currentHex,
            boxShadow: '0 0 0 2px #FFFFFF, 0 1px 4px rgba(0, 0, 0, 0.28)',
          }}
        />
      </div>

      {/* 柔和色相滑轨 */}
      <div
        ref={hueRef}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          updateHue(e.clientX);
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) updateHue(e.clientX);
        }}
        className="relative h-3 rounded-full cursor-pointer touch-none"
        style={{
          background:
            'linear-gradient(to right, hsl(0,62%,62%), hsl(60,62%,62%), hsl(120,40%,56%), hsl(180,40%,56%), hsl(240,48%,64%), hsl(300,40%,62%), hsl(360,62%,62%))',
          boxShadow: 'inset 0 0 0 1px rgba(0, 0, 0, 0.06)',
        }}
      >
        <span
          className="absolute top-1/2 w-4 h-4 rounded-full pointer-events-none"
          style={{
            left: `${(hsv.h / 360) * 100}%`,
            transform: 'translate(-50%, -50%)',
            backgroundColor: `hsl(${hsv.h}, 70%, 58%)`,
            boxShadow: '0 0 0 2px #FFFFFF, 0 1px 4px rgba(0, 0, 0, 0.25)',
          }}
        />
      </div>

      {/* 预览 + 十六进制输入 */}
      <div className="flex items-center gap-2.5">
        <span
          className="w-7 h-7 rounded-full shrink-0"
          style={{
            backgroundColor: currentHex,
            boxShadow: 'inset 0 0 0 1px rgba(0, 0, 0, 0.08)',
          }}
        />
        <div className="flex-1 h-8 px-2.5 rounded-lg bg-white hairline-border flex items-center gap-1 focus-within:border-[#0071E3] transition-colors">
          <span className="text-[12px] font-mono text-[#AEAEB2]">#</span>
          <input
            value={hexDraft}
            maxLength={6}
            onChange={(e) => setHexDraft(e.target.value.toUpperCase())}
            onBlur={applyHexDraft}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                applyHexDraft();
              }
            }}
            className="w-full bg-transparent text-[12.5px] font-mono tabular-nums text-[#1D1D1F] focus:outline-none"
            aria-label="十六进制色值"
          />
        </div>
      </div>
    </div>
  );
}
