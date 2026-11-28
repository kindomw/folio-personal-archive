/**
 * 高质感本地静态参考图生成器（电影分镜 / 调色静帧 / 平面主视觉构图）
 * 严格遵循克制温润的摄影与平面美术影调，零外链依赖，支持 QuickLook 无损放大预览。
 */

function toDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.trim())}`;
}

const GRAIN_FILTER = `
  <filter id="grain" x="0%" y="0%" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency="0.78" numOctaves="2" stitchTiles="stitch" result="noise"/>
    <feColorMatrix type="saturate" values="0" in="noise" result="mono"/>
    <feComponentTransfer in="mono" result="soft">
      <feFuncA type="linear" slope="0.045"/>
    </feComponentTransfer>
    <feBlend mode="multiply" in="SourceGraphic" in2="soft"/>
  </filter>
`;

export const VISUAL_ASSETS = {
  // 1. 某运动品牌 TVC - 晨光跑道剪影（宽银幕 2.39:1 电影静帧感）
  tvcDawnTrack: toDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 800">
      <defs>
        ${GRAIN_FILTER}
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#22272E"/>
          <stop offset="52%" stop-color="#5C6B73"/>
          <stop offset="82%" stop-color="#D4B89B"/>
          <stop offset="100%" stop-color="#E7D4BE"/>
        </linearGradient>
        <radialGradient id="sun" cx="68%" cy="62%" r="36%">
          <stop offset="0%" stop-color="#FFF4E0" stop-opacity="0.9"/>
          <stop offset="50%" stop-color="#E5C098" stop-opacity="0.32"/>
          <stop offset="100%" stop-color="#E5C098" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="1200" height="800" fill="url(#sky)" filter="url(#grain)"/>
      <rect width="1200" height="800" fill="url(#sun)"/>
      <!-- 建筑立面剪影 -->
      <path d="M0 470 L280 470 L280 510 L510 510 L510 490 L790 490 L790 525 L1200 525 L1200 800 L0 800 Z" fill="#1C2024" opacity="0.88"/>
      <!-- 透视跑道线条 -->
      <line x1="0" y1="740" x2="1200" y2="545" stroke="#E7D4BE" stroke-opacity="0.22" stroke-width="2"/>
      <line x1="0" y1="790" x2="1200" y2="575" stroke="#E7D4BE" stroke-opacity="0.16" stroke-width="2"/>
      <line x1="180" y1="800" x2="1200" y2="615" stroke="#E7D4BE" stroke-opacity="0.12" stroke-width="2"/>
      <!-- 逆光奔跑人物轮廓 -->
      <g transform="translate(560, 445)" fill="#15181B">
        <circle cx="38" cy="18" r="14"/>
        <path d="M28 36 C44 38 56 54 52 80 L40 122 L66 168 L54 176 L26 130 L12 162 L0 156 L18 112 L24 68 L2 84 L-4 72 Z"/>
      </g>
      <!-- 电影画幅黑边与取景标尺 -->
      <rect x="0" y="0" width="1200" height="68" fill="#111315"/>
      <rect x="0" y="732" width="1200" height="68" fill="#111315"/>
      <g stroke="#FFFFFF" stroke-opacity="0.3" stroke-width="1.5" fill="none">
        <path d="M44 104 L44 88 L64 88"/>
        <path d="M1156 104 L1156 88 L1136 88"/>
        <path d="M44 696 L44 712 L64 712"/>
        <path d="M1156 696 L1156 712 L1136 712"/>
      </g>
      <text x="48" y="42" fill="#AEAEB2" font-family="-apple-system, sans-serif" font-size="18" letter-spacing="1.5">镜头 04 · 晨光逆光中景 · 2.39:1</text>
      <text x="1152" y="42" text-anchor="end" fill="#86868B" font-family="monospace" font-size="18">00:08:14</text>
    </svg>
  `),

  // 2. 某运动品牌 TVC - 混凝土光影特写
  tvcConcreteLight: toDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 800">
      <defs>
        ${GRAIN_FILTER}
        <linearGradient id="wall" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#D8D5CF"/>
          <stop offset="55%" stop-color="#B9B5AE"/>
          <stop offset="100%" stop-color="#8C8982"/>
        </linearGradient>
        <linearGradient id="beam" x1="0" y1="0" x2="1" y2="0.8">
          <stop offset="0%" stop-color="#FFFDF8" stop-opacity="0.65"/>
          <stop offset="100%" stop-color="#FFFDF8" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <rect width="1200" height="800" fill="url(#wall)" filter="url(#grain)"/>
      <!-- 建筑斜射硬光 -->
      <polygon points="0,0 560,0 920,800 180,800" fill="url(#beam)"/>
      <polygon points="620,0 1200,0 1200,800 980,800" fill="#2A2B2D" opacity="0.42"/>
      <!-- 地面分割 -->
      <rect x="0" y="590" width="1200" height="210" fill="#3D3E40" opacity="0.24"/>
      <line x1="0" y1="590" x2="1200" y2="590" stroke="#1D1D1F" stroke-opacity="0.18" stroke-width="1.5"/>
      <!-- 极简色卡条 -->
      <g transform="translate(48, 720)">
        <rect x="0" y="0" width="36" height="18" rx="3" fill="#2A2B2D"/>
        <rect x="44" y="0" width="36" height="18" rx="3" fill="#7D7A74"/>
        <rect x="88" y="0" width="36" height="18" rx="3" fill="#C4BFB6"/>
        <rect x="132" y="0" width="36" height="18" rx="3" fill="#EDEAE3"/>
      </g>
      <text x="1152" y="736" text-anchor="end" fill="#F5F5F7" font-family="-apple-system, sans-serif" font-size="18" opacity="0.85">清水混凝土自然侧逆光 · 调色参考</text>
    </svg>
  `),

  // 3. 某运动品牌 TVC - 结尾定版字标排版
  tvcEndCard: toDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 800">
      <defs>
        ${GRAIN_FILTER}
        <linearGradient id="darkbg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#1E1F22"/>
          <stop offset="100%" stop-color="#141517"/>
        </linearGradient>
      </defs>
      <rect width="1200" height="800" fill="url(#darkbg)" filter="url(#grain)"/>
      <!-- 安全框参考线 -->
      <rect x="108" y="84" width="984" height="632" fill="none" stroke="#FFFFFF" stroke-opacity="0.1" stroke-dasharray="6 8"/>
      <line x1="600" y1="84" x2="600" y2="716" stroke="#FFFFFF" stroke-opacity="0.06"/>
      <text x="600" y="382" text-anchor="middle" fill="#F5F5F7" font-family="-apple-system, 'PingFang SC', sans-serif" font-size="64" font-weight="600" letter-spacing="14">向前一步</text>
      <text x="600" y="446" text-anchor="middle" fill="#86868B" font-family="-apple-system, 'PingFang SC', sans-serif" font-size="22" letter-spacing="6">二零二六秋季跑步系列</text>
      <line x1="540" y1="496" x2="660" y2="496" stroke="#86868B" stroke-opacity="0.4" stroke-width="1.5"/>
      <text x="600" y="542" text-anchor="middle" fill="#AEAEB2" font-family="monospace" font-size="16" letter-spacing="4">安全框 90% · 结尾定版 3.5 秒</text>
    </svg>
  `),

  // 4. 某运动品牌 TVC - 雨夜慢动作情绪板
  tvcRainSlowmo: toDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 800">
      <defs>
        ${GRAIN_FILTER}
        <linearGradient id="night" x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0%" stop-color="#1A222B"/>
          <stop offset="60%" stop-color="#2E3B46"/>
          <stop offset="100%" stop-color="#181D22"/>
        </linearGradient>
        <radialGradient id="lamp" cx="28%" cy="30%" r="42%">
          <stop offset="0%" stop-color="#F2DFC4" stop-opacity="0.55"/>
          <stop offset="100%" stop-color="#F2DFC4" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="1200" height="800" fill="url(#night)" filter="url(#grain)"/>
      <rect width="1200" height="800" fill="url(#lamp)"/>
      <!-- 细密雨丝 -->
      <g stroke="#E5ECF2" stroke-opacity="0.22" stroke-width="1.2">
        <line x1="180" y1="60" x2="140" y2="260"/>
        <line x1="340" y1="110" x2="300" y2="330"/>
        <line x1="520" y1="40" x2="475" y2="290"/>
        <line x1="710" y1="90" x2="665" y2="350"/>
        <line x1="910" y1="50" x2="865" y2="280"/>
        <line x1="250" y1="360" x2="205" y2="610"/>
        <line x1="460" y1="380" x2="415" y2="640"/>
        <line x1="680" y1="340" x2="635" y2="600"/>
        <line x1="880" y1="400" x2="835" y2="660"/>
      </g>
      <ellipse cx="600" cy="650" rx="340" ry="26" fill="#E5ECF2" opacity="0.1"/>
      <ellipse cx="600" cy="650" rx="190" ry="12" fill="none" stroke="#E5ECF2" stroke-opacity="0.25" stroke-width="1.5"/>
      <text x="52" y="748" fill="#AEAEB2" font-family="-apple-system, sans-serif" font-size="18">高帧率 120fps 雨夜地面水花 · 镜头测试</text>
    </svg>
  `),

  // 5. 秋季视觉主海报 - 暖陶土几何版式
  posterAutumnWarm: toDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 800">
      <defs>
        ${GRAIN_FILTER}
        <linearGradient id="paper" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#F6F2EB"/>
          <stop offset="100%" stop-color="#EAE2D6"/>
        </linearGradient>
      </defs>
      <rect width="1200" height="800" fill="url(#paper)" filter="url(#grain)"/>
      <!-- 左半暖陶土色块与拱门构图 -->
      <rect x="84" y="72" width="490" height="656" rx="16" fill="#B86B43"/>
      <path d="M180 728 L180 390 A150 150 0 0 1 480 390 L480 728 Z" fill="#D9A077" opacity="0.72"/>
      <circle cx="330" cy="240" r="56" fill="#F6F2EB" opacity="0.9"/>
      <!-- 右半极简编辑排版 -->
      <text x="646" y="168" fill="#86868B" font-family="-apple-system, sans-serif" font-size="20" letter-spacing="4">秋季限定特辑 · 视觉主稿</text>
      <text x="646" y="310" fill="#1D1D1F" font-family="-apple-system, 'PingFang SC', sans-serif" font-size="78" font-weight="600" letter-spacing="4">秋色</text>
      <text x="646" y="408" fill="#1D1D1F" font-family="-apple-system, 'PingFang SC', sans-serif" font-size="78" font-weight="600" letter-spacing="4">未央</text>
      <line x1="646" y1="464" x2="1080" y2="464" stroke="#1D1D1F" stroke-opacity="0.14" stroke-width="1.5"/>
      <text x="646" y="518" fill="#5A5550" font-family="-apple-system, sans-serif" font-size="22">纸张触感 · 暖赭石与米白留白比例 4:6</text>
      <g transform="translate(646, 650)">
        <circle cx="14" cy="14" r="14" fill="#B86B43"/>
        <circle cx="54" cy="14" r="14" fill="#D9A077"/>
        <circle cx="94" cy="14" r="14" fill="#EAE2D6" stroke="#1D1D1F" stroke-opacity="0.15"/>
        <circle cx="134" cy="14" r="14" fill="#1D1D1F"/>
      </g>
    </svg>
  `),

  // 6. 秋季视觉主海报 - 字体网格规范
  posterTypeGrid: toDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 800">
      <rect width="1200" height="800" fill="#FAF8F5"/>
      <!-- 瑞士网格参考线 -->
      <g stroke="#B86B43" stroke-opacity="0.14" stroke-width="1">
        <line x1="120" y1="0" x2="120" y2="800"/>
        <line x1="360" y1="0" x2="360" y2="800"/>
        <line x1="600" y1="0" x2="600" y2="800"/>
        <line x1="840" y1="0" x2="840" y2="800"/>
        <line x1="1080" y1="0" x2="1080" y2="800"/>
        <line x1="0" y1="160" x2="1200" y2="160"/>
        <line x1="0" y1="400" x2="1200" y2="400"/>
        <line x1="0" y1="640" x2="1200" y2="640"/>
      </g>
      <text x="148" y="340" fill="#1D1D1F" font-family="-apple-system, 'PingFang SC', sans-serif" font-size="120" font-weight="600">秋日私语</text>
      <text x="152" y="458" fill="#86868B" font-family="-apple-system, sans-serif" font-size="24">主标题字重 Semibold · 字距 -0.02em · 栏宽 12 列基准</text>
      <rect x="148" y="510" width="380" height="86" rx="12" fill="#FFFFFF" stroke="#1D1D1F" stroke-opacity="0.08"/>
      <text x="176" y="562" fill="#1D1D1F" font-family="monospace" font-size="22">出街尺寸 1200 × 1800 mm</text>
    </svg>
  `),

  // 7. 秋季视觉主海报 - 线下灯箱实景模拟
  posterOutdoorMock: toDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 800">
      <defs>
        ${GRAIN_FILTER}
        <linearGradient id="gallery" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#E6E4E0"/>
          <stop offset="72%" stop-color="#D5D2CC"/>
          <stop offset="100%" stop-color="#C1BEB7"/>
        </linearGradient>
      </defs>
      <rect width="1200" height="800" fill="url(#gallery)" filter="url(#grain)"/>
      <!-- 地面透视线 -->
      <line x1="0" y1="620" x2="1200" y2="620" stroke="#1D1D1F" stroke-opacity="0.1"/>
      <!-- 居中画框 / 灯箱 -->
      <rect x="420" y="96" width="360" height="500" rx="8" fill="#1D1D1F" opacity="0.08" transform="translate(12, 16)"/>
      <rect x="420" y="96" width="360" height="500" rx="6" fill="#FFFFFF" stroke="#1D1D1F" stroke-opacity="0.16" stroke-width="2"/>
      <rect x="442" y="118" width="316" height="456" fill="#F2EBE1"/>
      <circle cx="600" cy="285" r="96" fill="#C2855A" opacity="0.88"/>
      <rect x="498" y="422" width="204" height="10" rx="5" fill="#1D1D1F" opacity="0.75"/>
      <rect x="536" y="448" width="128" height="8" rx="4" fill="#86868B" opacity="0.55"/>
      <text x="600" y="720" text-anchor="middle" fill="#6E6D6A" font-family="-apple-system, sans-serif" font-size="18">线下展厅灯箱远视距识别测试 · 3 米视距</text>
    </svg>
  `),

  // 8. 个人导演样片 - 黑白高反差人物光影
  reelMonochrome: toDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 800">
      <defs>
        ${GRAIN_FILTER}
        <linearGradient id="bw" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#19191B"/>
          <stop offset="48%" stop-color="#333438"/>
          <stop offset="100%" stop-color="#111113"/>
        </linearGradient>
        <radialGradient id="spot" cx="56%" cy="44%" r="36%">
          <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.42"/>
          <stop offset="65%" stop-color="#FFFFFF" stop-opacity="0.08"/>
          <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="1200" height="800" fill="url(#bw)" filter="url(#grain)"/>
      <rect width="1200" height="800" fill="url(#spot)"/>
      <!-- 窗格百叶光影 -->
      <g fill="#FFFFFF" opacity="0.09" transform="skewY(-12)">
        <rect x="180" y="180" width="840" height="24"/>
        <rect x="180" y="240" width="840" height="24"/>
        <rect x="180" y="300" width="840" height="24"/>
        <rect x="180" y="360" width="840" height="24"/>
        <rect x="180" y="420" width="840" height="24"/>
      </g>
      <rect x="0" y="0" width="1200" height="72" fill="#0E0E10"/>
      <rect x="0" y="728" width="1200" height="72" fill="#0E0E10"/>
      <text x="52" y="44" fill="#AEAEB2" font-family="-apple-system, sans-serif" font-size="18">开场黑白蒙太奇 · 00:00 — 00:18</text>
    </svg>
  `),

  // 9. 个人导演样片 - 剪辑节奏波形与段落结构
  reelTimeline: toDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 800">
      <rect width="1200" height="800" fill="#F7F7F9"/>
      <rect x="72" y="96" width="1056" height="608" rx="20" fill="#FFFFFF" stroke="#1D1D1F" stroke-opacity="0.07"/>
      <text x="116" y="164" fill="#1D1D1F" font-family="-apple-system, sans-serif" font-size="24" font-weight="600">全片 90 秒剪辑节奏曲线</text>
      <text x="116" y="198" fill="#86868B" font-family="-apple-system, sans-serif" font-size="17">静谧开场 (18s) → 情绪递进 (34s) → 快切高潮 (26s) → 留白落版 (12s)</text>
      <!-- 时间轴段落条 -->
      <rect x="116" y="256" width="204" height="52" rx="10" fill="#EAECEF"/>
      <rect x="332" y="256" width="346" height="52" rx="10" fill="#DCE8F5"/>
      <rect x="690" y="256" width="268" height="52" rx="10" fill="#C9DCF2"/>
      <rect x="970" y="256" width="114" height="52" rx="10" fill="#EAECEF"/>
      <!-- 音频脉冲条 -->
      <g fill="#86868B" opacity="0.38">
        <rect x="130" y="450" width="8" height="40" rx="4"/>
        <rect x="158" y="438" width="8" height="64" rx="4"/>
        <rect x="186" y="455" width="8" height="30" rx="4"/>
        <rect x="214" y="430" width="8" height="80" rx="4"/>
        <rect x="242" y="444" width="8" height="52" rx="4"/>
        <rect x="270" y="420" width="8" height="100" rx="4"/>
        <rect x="298" y="436" width="8" height="68" rx="4"/>
        <rect x="350" y="410" width="8" height="120" rx="4"/>
        <rect x="378" y="424" width="8" height="92" rx="4"/>
        <rect x="406" y="394" width="8" height="152" rx="4"/>
        <rect x="434" y="412" width="8" height="116" rx="4"/>
        <rect x="462" y="380" width="8" height="180" rx="4"/>
        <rect x="490" y="400" width="8" height="140" rx="4"/>
        <rect x="518" y="370" width="8" height="200" rx="4"/>
        <rect x="546" y="392" width="8" height="156" rx="4"/>
        <rect x="574" y="362" width="8" height="216" rx="4"/>
        <rect x="602" y="384" width="8" height="172" rx="4"/>
        <rect x="630" y="352" width="8" height="236" rx="4"/>
        <rect x="706" y="330" width="8" height="280" rx="4" fill="#0071E3" opacity="0.65"/>
        <rect x="734" y="346" width="8" height="248" rx="4" fill="#0071E3" opacity="0.65"/>
        <rect x="762" y="320" width="8" height="300" rx="4" fill="#0071E3" opacity="0.65"/>
        <rect x="790" y="336" width="8" height="268" rx="4" fill="#0071E3" opacity="0.65"/>
        <rect x="818" y="328" width="8" height="284" rx="4" fill="#0071E3" opacity="0.65"/>
        <rect x="846" y="354" width="8" height="232" rx="4" fill="#0071E3" opacity="0.65"/>
        <rect x="874" y="340" width="8" height="260" rx="4" fill="#0071E3" opacity="0.65"/>
        <rect x="902" y="368" width="8" height="204" rx="4" fill="#0071E3" opacity="0.65"/>
        <rect x="984" y="446" width="8" height="48" rx="4"/>
        <rect x="1012" y="454" width="8" height="32" rx="4"/>
        <rect x="1040" y="460" width="8" height="20" rx="4"/>
      </g>
    </svg>
  `),

  // 10. 个人导演样片 - 暖色胶片夜景调色参考
  reelWarmFilm: toDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 800">
      <defs>
        ${GRAIN_FILTER}
        <linearGradient id="film" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#29241E"/>
          <stop offset="55%" stop-color="#5B4633"/>
          <stop offset="100%" stop-color="#1E1A16"/>
        </linearGradient>
        <radialGradient id="amber" cx="62%" cy="46%" r="40%">
          <stop offset="0%" stop-color="#E5B97E" stop-opacity="0.72"/>
          <stop offset="100%" stop-color="#E5B97E" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="1200" height="800" fill="url(#film)" filter="url(#grain)"/>
      <rect width="1200" height="800" fill="url(#amber)"/>
      <rect x="440" y="190" width="320" height="420" rx="8" fill="none" stroke="#F4DFC1" stroke-opacity="0.28" stroke-width="1.5"/>
      <line x1="600" y1="190" x2="600" y2="610" stroke="#F4DFC1" stroke-opacity="0.16"/>
      <text x="52" y="748" fill="#E6D5BE" font-family="-apple-system, sans-serif" font-size="18" opacity="0.88">柯达 2383 胶片感暖调 LUT 测试帧</text>
    </svg>
  `),

  // 11. 植物温室光影画册（温润鼠尾草绿与日光几何）
  editorialSageGlass: toDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 800">
      <defs>
        ${GRAIN_FILTER}
        <linearGradient id="sageBg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#E9EFEA"/>
          <stop offset="55%" stop-color="#CFDCD2"/>
          <stop offset="100%" stop-color="#9EB4A4"/>
        </linearGradient>
      </defs>
      <rect width="1200" height="800" fill="url(#sageBg)" filter="url(#grain)"/>
      <rect x="140" y="96" width="440" height="608" rx="18" fill="#5C7A67"/>
      <circle cx="360" cy="400" r="148" fill="#DDE6DF" opacity="0.85"/>
      <path d="M360 252 A148 148 0 0 1 360 548 Z" fill="#3F5848" opacity="0.45"/>
      <text x="650" y="330" fill="#1D1D1F" font-family="-apple-system, 'PingFang SC', sans-serif" font-size="72" font-weight="600" letter-spacing="6">静谧</text>
      <text x="650" y="424" fill="#1D1D1F" font-family="-apple-system, 'PingFang SC', sans-serif" font-size="72" font-weight="600" letter-spacing="6">温室</text>
      <line x1="650" y1="480" x2="1040" y2="480" stroke="#1D1D1F" stroke-opacity="0.16" stroke-width="1.5"/>
      <text x="650" y="534" fill="#526257" font-family="-apple-system, sans-serif" font-size="22">植物空间视觉季刊 · 自然漫射光</text>
    </svg>
  `),

  // 12. 午夜电台视觉唱片（深石板蓝与月白弧光）
  editorialMidnightArc: toDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 800">
      <defs>
        ${GRAIN_FILTER}
        <linearGradient id="midBg" x1="0" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stop-color="#1E2B38"/>
          <stop offset="55%" stop-color="#2E4255"/>
          <stop offset="100%" stop-color="#151E27"/>
        </linearGradient>
        <radialGradient id="moonGlow" cx="50%" cy="46%" r="36%">
          <stop offset="0%" stop-color="#DCE8F2" stop-opacity="0.42"/>
          <stop offset="100%" stop-color="#DCE8F2" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="1200" height="800" fill="url(#midBg)" filter="url(#grain)"/>
      <rect width="1200" height="800" fill="url(#moonGlow)"/>
      <circle cx="600" cy="370" r="196" fill="none" stroke="#E5EEF5" stroke-opacity="0.28" stroke-width="2"/>
      <circle cx="600" cy="370" r="134" fill="#E5EEF5" opacity="0.9"/>
      <circle cx="642" cy="346" r="118" fill="#233342"/>
      <text x="600" y="656" text-anchor="middle" fill="#E5EEF5" font-family="-apple-system, 'PingFang SC', sans-serif" font-size="38" font-weight="500" letter-spacing="14">子夜回声</text>
    </svg>
  `),
};
