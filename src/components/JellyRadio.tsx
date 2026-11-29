import {
  CSSProperties,
  KeyboardEvent,
  ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import './JellyRadio.css';

export interface JellyRadioItemObject {
  value: string;
  label?: string;
  badge?: string | number;
  icon?: ReactNode;
  disabled?: boolean;
}

export type JellyRadioItem = string | JellyRadioItemObject;

export interface JellyRadioProps {
  items: JellyRadioItem[];
  value?: string;
  defaultValue?: string;
  onChange?: (value: string, index: number) => void;
  chipColor?: string;
  activeColor?: string;
  textColor?: string;
  activeTextColor?: string;
  size?: 'sm' | 'md' | 'lg';
  gap?: number;
  radius?: number;
  swell?: number;
  barge?: number;
  shrink?: number;
  jelly?: number;
  bounce?: number;
  stagger?: number;
  stiffness?: number;
  ariaLabel?: string;
  className?: string;
  style?: CSSProperties;
}

interface NormalizedItem {
  value: string;
  label: string;
  badge?: string | number;
  icon?: ReactNode;
  disabled?: boolean;
}

interface ChipPhysics {
  x: number;
  vx: number;
  sx: number;
  vsx: number;
  sy: number;
  vsy: number;
  tx: number;
  tsx: number;
  tsy: number;
  triggerAt: number;
  impulseDir: number;
  impulseApplied: boolean;
}

const clamp = (v: number, min: number, max: number) =>
  Math.min(max, Math.max(min, v));

function createChipState(): ChipPhysics {
  return {
    x: 0,
    vx: 0,
    sx: 1,
    vsx: 0,
    sy: 1,
    vsy: 0,
    tx: 0,
    tsx: 1,
    tsy: 1,
    triggerAt: 0,
    impulseDir: 0,
    impulseApplied: true,
  };
}

export function JellyRadio({
  items,
  value,
  defaultValue,
  onChange,
  chipColor = '#F0F0F3',
  activeColor = '#1D1D1F',
  textColor = '#525257',
  activeTextColor = '#FFFFFF',
  size = 'md',
  gap = 8,
  radius = 18,
  swell = 0.2,
  barge = 6,
  shrink = 0.05,
  jelly = 1,
  bounce = 0.25,
  stagger = 22,
  stiffness = 580,
  ariaLabel = '分项选择',
  className = '',
  style,
}: JellyRadioProps) {
  const normalized: NormalizedItem[] = useMemo(
    () =>
      items.map((item) =>
        typeof item === 'string'
          ? { value: item, label: item }
          : {
              value: item.value,
              label: item.label ?? item.value,
              badge: item.badge,
              icon: item.icon,
              disabled: item.disabled,
            }
      ),
    [items]
  );

  const [innerValue, setInnerValue] = useState<string>(
    defaultValue ?? normalized[0]?.value ?? ''
  );
  const currentValue = value !== undefined ? value : innerValue;
  const activeIndex = Math.max(
    0,
    normalized.findIndex((item) => item.value === currentValue)
  );

  const chipRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const physicsRef = useRef<ChipPhysics[]>([]);
  const pressedIndexRef = useRef<number>(-1);
  const prevActiveRef = useRef<number>(-1);
  const rafRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);

  const paramsRef = useRef({
    swell,
    barge,
    shrink,
    jelly,
    bounce,
    stagger,
    stiffness,
  });
  paramsRef.current = {
    swell,
    barge,
    shrink,
    jelly,
    bounce,
    stagger,
    stiffness,
  };

  // 确保每个 chip 都有对应弹簧物理状态
  if (physicsRef.current.length !== normalized.length) {
    const next: ChipPhysics[] = [];
    for (let i = 0; i < normalized.length; i++) {
      next.push(physicsRef.current[i] ?? createChipState());
    }
    physicsRef.current = next;
  }

  const computeTargets = (
    idx: number,
    animate: boolean,
    pressedIdx: number
  ) => {
    const p = paramsRef.current;
    const now = performance.now();
    const activeEl = chipRefs.current[idx];
    const activeW = activeEl?.offsetWidth ?? 64;
    // 选中项膨胀增量（保证文字清晰且有饱满果冻张力）
    const activeScaleX = 1 + p.swell * 0.56;
    const activeScaleY = 1 + p.swell * 0.44;
    const swellHalfPx = ((activeScaleX - 1) * activeW) / 2;

    physicsRef.current.forEach((chip, i) => {
      const dist = Math.abs(i - idx);
      const dir = i === idx ? 0 : i < idx ? -1 : 1;
      const isPressed = i === pressedIdx;

      let tx = 0;
      let tsx = 1;
      let tsy = 1;

      if (i === idx) {
        tx = 0;
        tsx = activeScaleX;
        tsy = activeScaleY;
      } else {
        const decay = 1 / (1 + (dist - 1) * 0.48);
        tx = dir * (p.barge * decay + swellHalfPx * Math.pow(0.76, dist - 1));
        const comp = p.shrink * (dist === 1 ? 1 : 0.45 / dist);
        tsx = 1 - comp;
        tsy = 1 - comp * 0.65;
      }

      if (isPressed) {
        tsx *= 1 + 0.045 * p.jelly;
        tsy *= 1 - 0.075 * p.jelly;
      }

      chip.tx = tx;
      chip.tsx = tsx;
      chip.tsy = tsy;

      if (!animate) {
        chip.x = tx;
        chip.vx = 0;
        chip.sx = tsx;
        chip.vsx = 0;
        chip.sy = tsy;
        chip.vsy = 0;
        chip.triggerAt = 0;
        chip.impulseApplied = true;
      } else {
        chip.triggerAt = now + dist * Math.max(0, p.stagger);
        chip.impulseDir = dir;
        chip.impulseApplied = false;
      }
    });
  };

  const applyDomTransforms = (reduce: boolean) => {
    const j = reduce ? 0 : paramsRef.current.jelly;
    physicsRef.current.forEach((chip, i) => {
      const el = chipRefs.current[i];
      if (!el) return;
      const velStretch = clamp(Math.abs(chip.vx) / 1350, 0, 0.14) * j;
      const renderSx = chip.sx + velStretch;
      const renderSy = chip.sy / (1 + velStretch * 0.65);
      el.style.transform = `translate3d(${chip.x.toFixed(2)}px, 0, 0) scale(${renderSx.toFixed(4)}, ${renderSy.toFixed(4)})`;
    });
  };

  const startLoop = () => {
    if (rafRef.current) return;
    lastTimeRef.current = performance.now();

    const tick = (now: number) => {
      rafRef.current = 0;
      const reduce =
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ??
        false;
      const p = paramsRef.current;
      const dt = Math.min(0.045, Math.max(0.001, (now - lastTimeRef.current) / 1000));
      lastTimeRef.current = now;

      const k = Math.max(120, p.stiffness);
      const zeta = clamp(0.68 - p.bounce * 0.46, 0.18, 0.95);
      const c = 2 * zeta * Math.sqrt(k);
      const steps = Math.max(1, Math.ceil(dt / (1 / 240)));
      const h = dt / steps;

      let busy = false;

      for (const chip of physicsRef.current) {
        if (reduce) {
          chip.x = chip.tx;
          chip.vx = 0;
          chip.sx = chip.tsx;
          chip.vsx = 0;
          chip.sy = chip.tsy;
          chip.vsy = 0;
          continue;
        }

        if (now < chip.triggerAt) {
          busy = true;
          continue;
        }

        // 当果冻波传到当前 chip 时，注入一次瞬时挤压回弹冲量
        if (!chip.impulseApplied) {
          chip.impulseApplied = true;
          const j = Math.max(0, p.jelly);
          if (chip.impulseDir === 0) {
            chip.vsx += 2.3 * j;
            chip.vsy -= 1.9 * j;
          } else {
            chip.vx += chip.impulseDir * 88 * j;
            chip.vsx -= 1.05 * j;
            chip.vsy += 0.95 * j;
          }
        }

        for (let s = 0; s < steps; s++) {
          chip.vx += (k * (chip.tx - chip.x) - c * chip.vx) * h;
          chip.x += chip.vx * h;

          chip.vsx += (k * (chip.tsx - chip.sx) - c * chip.vsx) * h;
          chip.sx += chip.vsx * h;

          chip.vsy += (k * (chip.tsy - chip.sy) - c * chip.vsy) * h;
          chip.sy += chip.vsy * h;
        }

        if (
          Math.abs(chip.tx - chip.x) > 0.04 ||
          Math.abs(chip.vx) > 0.4 ||
          Math.abs(chip.tsx - chip.sx) > 0.0008 ||
          Math.abs(chip.vsx) > 0.008 ||
          Math.abs(chip.tsy - chip.sy) > 0.0008 ||
          Math.abs(chip.vsy) > 0.008
        ) {
          busy = true;
        } else {
          chip.x = chip.tx;
          chip.vx = 0;
          chip.sx = chip.tsx;
          chip.vsx = 0;
          chip.sy = chip.tsy;
          chip.vsy = 0;
        }
      }

      applyDomTransforms(reduce);

      if (busy) {
        rafRef.current = requestAnimationFrame(tick);
      }
    };

    rafRef.current = requestAnimationFrame(tick);
  };

  useEffect(() => {
    const isInitial = prevActiveRef.current === -1;
    prevActiveRef.current = activeIndex;
    computeTargets(activeIndex, !isInitial, pressedIndexRef.current);
    const reduce =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    if (isInitial || reduce) {
      applyDomTransforms(reduce);
    } else {
      startLoop();
    }
  }, [activeIndex, normalized.length, swell, barge, shrink]);

  useEffect(() => {
    const handleGlobalRelease = () => {
      if (pressedIndexRef.current === -1) return;
      pressedIndexRef.current = -1;
      computeTargets(prevActiveRef.current, true, -1);
      startLoop();
    };
    window.addEventListener('pointerup', handleGlobalRelease);
    window.addEventListener('pointercancel', handleGlobalRelease);
    return () => {
      window.removeEventListener('pointerup', handleGlobalRelease);
      window.removeEventListener('pointercancel', handleGlobalRelease);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const selectIndex = (idx: number) => {
    const item = normalized[idx];
    if (!item || item.disabled) return;
    if (value === undefined) setInnerValue(item.value);
    if (item.value !== currentValue) {
      onChange?.(item.value, idx);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const enabledIndices = normalized
      .map((item, i) => (item.disabled ? -1 : i))
      .filter((i) => i >= 0);
    if (enabledIndices.length === 0) return;
    const pos = enabledIndices.indexOf(activeIndex);

    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      const next = enabledIndices[(pos + 1) % enabledIndices.length];
      selectIndex(next);
      chipRefs.current[next]?.focus();
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      const prev =
        enabledIndices[
          (pos - 1 + enabledIndices.length) % enabledIndices.length
        ];
      selectIndex(prev);
      chipRefs.current[prev]?.focus();
    } else if (e.key === 'Home') {
      e.preventDefault();
      const first = enabledIndices[0];
      selectIndex(first);
      chipRefs.current[first]?.focus();
    } else if (e.key === 'End') {
      e.preventDefault();
      const last = enabledIndices[enabledIndices.length - 1];
      selectIndex(last);
      chipRefs.current[last]?.focus();
    }
  };

  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      onKeyDown={handleKeyDown}
      className={`jelly-radio ${className}`.trim()}
      style={{ gap: `${gap}px`, ...style }}
    >
      {normalized.map((item, idx) => {
        const isActive = idx === activeIndex;
        return (
          <button
            key={item.value}
            ref={(el) => {
              chipRefs.current[idx] = el;
            }}
            type="button"
            role="radio"
            aria-checked={isActive}
            disabled={item.disabled}
            data-active={isActive ? '' : undefined}
            tabIndex={isActive ? 0 : -1}
            onPointerDown={(e) => {
              if (item.disabled || e.button > 0) return;
              pressedIndexRef.current = idx;
              computeTargets(activeIndex, true, idx);
              startLoop();
            }}
            onClick={() => selectIndex(idx)}
            className={`jelly-radio__chip jelly-radio__chip--${size}`}
            style={{
              borderRadius: `${radius}px`,
              backgroundColor: isActive ? activeColor : chipColor,
              color: isActive ? activeTextColor : textColor,
            }}
          >
            {item.icon && <span className="jelly-radio__icon">{item.icon}</span>}
            <span>{item.label}</span>
            {item.badge !== undefined && (
              <span className="jelly-radio__badge">{item.badge}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
