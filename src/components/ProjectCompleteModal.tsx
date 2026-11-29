import { useEffect } from 'react';
import { Award, CheckCircle2, RotateCcw, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { CreativeProject, SPRING_TRANSITION } from '../types';
import { BorderGlow } from './BorderGlow';
import { ProjectIconBadge } from './ProjectIcon';
import { getTodayISO } from '../utils/dateUtils';

interface ProjectCompleteModalProps {
  project: CreativeProject | null;
  onClose: () => void;
  onReopenProject: (projectId: string) => void;
  onGoToAnnualSummary: () => void;
}

function calcDurationDays(startDate: string, endDate?: string): number {
  const start = new Date(startDate).getTime();
  const end = new Date(endDate ?? getTodayISO()).getTime();
  if (Number.isNaN(start) || Number.isNaN(end)) return 1;
  return Math.max(1, Math.round((end - start) / (1000 * 60 * 60 * 24)) + 1);
}

export function ProjectCompleteModal({
  project,
  onClose,
  onReopenProject,
  onGoToAnnualSummary,
}: ProjectCompleteModalProps) {
  useEffect(() => {
    if (!project) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [project, onClose]);

  const durationDays = project
    ? calcDurationDays(project.createdAt, project.completedAt)
    : 0;

  return (
    <AnimatePresence>
      {project && (
        <motion.div
          key="complete-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/18 backdrop-blur-[4px]"
        >
          <motion.div
            key="complete-card"
            onClick={(e) => e.stopPropagation()}
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={SPRING_TRANSITION}
            className="w-full max-w-[440px]"
          >
            <BorderGlow
              surface="modal"
              borderRadius={16}
              animated
              innerClassName="p-7 text-center relative"
            >
            <button
              type="button"
              onClick={onClose}
              aria-label="关闭"
              className="absolute top-4 right-4 w-7 h-7 rounded-lg flex items-center justify-center text-[#86868B] hover:text-[#1D1D1F] hover:bg-black/[0.05] transition-colors cursor-pointer"
            >
              <X size={16} strokeWidth={1.75} />
            </button>

            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#E8F8EE] text-[#1E8E3E] px-3 py-1 text-[12px] font-medium mb-5">
              <CheckCircle2 size={13.5} strokeWidth={1.75} />
              <span>项目已圆满完结</span>
            </div>

            <div className="flex items-center justify-center gap-2.5">
              <ProjectIconBadge
                icon={project.icon}
                customIcon={project.customIcon}
                color={project.dotColor}
                size="md"
              />
              <h2 className="text-[20px] font-semibold tracking-[-0.02em] text-[#1D1D1F]">
                {project.name}
              </h2>
            </div>

            <p className="mt-3 text-[14px] leading-[1.65] text-[#86868B] max-w-[320px] mx-auto">
              项目圆满收官！每一次 V1 到 Final 的打磨，都算数。
            </p>

            <div className="mt-6 grid grid-cols-2 gap-3">
              <BorderGlow
                borderRadius={12}
                backgroundColor="#F5F5F7"
                glowRadius={14}
                innerClassName="py-3.5 px-4"
              >
                <div className="text-[12px] text-[#86868B]">项目历时</div>
                <div className="mt-1 text-[22px] font-semibold tracking-[-0.02em] text-[#1D1D1F] tabular-nums">
                  {durationDays}
                  <span className="text-[13px] font-normal text-[#86868B] ml-1">
                    天
                  </span>
                </div>
              </BorderGlow>
              <BorderGlow
                borderRadius={12}
                backgroundColor="#F5F5F7"
                glowRadius={14}
                innerClassName="py-3.5 px-4"
              >
                <div className="text-[12px] text-[#86868B]">累计迭代版本</div>
                <div className="mt-1 text-[22px] font-semibold tracking-[-0.02em] text-[#1D1D1F] tabular-nums">
                  {project.versions.length}
                  <span className="text-[13px] font-normal text-[#86868B] ml-1">
                    版
                  </span>
                </div>
              </BorderGlow>
            </div>

            <div className="mt-6 flex items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg text-[13px] font-medium text-[#86868B] hover:text-[#1D1D1F] hover:bg-black/[0.04] transition-colors cursor-pointer"
              >
                留在当前项目
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onGoToAnnualSummary();
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0071E3] hover:bg-[#0077ED] text-white text-[13px] font-medium transition-colors cursor-pointer"
              >
                <Award size={15} strokeWidth={1.75} />
                <span>查看年度总结</span>
              </button>
            </div>

            {/* 克制的取消完结入口 */}
            <div className="mt-4 pt-3" style={{ borderTop: '1px solid rgba(0, 0, 0, 0.06)' }}>
              <button
                type="button"
                onClick={() => {
                  onReopenProject(project.id);
                  onClose();
                }}
                className="inline-flex items-center gap-1 text-[12px] text-[#86868B] hover:text-[#1D1D1F] transition-colors cursor-pointer"
              >
                <RotateCcw size={12} strokeWidth={1.75} />
                <span>取消完结，恢复为进行中</span>
              </button>
            </div>
            </BorderGlow>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
