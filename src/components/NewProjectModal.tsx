import { useEffect, useRef, useState } from 'react';
import {
  Check,
  ImagePlus,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CustomProjectIcon,
  PROJECT_COLORS,
  PROJECT_ICONS,
  PROJECT_TEMPLATES,
  ProjectIconId,
  ProjectTemplateId,
  SPRING_TRANSITION,
} from '../types';
import { ProjectIconBadge, ProjectIconGlyph } from './ProjectIcon';
import { BorderGlow } from './BorderGlow';
import { CustomColorPicker } from './CustomColorPicker';
import { saveFileToBlobStore } from '../utils/storage';

interface NewProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (payload: {
    name: string;
    description: string;
    dotColor: string;
    icon: ProjectIconId;
    customIcon?: CustomProjectIcon;
    templateId: ProjectTemplateId;
  }) => void;
}

export function NewProjectModal({
  isOpen,
  onClose,
  onCreate,
}: NewProjectModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [dotColor, setDotColor] = useState(PROJECT_COLORS[0].hex);
  const [icon, setIcon] = useState<ProjectIconId>('clapperboard');
  const [customIcon, setCustomIcon] = useState<CustomProjectIcon | undefined>(
    undefined
  );
  const [customTextDraft, setCustomTextDraft] = useState('');
  const [showCustomIconPanel, setShowCustomIconPanel] = useState(false);
  const [templateId, setTemplateId] = useState<ProjectTemplateId>('tvc');
  const [showCustomPicker, setShowCustomPicker] = useState(false);

  const iconFileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setName('');
      setDescription('');
      setDotColor(PROJECT_COLORS[0].hex);
      setIcon('clapperboard');
      setCustomIcon(undefined);
      setCustomTextDraft('');
      setShowCustomIconPanel(false);
      setTemplateId('tvc');
      setShowCustomPicker(false);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  const isPresetColor = PROJECT_COLORS.some(
    (c) => c.hex.toLowerCase() === dotColor.toLowerCase()
  );

  const handleUploadCustomIcon = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const file = files[0];
    if (!file.type.startsWith('image/')) return;
    try {
      const { objectUrl } = await saveFileToBlobStore(file);
      setCustomIcon({ type: 'image', src: objectUrl });
      setCustomTextDraft('');
    } catch {
      // 超限忽略
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    onCreate({
      name: trimmed,
      description:
        description.trim() ||
        '用于统一归档该项目各阶段方案、分镜脚本与客户审片反馈。',
      dotColor,
      icon,
      customIcon,
      templateId,
    });
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="newproj-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/18 backdrop-blur-[3px]"
        >
          <motion.form
            key="newproj-modal"
            onSubmit={handleSubmit}
            onClick={(e) => e.stopPropagation()}
            initial={{ opacity: 0, scale: 0.98, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: 6 }}
            transition={SPRING_TRANSITION}
            className="w-full max-w-[540px]"
          >
            <BorderGlow
              surface="modal"
              borderRadius={16}
              innerClassName="max-h-[90vh] flex flex-col overflow-hidden"
            >
            {/* 头部（实时预览选中的图标与颜色） */}
            <div
              className="px-5 py-4 flex items-center justify-between shrink-0"
              style={{ borderBottom: '1px solid rgba(0, 0, 0, 0.06)' }}
            >
              <div className="flex items-center gap-2.5">
                <ProjectIconBadge
                  icon={icon}
                  customIcon={customIcon}
                  color={dotColor}
                  size="sm"
                />
                <span className="text-[14px] font-semibold text-[#1D1D1F]">
                  新建项目
                </span>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="关闭"
                className="w-7 h-7 rounded-lg flex items-center justify-center text-[#86868B] hover:text-[#1D1D1F] hover:bg-black/[0.05] transition-colors cursor-pointer"
              >
                <X size={16} strokeWidth={1.75} />
              </button>
            </div>

            <div className="p-5 space-y-5 overflow-y-auto">
              {/* 项目名称 */}
              <div>
                <label className="block text-[12px] font-medium text-[#86868B] mb-1.5">
                  项目名称
                </label>
                <input
                  type="text"
                  autoFocus
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="例如：vivo 年度 TVC 项目"
                  className="w-full rounded-lg bg-white/95 px-3.5 py-2 text-[14px] text-[#1D1D1F] placeholder:text-[#AEAEB2] hairline-border focus:outline-none focus:border-[#0071E3]"
                />
              </div>

              {/* 12 种低饱和度 macOS 精选色 + 内嵌优雅调色面板 */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-[12px] font-medium text-[#86868B]">
                    标识颜色
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowCustomPicker((v) => !v)}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11.5px] font-medium transition-colors cursor-pointer ${
                      showCustomPicker
                        ? 'bg-[#EBF4FF] text-[#0071E3]'
                        : 'text-[#86868B] hover:text-[#1D1D1F] hover:bg-black/[0.04]'
                    }`}
                  >
                    <SlidersHorizontal size={11.5} strokeWidth={1.75} />
                    <span>{showCustomPicker ? '收起调色盘' : '自定义调色'}</span>
                  </button>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  {PROJECT_COLORS.map((c) => {
                    const selected =
                      c.hex.toLowerCase() === dotColor.toLowerCase();
                    return (
                      <button
                        key={c.id}
                        type="button"
                        title={c.name}
                        aria-label={c.name}
                        onClick={() => setDotColor(c.hex)}
                        className="w-7 h-7 rounded-full flex items-center justify-center transition-transform hover:scale-108 cursor-pointer"
                        style={{
                          backgroundColor: c.hex,
                          boxShadow: selected
                            ? `0 0 0 2px #FFFFFF, 0 0 0 3.5px ${c.hex}`
                            : 'inset 0 0 0 1px rgba(0, 0, 0, 0.08)',
                        }}
                      >
                        {selected && (
                          <Check size={12} strokeWidth={2.5} className="text-white" />
                        )}
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    title="展开自定义调色盘"
                    aria-label="展开自定义调色盘"
                    onClick={() => setShowCustomPicker((v) => !v)}
                    className="relative w-7 h-7 rounded-full flex items-center justify-center cursor-pointer transition-transform hover:scale-108"
                    style={{
                      background:
                        'conic-gradient(#C86D65, #C88A4B, #6B9078, #5B7B9A, #8C7AA9, #C86D65)',
                      boxShadow:
                        !isPresetColor || showCustomPicker
                          ? `0 0 0 2px #FFFFFF, 0 0 0 3.5px ${dotColor}`
                          : 'inset 0 0 0 1px rgba(0, 0, 0, 0.08)',
                    }}
                  >
                    <span
                      className="w-3 h-3 rounded-full border-[1.5px] border-white"
                      style={{
                        backgroundColor: !isPresetColor ? dotColor : '#FFFFFF',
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
                      <div className="p-3 rounded-xl bg-[#F5F5F7]/85 hairline-border">
                        <CustomColorPicker
                          value={dotColor}
                          onChange={setDotColor}
                        />
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* 12 款纤细 Lucide 项目图案 + 自定义图案（字符/表情 或 上传图标） */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-[12px] font-medium text-[#86868B]">
                    项目图案
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowCustomIconPanel((v) => !v)}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11.5px] font-medium transition-colors cursor-pointer ${
                      showCustomIconPanel || customIcon
                        ? 'bg-[#EBF4FF] text-[#0071E3]'
                        : 'text-[#86868B] hover:text-[#1D1D1F] hover:bg-black/[0.04]'
                    }`}
                  >
                    <Sparkles size={11.5} strokeWidth={1.75} />
                    <span>
                      {showCustomIconPanel ? '收起自定义' : '自定义图案'}
                    </span>
                  </button>
                </div>

                <div className="grid grid-cols-6 sm:grid-cols-12 gap-1.5">
                  {PROJECT_ICONS.map((opt) => {
                    const selected = !customIcon && opt.id === icon;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        title={opt.label}
                        aria-label={opt.label}
                        onClick={() => {
                          setIcon(opt.id);
                          setCustomIcon(undefined);
                          setCustomTextDraft('');
                        }}
                        className={`h-9 rounded-lg flex items-center justify-center transition-all cursor-pointer ${
                          selected
                            ? 'text-white shadow-sm'
                            : 'bg-white/80 text-[#86868B] hover:text-[#1D1D1F] hover:bg-white hairline-border'
                        }`}
                        style={
                          selected ? { backgroundColor: dotColor } : undefined
                        }
                      >
                        <ProjectIconGlyph icon={opt.id} size={16} />
                      </button>
                    );
                  })}
                </div>

                {/* 自定义项目图案展开面板（文字/表情 + 上传本地图标） */}
                <AnimatePresence initial={false}>
                  {showCustomIconPanel && (
                    <motion.div
                      initial={{ opacity: 0, height: 0, marginTop: 0 }}
                      animate={{ opacity: 1, height: 'auto', marginTop: 10 }}
                      exit={{ opacity: 0, height: 0, marginTop: 0 }}
                      transition={SPRING_TRANSITION}
                      className="overflow-hidden"
                    >
                      <div className="p-3 rounded-xl bg-[#F5F5F7]/85 hairline-border flex flex-wrap items-center gap-2.5">
                        <ProjectIconBadge
                          icon={icon}
                          customIcon={customIcon}
                          color={dotColor}
                          size="md"
                        />

                        <input
                          type="text"
                          maxLength={4}
                          value={customTextDraft}
                          onChange={(e) => {
                            const val = e.target.value;
                            setCustomTextDraft(val);
                            if (val.trim()) {
                              setCustomIcon({ type: 'text', value: val.trim() });
                            } else if (customIcon?.type === 'text') {
                              setCustomIcon(undefined);
                            }
                          }}
                          placeholder="输入字/表情如 V、影、🎬"
                          className="flex-1 min-w-[150px] h-8 rounded-lg bg-white px-3 text-[12.5px] text-[#1D1D1F] placeholder:text-[#AEAEB2] hairline-border focus:outline-none focus:border-[#0071E3]"
                        />

                        <button
                          type="button"
                          onClick={() => iconFileInputRef.current?.click()}
                          className="h-8 px-3 rounded-lg bg-white hover:bg-black/[0.03] hairline-border text-[12px] font-medium text-[#1D1D1F] inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
                        >
                          <ImagePlus size={13.5} strokeWidth={1.75} />
                          <span>上传图片</span>
                        </button>

                        {customIcon && (
                          <button
                            type="button"
                            onClick={() => {
                              setCustomIcon(undefined);
                              setCustomTextDraft('');
                            }}
                            className="h-8 px-2 rounded-lg text-[12px] text-[#86868B] hover:text-[#1D1D1F] hover:bg-black/[0.04] transition-colors cursor-pointer"
                          >
                            重置
                          </button>
                        )}

                        <input
                          ref={iconFileInputRef}
                          type="file"
                          accept="image/*"
                          onChange={(e) => {
                            handleUploadCustomIcon(e.target.files);
                            e.target.value = '';
                          }}
                          className="hidden"
                        />
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* 分项结构模板单选 */}
              <div>
                <label className="block text-[12px] font-medium text-[#86868B] mb-2">
                  分项结构模板
                </label>
                <div className="space-y-2">
                  {PROJECT_TEMPLATES.map((tpl) => {
                    const selected = tpl.id === templateId;
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => setTemplateId(tpl.id)}
                        className={`w-full text-left rounded-xl p-3.5 transition-all cursor-pointer ${
                          selected
                            ? 'bg-white'
                            : 'bg-black/[0.025] hover:bg-black/[0.04]'
                        }`}
                        style={{
                          border: selected
                            ? '1.5px solid #0071E3'
                            : '1px solid rgba(0, 0, 0, 0.06)',
                        }}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[13.5px] font-medium text-[#1D1D1F]">
                            {tpl.name}
                          </span>
                          <span
                            className={`w-4 h-4 rounded-full flex items-center justify-center transition-colors ${
                              selected
                                ? 'bg-[#0071E3] text-white'
                                : 'border border-black/20 bg-white'
                            }`}
                          >
                            {selected && <Check size={10} strokeWidth={2.6} />}
                          </span>
                        </div>
                        <p className="mt-1 text-[12px] text-[#86868B]">
                          {tpl.description}
                        </p>
                        {tpl.modules.length > 0 && (
                          <div className="mt-2.5 flex flex-wrap gap-1.5">
                            {tpl.modules.map((mod) => (
                              <span
                                key={mod}
                                className="px-2 py-0.5 rounded-md bg-[#F5F5F7] text-[11px] font-medium text-[#86868B]"
                              >
                                {mod}
                              </span>
                            ))}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 选填简述 */}
              <div>
                <label className="block text-[12px] font-medium text-[#86868B] mb-1.5">
                  项目简述（选填）
                </label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="一句话概括项目目标或交付物…"
                  className="w-full rounded-lg bg-white/95 px-3.5 py-2 text-[13.5px] text-[#1D1D1F] placeholder:text-[#AEAEB2] hairline-border focus:outline-none focus:border-[#0071E3]"
                />
              </div>
            </div>

            {/* 底部按钮 */}
            <div
              className="px-5 py-3.5 flex items-center justify-end gap-2 bg-black/[0.02] shrink-0"
              style={{ borderTop: '1px solid rgba(0, 0, 0, 0.06)' }}
            >
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-1.5 rounded-lg text-[13px] font-medium text-[#86868B] hover:text-[#1D1D1F] hover:bg-black/[0.04] transition-colors cursor-pointer"
              >
                取消
              </button>
              <button
                type="submit"
                disabled={!name.trim()}
                className="px-4 py-1.5 rounded-lg bg-[#0071E3] hover:bg-[#0077ED] disabled:opacity-40 text-white text-[13px] font-medium transition-colors cursor-pointer"
              >
                创建项目
              </button>
            </div>
            </BorderGlow>
          </motion.form>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
