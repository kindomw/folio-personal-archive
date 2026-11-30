import { useCallback, useEffect, useRef, useState } from 'react';
import './ScratchCard.css';

const FX_PAD = 48;
const GRID_CELL = 10;

const FINISH_PALETTES = {
  silver: {
    stops: [
      [0, '#ECEEF1'],
      [0.22, '#D5D8DF'],
      [0.48, '#F1F2F5'],
      [0.72, '#C8CCD4'],
      [1, '#E5E7EC'],
    ],
    grainLight: 'rgba(255, 255, 255, 0.34)',
    grainDark: 'rgba(29, 29, 31, 0.065)',
    labelColor: 'rgba(29, 29, 31, 0.62)',
    labelHighlight: 'rgba(255, 255, 255, 0.72)',
    borderOuter: 'rgba(255, 255, 255, 0.65)',
    borderInner: 'rgba(29, 29, 31, 0.1)',
    flakeColors: ['#E6E8ED', '#CFD3DB', '#F7F8FA', '#B9BFC9', '#DDE0E7'],
    sheenColor: 'rgba(255, 255, 255, 0.62)',
    sheenSecondary: 'rgba(216, 232, 252, 0.24)',
  },
  gold: {
    stops: [
      [0, '#F5E8CC'],
      [0.24, '#DEC088'],
      [0.5, '#FAF0DA'],
      [0.74, '#CCA566'],
      [1, '#EDD6A7'],
    ],
    grainLight: 'rgba(255, 250, 238, 0.42)',
    grainDark: 'rgba(122, 86, 30, 0.085)',
    labelColor: 'rgba(84, 58, 18, 0.72)',
    labelHighlight: 'rgba(255, 249, 234, 0.78)',
    borderOuter: 'rgba(255, 250, 235, 0.7)',
    borderInner: 'rgba(130, 92, 32, 0.16)',
    flakeColors: ['#F2DFB6', '#DFC086', '#FAF2DF', '#C9A25E', '#E9CF9B'],
    sheenColor: 'rgba(255, 252, 240, 0.68)',
    sheenSecondary: 'rgba(246, 214, 148, 0.3)',
  },
  holographic: {
    stops: [
      [0, '#E9EEF9'],
      [0.22, '#F1E2F6'],
      [0.46, '#DCEDF9'],
      [0.7, '#F6EFE0'],
      [0.88, '#E0F3EE'],
      [1, '#E6EBF8'],
    ],
    grainLight: 'rgba(255, 255, 255, 0.45)',
    grainDark: 'rgba(56, 68, 108, 0.065)',
    labelColor: 'rgba(38, 42, 62, 0.68)',
    labelHighlight: 'rgba(255, 255, 255, 0.8)',
    borderOuter: 'rgba(255, 255, 255, 0.75)',
    borderInner: 'rgba(72, 92, 148, 0.14)',
    flakeColors: ['#E6EEFF', '#F3DDF8', '#D7F1F9', '#F8ECD4', '#D9F4EA', '#FFFFFF'],
    sheenColor: 'rgba(255, 255, 255, 0.68)',
    sheenSecondary: 'rgba(164, 210, 255, 0.34)',
  },
};

function drawBrushedBase(canvas, width, height, radius, finish, label) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const palette = FINISH_PALETTES[finish] || FINISH_PALETTES.silver;
  ctx.clearRect(0, 0, width, height);

  // Base metallic directional gradient
  const grad = ctx.createLinearGradient(0, 0, width, height);
  palette.stops.forEach(([pos, color]) => grad.addColorStop(pos, color));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Holographic subtle diagonal prism bands
  if (finish === 'holographic') {
    const prism = ctx.createLinearGradient(width * 0.1, 0, width * 0.9, height);
    prism.addColorStop(0, 'rgba(130, 186, 255, 0.16)');
    prism.addColorStop(0.28, 'rgba(220, 152, 245, 0.18)');
    prism.addColorStop(0.55, 'rgba(128, 226, 214, 0.16)');
    prism.addColorStop(0.8, 'rgba(248, 208, 134, 0.16)');
    prism.addColorStop(1, 'rgba(154, 182, 255, 0.16)');
    ctx.fillStyle = prism;
    ctx.fillRect(0, 0, width, height);
  }

  // Horizontal brushed hairline texture (deterministic pseudo-random so no flicker)
  let seed = finish === 'gold' ? 4219 : finish === 'holographic' ? 8831 : 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let y = 0; y < height; y += 1.25) {
    const r = rand();
    ctx.fillStyle = r > 0.5 ? palette.grainLight : palette.grainDark;
    const xStart = rand() * width * 0.35;
    const segW = width * (0.45 + rand() * 0.65);
    ctx.globalAlpha = 0.2 + rand() * 0.55;
    ctx.fillRect(xStart - width * 0.1, y, segW, 0.75);
  }
  ctx.globalAlpha = 1;

  // Fine metallic micro-speckle
  for (let i = 0; i < 260; i++) {
    const sx = rand() * width;
    const sy = rand() * height;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.28)' : 'rgba(0,0,0,0.035)';
    ctx.fillRect(sx, sy, 1.2, 1.2);
  }

  // Subtle top bevel sheen
  const topBevel = ctx.createLinearGradient(0, 0, 0, 26);
  topBevel.addColorStop(0, 'rgba(255, 255, 255, 0.42)');
  topBevel.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = topBevel;
  ctx.fillRect(0, 0, width, 26);

  // Subtle recessed decorative inner frame
  const inset = 11;
  const innerR = Math.max(6, radius - 7);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(inset, inset, width - inset * 2, height - inset * 2, innerR);
  ctx.strokeStyle = palette.borderInner;
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.beginPath();
  ctx.roundRect(
    inset + 1,
    inset + 1,
    width - (inset + 1) * 2,
    height - (inset + 1) * 2,
    Math.max(5, innerR - 1)
  );
  ctx.strokeStyle = palette.borderOuter;
  ctx.lineWidth = 0.75;
  ctx.stroke();
  ctx.restore();

  // Centered embossed coin/sparkle motif + prompt label
  if (label) {
    const cx = width / 2;
    const cy = height / 2;

    // Subtle 4-point star emblem above label
    const starY = cy - 18;
    const starR = 7.5;
    ctx.save();
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const angle = (i * Math.PI) / 4 - Math.PI / 2;
      const rad = i % 2 === 0 ? starR : starR * 0.34;
      const px = cx + Math.cos(angle) * rad;
      const py = starY + Math.sin(angle) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = palette.labelColor;
    ctx.fill();

    // Engraved label text
    ctx.font =
      '500 13px -apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Emboss bottom highlight
    ctx.fillStyle = palette.labelHighlight;
    ctx.fillText(label, cx, cy + 10.75);

    // Main ink
    ctx.fillStyle = palette.labelColor;
    ctx.fillText(label, cx, cy + 10);
    ctx.restore();
  }
}

export default function ScratchCard({
  width = 400,
  height = 250,
  radius = 20,
  finish = 'silver',
  brushSize = 22,
  threshold = 0.6,
  flakes = true,
  revealStyle = 'crumble',
  label = '按住刮开 · 揭晓收官纪念卡',
  initiallyRevealed = false,
  onReveal,
  onProgress,
  children,
  className = '',
  style,
}) {
  const foilCanvasRef = useRef(null);
  const fxCanvasRef = useRef(null);
  const baseCanvasRef = useRef(null);
  const maskCanvasRef = useRef(null);

  const [isScratching, setIsScratching] = useState(false);
  const [revealed, setRevealed] = useState(initiallyRevealed);

  const revealedRef = useRef(initiallyRevealed);
  const pointerDownRef = useRef(false);
  const lastPtRef = useRef(null);
  const hoverPtRef = useRef({ x: width * 0.35, y: height * 0.35, active: false });
  const sheenPhaseRef = useRef(0);

  const gridColsRef = useRef(Math.max(1, Math.ceil(width / GRID_CELL)));
  const gridRowsRef = useRef(Math.max(1, Math.ceil(height / GRID_CELL)));
  const gridRef = useRef(null);
  const clearedCellsRef = useRef(0);

  const particlesRef = useRef([]);
  const rafRef = useRef(0);
  const onRevealRef = useRef(onReveal);
  const onProgressRef = useRef(onProgress);

  onRevealRef.current = onReveal;
  onProgressRef.current = onProgress;

  // Render foil layer: base metallic texture + cursor-following sheen band, masked by unscratched area
  const compositeFoil = useCallback(
    (time = 0) => {
      const foilCanvas = foilCanvasRef.current;
      const baseCanvas = baseCanvasRef.current;
      const maskCanvas = maskCanvasRef.current;
      if (!foilCanvas || !baseCanvas || !maskCanvas || revealedRef.current) return;

      const ctx = foilCanvas.getContext('2d');
      if (!ctx) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const palette = FINISH_PALETTES[finish] || FINISH_PALETTES.silver;

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      // 1. Base brushed texture
      ctx.globalCompositeOperation = 'source-over';
      ctx.drawImage(baseCanvas, 0, 0, width, height);

      // 2. Dynamic light sheen band tracking pointer (or gentle studio drift when idle)
      const hover = hoverPtRef.current;
      let sheenCenterX;
      let sheenCenterY;
      if (hover.active) {
        sheenCenterX = hover.x;
        sheenCenterY = hover.y;
      } else {
        const t = (Math.sin(time * 0.0011) + 1) * 0.5;
        sheenCenterX = width * (0.12 + t * 0.76);
        sheenCenterY = height * (0.25 + t * 0.5);
      }

      const bandHalf = width * 0.34;
      const sheenGrad = ctx.createLinearGradient(
        sheenCenterX - bandHalf,
        sheenCenterY - bandHalf * 0.65,
        sheenCenterX + bandHalf,
        sheenCenterY + bandHalf * 0.65
      );
      sheenGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
      sheenGrad.addColorStop(0.32, palette.sheenSecondary);
      sheenGrad.addColorStop(0.5, palette.sheenColor);
      sheenGrad.addColorStop(0.68, palette.sheenSecondary);
      sheenGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');

      ctx.fillStyle = sheenGrad;
      ctx.fillRect(0, 0, width, height);

      // Extra subtle iridescent reflection on holographic finish when hovering
      if (finish === 'holographic') {
        const shift = (sheenCenterX / Math.max(1, width)) * 0.5;
        const holo = ctx.createLinearGradient(
          sheenCenterX - width * 0.45,
          0,
          sheenCenterX + width * 0.45,
          height
        );
        holo.addColorStop(0, 'rgba(130, 195, 255, 0)');
        holo.addColorStop(Math.min(0.9, 0.25 + shift * 0.3), 'rgba(218, 148, 255, 0.22)');
        holo.addColorStop(Math.min(0.95, 0.5 + shift * 0.2), 'rgba(116, 232, 224, 0.22)');
        holo.addColorStop(Math.min(0.98, 0.72 + shift * 0.15), 'rgba(255, 214, 134, 0.2)');
        holo.addColorStop(1, 'rgba(130, 195, 255, 0)');
        ctx.fillStyle = holo;
        ctx.fillRect(0, 0, width, height);
      }

      // 3. Clip everything to remaining unscratched mask
      ctx.globalCompositeOperation = 'destination-in';
      ctx.drawImage(maskCanvas, 0, 0, width, height);
      ctx.restore();
    },
    [finish, height, width]
  );

  // Spawn glittering metallic flakes while scratching
  const spawnScratchFlakes = useCallback(
    (x, y, vxHint, vyHint) => {
      if (!flakes) return;
      const palette = FINISH_PALETTES[finish] || FINISH_PALETTES.silver;
      const count = 3;
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 0.7 + Math.random() * 2.2;
        particlesRef.current.push({
          kind: 'flake',
          x: x + FX_PAD + (Math.random() - 0.5) * brushSize * 0.8,
          y: y + FX_PAD + (Math.random() - 0.5) * brushSize * 0.8,
          vx: Math.cos(angle) * speed + vxHint * 0.12,
          vy: Math.sin(angle) * speed - 0.9 + vyHint * 0.08,
          size: 2.2 + Math.random() * 3.4,
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.28,
          flip: Math.random() * Math.PI,
          vFlip: 0.16 + Math.random() * 0.22,
          alpha: 0.95,
          decay: 0.022 + Math.random() * 0.016,
          gravity: 0.14 + Math.random() * 0.06,
          color: palette.flakeColors[Math.floor(Math.random() * palette.flakeColors.length)],
        });
      }
    },
    [brushSize, finish, flakes]
  );

  // Shatter remaining unscratched foil into tumbling metallic shards ("crumble" reveal)
  const triggerCrumbleShards = useCallback(
    (originX, originY) => {
      const palette = FINISH_PALETTES[finish] || FINISH_PALETTES.silver;
      const grid = gridRef.current;
      const cols = gridColsRef.current;
      const rows = gridRowsRef.current;

      const tileCols = 10;
      const tileRows = 6;
      const tileW = width / tileCols;
      const tileH = height / tileRows;

      for (let r = 0; r < tileRows; r++) {
        for (let c = 0; c < tileCols; c++) {
          const cx = (c + 0.5) * tileW;
          const cy = (r + 0.5) * tileH;

          // Check whether this tile still has unscratched foil
          let hasFoil = true;
          if (grid) {
            const gc = Math.min(cols - 1, Math.floor(cx / GRID_CELL));
            const gr = Math.min(rows - 1, Math.floor(cy / GRID_CELL));
            if (grid[gr * cols + gc] === 1) {
              hasFoil = false;
            }
          }
          if (!hasFoil) continue;

          const dx = cx - originX;
          const dy = cy - originY;
          const dist = Math.max(24, Math.hypot(dx, dy));
          const impulse = 1.4 + Math.random() * 2.4;

          particlesRef.current.push({
            kind: 'shard',
            x: cx + FX_PAD,
            y: cy + FX_PAD,
            w: tileW * (0.65 + Math.random() * 0.45),
            h: tileH * (0.55 + Math.random() * 0.45),
            vx: (dx / dist) * impulse + (Math.random() - 0.5) * 1.8,
            vy: (dy / dist) * impulse * 0.55 - (1.2 + Math.random() * 2.0),
            rot: (Math.random() - 0.5) * 0.4,
            vRot: (Math.random() - 0.5) * 0.22,
            flip: Math.random() * 0.6,
            vFlip: 0.1 + Math.random() * 0.14,
            alpha: 0.96,
            decay: 0.018 + Math.random() * 0.012,
            gravity: 0.26 + Math.random() * 0.09,
            color: palette.flakeColors[Math.floor(Math.random() * palette.flakeColors.length)],
          });
        }
      }
    },
    [finish, height, width]
  );

  // Trigger reveal once coverage >= threshold (or via keyboard)
  const triggerReveal = useCallback(
    (originX = width / 2, originY = height / 2) => {
      if (revealedRef.current) return;
      revealedRef.current = true;
      pointerDownRef.current = false;
      setIsScratching(false);
      setRevealed(true);

      if (revealStyle === 'crumble') {
        triggerCrumbleShards(originX, originY);
      }

      // Clear foil canvas cleanly
      const foilCanvas = foilCanvasRef.current;
      if (foilCanvas) {
        const ctx = foilCanvas.getContext('2d');
        if (ctx) {
          ctx.save();
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          ctx.clearRect(0, 0, foilCanvas.width, foilCanvas.height);
          ctx.restore();
        }
      }

      onProgressRef.current?.(1);
      onRevealRef.current?.();
    },
    [height, revealStyle, triggerCrumbleShards, width]
  );

  // Stamp brush onto mask canvas and update fast coverage grid
  const stampAt = useCallback(
    (x, y) => {
      const maskCanvas = maskCanvasRef.current;
      const grid = gridRef.current;
      if (!maskCanvas || !grid || revealedRef.current) return;

      const ctx = maskCanvas.getContext('2d');
      if (!ctx) return;

      const r = brushSize;
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      const brushGrad = ctx.createRadialGradient(x, y, r * 0.58, x, y, r);
      brushGrad.addColorStop(0, 'rgba(0,0,0,1)');
      brushGrad.addColorStop(0.84, 'rgba(0,0,0,0.92)');
      brushGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = brushGrad;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Update grid coverage in O(r^2 / GRID_CELL^2)
      const cols = gridColsRef.current;
      const rows = gridRowsRef.current;
      const effectiveR = r * 0.88;
      const rSq = effectiveR * effectiveR;
      const minC = Math.max(0, Math.floor((x - effectiveR) / GRID_CELL));
      const maxC = Math.min(cols - 1, Math.floor((x + effectiveR) / GRID_CELL));
      const minR = Math.max(0, Math.floor((y - effectiveR) / GRID_CELL));
      const maxR = Math.min(rows - 1, Math.floor((y + effectiveR) / GRID_CELL));

      for (let gr = minR; gr <= maxR; gr++) {
        const cy = (gr + 0.5) * GRID_CELL;
        const dy = cy - y;
        for (let gc = minC; gc <= maxC; gc++) {
          const idx = gr * cols + gc;
          if (grid[idx] === 1) continue;
          const cx = (gc + 0.5) * GRID_CELL;
          const dx = cx - x;
          if (dx * dx + dy * dy <= rSq) {
            grid[idx] = 1;
            clearedCellsRef.current += 1;
          }
        }
      }

      const ratio = clearedCellsRef.current / grid.length;
      onProgressRef.current?.(Math.min(1, ratio));
      if (ratio >= threshold) {
        triggerReveal(x, y);
      }
    },
    [brushSize, threshold, triggerReveal]
  );

  // Initialize canvases whenever geometry / finish / initiallyRevealed resets
  useEffect(() => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    revealedRef.current = initiallyRevealed;
    setRevealed(initiallyRevealed);
    particlesRef.current = [];

    const cols = Math.max(1, Math.ceil(width / GRID_CELL));
    const rows = Math.max(1, Math.ceil(height / GRID_CELL));
    gridColsRef.current = cols;
    gridRowsRef.current = rows;
    gridRef.current = new Uint8Array(cols * rows);
    clearedCellsRef.current = 0;

    // Prepare offscreen base texture canvas
    const baseCanvas = document.createElement('canvas');
    baseCanvas.width = Math.round(width * dpr);
    baseCanvas.height = Math.round(height * dpr);
    const bCtx = baseCanvas.getContext('2d');
    if (bCtx) {
      bCtx.scale(dpr, dpr);
      drawBrushedBase(baseCanvas, width, height, radius, finish, label);
    }
    baseCanvasRef.current = baseCanvas;

    // Prepare offscreen mask canvas (fully opaque = 100% covered)
    const maskCanvas = document.createElement('canvas');
    maskCanvas.width = Math.round(width * dpr);
    maskCanvas.height = Math.round(height * dpr);
    const mCtx = maskCanvas.getContext('2d');
    if (mCtx) {
      mCtx.scale(dpr, dpr);
      mCtx.fillStyle = '#000000';
      mCtx.fillRect(0, 0, width, height);
    }
    maskCanvasRef.current = maskCanvas;

    // Size visible foil canvas
    const foilCanvas = foilCanvasRef.current;
    if (foilCanvas) {
      foilCanvas.width = Math.round(width * dpr);
      foilCanvas.height = Math.round(height * dpr);
      if (!initiallyRevealed) {
        compositeFoil(0);
      } else {
        const fCtx = foilCanvas.getContext('2d');
        fCtx?.clearRect(0, 0, foilCanvas.width, foilCanvas.height);
      }
    }

    // Size FX particle canvas (expanded by FX_PAD on all sides)
    const fxCanvas = fxCanvasRef.current;
    if (fxCanvas) {
      fxCanvas.width = Math.round((width + FX_PAD * 2) * dpr);
      fxCanvas.height = Math.round((height + FX_PAD * 2) * dpr);
    }
  }, [compositeFoil, finish, height, initiallyRevealed, label, radius, width]);

  // Animation loop: subtle idle sheen drift + metallic flake / crumble shard physics
  useEffect(() => {
    let mounted = true;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const tick = (now) => {
      if (!mounted) return;
      sheenPhaseRef.current = now;

      // Update live metallic sheen while foil is still visible
      if (!revealedRef.current) {
        compositeFoil(now);
      }

      // Render flakes & crumble shards
      const fxCanvas = fxCanvasRef.current;
      const list = particlesRef.current;
      if (fxCanvas) {
        const ctx = fxCanvas.getContext('2d');
        if (ctx) {
          ctx.save();
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.clearRect(0, 0, width + FX_PAD * 2, height + FX_PAD * 2);

          for (let i = list.length - 1; i >= 0; i--) {
            const p = list[i];
            p.x += p.vx;
            p.y += p.vy;
            p.vy += p.gravity;
            p.vx *= 0.985;
            p.rot += p.vRot;
            p.flip += p.vFlip;
            p.alpha -= p.decay;

            if (p.alpha <= 0.01) {
              list.splice(i, 1);
              continue;
            }

            const scaleX = Math.max(0.18, Math.abs(Math.cos(p.flip)));
            ctx.save();
            ctx.globalAlpha = Math.max(0, p.alpha);
            ctx.translate(p.x, p.y);
            ctx.rotate(p.rot);
            ctx.scale(scaleX, 1);

            if (p.kind === 'shard') {
              // Irregular metallic quadrilateral shard with bright specular bevel
              const hw = p.w * 0.5;
              const hh = p.h * 0.5;
              ctx.beginPath();
              ctx.moveTo(-hw, -hh * 0.85);
              ctx.lineTo(hw * 0.9, -hh);
              ctx.lineTo(hw, hh * 0.8);
              ctx.lineTo(-hw * 0.85, hh);
              ctx.closePath();
              ctx.fillStyle = p.color;
              ctx.fill();
              ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
              ctx.lineWidth = 0.8;
              ctx.stroke();
            } else {
              // Tiny glittering metallic foil shaving
              ctx.fillStyle = p.color;
              ctx.beginPath();
              ctx.moveTo(-p.size, -p.size * 0.45);
              ctx.lineTo(p.size * 0.85, -p.size * 0.7);
              ctx.lineTo(p.size, p.size * 0.55);
              ctx.lineTo(-p.size * 0.6, p.size * 0.65);
              ctx.closePath();
              ctx.fill();
            }
            ctx.restore();
          }

          ctx.restore();
        }
      }

      if (!revealedRef.current || list.length > 0) {
        rafRef.current = window.requestAnimationFrame(tick);
      } else {
        rafRef.current = 0;
      }
    };

    if (!revealedRef.current || particlesRef.current.length > 0) {
      rafRef.current = window.requestAnimationFrame(tick);
    }

    return () => {
      mounted = false;
      if (rafRef.current) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = 0;
      }
    };
  }, [compositeFoil, height, revealed, width]);

  const getLocalPoint = (e) => {
    const canvas = foilCanvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = width / Math.max(1, rect.width);
    const scaleY = height / Math.max(1, rect.height);
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handlePointerDown = (e) => {
    if (revealedRef.current) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    e.currentTarget.setPointerCapture?.(e.pointerId);
    const pt = getLocalPoint(e);
    hoverPtRef.current = { x: pt.x, y: pt.y, active: true };
    pointerDownRef.current = true;
    lastPtRef.current = pt;
    setIsScratching(true);

    stampAt(pt.x, pt.y);
    spawnScratchFlakes(pt.x, pt.y, 0, 0);
    compositeFoil(sheenPhaseRef.current);
  };

  const handlePointerMove = (e) => {
    if (revealedRef.current) return;
    const pt = getLocalPoint(e);
    hoverPtRef.current = { x: pt.x, y: pt.y, active: true };

    if (!pointerDownRef.current) return;

    const prev = lastPtRef.current || pt;
    const dx = pt.x - prev.x;
    const dy = pt.y - prev.y;
    const dist = Math.hypot(dx, dy);
    const step = Math.max(4, brushSize * 0.28);
    const steps = Math.max(1, Math.ceil(dist / step));

    for (let i = 1; i <= steps; i++) {
      if (revealedRef.current) break;
      const t = i / steps;
      const ix = prev.x + dx * t;
      const iy = prev.y + dy * t;
      stampAt(ix, iy);
      if (i % 2 === 0 || steps === 1) {
        spawnScratchFlakes(ix, iy, dx, dy);
      }
    }

    lastPtRef.current = pt;
    compositeFoil(sheenPhaseRef.current);
  };

  const handlePointerUpOrCancel = (e) => {
    if (pointerDownRef.current) {
      e.currentTarget.releasePointerCapture?.(e.pointerId);
    }
    pointerDownRef.current = false;
    lastPtRef.current = null;
    setIsScratching(false);
  };

  const handlePointerLeave = () => {
    if (!pointerDownRef.current) {
      hoverPtRef.current.active = false;
    }
  };

  const handleKeyDown = (e) => {
    if (revealedRef.current) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      triggerReveal(width / 2, height / 2);
    }
  };

  return (
    <div
      className={`folio-scratch-root ${className}`}
      style={{
        width: `${width}px`,
        height: `${height}px`,
        maxWidth: '100%',
        ...style,
      }}
    >
      <div
        className={`folio-scratch-stage ${revealed ? 'is-revealed' : ''}`}
        style={{ borderRadius: `${radius}px` }}
      >
        <div className={`folio-scratch-content ${revealed ? '' : 'is-locked'}`}>
          {children}
        </div>

        <canvas
          ref={foilCanvasRef}
          role="button"
          tabIndex={revealed ? -1 : 0}
          aria-label={label || '按住刮开涂层'}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUpOrCancel}
          onPointerCancel={handlePointerUpOrCancel}
          onPointerLeave={handlePointerLeave}
          onKeyDown={handleKeyDown}
          className={`folio-scratch-foil ${isScratching ? 'is-scratching' : ''} ${
            revealed ? 'is-hidden' : ''
          }`}
        />
      </div>

      <canvas
        ref={fxCanvasRef}
        aria-hidden="true"
        className="folio-scratch-fx"
        style={{
          top: `${-FX_PAD}px`,
          left: `${-FX_PAD}px`,
          width: `${width + FX_PAD * 2}px`,
          height: `${height + FX_PAD * 2}px`,
        }}
      />
    </div>
  );
}
