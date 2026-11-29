import {
  CSSProperties,
  DragEventHandler,
  MouseEventHandler,
  ReactNode,
  useCallback,
  useEffect,
  useRef,
} from 'react';
import './BorderGlow.css';

/** 全站统一的 Apple 浅蓝光标追踪微光配色 */
export const APPLE_BLUE_GLOW_HSL = '212 92 62';
export const APPLE_BLUE_GLOW_COLORS = ['#64A8F8', '#96C7FA', '#0071E3'];

interface BorderGlowProps {
  children: ReactNode;
  className?: string;
  innerClassName?: string;
  surface?: 'card' | 'modal';
  edgeSensitivity?: number;
  glowColor?: string;
  backgroundColor?: string;
  borderRadius?: number;
  glowRadius?: number;
  glowIntensity?: number;
  coneSpread?: number;
  animated?: boolean;
  colors?: string[];
  fillOpacity?: number;
  style?: CSSProperties;
  draggable?: boolean;
  onClick?: MouseEventHandler<HTMLDivElement>;
  onDragStart?: DragEventHandler<HTMLDivElement>;
  onDragEnd?: DragEventHandler<HTMLDivElement>;
  onDragOver?: DragEventHandler<HTMLDivElement>;
  onDragLeave?: DragEventHandler<HTMLDivElement>;
  onDrop?: DragEventHandler<HTMLDivElement>;
}

function parseHSL(hslStr: string) {
  const match = hslStr.match(/([\d.]+)\s*([\d.]+)%?\s*([\d.]+)%?/);
  if (!match) return { h: 212, s: 92, l: 62 };
  return {
    h: parseFloat(match[1]),
    s: parseFloat(match[2]),
    l: parseFloat(match[3]),
  };
}

function buildGlowVars(glowColor: string, intensity: number) {
  const { h, s, l } = parseHSL(glowColor);
  const base = `${h}deg ${s}% ${l}%`;
  const opacities = [100, 60, 50, 40, 30, 20, 10];
  const keys = ['', '-60', '-50', '-40', '-30', '-20', '-10'];
  const vars: Record<string, string> = {};
  for (let i = 0; i < opacities.length; i++) {
    vars[`--glow-color${keys[i]}`] = `hsl(${base} / ${Math.min(
      opacities[i] * intensity,
      100
    )}%)`;
  }
  return vars;
}

const GRADIENT_POSITIONS = [
  '80% 55%',
  '69% 34%',
  '8% 6%',
  '41% 38%',
  '86% 85%',
  '82% 18%',
  '51% 4%',
];
const GRADIENT_KEYS = [
  '--gradient-one',
  '--gradient-two',
  '--gradient-three',
  '--gradient-four',
  '--gradient-five',
  '--gradient-six',
  '--gradient-seven',
];
const COLOR_MAP = [0, 1, 2, 0, 1, 2, 1];

function buildGradientVars(colors: string[]) {
  const safeColors =
    colors.length > 0 ? colors : APPLE_BLUE_GLOW_COLORS;
  const vars: Record<string, string> = {};
  for (let i = 0; i < 7; i++) {
    const c = safeColors[Math.min(COLOR_MAP[i], safeColors.length - 1)];
    vars[GRADIENT_KEYS[i]] = `radial-gradient(at ${GRADIENT_POSITIONS[i]}, ${c} 0px, transparent 50%)`;
  }
  vars['--gradient-base'] = `linear-gradient(${safeColors[0]} 0 100%)`;
  return vars;
}

function isLightColor(color: string) {
  const value = color.trim().replace('#', '');
  if (!/^[\da-f]{3}([\da-f]{3})?$/i.test(value)) return true;
  const hex =
    value.length === 3
      ? value
          .split('')
          .map((char) => char + char)
          .join('')
      : value;
  const red = parseInt(hex.slice(0, 2), 16);
  const green = parseInt(hex.slice(2, 4), 16);
  const blue = parseInt(hex.slice(4, 6), 16);
  return red * 0.2126 + green * 0.7152 + blue * 0.0722 > 180;
}

function easeOutCubic(x: number) {
  return 1 - Math.pow(1 - x, 3);
}
function easeInCubic(x: number) {
  return x * x * x;
}

function animateValue({
  start = 0,
  end = 100,
  duration = 1000,
  delay = 0,
  ease = easeOutCubic,
  onUpdate,
  onEnd,
}: {
  start?: number;
  end?: number;
  duration?: number;
  delay?: number;
  ease?: (x: number) => number;
  onUpdate: (value: number) => void;
  onEnd?: () => void;
}) {
  const t0 = performance.now() + delay;
  let frame = 0;
  function tick() {
    const elapsed = performance.now() - t0;
    const t = Math.min(Math.max(elapsed / duration, 0), 1);
    onUpdate(start + (end - start) * ease(t));
    if (t < 1) frame = requestAnimationFrame(tick);
    else if (onEnd) onEnd();
  }
  const timer = window.setTimeout(() => {
    frame = requestAnimationFrame(tick);
  }, delay);
  return () => {
    window.clearTimeout(timer);
    cancelAnimationFrame(frame);
  };
}

export function BorderGlow({
  children,
  className = '',
  innerClassName = '',
  surface = 'card',
  edgeSensitivity = 18,
  glowColor = APPLE_BLUE_GLOW_HSL,
  backgroundColor = '#FFFFFF',
  borderRadius = 12,
  glowRadius = 20,
  glowIntensity = 0.44,
  coneSpread = 26,
  animated = false,
  colors = APPLE_BLUE_GLOW_COLORS,
  fillOpacity = 0.13,
  style,
  draggable,
  onClick,
  onDragStart,
  onDragEnd,
  onDragOver,
  onDragLeave,
  onDrop,
}: BorderGlowProps) {
  const cardRef = useRef<HTMLDivElement>(null);

  const getCenterOfElement = useCallback((el: HTMLDivElement) => {
    const { width, height } = el.getBoundingClientRect();
    return [width / 2, height / 2] as const;
  }, []);

  const getEdgeProximity = useCallback(
    (el: HTMLDivElement, x: number, y: number) => {
      const [cx, cy] = getCenterOfElement(el);
      const dx = x - cx;
      const dy = y - cy;
      let kx = Infinity;
      let ky = Infinity;
      if (dx !== 0) kx = cx / Math.abs(dx);
      if (dy !== 0) ky = cy / Math.abs(dy);
      return Math.min(Math.max(1 / Math.min(kx, ky), 0), 1);
    },
    [getCenterOfElement]
  );

  const getCursorAngle = useCallback(
    (el: HTMLDivElement, x: number, y: number) => {
      const [cx, cy] = getCenterOfElement(el);
      const dx = x - cx;
      const dy = y - cy;
      if (dx === 0 && dy === 0) return 0;
      const radians = Math.atan2(dy, dx);
      let degrees = radians * (180 / Math.PI) + 90;
      if (degrees < 0) degrees += 360;
      return degrees;
    },
    [getCenterOfElement]
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const card = cardRef.current;
      if (!card) return;

      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      const edge = getEdgeProximity(card, x, y);
      const angle = getCursorAngle(card, x, y);

      card.style.setProperty('--edge-proximity', `${(edge * 100).toFixed(3)}`);
      card.style.setProperty('--cursor-angle', `${angle.toFixed(3)}deg`);
    },
    [getEdgeProximity, getCursorAngle]
  );

  useEffect(() => {
    if (!animated || !cardRef.current) return;
    const card = cardRef.current;
    const angleStart = 110;
    const angleEnd = 465;
    card.classList.add('sweep-active');
    card.style.setProperty('--cursor-angle', `${angleStart}deg`);

    const animations = [
      animateValue({
        duration: 450,
        onUpdate: (v) => card.style.setProperty('--edge-proximity', String(v)),
      }),
      animateValue({
        ease: easeInCubic,
        duration: 1300,
        end: 50,
        onUpdate: (v) => {
          card.style.setProperty(
            '--cursor-angle',
            `${(angleEnd - angleStart) * (v / 100) + angleStart}deg`
          );
        },
      }),
      animateValue({
        ease: easeOutCubic,
        delay: 1300,
        duration: 1850,
        start: 50,
        end: 100,
        onUpdate: (v) => {
          card.style.setProperty(
            '--cursor-angle',
            `${(angleEnd - angleStart) * (v / 100) + angleStart}deg`
          );
        },
      }),
      animateValue({
        ease: easeInCubic,
        delay: 2200,
        duration: 1100,
        start: 100,
        end: 0,
        onUpdate: (v) => card.style.setProperty('--edge-proximity', String(v)),
        onEnd: () => card.classList.remove('sweep-active'),
      }),
    ];

    return () => {
      animations.forEach((cancel) => cancel());
      card.classList.remove('sweep-active');
    };
  }, [animated]);

  const glowVars = buildGlowVars(glowColor, glowIntensity);
  const lightSurface = isLightColor(backgroundColor);
  const surfaceClass =
    surface === 'modal'
      ? 'border-glow-card--modal'
      : lightSurface
        ? 'border-glow-card--light'
        : '';

  const cssVars: CSSProperties = {
    '--card-bg': backgroundColor,
    '--edge-sensitivity': edgeSensitivity,
    '--border-radius': `${borderRadius}px`,
    '--glow-padding': `${glowRadius}px`,
    '--cone-spread': coneSpread,
    '--fill-opacity': fillOpacity,
    ...glowVars,
    ...buildGradientVars(colors),
    ...style,
  } as CSSProperties;

  return (
    <div
      ref={cardRef}
      draggable={draggable}
      onClick={onClick}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      onPointerMove={handlePointerMove}
      className={`border-glow-card ${surfaceClass} ${className}`.trim()}
      style={cssVars}
    >
      <span className="edge-light" />
      <div className={`border-glow-inner ${innerClassName}`.trim()}>
        {children}
      </div>
    </div>
  );
}
