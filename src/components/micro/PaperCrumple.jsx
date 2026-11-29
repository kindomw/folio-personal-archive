import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import './PaperCrumple.css';

function seededRandom(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** 生成用于折纸与揉团的多频率折痕向量场 */
function buildCreaseField(count, positions, seed = 1337) {
  const rand = seededRandom(seed);
  const folds = [];
  for (let i = 0; i < 14; i++) {
    const angle = rand() * Math.PI * 2;
    folds.push({
      nx: Math.cos(angle),
      ny: Math.sin(angle),
      offset: (rand() - 0.5) * 1.4,
      amp: 0.08 + rand() * 0.14,
      sharp: 1.6 + rand() * 2.2,
      sign: rand() > 0.5 ? 1 : -1
    });
  }

  const base = new Float32Array(count * 3);
  const crumpled = new Float32Array(count * 3);
  const creaseDelta = new Float32Array(count * 3);

  for (let i = 0; i < count; i++) {
    const x = positions.getX(i);
    const y = positions.getY(i);
    const z = positions.getZ(i);

    base[i * 3] = x;
    base[i * 3 + 1] = y;
    base[i * 3 + 2] = z;

    // 计算锐利折痕起伏
    let ridgeZ = 0;
    let ridgeX = 0;
    let ridgeY = 0;
    for (let f = 0; f < folds.length; f++) {
      const fl = folds[f];
      const d = x * fl.nx + y * fl.ny + fl.offset;
      const crease = Math.abs(Math.sin(d * fl.sharp));
      const facet = (1 - crease) * fl.amp * fl.sign;
      ridgeZ += facet;
      ridgeX += fl.nx * facet * 0.24;
      ridgeY += fl.ny * facet * 0.24;
    }

    creaseDelta[i * 3] = ridgeX * 0.35;
    creaseDelta[i * 3 + 1] = ridgeY * 0.35;
    creaseDelta[i * 3 + 2] = ridgeZ * 0.55;

    // 揉成三维多面纸团：向中心球形坍缩 + 锐利折面凸起
    const r = Math.hypot(x, y);
    const theta = Math.atan2(y, x);
    const phi = Math.min(Math.PI * 0.96, r * 1.65);
    const ballR = 0.56 + ridgeZ * 0.52 + (rand() - 0.5) * 0.06;

    const bx = Math.sin(phi) * Math.cos(theta + ridgeX * 1.6) * ballR;
    const by = Math.sin(phi) * Math.sin(theta + ridgeY * 1.6) * ballR;
    const bz = Math.cos(phi) * ballR * 0.92 + ridgeZ * 0.65;

    crumpled[i * 3] = bx;
    crumpled[i * 3 + 1] = by;
    crumpled[i * 3 + 2] = bz;
  }

  return { base, crumpled, creaseDelta };
}

/** 创建柔和径向投影贴图，避免阴影出现生硬锯齿 */
function createSoftShadowTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      size * 0.06,
      size / 2,
      size / 2,
      size * 0.5
    );
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.95)');
    grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.38)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export default function PaperCrumple({
  src = '',
  alt = '可揉皱纸张',
  width = 240,
  height = 170,
  sceneHeight = 260,
  paperColor = '#F5F5F7',
  shadowOpacity = 0.12,
  imageFit = 'cover',
  releaseBehavior = 'creased',
  releaseMode,
  returnToOrigin = true,
  resetKey = 0,
  crumpleStrength = 1,
  crumpleSpeed = 1,
  disabled = false,
  onStateChange,
  className = '',
  style
}) {
  const containerRef = useRef(null);
  const [phase, setPhase] = useState('flat');
  const effectiveRelease = releaseMode || releaseBehavior;

  const optsRef = useRef({
    paperColor,
    shadowOpacity,
    effectiveRelease,
    returnToOrigin,
    crumpleStrength,
    crumpleSpeed,
    disabled,
    onStateChange
  });
  optsRef.current = {
    paperColor,
    shadowOpacity,
    effectiveRelease,
    returnToOrigin,
    crumpleStrength,
    crumpleSpeed,
    disabled,
    onStateChange
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    let alive = true;
    let raf = 0;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance'
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.className = 'paper-crumple__canvas';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 40);
    camera.position.set(0, 0, 5.2);

    // 柔和工作室多向布光：凸显纸张折面与磨砂质感
    const ambient = new THREE.AmbientLight(0xffffff, 1.35);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.15);
    keyLight.position.set(2.4, 3.6, 4.2);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xeef5ff, 0.65);
    rimLight.position.set(-3.2, -1.8, 2.5);
    scene.add(rimLight);

    // 纸张几何体：按宽高比映射至世界坐标
    const aspect = Math.max(0.4, Math.min(2.6, width / Math.max(1, height)));
    const sheetH = 1.95;
    const sheetW = sheetH * aspect;
    const geometry = new THREE.PlaneGeometry(sheetW, sheetH, 44, 34);
    const seed = typeof resetKey === 'number' ? 1337 + resetKey * 97 : 1337 + String(resetKey).length * 131;
    const field = buildCreaseField(geometry.attributes.position.count, geometry.attributes.position, seed);

    const frontMaterial = new THREE.MeshStandardMaterial({
      color: new THREE.Color(paperColor),
      roughness: 0.84,
      metalness: 0.02,
      side: THREE.FrontSide
    });
    const backMaterial = new THREE.MeshStandardMaterial({
      color: new THREE.Color(paperColor),
      roughness: 0.9,
      metalness: 0.01,
      side: THREE.BackSide
    });

    const paperGroup = new THREE.Group();
    const frontMesh = new THREE.Mesh(geometry, frontMaterial);
    const backMesh = new THREE.Mesh(geometry, backMaterial);
    paperGroup.add(frontMesh);
    paperGroup.add(backMesh);
    scene.add(paperGroup);

    // 地面柔光接触投影
    const shadowTex = createSoftShadowTexture();
    const shadowGeo = new THREE.PlaneGeometry(sheetW * 1.45, sheetH * 1.35);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: shadowOpacity,
      depthWrite: false
    });
    const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    shadowMesh.position.set(0, -0.14, -0.95);
    scene.add(shadowMesh);

    // 可选加载纸面图片纹理
    let loadedTexture = null;
    if (src) {
      const img = new Image();
      if (!src.startsWith('data:') && !src.startsWith('blob:')) {
        img.crossOrigin = 'anonymous';
      }
      img.onload = () => {
        if (!alive) return;
        const texCanvas = document.createElement('canvas');
        const cw = 1024;
        const ch = Math.round(cw / aspect);
        texCanvas.width = cw;
        texCanvas.height = ch;
        const ctx = texCanvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = optsRef.current.paperColor;
          ctx.fillRect(0, 0, cw, ch);
          const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
          const targetRatio = cw / ch;
          let drawW = cw;
          let drawH = ch;
          let dx = 0;
          let dy = 0;
          if (imageFit === 'contain') {
            if (imgRatio > targetRatio) {
              drawH = cw / imgRatio;
              dy = (ch - drawH) / 2;
            } else {
              drawW = ch * imgRatio;
              dx = (cw - drawW) / 2;
            }
          } else {
            if (imgRatio > targetRatio) {
              drawW = ch * imgRatio;
              dx = (cw - drawW) / 2;
            } else {
              drawH = cw / imgRatio;
              dy = (ch - drawH) / 2;
            }
          }
          ctx.drawImage(img, dx, dy, drawW, drawH);
        }
        loadedTexture = new THREE.CanvasTexture(texCanvas);
        loadedTexture.colorSpace = THREE.SRGBColorSpace;
        loadedTexture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
        frontMaterial.color.set('#ffffff');
        frontMaterial.map = loadedTexture;
        frontMaterial.needsUpdate = true;
      };
      img.src = src;
    }

    // 交互与物理状态
    const state = {
      holding: false,
      pointerId: -1,
      crumple: 0,
      targetCrumple: 0,
      crease: 0,
      targetCrease: 0,
      x: 0,
      y: 0,
      tx: 0,
      ty: 0,
      rx: 0,
      ry: 0,
      rz: 0,
      trx: 0,
      try: 0,
      trz: 0,
      lastPhase: 'flat'
    };

    const emitState = next => {
      if (state.lastPhase === next) return;
      state.lastPhase = next;
      setPhase(next);
      optsRef.current.onStateChange?.(next);
    };

    const resize = () => {
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    const pointerToWorld = e => {
      const rect = container.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      const ny = -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
      const vFov = (camera.fov * Math.PI) / 180;
      const visibleH = 2 * Math.tan(vFov / 2) * camera.position.z;
      const visibleW = visibleH * camera.aspect;
      return {
        x: THREE.MathUtils.clamp(nx * visibleW * 0.38, -visibleW * 0.34, visibleW * 0.34),
        y: THREE.MathUtils.clamp(ny * visibleH * 0.38, -visibleH * 0.28, visibleH * 0.28)
      };
    };

    const beginHold = (worldX = 0, worldY = 0) => {
      if (optsRef.current.disabled) return;
      state.holding = true;
      state.targetCrumple = Math.min(1, Math.max(0.2, optsRef.current.crumpleStrength));
      state.targetCrease = 0.65;
      state.tx = worldX;
      state.ty = worldY;
      state.trx = 0.22;
      state.try = -0.28;
      state.trz = 0.16;
      emitState('holding');
    };

    const endHold = () => {
      if (!state.holding) return;
      state.holding = false;
      const mode = optsRef.current.effectiveRelease;
      if (mode === 'stay') {
        state.targetCrumple = Math.max(0.82, state.crumple);
        state.targetCrease = 0.85;
        if (optsRef.current.returnToOrigin) {
          state.tx = 0;
          state.ty = 0;
        }
        emitState('crumpled');
      } else if (mode === 'restore') {
        state.targetCrumple = 0;
        state.targetCrease = 0;
        state.trx = 0;
        state.try = 0;
        state.trz = 0;
        if (optsRef.current.returnToOrigin) {
          state.tx = 0;
          state.ty = 0;
        }
        emitState('flat');
      } else {
        // creased：展开回纸片但保留立体折痕记忆
        state.targetCrumple = 0;
        state.targetCrease = Math.max(state.crease, 0.42);
        state.trx = 0;
        state.try = 0;
        state.trz = 0;
        if (optsRef.current.returnToOrigin) {
          state.tx = 0;
          state.ty = 0;
        }
        emitState('creased');
      }
    };

    const onPointerDown = e => {
      if (optsRef.current.disabled || e.button > 0) return;
      state.pointerId = e.pointerId;
      try {
        container.setPointerCapture(e.pointerId);
      } catch {}
      const pt = pointerToWorld(e);
      beginHold(pt.x * 0.45, pt.y * 0.45);
    };

    const onPointerMove = e => {
      if (!state.holding || e.pointerId !== state.pointerId) return;
      const pt = pointerToWorld(e);
      state.tx = pt.x;
      state.ty = pt.y;
      state.try = pt.x * 0.42;
      state.trx = -pt.y * 0.36;
    };

    const onPointerUp = e => {
      if (e.pointerId !== state.pointerId) return;
      state.pointerId = -1;
      try {
        if (container.hasPointerCapture(e.pointerId)) {
          container.releasePointerCapture(e.pointerId);
        }
      } catch {}
      endHold();
    };

    const onKeyDown = e => {
      if (optsRef.current.disabled) return;
      if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
        e.preventDefault();
        beginHold(0, 0);
      } else if (e.key === 'Escape' && state.holding) {
        e.preventDefault();
        endHold();
      }
    };

    const onKeyUp = e => {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        endHold();
      }
    };

    container.addEventListener('pointerdown', onPointerDown);
    container.addEventListener('pointermove', onPointerMove);
    container.addEventListener('pointerup', onPointerUp);
    container.addEventListener('pointercancel', onPointerUp);
    container.addEventListener('keydown', onKeyDown);
    container.addEventListener('keyup', onKeyUp);

    let lastNow = performance.now();
    const posAttr = geometry.attributes.position;
    const vCount = posAttr.count;

    const animate = now => {
      if (!alive) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;
      const speed = Math.max(0.3, optsRef.current.crumpleSpeed);

      const cRate = state.holding ? 6.5 * speed : 4.6 * speed;
      state.crumple += (state.targetCrumple - state.crumple) * (1 - Math.exp(-dt * cRate));
      state.crease += (state.targetCrease - state.crease) * (1 - Math.exp(-dt * 4.2));
      state.x += (state.tx - state.x) * (1 - Math.exp(-dt * 9.5));
      state.y += (state.ty - state.y) * (1 - Math.exp(-dt * 9.5));

      if (state.holding) {
        state.trz += dt * 0.45;
      }
      state.rx += (state.trx - state.rx) * (1 - Math.exp(-dt * 7.5));
      state.ry += (state.try - state.ry) * (1 - Math.exp(-dt * 7.5));
      state.rz += (state.trz - state.rz) * (1 - Math.exp(-dt * 6.5));

      // 更新顶点位置：平面 -> 折痕纸 -> 三维多面纸团
      const c = state.crumple;
      const cEase = c * c * (3 - 2 * c);
      const cr = state.crease * (1 - cEase * 0.65);

      for (let i = 0; i < vCount; i++) {
        const i3 = i * 3;
        const bx = field.base[i3] + field.creaseDelta[i3] * cr;
        const by = field.base[i3 + 1] + field.creaseDelta[i3 + 1] * cr;
        const bz = field.base[i3 + 2] + field.creaseDelta[i3 + 2] * cr;

        posAttr.setXYZ(
          i,
          bx + (field.crumpled[i3] - bx) * cEase,
          by + (field.crumpled[i3 + 1] - by) * cEase,
          bz + (field.crumpled[i3 + 2] - bz) * cEase
        );
      }
      posAttr.needsUpdate = true;
      geometry.computeVertexNormals();

      paperGroup.position.set(state.x, state.y, cEase * 0.25);
      paperGroup.rotation.set(state.rx, state.ry, state.rz * cEase);

      // 动态接触投影随纸团收紧而收缩加深
      shadowMesh.position.set(state.x, state.y - 0.14 - cEase * 0.08, -0.95);
      const sScale = 1 - cEase * 0.44;
      shadowMesh.scale.set(sScale, sScale * (1 - cEase * 0.15), 1);
      shadowMat.opacity = optsRef.current.shadowOpacity * (1 + cEase * 0.55);

      renderer.render(scene, camera);
      raf = requestAnimationFrame(animate);
    };

    raf = requestAnimationFrame(animate);

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      container.removeEventListener('pointerdown', onPointerDown);
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerup', onPointerUp);
      container.removeEventListener('pointercancel', onPointerUp);
      container.removeEventListener('keydown', onKeyDown);
      container.removeEventListener('keyup', onKeyUp);
      geometry.dispose();
      shadowGeo.dispose();
      frontMaterial.dispose();
      backMaterial.dispose();
      shadowMat.dispose();
      shadowTex.dispose();
      loadedTexture?.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [src, width, height, imageFit, resetKey, paperColor]);

  return (
    <div
      ref={containerRef}
      role="button"
      tabIndex={disabled ? -1 : 0}
      aria-label={alt}
      data-state={phase}
      data-disabled={disabled ? 'true' : undefined}
      className={`paper-crumple ${className}`.trim()}
      style={{ height: `${sceneHeight}px`, ...style }}
    >
      <span className="paper-crumple__sr">{alt}，按住并拖拽可揉皱纸张</span>
    </div>
  );
}
