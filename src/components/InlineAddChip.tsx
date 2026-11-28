import { useEffect, useRef, useState } from 'react';
import { Check, Plus, X } from 'lucide-react';
import { AnimatePresence, motion, useAnimationControls } from 'framer-motion';
import { SPRING_TRANSITION } from '../types';

interface InlineAddChipProps {
  label: string;
  placeholder: string;
  onConfirm: (value: string) => void;
  existing?: string[];
  size?: 'sm' | 'md';
  shape?: 'full' | 'lg';
  mono?: boolean;
  inputWidth?: number;
}

/**
 * 「+ 自定义」胶囊：点击后以弹簧动效原地舒展为输入胶囊。
 * 回车确认 / Esc 取消 / 重名时轻微摇晃提示。
 */
export function InlineAddChip({
  label,
  placeholder,
  onConfirm,
  existing = [],
  size = 'sm',
  shape = 'full',
  mono = false,
  inputWidth = 96,
}: InlineAddChipProps) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const shake = useAnimationControls();

  useEffect(() => {
    if (!editing) return;
    const id = window.requestAnimationFrame(() => inputRef.current?.focus());
    return () => window.cancelAnimationFrame(id);
  }, [editing]);

  const close = () => {
    setEditing(false);
    setValue('');
  };

  const commit = () => {
    const v = value.trim();
    if (!v) {
      close();
      return;
    }
    if (existing.some((e) => e.toLowerCase() === v.toLowerCase())) {
      shake.start({ x: [0, -6, 6, -4, 4, 0], transition: { duration: 0.36 } });
      return;
    }
    onConfirm(v);
    close();
  };

  const heightClass = size === 'md' ? 'h-[30px]' : 'h-[26px]';
  const radiusClass = shape === 'full' ? 'rounded-full' : 'rounded-lg';
  const textClass = size === 'md' ? 'text-[13px]' : 'text-[12px]';
  const hasValue = value.trim().length > 0;

  return (
    <motion.div animate={shake} className="shrink-0 inline-flex">
      <motion.div
        layout
        transition={SPRING_TRANSITION}
        className={`relative inline-flex items-center overflow-hidden border ${heightClass} ${radiusClass} transition-[background-color,border-color,box-shadow] duration-200 ${
          editing
            ? 'bg-white border-transparent'
            : 'bg-transparent border-dashed border-black/[0.14] hover:border-black/[0.24] hover:bg-black/[0.025]'
        }`}
        style={{
          boxShadow: editing
            ? '0 0 0 1px rgba(0, 113, 227, 0.38), 0 0 0 4px rgba(0, 113, 227, 0.1), 0 1px 2px rgba(0, 0, 0, 0.04)'
            : '0 0 0 0 rgba(0, 0, 0, 0)',
        }}
      >
        <AnimatePresence mode="popLayout" initial={false}>
          {editing ? (
            <motion.div
              key="editing"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.12 }}
              className="h-full flex items-center gap-1 pl-2.5 pr-1"
            >
              <motion.input
                ref={inputRef}
                initial={{ width: 24 }}
                animate={{ width: inputWidth }}
                transition={SPRING_TRANSITION}
                value={value}
                onChange={(e) => setValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    commit();
                  } else if (e.key === 'Escape') {
                    e.preventDefault();
                    e.stopPropagation();
                    close();
                  }
                }}
                onBlur={() => {
                  if (value.trim()) commit();
                  else close();
                }}
                placeholder={placeholder}
                className={`bg-transparent ${textClass} text-[#1D1D1F] placeholder:text-[#AEAEB2] focus:outline-none ${
                  mono ? 'font-mono tabular-nums' : ''
                }`}
              />
              <button
                type="button"
                aria-label="确认添加"
                onMouseDown={(e) => e.preventDefault()}
                onClick={commit}
                className={`w-[18px] h-[18px] rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                  hasValue ? 'bg-[#0071E3] text-white' : 'bg-black/[0.06] text-[#AEAEB2]'
                }`}
              >
                <Check size={11} strokeWidth={2.4} />
              </button>
              <button
                type="button"
                aria-label="取消"
                onMouseDown={(e) => e.preventDefault()}
                onClick={close}
                className="w-[18px] h-[18px] rounded-full flex items-center justify-center text-[#AEAEB2] hover:text-[#1D1D1F] hover:bg-black/[0.05] transition-colors cursor-pointer"
              >
                <X size={11} strokeWidth={2.2} />
              </button>
            </motion.div>
          ) : (
            <motion.button
              key="idle"
              type="button"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.12 }}
              onClick={() => setEditing(true)}
              className={`h-full px-2.5 inline-flex items-center gap-1 whitespace-nowrap ${textClass} font-medium text-[#86868B] hover:text-[#1D1D1F] transition-colors cursor-pointer`}
            >
              <Plus size={13} strokeWidth={1.75} />
              <span>{label}</span>
            </motion.button>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  );
}
