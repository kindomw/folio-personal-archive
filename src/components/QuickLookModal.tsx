import { useEffect } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { ReferenceImage, SPRING_TRANSITION } from '../types';

interface QuickLookModalProps {
  images: ReferenceImage[];
  currentIndex: number | null;
  onChangeIndex: (index: number) => void;
  onClose: () => void;
}

export function QuickLookModal({
  images,
  currentIndex,
  onChangeIndex,
  onClose,
}: QuickLookModalProps) {
  const isOpen = currentIndex !== null && images[currentIndex] !== undefined;
  const activeImage = isOpen ? images[currentIndex] : null;

  useEffect(() => {
    if (!isOpen || currentIndex === null) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === ' ') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        onChangeIndex((currentIndex - 1 + images.length) % images.length);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        onChangeIndex((currentIndex + 1) % images.length);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, currentIndex, images.length, onChangeIndex, onClose]);

  return (
    <AnimatePresence>
      {isOpen && activeImage && currentIndex !== null && (
        <motion.div
          key="quicklook-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/22 backdrop-blur-[4px]"
        >
          <motion.div
            key="quicklook-window"
            initial={{ opacity: 0, scale: 0.96, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 6 }}
            transition={SPRING_TRANSITION}
            onClick={(e) => e.stopPropagation()}
            className="glass-modal rounded-2xl w-full max-w-[920px] overflow-hidden"
          >
            {/* 顶部 macOS QuickLook 风格标题栏 */}
            <div
              className="px-5 py-3.5 flex items-center justify-between"
              style={{ borderBottom: '1px solid rgba(0, 0, 0, 0.06)' }}
            >
              <div className="min-w-0">
                <div className="text-[14px] font-medium text-[#1D1D1F] truncate">
                  {activeImage.title}
                </div>
                <div className="text-[12px] text-[#86868B] tabular-nums">
                  {activeImage.subtitle} · {activeImage.ratio}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {images.length > 1 && (
                  <span className="text-[12px] text-[#86868B] tabular-nums mr-1">
                    {currentIndex + 1} / {images.length}
                  </span>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="关闭预览"
                  className="w-7 h-7 rounded-lg flex items-center justify-center text-[#86868B] hover:text-[#1D1D1F] hover:bg-black/[0.06] transition-colors cursor-pointer"
                >
                  <X size={16} strokeWidth={1.75} />
                </button>
              </div>
            </div>

            {/* 图片主体展示区 */}
            <div className="relative bg-[#F5F5F7]/70 p-5 flex items-center justify-center">
              <div className="w-full aspect-[3/2] max-h-[68vh] rounded-xl overflow-hidden hairline-border bg-white flex items-center justify-center">
                <motion.img
                  key={activeImage.id}
                  src={activeImage.src}
                  alt={activeImage.title}
                  initial={{ opacity: 0.6, scale: 0.99 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.2 }}
                  className="w-full h-full object-contain"
                />
              </div>

              {/* 左右切换按钮 */}
              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="上一张"
                    onClick={() =>
                      onChangeIndex((currentIndex - 1 + images.length) % images.length)
                    }
                    className="absolute left-8 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full glass-modal flex items-center justify-center text-[#1D1D1F] hover:bg-white transition-colors cursor-pointer"
                  >
                    <ChevronLeft size={18} strokeWidth={1.75} />
                  </button>
                  <button
                    type="button"
                    aria-label="下一张"
                    onClick={() => onChangeIndex((currentIndex + 1) % images.length)}
                    className="absolute right-8 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full glass-modal flex items-center justify-center text-[#1D1D1F] hover:bg-white transition-colors cursor-pointer"
                  >
                    <ChevronRight size={18} strokeWidth={1.75} />
                  </button>
                </>
              )}
            </div>

            {/* 底部极简键盘提示 */}
            <div
              className="px-5 py-2.5 flex items-center justify-between text-[12px] text-[#86868B]"
              style={{ borderTop: '1px solid rgba(0, 0, 0, 0.06)' }}
            >
              <span>左右方向键切换参考图</span>
              <span>按空格键或退出键关闭</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
