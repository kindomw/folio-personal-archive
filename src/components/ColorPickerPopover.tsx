import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ImagePlus, SlidersHorizontal } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CustomProjectIcon,
  PROJECT_COLORS,
  PROJECT_ICONS,
  ProjectIconId,
  SPRING_TRANSITION,
} from '../types';
import { BorderGlow } from './BorderGlow';
import { ProjectIconGlyph } from './ProjectIcon';
import { CustomColorPicker } from './CustomColorPicker';
import { saveFileToBlobStore } from '../utils/storage';

export interface ColorPickerAnchor {
  projectId: string;
  currentColor: string;
  currentIcon: ProjectIconId;
  currentCustomIcon?: CustomProjectIcon;
  rect: { top: number; left: number; bottom: number };
}

interface ColorPickerPopoverProps {
  anchor: ColorPickerAnchor | null;
  onSelectColor: (projectId: string, colorHex: string) => void;
  onSelectIcon: (
    projectId: string,
    icon: ProjectIconId,
    customIcon?: CustomProjectIcon
  ) => void;
  onClose: () => void;
}

export function ColorPickerPopover({
  anchor,
  onSelectColor,
  onSelectIcon,
  onClose,
}: ColorPickerPopoverProps) {
  const popoverRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [showCustomPicker, setShowCustomPicker] = useState(false);
  const [customTextDraft, setCustomTextDraft] = useState('');

  useEffect(() => {
    setShowCustomPicker(false);
    setCustomTextDraft(
      anchor?.currentCustomIcon?.type === 'text'
        ? anchor.currentCustomIcon.value
        : ''
    );
  }, [anchor?.projectId, anchor?.currentCustomIcon]);

  useEffect(() => {
    if (!anchor) return;

    const handlePointerDown = (e: MouseEvent) => {
      if (
        popoverRef.current &&
        !popoverRef.current.contains(e.target as Node)
      ) {
        onClose();
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };

    window.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [anchor, onClose]);

  if (typeof document === 'undefined') return null;

  const isPresetColor = anchor
    ? PROJECT_COLORS.some(
        (c) => c.hex.toLowerCase() === anchor.currentColor.toLowerCase()
      )
    : true;

  const estimatedHeight = showCustomPicker ? 510 : 340;

  return createPortal(
    <AnimatePresence>
      {anchor && (
        <motion.div
          ref={popoverRef}
          key="color-picker-popover"
          initial={{ opacity: 0, scale: 0.94, y: -4 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.94, y: -4 }}
          transition={SPRING_TRANSITION}
          style={{
            position: 'fixed',
            top: Math.max(
              16,
              Math.min(anchor.rect.bottom + 8, window.innerHeight - estimatedHeight)
            ),
            left: Math.min(anchor.rect.left - 8, window.innerWidth - 280),
            zIndex: 60,
          }}
          className="w-[264px]"
          onClick={(e) => e.stopPropagation()}
        >
          <BorderGlow
            surface="modal"
            borderRadius={16}
            innerClassName="p-3.5 space-y-3.5"
          >
          {/* 12 种低饱和度 macOS 精选色 + 内置自定义调色板 */}
          <div>
            <div className="px-0.5 pb-2 flex items-center justify-between">
              <span className="text-[11px] font-medium text-[#86868B]">
                标识颜色
              </span>
              <button
                type="button"
                onClick={() => setShowCustomPicker((v) => !v)}
                className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                  showCustomPicker
                    ? 'bg-[#EBF4FF] text-[#0071E3]'
                    : 'text-[#86868B] hover:text-[#1D1D1F] hover:bg-black/[0.04]'
                }`}
              >
                <SlidersHorizontal size={11} strokeWidth={1.75} />
                <span>{showCustomPicker ? '收起调色' : '自定义'}</span>
              </button>
            </div>

            <div className="grid grid-cols-7 gap-2 items-center">
              {PROJECT_COLORS.map((c) => {
                const isSelected =
                  c.hex.toLowerCase() === anchor.currentColor.toLowerCase();
                return (
                  <button
                    key={c.id}
                    type="button"
                    title={c.name}
                    aria-label={c.name}
                    onClick={() => onSelectColor(anchor.projectId, c.hex)}
                    className="w-6 h-6 rounded-full flex items-center justify-center transition-transform hover:scale-110 cursor-pointer"
                    style={{
                      backgroundColor: c.hex,
                      boxShadow: isSelected
                        ? `0 0 0 2px #FFFFFF, 0 0 0 3.5px ${c.hex}`
                        : 'inset 0 0 0 1px rgba(0, 0, 0, 0.08)',
                    }}
                  >
                    {isSelected && (
                      <Check size={11} strokeWidth={2.5} className="text-white" />
                    )}
                  </button>
                );
              })}

              <button
                type="button"
                title="展开自定义调色盘"
                aria-label="展开自定义调色盘"
                onClick={() => setShowCustomPicker((v) => !v)}
                className="relative w-6 h-6 rounded-full cursor-pointer flex items-center justify-center transition-transform hover:scale-110"
                style={{
                  background:
                    'conic-gradient(#C86D65, #C88A4B, #6B9078, #5B7B9A, #8C7AA9, #C86D65)',
                  boxShadow:
                    !isPresetColor || showCustomPicker
                      ? `0 0 0 2px #FFFFFF, 0 0 0 3.5px ${anchor.currentColor}`
                      : 'inset 0 0 0 1px rgba(0, 0, 0, 0.08)',
                }}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full border border-white/90"
                  style={{
                    backgroundColor: !isPresetColor
                      ? anchor.currentColor
                      : '#FFFFFF',
                  }}
                />
              </button>
            </div>

            <AnimatePresence initial={false}>
              {showCustomPicker && (
                <motion.div
                  initial={{ opacity: 0, height: 0, marginTop: 0 }}
                  animate={{ opacity: 1, height: 'auto', marginTop: 12 }}
                  exit={{ opacity: 0, height: 0, marginTop: 0 }}
                  transition={SPRING_TRANSITION}
                  className="overflow-hidden"
                >
                  <div className="p-2.5 rounded-xl bg-[#F5F5F7]/85 hairline-border">
                    <CustomColorPicker
                      value={anchor.currentColor}
                      onChange={(hex) => onSelectColor(anchor.projectId, hex)}
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* 12 款纤细项目图案 + 自定义字/表情与图片上传 */}
          <div
            className="pt-3"
            style={{ borderTop: '1px solid rgba(0, 0, 0, 0.06)' }}
          >
            <div className="px-0.5 pb-2 text-[11px] font-medium text-[#86868B]">
              项目图案
            </div>
            <div className="grid grid-cols-6 gap-1.5">
              {PROJECT_ICONS.map((opt) => {
                const selected =
                  !anchor.currentCustomIcon && opt.id === anchor.currentIcon;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    title={opt.label}
                    aria-label={opt.label}
                    onClick={() =>
                      onSelectIcon(anchor.projectId, opt.id, undefined)
                    }
                    className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                      selected
                        ? 'text-white'
                        : 'bg-black/[0.035] text-[#86868B] hover:text-[#1D1D1F] hover:bg-black/[0.07]'
                    }`}
                    style={
                      selected
                        ? { backgroundColor: anchor.currentColor }
                        : undefined
                    }
                  >
                    <ProjectIconGlyph icon={opt.id} size={15} />
                  </button>
                );
              })}
            </div>

            {/* 自定义字符/表情或上传图片 */}
            <div className="mt-2.5 flex items-center gap-1.5">
              <input
                type="text"
                maxLength={4}
                value={customTextDraft}
                onChange={(e) => {
                  const val = e.target.value;
                  setCustomTextDraft(val);
                  if (val.trim()) {
                    onSelectIcon(anchor.projectId, anchor.currentIcon, {
                      type: 'text',
                      value: val.trim(),
                    });
                  } else {
                    onSelectIcon(anchor.projectId, anchor.currentIcon, undefined);
                  }
                }}
                placeholder="自定义字/表情..."
                className="flex-1 min-w-0 h-7 rounded-lg bg-white px-2 text-[11.5px] text-[#1D1D1F] placeholder:text-[#AEAEB2] hairline-border focus:outline-none focus:border-[#0071E3]"
              />
              <button
                type="button"
                title="上传自定义图标图片"
                onClick={() => fileInputRef.current?.click()}
                className="h-7 px-2 rounded-lg bg-white hover:bg-black/[0.04] hairline-border text-[11.5px] font-medium text-[#1D1D1F] inline-flex items-center gap-1 transition-colors cursor-pointer shrink-0"
              >
                <ImagePlus size={12.5} strokeWidth={1.75} />
                <span>图</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file && file.type.startsWith('image/')) {
                    void saveFileToBlobStore(file)
                      .then(({ objectUrl }) => {
                        onSelectIcon(anchor.projectId, anchor.currentIcon, {
                          type: 'image',
                          src: objectUrl,
                        });
                      })
                      .catch(() => {});
                  }
                  e.target.value = '';
                }}
                className="hidden"
              />
            </div>
          </div>
          </BorderGlow>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
