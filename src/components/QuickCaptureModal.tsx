import { useEffect, useRef, useState } from 'react';
import { CornerDownLeft, Search } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { CreativeProject, SPRING_TRANSITION } from '../types';
import { BorderGlow } from './BorderGlow';
import { ProjectIconGlyph } from './ProjectIcon';

interface QuickCaptureModalProps {
  isOpen: boolean;
  projects: CreativeProject[];
  defaultProjectId: string;
  onClose: () => void;
  onSubmit: (title: string, projectId: string) => void;
}

export function QuickCaptureModal({
  isOpen,
  projects,
  defaultProjectId,
  onClose,
  onSubmit,
}: QuickCaptureModalProps) {
  const [text, setText] = useState('');
  const [selectedProjectId, setSelectedProjectId] = useState(defaultProjectId);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setText('');
      setSelectedProjectId(defaultProjectId);
      const timer = window.setTimeout(() => {
        inputRef.current?.focus();
      }, 30);
      return () => window.clearTimeout(timer);
    }
  }, [isOpen, defaultProjectId]);

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;
    onSubmit(trimmed, selectedProjectId);
    setText('');
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="cmdk-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-start justify-center pt-[18vh] px-4 bg-black/18 backdrop-blur-[3px]"
        >
          <motion.form
            key="cmdk-box"
            onSubmit={handleFormSubmit}
            onClick={(e) => e.stopPropagation()}
            initial={{ opacity: 0, scale: 0.98, y: -6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: -6 }}
            transition={SPRING_TRANSITION}
            className="w-full max-w-[560px]"
          >
            <BorderGlow
              surface="modal"
              borderRadius={16}
              innerClassName="overflow-hidden"
            >
            {/* 主输入区（macOS 聚焦搜索质感） */}
            <div className="px-5 py-4 flex items-center gap-3">
              <Search
                size={18}
                strokeWidth={1.75}
                className="text-[#86868B] shrink-0"
              />
              <input
                ref={inputRef}
                type="text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="速记一条灵感或待办，回车加入待办池…"
                className="w-full bg-transparent text-[15px] text-[#1D1D1F] placeholder:text-[#AEAEB2] focus:outline-none"
              />
            </div>

            {/* 底部归属项目快速选择与回车提示 */}
            <div
              className="px-5 py-3 flex flex-wrap items-center justify-between gap-2 bg-black/[0.02]"
              style={{ borderTop: '1px solid rgba(0, 0, 0, 0.06)' }}
            >
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[12px] text-[#86868B] mr-1">归属项目</span>
                {projects.map((p) => {
                  const active = p.id === selectedProjectId;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setSelectedProjectId(p.id)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[12px] font-medium transition-colors cursor-pointer ${
                        active
                          ? 'bg-black/[0.08] text-[#1D1D1F]'
                          : 'text-[#86868B] hover:bg-black/[0.04] hover:text-[#1D1D1F]'
                      }`}
                    >
                      <ProjectIconGlyph
                        icon={p.icon}
                        customIcon={p.customIcon}
                        color={p.dotColor}
                        size={12}
                      />
                      <span>{p.name}</span>
                    </button>
                  );
                })}
              </div>

              <div className="inline-flex items-center gap-1 text-[12px] text-[#86868B]">
                <span>回车加入待办池</span>
                <CornerDownLeft size={13} strokeWidth={1.75} className="text-[#AEAEB2]" />
              </div>
            </div>
            </BorderGlow>
          </motion.form>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
