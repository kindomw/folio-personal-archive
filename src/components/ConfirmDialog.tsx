import { useEffect } from 'react';
import { Trash2 } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { SPRING_TRANSITION } from '../types';
import { BorderGlow } from './BorderGlow';

export interface ConfirmState {
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => void;
}

interface ConfirmDialogProps {
  state: ConfirmState | null;
  onClose: () => void;
}

export function ConfirmDialog({ state, onClose }: ConfirmDialogProps) {
  useEffect(() => {
    if (!state) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [state, onClose]);

  return (
    <AnimatePresence>
      {state && (
        <motion.div
          key="confirm-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={onClose}
          className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/18 backdrop-blur-[3px]"
        >
          <motion.div
            key="confirm-card"
            onClick={(e) => e.stopPropagation()}
            initial={{ opacity: 0, scale: 0.96, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 6 }}
            transition={SPRING_TRANSITION}
            className="w-full max-w-[360px]"
          >
            <BorderGlow
              surface="modal"
              borderRadius={16}
              innerClassName="p-6 text-center"
            >
            <div className="w-10 h-10 rounded-full bg-[#FDECEC] text-[#D93025] mx-auto flex items-center justify-center">
              <Trash2 size={17} strokeWidth={1.75} />
            </div>
            <h3 className="mt-4 text-[15px] font-semibold text-[#1D1D1F]">{state.title}</h3>
            <p className="mt-1.5 text-[13px] leading-[1.6] text-[#86868B]">
              {state.description}
            </p>
            <div className="mt-6 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onClose}
                className="h-9 rounded-lg bg-black/[0.05] hover:bg-black/[0.08] text-[13px] font-medium text-[#1D1D1F] transition-colors cursor-pointer"
              >
                取消
              </button>
              <button
                type="button"
                autoFocus
                onClick={() => {
                  state.onConfirm();
                  onClose();
                }}
                className="h-9 rounded-lg bg-[#D93025] hover:bg-[#D93025]/90 text-[13px] font-medium text-white transition-colors cursor-pointer"
              >
                {state.confirmLabel}
              </button>
            </div>
            </BorderGlow>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
