import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Disc3,
  Film,
  PanelLeftOpen,
  Sparkles,
} from 'lucide-react';
import {
  AnimatePresence,
  MotionValue,
  motion,
  useMotionValue,
  useSpring,
  useTransform,
} from 'framer-motion';
import {
  CreativeProject,
  SPRING_TRANSITION,
  resolveStatusMeta,
} from '../types';
import { BorderGlow } from './BorderGlow';
import { ProjectIconBadge, ProjectIconGlyph } from './ProjectIcon';
import {
  getAvailableLunarCycles,
  getLunarYearId,
} from '../utils/dateUtils';

interface AnnualSummaryViewProps {
  projects: CreativeProject[];
  selectedLunarYear: string;
  sidebarCollapsed: boolean;
  onToggleSidebar: () => void;
  onChangeLunarYear: (yearId: string) => void;
  onOpenProjectFinalCut: (projectId: string) => void;
}

/** 纯白画廊横屏 3D 黑胶扇形阵列参数（呼应 iPad 横屏版谜底黑胶） */
const SLEEVE_SIZE = 304;
const SLEEVE_GAP = 86;
const SLEEVE_THICKNESS = 8;

function getWarmAnnualMessage(count: number, ganzhi: string): {
  headline: string;
  body: string;
} {
  if (count === 0) {
    return {
      headline: `${ganzhi}序幕将启，静候你的第一张定稿唱片`,
      body: '好作品从不急于一时。把每一次灵感、草稿与反复推敲都妥善安放在归档室里，当第一个项目点亮「完结」的那一刻，这里会为你压制并陈列属于今年的闪光时刻。',
    };
  }
  if (count === 1) {
    return {
      headline: `${ganzhi}一作落成，克制与专注自有回响`,
      body: '今年你亲手送出了一部完结归档的作品。从初版提案到最终交付，那些反复校准的色温、帧数与字距，都在安静地替你累积真正的专业底气。辞旧迎新，愿来年继续保持这份从容与热爱。',
    };
  }
  if (count <= 3) {
    return {
      headline: `${ganzhi}圆满收官 ${count} 部作品，每一帧打磨都算数`,
      body: `这一年里，你走过了 ${count} 段完整的创作周期——经历过推倒重来的深夜，也收获过一稿过的笃定。感谢自己始终对画面、节奏与细节怀有敬意。新岁将至，祝你在下一个农历年里，继续拍出、做出让自己心跳加速的好作品。`,
    };
  }
  return {
    headline: `${ganzhi}硕果累累，${count} 张归档成片见证丰盛一年`,
    body: `整整 ${count} 个圆满收官的项目，把这一年的奔忙刻录成了可被反复回放的年度黑胶典藏。在忙碌交付之余，也请记得给自己留出放空与充电的留白。愿新的一年灵感常青，万事顺遂。`,
  };
}

/** 单张 3D 垂直立放黑胶封套：随水平位置在居中相机下自然向左右对称扇形展开 */
function HorizontalVinylSleeve({
  project,
  index,
  smoothPos,
  onSelect,
}: {
  project: CreativeProject;
  index: number;
  smoothPos: MotionValue<number>;
  onSelect: () => void;
}) {
  const finalMedia = project.finalDeliverable;
  const fallbackThumb = project.versions[0]?.images[0]?.src;

  // 水平位移：每张唱片沿 X 轴均匀排布，居中唱片正位于相机光轴（x = 0）
  const x = useTransform(smoothPos, (pos) => (index - pos) * SLEEVE_GAP);

  // 轻微纵深层次：两侧越远略微收敛，但保持高清晰度与完全不透明（零发灰脏感）
  const z = useTransform(smoothPos, (pos) => {
    const abs = Math.abs(index - pos);
    return -abs * 14;
  });

  const opacity = useTransform(smoothPos, (pos) => {
    const abs = Math.abs(index - pos);
    if (abs > 4.4) return 0;
    if (abs > 3.6) return Math.max(0, 1 - (abs - 3.6) / 0.8);
    return 1;
  });

  // 越靠近中心层级越高，左右对称干净遮挡，复刻参考视频扇形层叠
  const zIndex = useTransform(smoothPos, (pos) =>
    Math.round(60 - Math.abs(index - pos) * 10)
  );

  return (
    <motion.div
      style={{
        position: 'absolute',
        width: SLEEVE_SIZE,
        height: SLEEVE_SIZE,
        x,
        z,
        opacity,
        zIndex,
        transformStyle: 'preserve-3d',
      }}
      className="pointer-events-none select-none"
    >
      {/* 垂直立放 3D 黑胶封套（使用 Framer Motion 原生 rotateY: 90，确保悬停微抬时不覆盖 3D 旋转） */}
      <motion.div
        initial={{ rotateY: 90 }}
        animate={{ rotateY: 90 }}
        whileHover={{ y: -8, rotateY: 90 }}
        transition={SPRING_TRANSITION}
        onClick={(e) => {
          e.stopPropagation();
          onSelect();
        }}
        style={{
          width: SLEEVE_SIZE,
          height: SLEEVE_SIZE,
          transformStyle: 'preserve-3d',
          transformOrigin: '50% 50% 0px',
        }}
        className="relative pointer-events-auto cursor-pointer"
      >
        {/* 1. 右侧面封面（位于屏幕左侧 x < 0 时面向观者，正向不镜像） */}
        <div
          className="absolute inset-0 rounded-[12px] overflow-hidden bg-white"
          style={{
            transform: `translateZ(${SLEEVE_THICKNESS / 2}px)`,
            backfaceVisibility: 'hidden',
            boxShadow:
              '0 18px 36px rgba(0, 0, 0, 0.14), inset 0 0 0 1px rgba(0, 0, 0, 0.08)',
          }}
        >
          {finalMedia?.mediaType === 'video' ? (
            <video
              src={finalMedia.mediaUrl}
              muted
              playsInline
              className="w-full h-full object-cover"
            />
          ) : finalMedia?.mediaUrl || fallbackThumb ? (
            <img
              src={finalMedia?.mediaUrl ?? fallbackThumb}
              alt={project.name}
              draggable={false}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-[#F5F5F7] flex flex-col items-center justify-center text-[#AEAEB2] gap-2">
              <Film size={28} strokeWidth={1.5} />
              <span className="text-[12px]">{project.name}</span>
            </div>
          )}

          {/* 精致封套光泽与细微折痕 */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'linear-gradient(115deg, rgba(255,255,255,0.16) 0%, rgba(255,255,255,0) 38%, rgba(0,0,0,0.08) 100%)',
            }}
          />
        </div>

        {/* 2. 左侧面封面（位于屏幕右侧 x > 0 时面向观者，正向不镜像） */}
        <div
          className="absolute inset-0 rounded-[12px] overflow-hidden bg-white"
          style={{
            transform: `translateZ(-${SLEEVE_THICKNESS / 2}px) rotateY(180deg)`,
            backfaceVisibility: 'hidden',
            boxShadow:
              '0 18px 36px rgba(0, 0, 0, 0.14), inset 0 0 0 1px rgba(0, 0, 0, 0.08)',
          }}
        >
          {finalMedia?.mediaType === 'video' ? (
            <video
              src={finalMedia.mediaUrl}
              muted
              playsInline
              className="w-full h-full object-cover"
            />
          ) : finalMedia?.mediaUrl || fallbackThumb ? (
            <img
              src={finalMedia?.mediaUrl ?? fallbackThumb}
              alt={project.name}
              draggable={false}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-[#F5F5F7] flex flex-col items-center justify-center text-[#AEAEB2] gap-2">
              <Film size={28} strokeWidth={1.5} />
              <span className="text-[12px]">{project.name}</span>
            </div>
          )}

          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'linear-gradient(245deg, rgba(255,255,255,0.16) 0%, rgba(255,255,255,0) 38%, rgba(0,0,0,0.08) 100%)',
            }}
          />
        </div>

        {/* 3. 正前沿 8px 实体硬纸唱片脊（加宽透明点击热区，居中点击同样轻松命中） */}
        <div
          style={{
            position: 'absolute',
            top: 4,
            bottom: 4,
            left: -SLEEVE_THICKNESS / 2,
            width: SLEEVE_THICKNESS,
            transform: 'rotateY(-90deg)',
            background: `linear-gradient(180deg, #E5E5EA 0%, ${project.dotColor} 18%, ${project.dotColor} 82%, #D1D1D6 100%)`,
            boxShadow:
              'inset 1px 0 0 rgba(255,255,255,0.35), inset -1px 0 0 rgba(0,0,0,0.12)',
          }}
          className="rounded-full pointer-events-auto cursor-pointer"
        >
          <span className="absolute -inset-x-5 inset-y-0" />
        </div>
      </motion.div>
    </motion.div>
  );
}

/** 展开后的专辑详情面板（呼应参考视频 00:06 左封面黑胶 + 右版本曲目清单） */
function OpenedVinylDetail({
  project,
  ganzhi,
  code,
  onBack,
  onOpenFinalCut,
}: {
  project: CreativeProject;
  ganzhi: string;
  code: string;
  onBack: () => void;
  onOpenFinalCut: () => void;
}) {
  const finalMedia = project.finalDeliverable;
  const fallbackThumb = project.versions[0]?.images[0]?.src;

  return (
    <motion.div
      key={`detail-${project.id}`}
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={SPRING_TRANSITION}
      className="h-full w-full flex flex-col p-6 sm:p-8"
      style={{
        background: `linear-gradient(135deg, ${project.dotColor}18 0%, #FFFFFF 52%, #F5F5F7 100%)`,
      }}
    >
      {/* 顶部返回项目陈列墙 */}
      <div className="flex items-center justify-between mb-6 shrink-0">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/85 hover:bg-white text-[12.5px] font-medium text-[#1D1D1F] hairline-border transition-colors cursor-pointer"
        >
          <ArrowLeft size={14} strokeWidth={1.75} />
          <span>返回项目陈列墙</span>
        </button>

        <span className="text-[12px] font-mono tabular-nums text-[#86868B]">
          {ganzhi}典藏 · 第 {code} 张
        </span>
      </div>

      {/* 左右分栏：左正方形封面+滑出黑胶，右版本迭代清单 */}
      <div className="flex-1 grid grid-cols-1 md:grid-cols-12 gap-8 items-center min-h-0">
        {/* 左侧：专辑封面 + 黑胶滑出 */}
        <div className="md:col-span-5 flex flex-col items-center">
          <div className="relative w-[228px] h-[228px] mr-14">
            {/* 滑出的黑胶唱片 */}
            <motion.div
              initial={{ x: 0, rotate: 0, opacity: 0 }}
              animate={{ x: 84, rotate: 45, opacity: 1 }}
              transition={{
                type: 'spring',
                stiffness: 190,
                damping: 22,
                delay: 0.08,
              }}
              style={{
                background: `
                  repeating-radial-gradient(
                    circle at 50% 50%,
                    rgba(255, 255, 255, 0.05) 0px,
                    rgba(255, 255, 255, 0.05) 1px,
                    rgba(20, 20, 22, 0) 1.5px,
                    rgba(20, 20, 22, 0) 4px
                  ),
                  conic-gradient(
                    from 35deg,
                    rgba(255, 255, 255, 0.16) 0deg,
                    rgba(255, 255, 255, 0.01) 45deg,
                    rgba(255, 255, 255, 0) 145deg,
                    rgba(255, 255, 255, 0.12) 185deg,
                    rgba(255, 255, 255, 0) 325deg,
                    rgba(255, 255, 255, 0.16) 360deg
                  ),
                  radial-gradient(circle at 50% 50%, #262629 0%, #161618 62%, #1E1E21 100%)
                `,
                boxShadow: '0 12px 28px rgba(0, 0, 0, 0.2)',
              }}
              className="absolute top-2 left-2 w-[212px] h-[212px] rounded-full flex items-center justify-center"
            >
              <div
                className="w-[74px] h-[74px] rounded-full flex flex-col items-center justify-between py-2 text-white"
                style={{
                  backgroundColor: project.dotColor,
                  boxShadow:
                    'inset 0 0 0 1px rgba(255,255,255,0.22), 0 0 0 3px rgba(0,0,0,0.35)',
                }}
              >
                <span className="text-[8px] font-mono tabular-nums text-white/85">
                  {ganzhi}·{code}
                </span>
                <span className="w-3 h-3 rounded-full bg-[#F5F5F7]" />
                <span className="inline-flex items-center gap-0.5 text-[8px] font-mono text-white/85">
                  <ProjectIconGlyph
                    icon={project.icon}
                    customIcon={project.customIcon}
                    size={8.5}
                  />
                  <span>33⅓</span>
                </span>
              </div>
            </motion.div>

            {/* 正方形专辑封面 */}
            <div
              className="relative z-10 w-full h-full rounded-[12px] overflow-hidden bg-white"
              style={{
                boxShadow:
                  '0 18px 40px rgba(0, 0, 0, 0.14), inset 0 0 0 1px rgba(0, 0, 0, 0.06)',
              }}
            >
              {finalMedia?.mediaType === 'video' ? (
                <video
                  src={finalMedia.mediaUrl}
                  muted
                  playsInline
                  className="w-full h-full object-cover"
                />
              ) : finalMedia?.mediaUrl || fallbackThumb ? (
                <img
                  src={finalMedia?.mediaUrl ?? fallbackThumb}
                  alt={project.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-[#F5F5F7] flex items-center justify-center text-[#AEAEB2]">
                  <Film size={28} strokeWidth={1.5} />
                </div>
              )}
            </div>
          </div>

          <div className="mt-5 text-center max-w-[280px]">
            <div className="inline-flex items-center gap-2">
              <ProjectIconBadge
                icon={project.icon}
                customIcon={project.customIcon}
                color={project.dotColor}
                size="xs"
              />
              <h3 className="text-[16px] font-semibold tracking-[-0.02em] text-[#1D1D1F]">
                {project.name}
              </h3>
            </div>
            <p className="mt-1 text-[12px] text-[#86868B] tabular-nums">
              完结于 {project.completedAt ?? project.updatedAt}
            </p>
          </div>
        </div>

        {/* 右侧：专辑式版本曲目清单 + 结项备注 + 直达最终成片 */}
        <div className="md:col-span-7 flex flex-col h-full justify-between min-h-0">
          <div className="overflow-y-auto pr-1">
            <p className="text-[13.5px] leading-[1.68] text-[#1D1D1F]/80 mb-5">
              {finalMedia?.closingNote || project.description}
            </p>

            <div className="text-[11.5px] font-medium text-[#86868B] mb-2">
              版本打磨曲目表（共 {project.versions.length} 版）
            </div>
            <div
              className="divide-y"
              style={{ borderColor: 'rgba(0, 0, 0, 0.06)' }}
            >
              {project.versions.map((ver, idx) => {
                const badge = resolveStatusMeta(
                  ver.status,
                  ver.customStatusLabel
                );
                return (
                  <div
                    key={ver.id}
                    className="py-2.5 flex items-center justify-between gap-3 text-[13px]"
                    style={{ borderColor: 'rgba(0, 0, 0, 0.06)' }}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-mono text-[11.5px] tabular-nums text-[#AEAEB2] w-5">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className="font-mono text-[12px] font-semibold text-[#1D1D1F] bg-white px-2 py-0.5 rounded-md hairline-border shrink-0">
                        {ver.version}
                      </span>
                      <span className="text-[#1D1D1F] font-medium shrink-0">
                        {ver.module}
                      </span>
                      <span className="text-[#86868B] truncate text-[12.5px]">
                        {ver.summary}
                      </span>
                    </div>
                    <span
                      className="rounded-full px-2 py-0.5 text-[11px] font-medium shrink-0"
                      style={{ backgroundColor: badge.bg, color: badge.text }}
                    >
                      {badge.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-5 flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onOpenFinalCut}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0071E3] hover:bg-[#0077ED] text-white text-[13px] font-medium transition-colors cursor-pointer"
            >
              <span>打开「最终成片」与交付链接</span>
              <ArrowUpRight size={15} strokeWidth={1.75} />
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

export function AnnualSummaryView({
  projects,
  selectedLunarYear,
  sidebarCollapsed,
  onToggleSidebar,
  onChangeLunarYear,
  onOpenProjectFinalCut,
}: AnnualSummaryViewProps) {
  const availableCycles = getAvailableLunarCycles(projects);
  const currentLunarYear = getLunarYearId();
  const activeCycle =
    availableCycles.find((c) => c.id === selectedLunarYear) ??
    availableCycles[0];

  const completedInYear = projects.filter(
    (p) =>
      p.completed &&
      (p.lunarYear ?? getLunarYearId(p.completedAt ?? p.updatedAt)) ===
        activeCycle.id
  );

  const count = completedInYear.length;
  const initialIndex = Math.floor(count / 2);

  // 水平连续物理滚动值（丝滑左右拖拽 / 滚轮惯性 + 自动吸附居中）
  const rawPos = useMotionValue(initialIndex);
  const smoothPos = useSpring(rawPos, {
    stiffness: 230,
    damping: 28,
    mass: 0.78,
  });

  const [focusedIndex, setFocusedIndex] = useState(initialIndex);
  const [openedProjectId, setOpenedProjectId] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const [stageEl, setStageEl] = useState<HTMLDivElement | null>(null);
  const dragRef = useRef({
    active: false,
    pointerId: -1,
    startX: 0,
    startPos: 0,
    moved: false,
  });
  const snapTimerRef = useRef<number | null>(null);

  const clampPos = useCallback(
    (v: number) => Math.max(0, Math.min(Math.max(0, count - 1), v)),
    [count]
  );

  const snapToNearest = useCallback(
    (target?: number) => {
      if (count === 0) return;
      const next = clampPos(Math.round(target ?? rawPos.get()));
      rawPos.set(next);
      setFocusedIndex(next);
    },
    [clampPos, count, rawPos]
  );

  useEffect(() => {
    const mid = Math.floor(count / 2);
    rawPos.set(mid);
    setFocusedIndex(mid);
    setOpenedProjectId(null);
  }, [activeCycle.id, count, rawPos]);

  useEffect(() => {
    const unsub = smoothPos.on('change', (val) => {
      if (count === 0) return;
      const nearest = clampPos(Math.round(val));
      setFocusedIndex((prev) => (prev === nearest ? prev : nearest));
    });
    return () => unsub();
  }, [clampPos, count, smoothPos]);

  // 键盘左右翻动 + Esc 返回陈列墙
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && openedProjectId) {
        setOpenedProjectId(null);
        return;
      }
      if (openedProjectId || count <= 1) return;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        snapToNearest(Math.round(rawPos.get()) - 1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        snapToNearest(Math.round(rawPos.get()) + 1);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [count, openedProjectId, rawPos, snapToNearest]);

  const yearProjects = projects.filter((p) => {
    if (p.completed) {
      return (
        (p.lunarYear ?? getLunarYearId(p.completedAt ?? p.updatedAt)) ===
        activeCycle.id
      );
    }
    return activeCycle.id === currentLunarYear;
  });

  const totalVersionsCount = yearProjects.reduce(
    (sum, p) => sum + p.versions.length,
    0
  );
  const archivedFinalCount = completedInYear.filter((p) =>
    Boolean(p.finalDeliverable)
  ).length;

  const warmMessage = getWarmAnnualMessage(count, activeCycle.ganzhi);
  const safeFocusedIndex = Math.min(focusedIndex, Math.max(0, count - 1));
  const focusedProject = completedInYear[safeFocusedIndex];
  const openedProject = openedProjectId
    ? completedInYear.find((p) => p.id === openedProjectId) ?? null
    : null;

  // 原生非被动滚轮监听（通过回调 Ref stageEl 绑定，确保 AnimatePresence 退出再挂载后 100% 重新生效）
  useEffect(() => {
    if (!stageEl || openedProject || count <= 1) return;

    const onNativeWheel = (e: WheelEvent) => {
      e.preventDefault();
      e.stopPropagation();

      const primaryDelta =
        Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      const curr = rawPos.get();
      rawPos.set(clampPos(curr + primaryDelta * 0.0042));

      if (snapTimerRef.current) window.clearTimeout(snapTimerRef.current);
      snapTimerRef.current = window.setTimeout(() => {
        snapToNearest();
      }, 130);
    };

    stageEl.addEventListener('wheel', onNativeWheel, { passive: false });
    return () => {
      stageEl.removeEventListener('wheel', onNativeWheel);
    };
  }, [stageEl, clampPos, count, openedProject, rawPos, snapToNearest]);

  const handlePointerDown = (e: React.PointerEvent) => {
    if (openedProject || count <= 1) return;
    if ((e.target as HTMLElement).closest('button')) return;
    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startPos: rawPos.get(),
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    if (!dragRef.current.moved && Math.abs(dx) > 6) {
      dragRef.current.moved = true;
      setIsDragging(true);
      if (!e.currentTarget.hasPointerCapture(dragRef.current.pointerId)) {
        e.currentTarget.setPointerCapture(dragRef.current.pointerId);
      }
    }
    if (dragRef.current.moved) {
      rawPos.set(clampPos(dragRef.current.startPos - dx / SLEEVE_GAP));
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (!dragRef.current.active) return;
    const wasDragging = dragRef.current.moved;
    dragRef.current.active = false;
    setIsDragging(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    if (wasDragging) {
      snapToNearest();
      window.setTimeout(() => {
        dragRef.current.moved = false;
      }, 0);
    }
  };

  return (
    <div className="h-full flex flex-col bg-white">
      {/* 顶部栏：折叠展开按钮 + 居中农历年份切换胶囊 */}
      <header
        className="h-[64px] shrink-0 px-6 flex items-center justify-between bg-white/90 backdrop-blur-md sticky top-0 z-10"
        style={{ borderBottom: '1px solid rgba(0, 0, 0, 0.06)' }}
      >
        <div className="w-10 flex items-center">
          {sidebarCollapsed && (
            <button
              type="button"
              onClick={onToggleSidebar}
              title="展开侧边栏"
              aria-label="展开侧边栏"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-[#86868B] hover:text-[#1D1D1F] hover:bg-black/[0.05] transition-colors cursor-pointer"
            >
              <PanelLeftOpen size={17} strokeWidth={1.75} />
            </button>
          )}
        </div>

        <div
          className="inline-flex items-center p-1 rounded-full bg-[#F5F5F7]"
          style={{ border: '1px solid rgba(0, 0, 0, 0.06)' }}
          role="tablist"
          aria-label="农历年度周期切换"
        >
          {availableCycles.map((cycle) => {
            const active = cycle.id === activeCycle.id;
            return (
              <button
                key={cycle.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onChangeLunarYear(cycle.id)}
                className={`relative px-4 py-1.5 rounded-full text-[13px] font-medium tabular-nums transition-colors cursor-pointer ${
                  active ? 'text-[#1D1D1F]' : 'text-[#86868B] hover:text-[#1D1D1F]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="annual-lunar-pill"
                    transition={SPRING_TRANSITION}
                    className="absolute inset-0 rounded-full bg-white"
                    style={{
                      boxShadow: '0 1px 3px rgba(0, 0, 0, 0.08)',
                      border: '1px solid rgba(0, 0, 0, 0.04)',
                    }}
                  />
                )}
                <span className="relative z-10">{cycle.label}</span>
              </button>
            );
          })}
        </div>

        <div className="w-10" />
      </header>

      {/* 主画布 */}
      <div className="flex-1 overflow-y-auto">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeCycle.id}
            initial={{ opacity: 0, scale: 0.985 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.985 }}
            transition={SPRING_TRANSITION}
            className="max-w-[1040px] mx-auto px-8 pt-10 pb-24"
          >
            {/* 标题与农历周期说明 */}
            <div className="mb-8">
              <div className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#86868B] mb-2">
                <Sparkles
                  size={13.5}
                  strokeWidth={1.75}
                  className="text-[#C88A4B]"
                />
                <span>年度归档总览</span>
              </div>
              <h1 className="text-[22px] font-semibold tracking-[-0.02em] text-[#1D1D1F] tabular-nums">
                {activeCycle.label} 岁末归档
              </h1>
              <p className="mt-1.5 text-[13px] text-[#86868B] tabular-nums">
                {activeCycle.rangeLabel}
              </p>
            </div>

            {/* 三项核心指标卡片 */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-10">
              <BorderGlow
                borderRadius={12}
                backgroundColor="#FFFFFF"
                edgeSensitivity={18}
                glowColor="38 55 60"
                glowRadius={20}
                glowIntensity={0.42}
                coneSpread={26}
                fillOpacity={0.14}
                colors={['#D4B483', '#86B8F2', '#C7C7CC']}
                innerClassName="p-5"
              >
                <div className="text-[12px] font-medium text-[#86868B]">
                  本年度完结项目数
                </div>
                <div className="mt-2.5 flex items-baseline gap-1.5">
                  <span className="text-[30px] font-semibold tracking-[-0.03em] text-[#1D1D1F] tabular-nums">
                    {count}
                  </span>
                  <span className="text-[13px] text-[#86868B]">个项目</span>
                </div>
              </BorderGlow>

              <BorderGlow
                borderRadius={12}
                backgroundColor="#FFFFFF"
                edgeSensitivity={18}
                glowColor="212 80 56"
                glowRadius={20}
                glowIntensity={0.42}
                coneSpread={26}
                fillOpacity={0.14}
                colors={['#0071E3', '#86B8F2', '#C7C7CC']}
                innerClassName="p-5"
              >
                <div className="text-[12px] font-medium text-[#86868B]">
                  累计迭代版本数
                </div>
                <div className="mt-2.5 flex items-baseline gap-1.5">
                  <span className="text-[30px] font-semibold tracking-[-0.03em] text-[#1D1D1F] tabular-nums">
                    {totalVersionsCount}
                  </span>
                  <span className="text-[13px] text-[#86868B]">次打磨</span>
                </div>
              </BorderGlow>

              <BorderGlow
                borderRadius={12}
                backgroundColor="#FFFFFF"
                edgeSensitivity={18}
                glowColor="38 55 60"
                glowRadius={20}
                glowIntensity={0.42}
                coneSpread={26}
                fillOpacity={0.14}
                colors={['#C88A4B', '#D4B483', '#C7C7CC']}
                innerClassName="p-5"
              >
                <div className="text-[12px] font-medium text-[#86868B]">
                  已归档成片数
                </div>
                <div className="mt-2.5 flex items-baseline gap-1.5">
                  <span className="text-[30px] font-semibold tracking-[-0.03em] text-[#1D1D1F] tabular-nums">
                    {archivedFinalCount}
                  </span>
                  <span className="text-[13px] text-[#86868B]">张黑胶</span>
                </div>
              </BorderGlow>
            </div>

            {/* 中部：纯白画廊 3D 横向黑胶扇形阵列（复刻 iPad 横屏版谜底黑胶） */}
            <div className="mb-12">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-baseline gap-2.5">
                  <h2 className="text-[15px] font-semibold text-[#1D1D1F] inline-flex items-center gap-1.5">
                    <Disc3
                      size={16}
                      strokeWidth={1.75}
                      className="text-[#86868B]"
                    />
                    <span>项目陈列墙</span>
                  </h2>
                  <span className="text-[12px] text-[#86868B] tabular-nums">
                    滚轮或左右拖拽翻动陈列，点击任意项目直接打开详情
                  </span>
                </div>

                {count > 1 && !openedProject && (
                  <div className="flex items-center gap-1.5">
                    <span className="text-[12px] font-mono tabular-nums text-[#AEAEB2] mr-1">
                      {String(safeFocusedIndex + 1).padStart(2, '0')} /{' '}
                      {String(count).padStart(2, '0')}
                    </span>
                    <button
                      type="button"
                      disabled={safeFocusedIndex <= 0}
                      onClick={() => snapToNearest(safeFocusedIndex - 1)}
                      aria-label="上一张唱片"
                      className="w-7 h-7 rounded-full hairline-border bg-white hover:bg-[#F5F5F7] disabled:opacity-30 flex items-center justify-center text-[#1D1D1F] transition-colors cursor-pointer"
                    >
                      <ChevronLeft size={15} strokeWidth={1.75} />
                    </button>
                    <button
                      type="button"
                      disabled={safeFocusedIndex >= count - 1}
                      onClick={() => snapToNearest(safeFocusedIndex + 1)}
                      aria-label="下一张唱片"
                      className="w-7 h-7 rounded-full hairline-border bg-white hover:bg-[#F5F5F7] disabled:opacity-30 flex items-center justify-center text-[#1D1D1F] transition-colors cursor-pointer"
                    >
                      <ChevronRight size={15} strokeWidth={1.75} />
                    </button>
                  </div>
                )}
              </div>

              {count > 0 ? (
                <div className="relative h-[476px] rounded-2xl bg-white hairline-border overflow-hidden">
                  <AnimatePresence mode="wait">
                    {openedProject ? (
                      /* 展开态：专辑详情（左封面黑胶 + 右版本曲目清单） */
                      <OpenedVinylDetail
                        key="vinyl-detail"
                        project={openedProject}
                        ganzhi={activeCycle.ganzhi}
                        code={String(
                          completedInYear.findIndex(
                            (p) => p.id === openedProject.id
                          ) + 1
                        ).padStart(2, '0')}
                        onBack={() => setOpenedProjectId(null)}
                        onOpenFinalCut={() =>
                          onOpenProjectFinalCut(openedProject.id)
                        }
                      />
                    ) : (
                      /* 陈列态：纯白极简 3D 横向扇形项目陈列墙 */
                      <motion.div
                        ref={setStageEl}
                        key="vinyl-fan"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        onPointerDown={handlePointerDown}
                        onPointerMove={handlePointerMove}
                        onPointerUp={handlePointerUp}
                        onPointerCancel={handlePointerUp}
                        className={`relative w-full h-full flex flex-col justify-between bg-white select-none touch-none ${
                          isDragging ? 'cursor-grabbing' : 'cursor-grab'
                        }`}
                      >
                        {/* 左右边缘纯白渐隐，确保横向滑出边界干净柔和 */}
                        <div className="pointer-events-none absolute left-0 top-0 bottom-0 w-16 z-40 bg-gradient-to-r from-white via-white/70 to-transparent" />
                        <div className="pointer-events-none absolute right-0 top-0 bottom-0 w-16 z-40 bg-gradient-to-l from-white via-white/70 to-transparent" />

                        {/* 核心 3D 光学透视舞台（纯白底，左右对称扇形展开） */}
                        <div
                          className="relative flex-1 flex items-center justify-center"
                          style={{
                            perspective: '900px',
                            perspectiveOrigin: '50% 50%',
                          }}
                        >
                          {completedInYear.map((proj, index) => (
                            <HorizontalVinylSleeve
                              key={proj.id}
                              project={proj}
                              index={index}
                              smoothPos={smoothPos}
                              onSelect={() => {
                                if (dragRef.current.moved) return;
                                dragRef.current.active = false;
                                dragRef.current.moved = false;
                                setIsDragging(false);
                                snapToNearest(index);
                                setOpenedProjectId(proj.id);
                              }}
                            />
                          ))}
                        </div>

                        {/* 底部极简居中片名与操作（呼应参考视频底部干净一行字） */}
                        <div className="pb-6 pt-1 px-6 text-center relative z-50">
                          {focusedProject && (
                            <AnimatePresence mode="wait">
                              <motion.div
                                key={focusedProject.id}
                                initial={{ opacity: 0, y: 4 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -4 }}
                                transition={{ duration: 0.16 }}
                                className="inline-flex flex-col items-center"
                              >
                                <button
                                  type="button"
                                  onClick={() =>
                                    setOpenedProjectId(focusedProject.id)
                                  }
                                  className="group inline-flex items-center gap-2 cursor-pointer"
                                >
                                  <span
                                    className="w-2 h-2 rounded-full shrink-0"
                                    style={{
                                      backgroundColor: focusedProject.dotColor,
                                    }}
                                  />
                                  <span className="text-[14.5px] font-semibold text-[#1D1D1F] group-hover:text-[#0071E3] transition-colors">
                                    {focusedProject.name}
                                  </span>
                                  <ArrowUpRight
                                    size={14}
                                    strokeWidth={1.75}
                                    className="text-[#AEAEB2] group-hover:text-[#0071E3] transition-colors"
                                  />
                                </button>
                                <span className="mt-0.5 text-[12px] text-[#86868B] tabular-nums">
                                  完结于{' '}
                                  {focusedProject.completedAt ??
                                    focusedProject.updatedAt}{' '}
                                  · 累计 {focusedProject.versions.length} 版本 ·
                                  点击展开项目详情
                                </span>
                              </motion.div>
                            </AnimatePresence>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ) : (
                <div className="rounded-2xl bg-[#F5F5F7]/60 py-14 px-6 text-center hairline-border">
                  <p className="text-[14px] font-medium text-[#1D1D1F]">
                    {activeCycle.label} 暂未有完结项目陈列
                  </p>
                  <p className="mt-1 text-[13px] text-[#86868B]">
                    在任意项目页点击右上角「完结项目」，作品即会压制为年度黑胶收录至此
                  </p>
                </div>
              )}
            </div>

            {/* 底部：极具温度的年度完结寄语卡片 */}
            <section
              className="rounded-2xl bg-[#F5F5F7] px-7 py-6"
              style={{ border: '1px solid rgba(0, 0, 0, 0.05)' }}
            >
              <div className="text-[12px] font-medium text-[#86868B] mb-2">
                {activeCycle.ganzhi}岁末寄语
              </div>
              <h3 className="text-[16px] font-semibold tracking-[-0.015em] text-[#1D1D1F]">
                {warmMessage.headline}
              </h3>
              <p className="mt-2.5 text-[14px] leading-[1.75] text-[#1D1D1F]/80">
                {warmMessage.body}
              </p>
            </section>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
