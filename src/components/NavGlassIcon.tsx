import { useId } from 'react';

interface NavGlassIconProps {
  variant: 'focus' | 'board';
  size?: 'sm' | 'lg';
  active?: boolean;
}

/**
 * 无色磨砂叠层立体图标（双层微倾圆角卡片 + 磨砂白玻璃折射层 + 居中极简线性图标）
 * 严格遵循无彩色中性灰/雾白/石墨质感，用于「今日聚焦」与「推进看板」
 */
export function NavGlassIcon({
  variant,
  size = 'sm',
  active = false,
}: NavGlassIconProps) {
  const uid = useId().replace(/:/g, '');
  const px = size === 'lg' ? 38 : 22;

  // 选中态或大尺寸页头采用更深邃的石墨玻璃质感；侧边栏未选中采用克制柔和银灰
  const isStrong = active || size === 'lg';
  const backStart = isStrong ? '#7A7A82' : '#BEBEC6';
  const backEnd = isStrong ? '#3A3A3F' : '#8E8E96';
  const innerGlassTint = isStrong ? '#525258' : '#9A9AA2';

  const backGradId = `ng-back-${uid}`;
  const glassBaseId = `ng-glass-${uid}`;
  const frostWaveId = `ng-frost-${uid}`;
  const rimGradId = `ng-rim-${uid}`;
  const clipFrontId = `ng-clip-${uid}`;
  const shadowId = `ng-shadow-${uid}`;
  const blurId = `ng-blur-${uid}`;

  return (
    <svg
      width={px}
      height={px}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0 overflow-visible"
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id={backGradId}
          x1="14"
          y1="4"
          x2="36"
          y2="30"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor={backStart} />
          <stop offset="100%" stopColor={backEnd} />
        </linearGradient>

        <linearGradient
          id={glassBaseId}
          x1="4"
          y1="9"
          x2="29"
          y2="35"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.88" />
          <stop offset="52%" stopColor="#E9E9EE" stopOpacity="0.68" />
          <stop offset="100%" stopColor="#D6D6DC" stopOpacity="0.78" />
        </linearGradient>

        {/* 左下角标志性的柔滑 S 型磨砂白玻璃高光波面 */}
        <linearGradient
          id={frostWaveId}
          x1="5"
          y1="14"
          x2="23"
          y2="34"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.96" />
          <stop offset="65%" stopColor="#F5F5F7" stopOpacity="0.88" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.45" />
        </linearGradient>

        <linearGradient
          id={rimGradId}
          x1="5"
          y1="10"
          x2="28"
          y2="35"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
          <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.4" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.12" />
        </linearGradient>

        <clipPath id={clipFrontId}>
          <rect x="4.5" y="10.5" width="23.5" height="23.5" rx="7.2" />
        </clipPath>

        <filter
          id={shadowId}
          x="-20%"
          y="-20%"
          width="150%"
          height="150%"
        >
          <feDropShadow
            dx="0"
            dy="2"
            stdDeviation="1.8"
            floodColor="#000000"
            floodOpacity={isStrong ? '0.16' : '0.10'}
          />
        </filter>

        <filter id={blurId} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="1.9" />
        </filter>
      </defs>

      {/* 1. 后层微倾错位圆角卡片 */}
      <rect
        x="14.5"
        y="5.2"
        width="20.5"
        height="20.5"
        rx="6.6"
        transform="rotate(24 24.75 15.45)"
        fill={`url(#${backGradId})`}
      />

      {/* 2. 前层磨砂玻璃圆角方卡 */}
      <g filter={`url(#${shadowId})`}>
        <rect
          x="4.5"
          y="10.5"
          width="23.5"
          height="23.5"
          rx="7.2"
          fill={`url(#${glassBaseId})`}
        />

        {/* 透过磨砂玻璃隐约透出的后层雾化折光 + 标志性柔滑白霜波面 */}
        <g clipPath={`url(#${clipFrontId})`}>
          <rect
            x="11.5"
            y="7"
            width="21"
            height="22"
            rx="6.8"
            transform="rotate(20 22 18)"
            fill={innerGlassTint}
            fillOpacity={isStrong ? '0.74' : '0.58'}
            filter={`url(#${blurId})`}
          />
          {/* 模拟参考图左侧柔和乳白磨砂弧形边缘 */}
          <path
            d="M4.5 10.5 H14.2 C10.8 14.4 9.2 19.2 12.2 23.6 C14.9 27.6 19.4 29.8 22.8 34 H4.5 Z"
            fill={`url(#${frostWaveId})`}
          />
        </g>

        {/* 玻璃高光描边与极细轮廓 */}
        <rect
          x="4.5"
          y="10.5"
          width="23.5"
          height="23.5"
          rx="7.2"
          stroke={`url(#${rimGradId})`}
          strokeWidth="1"
        />
        <rect
          x="4.5"
          y="10.5"
          width="23.5"
          height="23.5"
          rx="7.2"
          stroke="#000000"
          strokeOpacity="0.06"
          strokeWidth="0.6"
        />
      </g>

      {/* 3. 居中极简线性图标（呼应参考图里的清单本 / 看板柱图风格） */}
      {variant === 'focus' ? (
        <g
          stroke="#FFFFFF"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{
            filter: 'drop-shadow(0 0.8px 1.2px rgba(0, 0, 0, 0.24))',
          }}
        >
          {/* 极简圆角清单卡片 */}
          <rect x="11.4" y="16.8" width="9.7" height="11.4" rx="2.3" />
          <line x1="14.2" y1="15.3" x2="14.2" y2="17.2" />
          <line x1="18.3" y1="15.3" x2="18.3" y2="17.2" />
          <line x1="14" y1="20.8" x2="18.5" y2="20.8" />
          <line x1="14" y1="24.2" x2="17.1" y2="24.2" />
        </g>
      ) : (
        <g
          stroke="#FFFFFF"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{
            filter: 'drop-shadow(0 0.8px 1.2px rgba(0, 0, 0, 0.24))',
          }}
        >
          {/* 极简三栏推进看板柱图 */}
          <path d="M11.2 19.6 C13.2 20.6, 14.8 17.6, 16.5 18.2 C18.1 18.7, 19.6 20.4, 21.4 19.4" />
          <line x1="12.6" y1="22.8" x2="12.6" y2="27.2" />
          <line x1="16.25" y1="20.8" x2="16.25" y2="27.2" />
          <line x1="19.9" y1="22.1" x2="19.9" y2="27.2" />
          <line x1="10.8" y1="27.2" x2="21.7" y2="27.2" />
        </g>
      )}
    </svg>
  );
}
