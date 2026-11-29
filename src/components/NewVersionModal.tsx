import { useEffect, useRef, useState } from 'react';
import { FileText, Film, Paperclip, Upload, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  FileAttachment,
  ReferenceImage,
  SPRING_TRANSITION,
  VERSION_STATUS_META,
  VERSION_STATUS_ORDER,
  VersionStatus,
} from '../types';
import { BorderGlow } from './BorderGlow';
import { InlineAddChip } from './InlineAddChip';
import { revokeAndDeleteMedia, saveFileToBlobStore } from '../utils/storage';

interface NewVersionModalProps {
  isOpen: boolean;
  projectName: string;
  modules: string[];
  defaultModule?: string;
  getNextVersionLabel: (moduleName: string) => string;
  onClose: () => void;
  onCreate: (payload: {
    version: string;
    summary: string;
    status: VersionStatus;
    customStatusLabel?: string;
    moduleName: string;
    images: ReferenceImage[];
    attachments: FileAttachment[];
    feedbackNote?: string;
  }) => void;
}

const DEFAULT_VERSION_PRESETS = ['V1', 'V2', 'V3', 'V4', 'Final'];

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function NewVersionModal({
  isOpen,
  projectName,
  modules,
  defaultModule,
  getNextVersionLabel,
  onClose,
  onCreate,
}: NewVersionModalProps) {
  const [extraModules, setExtraModules] = useState<string[]>([]);
  const [selectedModule, setSelectedModule] = useState(
    defaultModule ?? modules[0] ?? '主线方案'
  );

  const [extraVersions, setExtraVersions] = useState<string[]>([]);
  const [selectedVersion, setSelectedVersion] = useState('V1');

  const [customStatuses, setCustomStatuses] = useState<string[]>([]);
  const [status, setStatus] = useState<VersionStatus>('in_progress');
  const [customStatusLabel, setCustomStatusLabel] = useState<string | undefined>(
    undefined
  );

  const [summary, setSummary] = useState('');
  const [feedbackNote, setFeedbackNote] = useState('');
  const [uploadedImages, setUploadedImages] = useState<ReferenceImage[]>([]);
  const [uploadedFiles, setUploadedFiles] = useState<FileAttachment[]>([]);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      const initialMod = defaultModule ?? modules[0] ?? '主线方案';
      const suggestedVersion = getNextVersionLabel(initialMod);
      setExtraModules([]);
      setSelectedModule(initialMod);
      setExtraVersions(
        DEFAULT_VERSION_PRESETS.includes(suggestedVersion)
          ? []
          : [suggestedVersion]
      );
      setSelectedVersion(suggestedVersion);
      setCustomStatuses([]);
      setStatus('in_progress');
      setCustomStatusLabel(undefined);
      setSummary('');
      setFeedbackNote('');
      setUploadedImages([]);
      setUploadedFiles([]);
      setUploadError(null);
      setIsDragging(false);
    }
  }, [isOpen, defaultModule, modules, getNextVersionLabel]);

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  const baseModules = modules.length > 0 ? modules : ['主线方案'];
  const moduleChoices = [...baseModules, ...extraModules];
  const versionChoices = [...DEFAULT_VERSION_PRESETS, ...extraVersions];

  const handleModuleChange = (mod: string) => {
    setSelectedModule(mod);
    const nextVer = getNextVersionLabel(mod);
    if (
      !DEFAULT_VERSION_PRESETS.includes(nextVer) &&
      !extraVersions.includes(nextVer)
    ) {
      setExtraVersions((prev) => [...prev, nextVer]);
    }
    setSelectedVersion(nextVer);
  };

  const ingestFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setUploadError(null);

    const newImages: ReferenceImage[] = [];
    const newAttachments: FileAttachment[] = [];

    for (const [idx, file] of Array.from(fileList).entries()) {
      try {
        const { objectUrl } = await saveFileToBlobStore(file);
        const uniqueId = `upload-${Date.now()}-${idx}-${Math.random()
          .toString(36)
          .slice(2, 6)}`;

        if (file.type.startsWith('image/')) {
          newImages.push({
            id: uniqueId,
            title: file.name.replace(/\.[^/.]+$/, ''),
            subtitle: `本地参考图 · ${formatFileSize(file.size)}`,
            ratio: formatFileSize(file.size),
            src: objectUrl,
          });
        } else {
          newAttachments.push({
            id: uniqueId,
            name: file.name,
            sizeLabel: formatFileSize(file.size),
            mimeType: file.type || 'application/octet-stream',
            url: objectUrl,
          });
        }
      } catch (err) {
        setUploadError(
          err instanceof Error ? err.message : `文件「${file.name}」导入失败`
        );
      }
    }

    if (newImages.length > 0) {
      setUploadedImages((prev) => [...prev, ...newImages]);
    }
    if (newAttachments.length > 0) {
      setUploadedFiles((prev) => [...prev, ...newAttachments]);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    void ingestFiles(e.dataTransfer.files);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedSummary = summary.trim();
    if (!trimmedSummary) return;

    onCreate({
      version: selectedVersion,
      summary: trimmedSummary,
      status,
      customStatusLabel: status === 'custom' ? customStatusLabel : undefined,
      moduleName: selectedModule,
      images: uploadedImages,
      attachments: uploadedFiles,
      feedbackNote: feedbackNote.trim() || undefined,
    });
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="newver-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/18 backdrop-blur-[3px]"
        >
          <motion.form
            key="newver-card"
            onSubmit={handleSubmit}
            onClick={(e) => e.stopPropagation()}
            initial={{ opacity: 0, scale: 0.98, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: 6 }}
            transition={SPRING_TRANSITION}
            className="w-full max-w-[560px]"
          >
            <BorderGlow
              surface="modal"
              borderRadius={16}
              innerClassName="max-h-[90vh] flex flex-col overflow-hidden"
            >
            {/* 顶部栏 */}
            <div
              className="px-5 py-4 flex items-center justify-between shrink-0"
              style={{ borderBottom: '1px solid rgba(0, 0, 0, 0.06)' }}
            >
              <div className="flex items-center gap-2">
                <span className="font-mono tabular-nums text-[13px] font-semibold bg-[#F5F5F7] text-[#1D1D1F] px-2 py-0.5 rounded-md">
                  {selectedVersion}
                </span>
                <span className="text-[14px] font-semibold text-[#1D1D1F]">
                  记录新版本 · {projectName}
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

            <div className="p-5 space-y-4 overflow-y-auto">
              {/* 1. 所属分项模块 + 「+ 自定义」 */}
              <div>
                <label className="block text-[12px] font-medium text-[#86868B] mb-2">
                  所属分项模块
                </label>
                <div className="flex flex-wrap items-center gap-1.5">
                  {moduleChoices.map((mod) => {
                    const selected = mod === selectedModule;
                    return (
                      <button
                        key={mod}
                        type="button"
                        onClick={() => handleModuleChange(mod)}
                        className={`h-[26px] rounded-lg px-2.5 text-[12px] font-medium transition-colors cursor-pointer ${
                          selected
                            ? 'bg-[#1D1D1F] text-white'
                            : 'bg-[#F5F5F7] text-[#86868B] hover:text-[#1D1D1F]'
                        }`}
                      >
                        {mod}
                      </button>
                    );
                  })}
                  <InlineAddChip
                    label="自定义"
                    placeholder="新分项名"
                    shape="lg"
                    existing={moduleChoices}
                    onConfirm={(val) => {
                      setExtraModules((prev) => [...prev, val]);
                      setSelectedModule(val);
                      setSelectedVersion('V1');
                    }}
                  />
                </div>
              </div>

              {/* 2. 版本号胶囊 + 「+ 自定义」（已移除多余 V1 输入框） */}
              <div>
                <label className="block text-[12px] font-medium text-[#86868B] mb-2">
                  版本号
                </label>
                <div className="flex flex-wrap items-center gap-1.5">
                  {versionChoices.map((ver) => {
                    const active = ver === selectedVersion;
                    return (
                      <button
                        key={ver}
                        type="button"
                        onClick={() => setSelectedVersion(ver)}
                        className={`h-[26px] px-2.5 rounded-full font-mono tabular-nums text-[12px] font-medium transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#0071E3] text-white'
                            : 'bg-[#F5F5F7] text-[#1D1D1F]/80 hover:bg-black/[0.07]'
                        }`}
                      >
                        {ver}
                      </button>
                    );
                  })}
                  <InlineAddChip
                    label="自定义"
                    placeholder="如 V2.1"
                    mono
                    inputWidth={78}
                    existing={versionChoices}
                    onConfirm={(val) => {
                      setExtraVersions((prev) => [...prev, val]);
                      setSelectedVersion(val);
                    }}
                  />
                </div>
              </div>

              {/* 3. 版本状态胶囊 + 「+ 自定义」 */}
              <div>
                <label className="block text-[12px] font-medium text-[#86868B] mb-2">
                  版本状态
                </label>
                <div className="flex flex-wrap items-center gap-1.5">
                  {VERSION_STATUS_ORDER.map((statusKey) => {
                    const meta = VERSION_STATUS_META[statusKey];
                    const selected = statusKey === status;
                    return (
                      <button
                        key={statusKey}
                        type="button"
                        onClick={() => {
                          setStatus(statusKey);
                          setCustomStatusLabel(undefined);
                        }}
                        className="h-[26px] rounded-full px-3 text-[12px] font-medium transition-all cursor-pointer"
                        style={{
                          backgroundColor: selected ? meta.bg : '#F5F5F7',
                          color: selected ? meta.text : '#86868B',
                          boxShadow: selected
                            ? `inset 0 0 0 1px ${meta.text}3D`
                            : 'none',
                        }}
                      >
                        {meta.label}
                      </button>
                    );
                  })}

                  {customStatuses.map((label) => {
                    const selected =
                      status === 'custom' && customStatusLabel === label;
                    return (
                      <button
                        key={label}
                        type="button"
                        onClick={() => {
                          setStatus('custom');
                          setCustomStatusLabel(label);
                        }}
                        className="h-[26px] rounded-full px-3 text-[12px] font-medium transition-all cursor-pointer"
                        style={{
                          backgroundColor: selected
                            ? 'rgba(0, 0, 0, 0.08)'
                            : '#F5F5F7',
                          color: selected ? '#1D1D1F' : '#86868B',
                          boxShadow: selected
                            ? 'inset 0 0 0 1px rgba(0, 0, 0, 0.16)'
                            : 'none',
                        }}
                      >
                        {label}
                      </button>
                    );
                  })}

                  <InlineAddChip
                    label="自定义"
                    placeholder="状态名称"
                    existing={[
                      ...VERSION_STATUS_ORDER.map(
                        (k) => VERSION_STATUS_META[k].label
                      ),
                      ...customStatuses,
                    ]}
                    onConfirm={(val) => {
                      setCustomStatuses((prev) => [...prev, val]);
                      setStatus('custom');
                      setCustomStatusLabel(val);
                    }}
                  />
                </div>
              </div>

              {/* 4. 本版迭代说明 */}
              <div>
                <label className="block text-[12px] font-medium text-[#86868B] mb-1.5">
                  本版迭代说明
                </label>
                <textarea
                  rows={3}
                  autoFocus
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="例如：微调高光颗粒感、压缩开场节奏并同步更新审片链接…"
                  className="w-full rounded-lg bg-white/95 px-3.5 py-2.5 text-[14px] leading-[1.55] text-[#1D1D1F] placeholder:text-[#AEAEB2] hairline-border focus:outline-none focus:border-[#0071E3] resize-none"
                />
              </div>

              {/* 5. 文件与参考图导入（点击选择 + 拖拽 Drag & Drop） */}
              <div>
                <label className="block text-[12px] font-medium text-[#86868B] mb-1.5">
                  文件与参考图导入
                </label>
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`rounded-xl px-4 py-5 text-center transition-colors cursor-pointer ${
                    isDragging
                      ? 'bg-[#EBF4FF]/60 border border-dashed border-[#0071E3]'
                      : 'bg-[#F5F5F7]/75 hover:bg-[#F5F5F7] border border-dashed border-black/12'
                  }`}
                >
                  <Upload
                    size={18}
                    strokeWidth={1.75}
                    className={`mx-auto mb-1.5 ${
                      isDragging ? 'text-[#0071E3]' : 'text-[#86868B]'
                    }`}
                  />
                  <div className="text-[13px] font-medium text-[#1D1D1F]">
                    点击选择或拖拽文件到此处
                  </div>
                  <div className="mt-0.5 text-[11.5px] text-[#86868B]">
                    支持多张参考图、PDF 方案、视频样片及文档附件
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept="image/*,video/*,.pdf,.doc,.docx,.ppt,.pptx,.key,.txt,.md,.zip"
                    onChange={(e) => {
                      void ingestFiles(e.target.files);
                      e.target.value = '';
                    }}
                    className="hidden"
                  />
                </div>

                {uploadError && (
                  <div className="mt-2 rounded-lg bg-[#FFF4E5] text-[#B25E09] px-3 py-1.5 text-[12px] font-medium">
                    {uploadError}
                  </div>
                )}

                {uploadedImages.length > 0 && (
                  <div className="mt-3 grid grid-cols-4 gap-2">
                    {uploadedImages.map((img) => (
                      <div
                        key={img.id}
                        className="relative group aspect-[3/2] rounded-lg overflow-hidden bg-[#F5F5F7] hairline-border"
                      >
                        <img
                          src={img.src}
                          alt={img.title}
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          aria-label={`删除 ${img.title}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            void revokeAndDeleteMedia(img.src);
                            setUploadedImages((prev) =>
                              prev.filter((item) => item.id !== img.id)
                            );
                          }}
                          className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/55 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                        >
                          <X size={11} strokeWidth={2.2} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {uploadedFiles.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {uploadedFiles.map((file) => {
                      const isVideo = file.mimeType.startsWith('video/');
                      const isPdf = file.mimeType.includes('pdf');
                      return (
                        <span
                          key={file.id}
                          className="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-lg bg-white hairline-border text-[12px] text-[#1D1D1F] max-w-full"
                        >
                          {isVideo ? (
                            <Film
                              size={13}
                              strokeWidth={1.75}
                              className="text-[#86868B] shrink-0"
                            />
                          ) : isPdf ? (
                            <FileText
                              size={13}
                              strokeWidth={1.75}
                              className="text-[#86868B] shrink-0"
                            />
                          ) : (
                            <Paperclip
                              size={13}
                              strokeWidth={1.75}
                              className="text-[#86868B] shrink-0"
                            />
                          )}
                          <span className="truncate max-w-[160px] font-medium">
                            {file.name}
                          </span>
                          <span className="text-[11px] text-[#AEAEB2] tabular-nums shrink-0">
                            {file.sizeLabel}
                          </span>
                          <button
                            type="button"
                            aria-label={`移除 ${file.name}`}
                            onClick={() =>
                              setUploadedFiles((prev) =>
                                prev.filter((item) => item.id !== file.id)
                              )
                            }
                            className="w-4 h-4 rounded-full hover:bg-black/[0.06] flex items-center justify-center text-[#86868B] hover:text-[#1D1D1F] cursor-pointer shrink-0"
                          >
                            <X size={11} strokeWidth={2} />
                          </button>
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* 6. 选填：客户反馈留档 */}
              <div>
                <label className="block text-[12px] font-medium text-[#86868B] mb-1.5">
                  客户反馈留档（选填）
                </label>
                <textarea
                  rows={2}
                  value={feedbackNote}
                  onChange={(e) => setFeedbackNote(e.target.value)}
                  placeholder="记录甲方或导演针对本版的原始反馈意见…"
                  className="w-full rounded-lg bg-white/95 px-3.5 py-2 text-[13.5px] leading-[1.55] text-[#1D1D1F] placeholder:text-[#AEAEB2] hairline-border focus:outline-none focus:border-[#0071E3] resize-none"
                />
              </div>
            </div>

            {/* 底部操作区 */}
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
                disabled={!summary.trim()}
                className="px-4 py-1.5 rounded-lg bg-[#0071E3] hover:bg-[#0077ED] disabled:opacity-40 text-white text-[13px] font-medium transition-colors cursor-pointer"
              >
                保存快照
              </button>
            </div>
            </BorderGlow>
          </motion.form>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
