import { useEffect, useMemo, useState } from 'react';
import { Award, Check, Copy, RotateCcw, Sparkles, Star, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  COMPLETION_QUOTES,
  CompletionCardData,
  CreativeProject,
  SPRING_TRANSITION,
} from '../types';
import { ProjectIconBadge } from './ProjectIcon';
import ScratchCard from './micro/ScratchCard';
import { getTodayISO } from '../utils/dateUtils';

interface ProjectCompleteModalProps {
  project: CreativeProject | null;
  isRevisit?: boolean;
  onClose: () => void;
  onRevealCard: (projectId: string) => void;
  onReopenProject: (projectId: string) => void;
  onGoToAnnualSummary: () => void;
  onNotify?: (msg: string) => void;
}

function getFallbackCard(project: CreativeProject): CompletionCardData {
  const dateStr = project.completedAt ?? getTodayISO();
  const year = dateStr.slice(0, 4) || String(new Date().getFullYear());
  return {
    serialCode: `FOLIO-${year}-01`,
    finish: 'silver',
    isMilestone: false,
    quote: COMPLETION_QUOTES[0],
    moduleCount: project.modules.length,
    versionCount: project.versions.length,
    completedAt: dateStr,
    revealed: Boolean(project.completed),
  };
}

export function ProjectCompleteModal({
  project,
  isRevisit = false,
  onClose,
  onRevealCard,
  onReopenProject,
  onGoToAnnualSummary,
  onNotify,
}: ProjectCompleteModalProps) {
  const [scratchAttempt, setScratchAttempt] = useState(0);
  const [forceScratchReplay, setForceScratchReplay] = useState(false);
  const [localRevealed, setLocalRevealed] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  const card = useMemo(() => {
    if (!project) return null;
    return project.completionCard ?? getFallbackCard(project);
  }, [project]);

  // Reset modal scratch state whenever a new project opens
  useEffect(() => {
    if (!project || !card) return;
    const startRevealed = Boolean(isRevisit && card.revealed);
    setForceScratchReplay(false);
    setLocalRevealed(startRevealed);
    setCopiedCode(false);
    setScratchAttempt((n) => n + 1);
  }, [project?.id, isRevisit]);

  useEffect(() => {
    if (!project) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [project, onClose]);

  const handleCopySerial = async (serialCode: string) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(serialCode);
      } else {
        const input = document.createElement('textarea');
        input.value = serialCode;
        input.style.position = 'fixed';
        input.style.opacity = '0';
        document.body.appendChild(input);
        input.select();
        document.execCommand('copy');
        document.body.removeChild(input);
      }
      setCopiedCode(true);
      onNotify?.(`已复制结项纪念编号 ${serialCode}`);
      window.setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      onNotify?.(`结项纪念编号：${serialCode}`);
    }
  };

  const handleScratchReveal = () => {
    if (!project) return;
    setLocalRevealed(true);
    setForceScratchReplay(false);
    onRevealCard(project.id);
  };

  const handleReplayScratch = () => {
    setForceScratchReplay(true);
    setLocalRevealed(false);
    setScratchAttempt((n) => n + 1);
  };

  const initiallyRevealed = Boolean(
    !forceScratchReplay && isRevisit && card?.revealed
  );

  const isGold = card?.finish === 'gold';
  const isHolo = card?.finish === 'holographic';

  return (
    <AnimatePresence>
      {project && card && (
        <motion.div
          key="complete-scratch-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.24 }}
          onClick={onClose}
          style={{
            backgroundColor: 'rgba(255, 255, 255, 0.72)',
            backdropFilter: 'blur(24px)',
            WebkitBackdropFilter: 'blur(24px)',
          }}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center p-5"
        >
          {/* 全屏右上角极简关闭按钮 */}
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭收官纪念卡"
            className="fixed top-6 right-6 z-10 w-9 h-9 rounded-full flex items-center justify-center text-[#86868B] hover:text-[#1D1D1F] bg-white/80 hover:bg-white transition-all cursor-pointer shadow-[0_2px_10px_rgba(0,0,0,0.06)]"
            style={{ border: '1px solid rgba(0, 0, 0, 0.08)' }}
          >
            <X size={17} strokeWidth={1.75} />
          </button>

          {/* 居中弹簧浮现容器 */}
          <motion.div
            key={`complete-scratch-stage-${project.id}`}
            onClick={(e) => e.stopPropagation()}
            initial={{ opacity: 0, scale: 0.92, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 8 }}
            transition={SPRING_TRANSITION}
            className="flex flex-col items-center max-w-full"
          >
            {/* 顶部克制状态提示 */}
            <div className="mb-4 h-7 flex items-center justify-center">
              <AnimatePresence mode="wait">
                {!localRevealed ? (
                  <motion.div
                    key="hint-scratch"
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.18 }}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3.5 py-1 text-[12px] font-medium text-[#86868B] shadow-[0_1px_4px_rgba(0,0,0,0.04)]"
                    style={{ border: '1px solid rgba(0, 0, 0, 0.06)' }}
                  >
                    <Sparkles size={12.5} strokeWidth={1.75} className="text-[#0071E3]" />
                    <span>项目已标记完结 · 滑动刮开金属涂层揭晓纪念卡</span>
                  </motion.div>
                ) : (
                  <motion.div
                    key="hint-revealed"
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.2 }}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#E8F8EE]/95 px-3.5 py-1 text-[12px] font-medium text-[#1E8E3E]"
                    style={{ border: '1px solid rgba(30, 142, 62, 0.14)' }}
                  >
                    <Check size={12.5} strokeWidth={2.2} />
                    <span>已永久珍藏至「★ 最终成片」与「年度总结」</span>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* 400 x 250 金属刮刮卡 */}
            <ScratchCard
              key={`${project.id}-${scratchAttempt}`}
              width={400}
              height={250}
              radius={20}
              finish={card.finish}
              brushSize={22}
              threshold={0.6}
              flakes={true}
              revealStyle="crumble"
              label="按住刮开 · 揭晓收官纪念卡"
              initiallyRevealed={initiallyRevealed}
              onReveal={handleScratchReveal}
            >
              {/* 内层温润纯白纪念卡片 */}
              <div
                className="w-full h-full bg-white flex flex-col justify-between p-5 text-left relative overflow-hidden"
                style={{
                  borderRadius: '20px',
                  border: isGold
                    ? '1px solid rgba(202, 162, 92, 0.34)'
                    : isHolo
                    ? '1px solid rgba(114, 154, 232, 0.3)'
                    : '1px solid rgba(0, 0, 0, 0.08)',
                }}
              >
                {/* 极克制的顶部柔和微光装饰（仅里程碑限定卡呈现） */}
                {card.isMilestone && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-[3px]"
                    style={{
                      background: isGold
                        ? 'linear-gradient(90deg, #EBD4A6 0%, #CCA460 50%, #F5E6C4 100%)'
                        : 'linear-gradient(90deg, #96C7FA 0%, #C6A4F7 50%, #8FD9D1 100%)',
                    }}
                  />
                )}

                {/* 顶部：项目自定义图标 + 项目名 + 限定徽章 */}
                <div className="flex items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <ProjectIconBadge
                      icon={project.icon}
                      customIcon={project.customIcon}
                      color={project.dotColor}
                      size="sm"
                    />
                    <span className="text-[13.5px] font-semibold text-[#1D1D1F] tracking-[-0.01em] truncate">
                      {project.name}
                    </span>
                  </div>

                  {card.isMilestone ? (
                    <span
                      title={card.milestoneReason}
                      className="shrink-0 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold tracking-[0.01em]"
                      style={
                        isGold
                          ? {
                              background:
                                'linear-gradient(135deg, #FBF4E3 0%, #F4E4BE 100%)',
                              color: '#8A6019',
                              border: '1px solid rgba(202, 162, 92, 0.36)',
                            }
                          : {
                              background:
                                'linear-gradient(135deg, #EDF4FF 0%, #F3EBFF 52%, #E8FAF6 100%)',
                              color: '#3B5998',
                              border: '1px solid rgba(110, 148, 224, 0.32)',
                            }
                      }
                    >
                      <Star size={10.5} strokeWidth={2} className="fill-current" />
                      <span>里程碑限定卡</span>
                    </span>
                  ) : (
                    <span className="shrink-0 text-[11px] text-[#AEAEB2] tabular-nums">
                      {card.completedAt}
                    </span>
                  )}
                </div>

                {/* 中部：醒目祝贺语 + 分项与版本打磨统计 */}
                <div className="my-auto py-1">
                  <h2 className="text-[19px] font-semibold tracking-[-0.025em] text-[#1D1D1F] leading-snug">
                    圆满收官，又一座里程碑
                  </h2>
                  <p className="mt-1.5 text-[12.5px] text-[#86868B] tabular-nums">
                    共推进{' '}
                    <span className="font-semibold text-[#1D1D1F]">
                      {card.moduleCount}
                    </span>{' '}
                    个分项 · 历经{' '}
                    <span className="font-semibold text-[#1D1D1F]">
                      {card.versionCount}
                    </span>{' '}
                    次版本打磨
                  </p>
                </div>

                {/* 底部：可点击复制的结项纪念编号 + 随机走心短句 */}
                <div
                  className="pt-3 flex flex-col gap-2"
                  style={{ borderTop: '1px solid rgba(0, 0, 0, 0.06)' }}
                >
                  <p className="text-[12px] leading-[1.5] text-[#515154] line-clamp-2">
                    「{card.quote}」
                  </p>
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => void handleCopySerial(card.serialCode)}
                      title="点击复制结项纪念编号"
                      className="inline-flex items-center gap-1.5 rounded-md bg-[#F5F5F7] hover:bg-[#EBEBEF] px-2 py-0.5 text-[11px] font-mono font-medium text-[#1D1D1F] tracking-[0.04em] transition-colors cursor-pointer tabular-nums"
                    >
                      <span>{card.serialCode}</span>
                      {copiedCode ? (
                        <Check size={11} strokeWidth={2.2} className="text-[#1E8E3E]" />
                      ) : (
                        <Copy size={10.5} strokeWidth={1.75} className="text-[#86868B]" />
                      )}
                    </button>
                    <span className="text-[10.5px] text-[#AEAEB2] tracking-[0.02em]">
                      {card.milestoneReason || '个人归档室 · Folio'}
                    </span>
                  </div>
                </div>
              </div>
            </ScratchCard>

            {/* 底部操作区：揭晓后优雅呈现主操作，未揭晓时保持极简 */}
            <motion.div
              animate={{
                opacity: localRevealed ? 1 : 0.72,
                y: localRevealed ? 0 : 4,
              }}
              transition={{ duration: 0.25 }}
              className="mt-6 flex flex-col items-center gap-3"
            >
              <div className="flex items-center justify-center gap-2.5 flex-wrap">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-full text-[13px] font-medium text-[#1D1D1F] bg-white/85 hover:bg-white transition-colors cursor-pointer shadow-[0_1px_4px_rgba(0,0,0,0.05)]"
                  style={{ border: '1px solid rgba(0, 0, 0, 0.08)' }}
                >
                  留在当前项目
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onGoToAnnualSummary();
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#0071E3] hover:bg-[#0077ED] text-white text-[13px] font-medium transition-colors cursor-pointer shadow-[0_4px_14px_rgba(0,113,227,0.22)]"
                >
                  <Award size={14.5} strokeWidth={1.75} />
                  <span>查看年度总结</span>
                </button>
                {localRevealed && (
                  <button
                    type="button"
                    onClick={handleReplayScratch}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-full text-[12.5px] font-medium text-[#86868B] hover:text-[#1D1D1F] hover:bg-black/[0.04] transition-colors cursor-pointer"
                  >
                    <Sparkles size={13} strokeWidth={1.75} />
                    <span>再刮一次</span>
                  </button>
                )}
              </div>

              {/* 克制的取消完结入口 */}
              <button
                type="button"
                onClick={() => {
                  onReopenProject(project.id);
                  onClose();
                }}
                className="inline-flex items-center gap-1 text-[12px] text-[#86868B] hover:text-[#1D1D1F] transition-colors cursor-pointer mt-1"
              >
                <RotateCcw size={12} strokeWidth={1.75} />
                <span>取消完结，恢复为进行中</span>
              </button>
            </motion.div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
