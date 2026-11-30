import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  CheckCircle2,
  ChevronRight,
  FileText,
  Film,
  Layers,
  Link2,
  Maximize2,
  MessageSquareText,
  PanelLeftOpen,
  Paperclip,
  Pencil,
  Plus,
  Sparkles,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CreativeProject,
  FinalDeliverable,
  ReferenceImage,
  SPRING_TRANSITION,
  VERSION_STATUS_META,
  VERSION_STATUS_ORDER,
  VersionSnapshot,
  VersionStatus,
  resolveStatusMeta,
} from '../types';
import { BorderGlow } from './BorderGlow';
import { ColorPickerAnchor } from './ColorPickerPopover';
import { ProjectIconBadge } from './ProjectIcon';
import { InlineAddChip } from './InlineAddChip';
import { AnimatedList } from './micro/AnimatedList';
import HoldButton from './micro/HoldButton';
import { getNowDateTime, getTodayISO } from '../utils/dateUtils';
import { revokeAndDeleteMedia, saveFileToBlobStore } from '../utils/storage';

const PaperCrumple = lazy(() => import('./micro/PaperCrumple'));

export const ALL_MODULES_KEY = '__ALL__';
export const FINAL_CUT_KEY = '__FINAL_CUT__';

interface VersionBoardViewProps {
  project: CreativeProject;
  activeModule: string;
  sidebarCollapsed: boolean;
  onToggleSidebar: () => void;
  onChangeModule: (moduleKey: string) => void;
  onAddModule: (projectId: string, moduleName: string) => void;
  onDeleteModule: (projectId: string, moduleName: string) => void;
  onDeleteVersion: (projectId: string, versionId: string) => void;
  onUpdateVersion: (
    projectId: string,
    versionId: string,
    patch: Partial<VersionSnapshot>
  ) => void;
  onUpdateProjectMeta: (
    projectId: string,
    patch: { name: string; description: string }
  ) => void;
  onDeleteProject: (project: CreativeProject) => void;
  onOpenNewVersion: (defaultModule?: string) => void;
  onOpenQuickLook: (images: ReferenceImage[], index: number) => void;
  onOpenColorPicker: (anchor: ColorPickerAnchor) => void;
  onCompleteProject: (project: CreativeProject) => void;
  onOpenCompletionCard?: (project: CreativeProject) => void;
  onUpdateFinalDeliverable: (
    projectId: string,
    deliverable: FinalDeliverable | undefined
  ) => void;
  onReferenceLinkClick: (label: string) => void;
  onNotify: (msg: string) => void;
}

export function VersionBoardView({
  project,
  activeModule,
  sidebarCollapsed,
  onToggleSidebar,
  onChangeModule,
  onAddModule,
  onDeleteModule,
  onDeleteVersion,
  onUpdateVersion,
  onUpdateProjectMeta,
  onDeleteProject,
  onOpenNewVersion,
  onOpenQuickLook,
  onOpenColorPicker,
  onCompleteProject,
  onOpenCompletionCard,
  onUpdateFinalDeliverable,
  onReferenceLinkClick,
  onNotify,
}: VersionBoardViewProps) {
  const [isFinalDragging, setIsFinalDragging] = useState(false);
  const [finalUploadError, setFinalUploadError] = useState<string | null>(null);

  // 项目标题/简述行内编辑
  const [isEditingProject, setIsEditingProject] = useState(false);
  const [projNameDraft, setProjNameDraft] = useState(project.name);
  const [projDescDraft, setProjDescDraft] = useState(project.description);

  // 版本卡片行内编辑（版本号 + 迭代说明 + 客户反馈留档）
  const [editingVersionId, setEditingVersionId] = useState<string | null>(null);
  const [verLabelDraft, setVerLabelDraft] = useState('');
  const [verSummaryDraft, setVerSummaryDraft] = useState('');
  const [verFeedbackAuthorDraft, setVerFeedbackAuthorDraft] = useState('');
  const [verFeedbackContentDraft, setVerFeedbackContentDraft] = useState('');

  // 版本状态原地快捷下拉
  const [statusMenuVersionId, setStatusMenuVersionId] = useState<string | null>(
    null
  );

  const finalFileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setIsFinalDragging(false);
    setFinalUploadError(null);
    setIsEditingProject(false);
    setEditingVersionId(null);
    setStatusMenuVersionId(null);
    setProjNameDraft(project.name);
    setProjDescDraft(project.description);
  }, [project.id, project.name, project.description]);

  // 点击页面空白关闭版本状态下拉
  useEffect(() => {
    if (!statusMenuVersionId) return;
    const close = () => setStatusMenuVersionId(null);
    window.addEventListener('click', close);
    return () => window.removeEventListener('click', close);
  }, [statusMenuVersionId]);

  const filteredVersions =
    activeModule === ALL_MODULES_KEY || activeModule === FINAL_CUT_KEY
      ? project.versions
      : project.versions.filter((v) => v.module === activeModule);

  const handleSaveProjectEdit = () => {
    const trimmedName = projNameDraft.trim();
    if (trimmedName) {
      onUpdateProjectMeta(project.id, {
        name: trimmedName,
        description: projDescDraft.trim() || project.description,
      });
    }
    setIsEditingProject(false);
  };

  const startEditVersion = (snapshot: VersionSnapshot) => {
    setEditingVersionId(snapshot.id);
    setVerLabelDraft(snapshot.version);
    setVerSummaryDraft(snapshot.summary);
    setVerFeedbackAuthorDraft(
      snapshot.clientFeedback?.author ?? `${project.client} · 审片反馈`
    );
    setVerFeedbackContentDraft(snapshot.clientFeedback?.content ?? '');
  };

  const handleSaveVersionEdit = (snapshot: VersionSnapshot) => {
    const trimmedSummary = verSummaryDraft.trim();
    if (!trimmedSummary) return;

    const trimmedFeedback = verFeedbackContentDraft.trim();
    onUpdateVersion(project.id, snapshot.id, {
      version: verLabelDraft.trim() || snapshot.version,
      summary: trimmedSummary,
      clientFeedback: trimmedFeedback
        ? {
            author: verFeedbackAuthorDraft.trim() || '客户反馈',
            date: snapshot.clientFeedback?.date ?? getNowDateTime(),
            content: trimmedFeedback,
          }
        : undefined,
    });
    setEditingVersionId(null);
    onNotify('已保存版本修改');
  };

  const handleFinalFileUpload = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setFinalUploadError(null);
    const file = fileList[0];
    const isVideo = file.type.startsWith('video/');
    const isImage = file.type.startsWith('image/');
    if (!isVideo && !isImage) {
      setFinalUploadError('仅支持上传视频（MP4 / MOV）或图片格式成片');
      return;
    }

    try {
      const existing = project.finalDeliverable;
      const { objectUrl } = await saveFileToBlobStore(file);
      if (existing?.mediaUrl) {
        void revokeAndDeleteMedia(existing.mediaUrl);
      }
      onUpdateFinalDeliverable(project.id, {
        mediaType: isVideo ? 'video' : 'image',
        mediaUrl: objectUrl,
        mediaName: file.name,
        deliveryLink: existing?.deliveryLink ?? '',
        closingNote: existing?.closingNote ?? '',
        uploadedAt: getTodayISO(),
      });
      onNotify('已保存最终成片至本地归档');
    } catch (err) {
      setFinalUploadError(
        err instanceof Error ? err.message : '成片保存失败，请重试'
      );
    }
  };

  const handleClearFinalMedia = () => {
    const existing = project.finalDeliverable;
    if (!existing) return;
    if (existing.mediaUrl) {
      void revokeAndDeleteMedia(existing.mediaUrl);
    }
    if (!existing.deliveryLink && !existing.closingNote) {
      onUpdateFinalDeliverable(project.id, undefined);
      return;
    }
    onUpdateFinalDeliverable(project.id, {
      ...existing,
      mediaUrl: '',
      mediaName: '',
    });
  };

  const handleFinalFieldChange = (
    field: 'deliveryLink' | 'closingNote',
    value: string
  ) => {
    const existing = project.finalDeliverable;
    onUpdateFinalDeliverable(project.id, {
      mediaType: existing?.mediaType ?? 'image',
      mediaUrl: existing?.mediaUrl ?? '',
      mediaName: existing?.mediaName ?? '',
      deliveryLink: field === 'deliveryLink' ? value : existing?.deliveryLink ?? '',
      closingNote: field === 'closingNote' ? value : existing?.closingNote ?? '',
      uploadedAt: existing?.uploadedAt ?? getTodayISO(),
    });
  };

  const deliverable = project.finalDeliverable;

  return (
    <div className="h-full flex flex-col bg-white">
      {/* 顶部极简面包屑栏 */}
      <header
        className="h-[56px] shrink-0 px-6 flex items-center justify-between bg-white/90 backdrop-blur-md sticky top-0 z-10"
        style={{ borderBottom: '1px solid rgba(0, 0, 0, 0.06)' }}
      >
        <div className="flex items-center gap-2 text-[13px]">
          {sidebarCollapsed && (
            <button
              type="button"
              onClick={onToggleSidebar}
              title="展开侧边栏"
              aria-label="展开侧边栏"
              className="w-8 h-8 -ml-1 mr-1 rounded-lg flex items-center justify-center text-[#86868B] hover:text-[#1D1D1F] hover:bg-black/[0.05] transition-colors cursor-pointer"
            >
              <PanelLeftOpen size={17} strokeWidth={1.75} />
            </button>
          )}
          <span className="text-[#86868B]">当前项目</span>
          <span className="text-[#AEAEB2]">/</span>
          <span className="inline-flex items-center gap-2 text-[#1D1D1F] font-medium">
            <ProjectIconBadge
              icon={project.icon}
              customIcon={project.customIcon}
              color={project.dotColor}
              size="xs"
            />
            {project.name}
          </span>
        </div>

        <span className="text-[12px] text-[#86868B] tabular-nums">
          共 {project.versions.length} 个版本快照
        </span>
      </header>

      {/* 主体内容区 */}
      <div className="flex-1 overflow-y-auto">
        <motion.div
          key={project.id}
          initial={{ opacity: 0, scale: 0.985 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={SPRING_TRANSITION}
          className="max-w-[940px] mx-auto px-8 pt-9 pb-24"
        >
          {/* 项目头部（支持行内编辑项目名与简述） */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6">
            <div className="max-w-[560px] flex-1">
              {isEditingProject ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSaveProjectEdit();
                  }}
                  className="space-y-2.5"
                >
                  <input
                    type="text"
                    autoFocus
                    value={projNameDraft}
                    onChange={(e) => setProjNameDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') setIsEditingProject(false);
                    }}
                    className="w-full rounded-lg bg-[#F5F5F7] px-3 py-1.5 text-[18px] font-semibold text-[#1D1D1F] focus:outline-none focus:ring-1 focus:ring-[#0071E3]"
                  />
                  <textarea
                    rows={2}
                    value={projDescDraft}
                    onChange={(e) => setProjDescDraft(e.target.value)}
                    placeholder="填写项目简述…"
                    className="w-full rounded-lg bg-[#F5F5F7] px-3 py-2 text-[13.5px] leading-[1.55] text-[#1D1D1F] focus:outline-none focus:ring-1 focus:ring-[#0071E3] resize-none"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="submit"
                      className="px-3 py-1 rounded-lg bg-[#0071E3] hover:bg-[#0077ED] text-white text-[12px] font-medium cursor-pointer"
                    >
                      保存
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setProjNameDraft(project.name);
                        setProjDescDraft(project.description);
                        setIsEditingProject(false);
                      }}
                      className="px-2.5 py-1 rounded-lg text-[12px] text-[#86868B] hover:bg-black/[0.04] cursor-pointer"
                    >
                      取消
                    </button>
                  </div>
                </form>
              ) : (
                <div className="group/meta">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      title="点击更换项目颜色与图案"
                      aria-label={`更换「${project.name}」颜色与图案`}
                      onClick={(e) => {
                        e.stopPropagation();
                        const rect = e.currentTarget.getBoundingClientRect();
                        onOpenColorPicker({
                          projectId: project.id,
                          currentColor: project.dotColor,
                          currentIcon: project.icon,
                          currentCustomIcon: project.customIcon,
                          rect: {
                            top: rect.top,
                            left: rect.left,
                            bottom: rect.bottom,
                          },
                        });
                      }}
                      className="rounded-lg transition-transform hover:scale-105 cursor-pointer shrink-0"
                    >
                      <ProjectIconBadge
                        icon={project.icon}
                        customIcon={project.customIcon}
                        color={project.dotColor}
                        size="md"
                      />
                    </button>
                    <h1
                      onDoubleClick={() => setIsEditingProject(true)}
                      className="text-[22px] font-semibold tracking-[-0.02em] text-[#1D1D1F]"
                    >
                      {project.name}
                    </h1>
                    <button
                      type="button"
                      title="编辑项目名称与简述"
                      aria-label="编辑项目名称与简述"
                      onClick={() => setIsEditingProject(true)}
                      className="w-7 h-7 rounded-lg flex items-center justify-center text-[#AEAEB2] hover:text-[#1D1D1F] hover:bg-black/[0.05] opacity-0 group-hover/meta:opacity-100 transition-all cursor-pointer"
                    >
                      <Pencil size={13.5} strokeWidth={1.75} />
                    </button>
                  </div>
                  <p
                    onDoubleClick={() => setIsEditingProject(true)}
                    className="mt-2 text-[13.5px] leading-[1.55] text-[#86868B]"
                  >
                    {project.description}
                  </p>
                </div>
              )}
            </div>

            <div className="shrink-0 flex flex-wrap items-center gap-2">
              <HoldButton
                backgroundColor="#FDECEC"
                textColor="#D93025"
                fillColor="#D93025"
                fillTextColor="#FFFFFF"
                size="sm"
                radius={10}
                holdTime={1400}
                glow={false}
                icon={<Trash2 size={14} strokeWidth={1.75} />}
                doneLabel="已删除"
                onTap={() => onNotify('高危操作：请长按 1.4 秒确认删除当前项目')}
                onHold={() => onDeleteProject(project)}
              >
                按住删除项目
              </HoldButton>

              {project.completed ? (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={() => onCompleteProject(project)}
                  className="inline-flex items-center gap-1.5 h-[34px] px-3.5 rounded-[10px] text-[13px] font-medium bg-[#E8F8EE] text-[#1E8E3E] hover:bg-[#DCF3E4] transition-colors cursor-pointer"
                >
                  <CheckCircle2 size={15} strokeWidth={1.75} />
                  <span>已完结</span>
                </motion.button>
              ) : (
                <HoldButton
                  backgroundColor="#EBF4FF"
                  textColor="#0071E3"
                  fillColor="#0071E3"
                  fillTextColor="#FFFFFF"
                  size="sm"
                  radius={10}
                  holdTime={1200}
                  glow={true}
                  icon={<CheckCircle2 size={15} strokeWidth={1.75} />}
                  doneLabel="项目已完结"
                  onTap={() => onNotify('请长按 1.2 秒确认完结此项目')}
                  onHold={() => onCompleteProject(project)}
                >
                  按住完结项目
                </HoldButton>
              )}

              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() =>
                  onOpenNewVersion(
                    activeModule === ALL_MODULES_KEY ||
                      activeModule === FINAL_CUT_KEY
                      ? undefined
                      : activeModule
                  )
                }
                className="inline-flex items-center gap-1.5 h-[34px] px-3.5 rounded-[10px] bg-[#0071E3] hover:bg-[#0077ED] text-white text-[13px] font-medium transition-colors cursor-pointer"
              >
                <Plus size={15.5} strokeWidth={1.75} />
                <span>记录新版本</span>
              </motion.button>
            </div>
          </div>

          {/* 上下两层分项导航栏（彻底取消横向滚动与半截白框，纯白主画布清晰换行） */}
          <div
            className="pb-5 mb-8 space-y-3.5"
            style={{ borderBottom: '1px solid rgba(0, 0, 0, 0.06)' }}
          >
            {/* 第一层（置顶固定，永不滚动）：Apple 风格双段胶囊切换器 */}
            <div className="flex items-center justify-between gap-3">
              <div
                className="inline-flex items-center p-1 rounded-full bg-[#F5F5F7]"
                style={{ border: '1px solid rgba(0, 0, 0, 0.06)' }}
                role="tablist"
                aria-label="项目总览与最终成片切换"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeModule === ALL_MODULES_KEY}
                  onClick={() => onChangeModule(ALL_MODULES_KEY)}
                  className={`relative px-3.5 py-1.5 rounded-full text-[13px] font-medium transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                    activeModule === ALL_MODULES_KEY
                      ? 'text-[#1D1D1F]'
                      : 'text-[#86868B] hover:text-[#1D1D1F]'
                  }`}
                >
                  {activeModule === ALL_MODULES_KEY && (
                    <motion.span
                      layoutId={`project-primary-segment-${project.id}`}
                      transition={SPRING_TRANSITION}
                      className="absolute inset-0 rounded-full bg-white"
                      style={{
                        boxShadow: '0 1px 3px rgba(0, 0, 0, 0.08)',
                        border: '1px solid rgba(0, 0, 0, 0.04)',
                      }}
                    />
                  )}
                  <span className="relative z-10 inline-flex items-center gap-1.5">
                    <span>全部汇总</span>
                    <span className="text-[11px] text-[#86868B] tabular-nums">
                      {project.modules.length}
                    </span>
                  </span>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={activeModule === FINAL_CUT_KEY}
                  onClick={() => onChangeModule(FINAL_CUT_KEY)}
                  className={`relative px-3.5 py-1.5 rounded-full text-[13px] font-medium transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                    activeModule === FINAL_CUT_KEY
                      ? 'text-[#1D1D1F]'
                      : 'text-[#86868B] hover:text-[#1D1D1F]'
                  }`}
                >
                  {activeModule === FINAL_CUT_KEY && (
                    <motion.span
                      layoutId={`project-primary-segment-${project.id}`}
                      transition={SPRING_TRANSITION}
                      className="absolute inset-0 rounded-full bg-white"
                      style={{
                        boxShadow: '0 1px 3px rgba(0, 0, 0, 0.08)',
                        border: '1px solid rgba(0, 0, 0, 0.04)',
                      }}
                    />
                  )}
                  <span className="relative z-10 inline-flex items-center gap-1.5">
                    <Star
                      size={13}
                      strokeWidth={1.75}
                      className={
                        activeModule === FINAL_CUT_KEY
                          ? 'text-[#B25E09] fill-[#B25E09]'
                          : 'text-[#C88A4B]'
                      }
                    />
                    <span>最终成片</span>
                  </span>
                </button>
              </div>
            </div>

            {/* 第二层（直接铺在纯白主画布上）：自然换行独立小胶囊 + 添加分项 */}
            <div
              className="flex flex-wrap items-center gap-2"
              role="tablist"
              aria-label="项目具体分项模块"
            >
              {project.modules.map((mod) => {
                const isSelected = activeModule === mod;
                const modCount = project.versions.filter(
                  (v) => v.module === mod
                ).length;

                return (
                  <motion.button
                    key={mod}
                    type="button"
                    role="tab"
                    layout
                    whileTap={{ scale: 0.96 }}
                    transition={SPRING_TRANSITION}
                    aria-selected={isSelected}
                    onClick={() => onChangeModule(mod)}
                    className={`h-[30px] px-3.5 rounded-full text-[13px] font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#1D1D1F] text-white shadow-sm'
                        : 'bg-[#F5F5F7] text-[#1D1D1F] hover:bg-black/[0.08]'
                    }`}
                  >
                    <span>{mod}</span>
                    {modCount > 0 && (
                      <span
                        className={`text-[11px] tabular-nums ${
                          isSelected ? 'text-white/70' : 'text-[#86868B]'
                        }`}
                      >
                        {modCount}
                      </span>
                    )}
                  </motion.button>
                );
              })}

              <InlineAddChip
                label="添加分项"
                placeholder="分项名称"
                size="md"
                inputWidth={104}
                existing={project.modules}
                onConfirm={(modName) => onAddModule(project.id, modName)}
              />
            </div>
          </div>

          {/* 视图内容区 */}
          <AnimatePresence mode="wait">
            {activeModule === ALL_MODULES_KEY ? (
              <motion.div
                key="overview-modules"
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16 }}
                className="space-y-3"
              >
                {project.modules.length > 0 ? (
                  <AnimatedList
                    items={project.modules}
                    getKey={(mod) => mod}
                    enableArrowNavigation
                    onItemSelect={(mod) => onChangeModule(mod)}
                    listClassName="space-y-3"
                    ariaLabel="全部汇总分项进度列表"
                    renderItem={(mod, idx) => {
                      const modVersions = project.versions.filter(
                        (v) => v.module === mod
                      );
                      const latest = modVersions[0];
                      const badge = latest
                        ? resolveStatusMeta(
                            latest.status,
                            latest.customStatusLabel
                          )
                        : null;

                      return (
                        <BorderGlow
                          borderRadius={12}
                          className="group cursor-pointer"
                          innerClassName="p-5 flex-col sm:!flex-row sm:items-center justify-between gap-4"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2.5">
                              <span className="text-[13px] font-medium text-[#AEAEB2] tabular-nums">
                                {idx + 1}.
                              </span>
                              <h2 className="text-[15px] font-medium text-[#1D1D1F] group-hover:text-[#0071E3] transition-colors">
                                {mod}
                              </h2>

                              {latest ? (
                                <>
                                  <span className="font-mono tabular-nums text-[12px] font-semibold text-[#1D1D1F] bg-[#F5F5F7] px-2 py-0.5 rounded-md">
                                    {latest.version}
                                  </span>
                                  {badge && (
                                    <span
                                      className="rounded-full px-2.5 py-0.5 text-[11.5px] font-medium"
                                      style={{
                                        backgroundColor: badge.bg,
                                        color: badge.text,
                                      }}
                                    >
                                      {badge.label}
                                    </span>
                                  )}
                                  <span className="text-[12px] text-[#AEAEB2] tabular-nums">
                                    {latest.date} · 共 {modVersions.length} 版
                                  </span>
                                </>
                              ) : (
                                <span className="rounded-full px-2.5 py-0.5 text-[11.5px] font-medium bg-[#F5F5F7] text-[#AEAEB2]">
                                  待开始
                                </span>
                              )}
                            </div>

                            <p
                              className={`mt-2 text-[13.5px] leading-[1.55] line-clamp-1 ${
                                latest ? 'text-[#86868B]' : 'text-[#AEAEB2]'
                              }`}
                            >
                              {latest
                                ? latest.summary
                                : '尚未记录该分项方案，点击进入并创建 V1 版本'}
                            </p>
                          </div>

                          <div className="flex items-center gap-2.5 shrink-0">
                            {latest && latest.images.length > 0 && (
                              <div className="flex items-center gap-1.5 mr-1">
                                {latest.images.slice(0, 3).map((img) => (
                                  <div
                                    key={img.id}
                                    className="w-[68px] h-[46px] rounded-md overflow-hidden bg-[#F5F5F7] hairline-border shrink-0"
                                  >
                                    <img
                                      src={img.src}
                                      alt={img.title}
                                      className="w-full h-full object-cover"
                                    />
                                  </div>
                                ))}
                              </div>
                            )}

                            <button
                              type="button"
                              title={`删除「${mod}」分项`}
                              aria-label={`删除「${mod}」分项`}
                              onClick={(e) => {
                                e.stopPropagation();
                                onDeleteModule(project.id, mod);
                              }}
                              className="w-7 h-7 rounded-lg flex items-center justify-center text-[#AEAEB2] hover:text-[#D93025] hover:bg-[#FDECEC] opacity-0 group-hover:opacity-100 transition-all cursor-pointer"
                            >
                              <Trash2 size={14} strokeWidth={1.75} />
                            </button>

                            <ChevronRight
                              size={16}
                              strokeWidth={1.75}
                              className="text-[#AEAEB2] group-hover:text-[#1D1D1F] group-hover:translate-x-0.5 transition-all shrink-0"
                            />
                          </div>
                        </BorderGlow>
                      );
                    }}
                  />
                ) : (
                  <BorderGlow
                    borderRadius={16}
                    backgroundColor="#F5F5F7"
                    innerClassName="py-16 px-6 text-center"
                  >
                    <div className="w-10 h-10 rounded-xl bg-white hairline-border mx-auto mb-3.5 flex items-center justify-center text-[#86868B]">
                      <Layers size={18} strokeWidth={1.75} />
                    </div>
                    <p className="text-[14px] font-medium text-[#1D1D1F]">
                      当前为空白自定义项目
                    </p>
                    <p className="mt-1 text-[13px] text-[#86868B]">
                      点击上方「+ 添加分项」建立你的专属归档结构
                    </p>
                  </BorderGlow>
                )}
              </motion.div>
            ) : activeModule === FINAL_CUT_KEY ? (
              <motion.div
                key="final-cut-panel"
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16 }}
                className="space-y-6"
              >
                {project.completed && (
                  <div className="flex items-center justify-end">
                    <button
                      type="button"
                      onClick={() =>
                        onOpenCompletionCard
                          ? onOpenCompletionCard(project)
                          : onCompleteProject(project)
                      }
                      className="group inline-flex items-center gap-2 rounded-full bg-white hover:bg-[#F5F5F7] px-3.5 py-1.5 text-[12px] font-medium text-[#1D1D1F] transition-all cursor-pointer shadow-[0_1px_4px_rgba(0,0,0,0.04)]"
                      style={{
                        border: project.completionCard?.isMilestone
                          ? project.completionCard.finish === 'gold'
                            ? '1px solid rgba(202, 162, 92, 0.42)'
                            : '1px solid rgba(114, 154, 232, 0.38)'
                          : '1px solid rgba(0, 0, 0, 0.08)',
                      }}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{
                          background:
                            project.completionCard?.finish === 'gold'
                              ? 'linear-gradient(135deg, #F4E2BC 0%, #CCA460 100%)'
                              : project.completionCard?.finish === 'holographic'
                              ? 'linear-gradient(135deg, #96C7FA 0%, #D5AEFA 50%, #92E0D4 100%)'
                              : 'linear-gradient(135deg, #ECEDF0 0%, #BFC4CE 100%)',
                          boxShadow: 'inset 0 0 0 0.5px rgba(0,0,0,0.12)',
                        }}
                      />
                      <Sparkles
                        size={12.5}
                        strokeWidth={1.75}
                        className="text-[#86868B] group-hover:text-[#0071E3] transition-colors"
                      />
                      <span>
                        {project.completionCard && !project.completionCard.revealed
                          ? '刮开收官纪念卡'
                          : '收官纪念卡'}
                      </span>
                      {project.completionCard?.serialCode && (
                        <span className="font-mono text-[11px] text-[#86868B] tabular-nums">
                          {project.completionCard.serialCode}
                        </span>
                      )}
                      {project.completionCard?.isMilestone && (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-[#FBF4E3] text-[#8A6019] px-1.5 py-0.5 text-[10px] font-semibold">
                          ★ 限定
                        </span>
                      )}
                    </button>
                  </div>
                )}
                <BorderGlow
                  borderRadius={16}
                  glowRadius={24}
                  animated
                >
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsFinalDragging(true);
                  }}
                  onDragLeave={() => setIsFinalDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsFinalDragging(false);
                    void handleFinalFileUpload(e.dataTransfer.files);
                  }}
                  className={`rounded-[15px] overflow-hidden transition-colors ${
                    isFinalDragging
                      ? 'bg-[#EBF4FF]/50 border border-dashed border-[#0071E3]'
                      : 'bg-[#F5F5F7]/60'
                  }`}
                >
                  {deliverable?.mediaUrl ? (
                    <div>
                      <div className="aspect-[16/9] bg-[#141517] relative flex items-center justify-center overflow-hidden">
                        {deliverable.mediaType === 'video' ? (
                          <video
                            src={deliverable.mediaUrl}
                            controls
                            playsInline
                            className="w-full h-full object-contain"
                          />
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              onOpenQuickLook(
                                [
                                  {
                                    id: `final-${project.id}`,
                                    title:
                                      deliverable.mediaName ||
                                      `${project.name} · 最终成片`,
                                    subtitle: `成片归档 · ${deliverable.uploadedAt}`,
                                    ratio: '最终交付画幅',
                                    src: deliverable.mediaUrl,
                                  },
                                ],
                                0
                              )
                            }
                            className="w-full h-full cursor-zoom-in"
                          >
                            <img
                              src={deliverable.mediaUrl}
                              alt={deliverable.mediaName}
                              className="w-full h-full object-contain bg-[#F5F5F7]"
                            />
                          </button>
                        )}
                      </div>

                      <div
                        className="px-5 py-3.5 bg-white flex flex-wrap items-center justify-between gap-3"
                        style={{ borderTop: '1px solid rgba(0, 0, 0, 0.06)' }}
                      >
                        <div className="min-w-0">
                          <div className="text-[13.5px] font-medium text-[#1D1D1F] truncate">
                            {deliverable.mediaName || '最终成片文件'}
                          </div>
                          <div className="text-[12px] text-[#86868B] tabular-nums">
                            {deliverable.mediaType === 'video'
                              ? '本地视频成片 · 已持久化保存'
                              : '高清成片定稿 · 点击画面可放大预览'}{' '}
                            · 归档于 {deliverable.uploadedAt}
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => finalFileInputRef.current?.click()}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F5F5F7] hover:bg-black/[0.06] text-[12px] font-medium text-[#1D1D1F] transition-colors cursor-pointer"
                          >
                            <Upload size={13.5} strokeWidth={1.75} />
                            <span>替换成片</span>
                          </button>
                          <button
                            type="button"
                            onClick={handleClearFinalMedia}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium text-[#86868B] hover:text-[#D93025] hover:bg-[#FDECEC] transition-colors cursor-pointer"
                          >
                            <Trash2 size={13.5} strokeWidth={1.75} />
                            <span>移除成片</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div
                      onClick={() => finalFileInputRef.current?.click()}
                      className="py-20 px-6 text-center cursor-pointer hover:bg-black/[0.015] transition-colors"
                    >
                      <div className="w-12 h-12 rounded-2xl bg-white hairline-border mx-auto mb-4 flex items-center justify-center text-[#86868B]">
                        <Upload size={20} strokeWidth={1.75} />
                      </div>
                      <h3 className="text-[15px] font-medium text-[#1D1D1F]">
                        拖拽或点击上传最终成片
                      </h3>
                      <p className="mt-1.5 text-[13px] text-[#86868B] max-w-[400px] mx-auto">
                        支持上传 150MB 以内本地 MP4 / MOV 审片视频直接播放，或上传高清定稿大图（自动持久保存在本地数据库）
                      </p>
                    </div>
                  )}

                  <input
                    ref={finalFileInputRef}
                    type="file"
                    accept="video/*,image/*"
                    onChange={(e) => {
                      void handleFinalFileUpload(e.target.files);
                      e.target.value = '';
                    }}
                    className="hidden"
                  />
                </div>
                </BorderGlow>

                {finalUploadError && (
                  <div className="rounded-xl bg-[#FFF4E5] text-[#B25E09] px-4 py-3 text-[13px] font-medium">
                    {finalUploadError}
                  </div>
                )}

                <BorderGlow borderRadius={12} innerClassName="p-6 space-y-5">
                  <div>
                    <label className="block text-[12px] font-medium text-[#86868B] mb-2">
                      成片交付链接（网盘 / 审片室 / 上线地址）
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={deliverable?.deliveryLink ?? ''}
                        onChange={(e) =>
                          handleFinalFieldChange('deliveryLink', e.target.value)
                        }
                        placeholder="粘贴最终交付或上线链接…"
                        className="flex-1 rounded-lg bg-[#F5F5F7]/70 focus:bg-white px-3.5 py-2 text-[13.5px] text-[#1D1D1F] placeholder:text-[#AEAEB2] hairline-border focus:outline-none focus:border-[#0071E3] transition-colors"
                      />
                      {deliverable?.deliveryLink && (
                        <button
                          type="button"
                          onClick={() =>
                            onReferenceLinkClick(deliverable.deliveryLink)
                          }
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-[#F5F5F7] hover:bg-black/[0.06] text-[12.5px] font-medium text-[#1D1D1F] transition-colors cursor-pointer shrink-0"
                        >
                          <span>打开</span>
                          <ArrowUpRight size={14} strokeWidth={1.75} />
                        </button>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[12px] font-medium text-[#86868B] mb-2">
                      结项备注与复盘总结
                    </label>
                    <textarea
                      rows={4}
                      value={deliverable?.closingNote ?? ''}
                      onChange={(e) =>
                        handleFinalFieldChange('closingNote', e.target.value)
                      }
                      placeholder="记录本次项目的交付规格、主创团队鸣谢或创作复盘心得（也将呈现在年度总结项目陈列墙中）…"
                      className="w-full rounded-lg bg-[#F5F5F7]/70 focus:bg-white px-3.5 py-2.5 text-[14px] leading-[1.6] text-[#1D1D1F] placeholder:text-[#AEAEB2] hairline-border focus:outline-none focus:border-[#0071E3] resize-none transition-colors"
                    />
                  </div>
                </BorderGlow>
              </motion.div>
            ) : (
              /* C. 单分项历史时间轴（支持原地切换状态、编辑迭代说明与补充客户反馈留档） */
              <motion.div
                key={`timeline-${activeModule}`}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16 }}
              >
                <div className="mb-5 flex items-center justify-between">
                  <span className="text-[12.5px] text-[#86868B] tabular-nums">
                    「{activeModule}」分项 · 共 {filteredVersions.length}{' '}
                    个版本记录（点击状态胶囊可原地更新）
                  </span>
                  <button
                    type="button"
                    onClick={() => onDeleteModule(project.id, activeModule)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[12px] font-medium text-[#86868B] hover:text-[#D93025] hover:bg-[#FDECEC]/70 transition-colors cursor-pointer"
                  >
                    <Trash2 size={13} strokeWidth={1.75} />
                    <span>删除此分项</span>
                  </button>
                </div>

                {filteredVersions.length > 0 ? (
                  <div className="relative pl-7">
                    <div
                      className="absolute left-[7px] top-3 bottom-6 w-[1px]"
                      style={{ backgroundColor: 'rgba(0, 0, 0, 0.08)' }}
                    />

                    <AnimatedList
                      items={filteredVersions}
                      getKey={(snapshot) => snapshot.id}
                      enableArrowNavigation
                      listClassName="space-y-8"
                      ariaLabel={`${activeModule} 版本历史时间轴`}
                      renderItem={(snapshot, index) => {
                        const badge = resolveStatusMeta(
                          snapshot.status,
                          snapshot.customStatusLabel
                        );
                        const isLatest = index === 0;
                        const isEditingThis = editingVersionId === snapshot.id;
                        const isStatusMenuOpen =
                          statusMenuVersionId === snapshot.id;

                        return (
                          <div className="relative">
                            <span
                              className={`absolute -left-7 top-6 w-[15px] h-[15px] rounded-full flex items-center justify-center bg-white ${
                                isLatest ? 'ring-2 ring-[#0071E3]/20' : ''
                              }`}
                            >
                              <span
                                className={`w-[7px] h-[7px] rounded-full ${
                                  isLatest ? 'bg-[#0071E3]' : 'bg-[#D1D1D6]'
                                }`}
                              />
                            </span>

                            <BorderGlow
                              borderRadius={12}
                              className="group"
                              innerClassName="p-6"
                            >
                              {/* 头部：版本号 + 分项 + 日期 + 可直接点击切换的状态胶囊 + 编辑/删除 */}
                              <div className="flex flex-wrap items-center justify-between gap-3">
                                <div className="flex flex-wrap items-center gap-2.5">
                                  {isEditingThis ? (
                                    <input
                                      type="text"
                                      value={verLabelDraft}
                                      onChange={(e) =>
                                        setVerLabelDraft(e.target.value)
                                      }
                                      className="w-[76px] font-mono tabular-nums text-[13.5px] font-semibold text-[#1D1D1F] bg-[#F5F5F7] px-2.5 py-0.5 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#0071E3]"
                                    />
                                  ) : (
                                    <span className="font-mono tabular-nums text-[14px] font-semibold text-[#1D1D1F] bg-[#F5F5F7] px-2.5 py-0.5 rounded-lg">
                                      {snapshot.version}
                                    </span>
                                  )}
                                  <span
                                    className="text-[12px] font-medium text-[#1D1D1F]/80 bg-white px-2.5 py-0.5 rounded-md"
                                    style={{
                                      border: '1px solid rgba(0, 0, 0, 0.08)',
                                    }}
                                  >
                                    {snapshot.module}
                                  </span>
                                  <span className="text-[13px] text-[#86868B] tabular-nums ml-0.5">
                                    {snapshot.date}
                                  </span>
                                </div>

                                <div className="flex items-center gap-1.5 relative">
                                  {/* 点击状态胶囊原地切换状态 */}
                                  <button
                                    type="button"
                                    title="点击切换版本状态"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setStatusMenuVersionId((prev) =>
                                        prev === snapshot.id
                                          ? null
                                          : snapshot.id
                                      );
                                    }}
                                    className="rounded-full px-2.5 py-0.5 text-[12px] font-medium transition-opacity hover:opacity-85 cursor-pointer"
                                    style={{
                                      backgroundColor: badge.bg,
                                      color: badge.text,
                                    }}
                                  >
                                    {badge.label}
                                  </button>

                                  <AnimatePresence>
                                    {isStatusMenuOpen && (
                                      <motion.div
                                        initial={{
                                          opacity: 0,
                                          scale: 0.95,
                                          y: -4,
                                        }}
                                        animate={{ opacity: 1, scale: 1, y: 0 }}
                                        exit={{
                                          opacity: 0,
                                          scale: 0.95,
                                          y: -4,
                                        }}
                                        transition={SPRING_TRANSITION}
                                        onClick={(e) => e.stopPropagation()}
                                        className="absolute right-0 top-8 z-30 glass-modal rounded-xl p-1.5 w-[132px] space-y-0.5"
                                      >
                                        {VERSION_STATUS_ORDER.map(
                                          (st: VersionStatus) => {
                                            const meta =
                                              VERSION_STATUS_META[st];
                                            const active =
                                              snapshot.status === st;
                                            return (
                                              <button
                                                key={st}
                                                type="button"
                                                onClick={() => {
                                                  onUpdateVersion(
                                                    project.id,
                                                    snapshot.id,
                                                    {
                                                      status: st,
                                                      customStatusLabel:
                                                        undefined,
                                                    }
                                                  );
                                                  setStatusMenuVersionId(null);
                                                }}
                                                className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[12px] font-medium hover:bg-black/[0.04] transition-colors cursor-pointer"
                                                style={{ color: meta.text }}
                                              >
                                                <span>{meta.label}</span>
                                                {active && (
                                                  <Check
                                                    size={12}
                                                    strokeWidth={2.2}
                                                  />
                                                )}
                                              </button>
                                            );
                                          }
                                        )}
                                      </motion.div>
                                    )}
                                  </AnimatePresence>

                                  {!isEditingThis && (
                                    <>
                                      <button
                                        type="button"
                                        title="编辑说明或补充客户反馈"
                                        aria-label="编辑此版本"
                                        onClick={() =>
                                          startEditVersion(snapshot)
                                        }
                                        className="w-7 h-7 rounded-lg flex items-center justify-center text-[#AEAEB2] hover:text-[#1D1D1F] hover:bg-black/[0.05] opacity-0 group-hover:opacity-100 transition-all cursor-pointer"
                                      >
                                        <Pencil size={13.5} strokeWidth={1.75} />
                                      </button>
                                      <button
                                        type="button"
                                        title="删除此版本快照"
                                        aria-label={`删除 ${snapshot.version}`}
                                        onClick={() =>
                                          onDeleteVersion(
                                            project.id,
                                            snapshot.id
                                          )
                                        }
                                        className="w-7 h-7 rounded-lg flex items-center justify-center text-[#AEAEB2] hover:text-[#D93025] hover:bg-[#FDECEC] opacity-0 group-hover:opacity-100 transition-all cursor-pointer"
                                      >
                                        <Trash2 size={14} strokeWidth={1.75} />
                                      </button>
                                    </>
                                  )}
                                </div>
                              </div>

                              {/* 中部：本版迭代说明（查看态 vs 行内编辑态） */}
                              {isEditingThis ? (
                                <div className="mt-4 space-y-3.5">
                                  <div>
                                    <label className="block text-[12px] font-medium text-[#86868B] mb-1">
                                      本版迭代说明
                                    </label>
                                    <textarea
                                      rows={3}
                                      autoFocus
                                      value={verSummaryDraft}
                                      onChange={(e) =>
                                        setVerSummaryDraft(e.target.value)
                                      }
                                      className="w-full rounded-lg bg-[#F5F5F7] px-3 py-2 text-[14px] leading-[1.6] text-[#1D1D1F] focus:outline-none focus:ring-1 focus:ring-[#0071E3] resize-none"
                                    />
                                  </div>

                                  <div className="rounded-xl bg-[#F5F5F7]/75 p-3.5 space-y-2">
                                    <div className="flex items-center justify-between gap-2">
                                      <label className="text-[12px] font-medium text-[#86868B]">
                                        客户反馈留档（留空则移除）
                                      </label>
                                      <input
                                        type="text"
                                        value={verFeedbackAuthorDraft}
                                        onChange={(e) =>
                                          setVerFeedbackAuthorDraft(
                                            e.target.value
                                          )
                                        }
                                        placeholder="反馈来源（如甲方总监）"
                                        className="w-[180px] rounded-md bg-white px-2 py-1 text-[12px] text-[#1D1D1F] hairline-border focus:outline-none focus:border-[#0071E3]"
                                      />
                                    </div>
                                    <textarea
                                      rows={2}
                                      value={verFeedbackContentDraft}
                                      onChange={(e) =>
                                        setVerFeedbackContentDraft(
                                          e.target.value
                                        )
                                      }
                                      placeholder="补录甲方或导演针对该版本的原始反馈意见…"
                                      className="w-full rounded-lg bg-white px-3 py-2 text-[13.5px] leading-[1.6] text-[#1D1D1F] hairline-border focus:outline-none focus:border-[#0071E3] resize-none"
                                    />
                                  </div>

                                  <div className="flex items-center justify-end gap-2">
                                    <button
                                      type="button"
                                      onClick={() => setEditingVersionId(null)}
                                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-[12.5px] font-medium text-[#86868B] hover:bg-black/[0.04] cursor-pointer"
                                    >
                                      <X size={13} strokeWidth={1.75} />
                                      <span>取消</span>
                                    </button>
                                    <button
                                      type="button"
                                      disabled={!verSummaryDraft.trim()}
                                      onClick={() =>
                                        handleSaveVersionEdit(snapshot)
                                      }
                                      className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-[#0071E3] hover:bg-[#0077ED] disabled:opacity-40 text-white text-[12.5px] font-medium cursor-pointer"
                                    >
                                      <Check size={13} strokeWidth={2} />
                                      <span>保存修改</span>
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <>
                                  <div className="mt-4">
                                    <div className="text-[12px] font-medium text-[#86868B] mb-1">
                                      本版迭代说明
                                    </div>
                                    <p className="text-[14px] leading-[1.6] text-[#1D1D1F]">
                                      {snapshot.summary}
                                    </p>
                                  </div>

                                  {snapshot.images.length > 0 &&
                                    (snapshot.status === 'rejected' ? (
                                      <div className="mt-5 space-y-3">
                                        {/* 客户打回专属 3D 揉纸解压彩蛋 */}
                                        <div className="relative rounded-xl bg-[#F5F5F7]/75 hairline-border overflow-hidden">
                                          <Suspense
                                            fallback={
                                              <div className="h-[240px] flex items-center justify-center text-[12px] text-[#AEAEB2]">
                                                正在载入 3D 揉纸画布…
                                              </div>
                                            }
                                          >
                                            <PaperCrumple
                                              src={snapshot.images[0].src}
                                              alt={snapshot.images[0].title}
                                              sceneHeight={240}
                                              width={320}
                                              height={200}
                                              releaseBehavior="restore"
                                              paperColor="#F5F5F7"
                                              shadowOpacity={0.12}
                                            />
                                          </Suspense>

                                          <button
                                            type="button"
                                            title="放大查看原图"
                                            aria-label="放大查看原图"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              onOpenQuickLook(
                                                snapshot.images,
                                                0
                                              );
                                            }}
                                            className="absolute top-3 right-3 w-7 h-7 rounded-full bg-white/80 hover:bg-white backdrop-blur-md hairline-border flex items-center justify-center text-[#86868B] hover:text-[#1D1D1F] transition-colors cursor-pointer z-10"
                                          >
                                            <Maximize2
                                              size={12.5}
                                              strokeWidth={1.75}
                                            />
                                          </button>

                                          <div
                                            className="pointer-events-none absolute bottom-3 right-3 px-2.5 py-1 rounded-full bg-white/78 backdrop-blur-md text-[11.5px] font-medium text-[#1D1D1F]/75 z-10"
                                            style={{
                                              border:
                                                '1px solid rgba(0, 0, 0, 0.07)',
                                              boxShadow:
                                                '0 2px 8px rgba(0, 0, 0, 0.06)',
                                            }}
                                          >
                                            按住可揉皱废稿解压
                                          </div>
                                        </div>

                                        {snapshot.images.length > 1 && (
                                          <div className="grid grid-cols-3 gap-3">
                                            {snapshot.images
                                              .slice(1)
                                              .map((img, extraIdx) => (
                                                <button
                                                  key={img.id}
                                                  type="button"
                                                  onClick={() =>
                                                    onOpenQuickLook(
                                                      snapshot.images,
                                                      extraIdx + 1
                                                    )
                                                  }
                                                  className="group/img relative aspect-[3/2] rounded-lg overflow-hidden bg-[#F5F5F7] hairline-border cursor-zoom-in text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0071E3]"
                                                >
                                                  <img
                                                    src={img.src}
                                                    alt={img.title}
                                                    className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover/img:scale-[1.03]"
                                                  />
                                                  <div className="absolute inset-x-0 bottom-0 px-2.5 py-2 bg-gradient-to-t from-black/55 to-transparent opacity-0 group-hover/img:opacity-100 transition-opacity duration-200">
                                                    <span className="block text-[11px] font-medium text-white truncate">
                                                      {img.title}
                                                    </span>
                                                  </div>
                                                </button>
                                              ))}
                                          </div>
                                        )}
                                      </div>
                                    ) : (
                                      <div className="mt-5 grid grid-cols-3 gap-3">
                                        {snapshot.images.map((img, imgIdx) => (
                                          <button
                                            key={img.id}
                                            type="button"
                                            onClick={() =>
                                              onOpenQuickLook(
                                                snapshot.images,
                                                imgIdx
                                              )
                                            }
                                            className="group/img relative aspect-[3/2] rounded-lg overflow-hidden bg-[#F5F5F7] hairline-border cursor-zoom-in text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0071E3]"
                                          >
                                            <img
                                              src={img.src}
                                              alt={img.title}
                                              className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover/img:scale-[1.03]"
                                            />
                                            <div className="absolute inset-x-0 bottom-0 px-2.5 py-2 bg-gradient-to-t from-black/55 to-transparent opacity-0 group-hover/img:opacity-100 transition-opacity duration-200">
                                              <span className="block text-[11px] font-medium text-white truncate">
                                                {img.title}
                                              </span>
                                            </div>
                                          </button>
                                        ))}
                                      </div>
                                    ))}

                                  {((snapshot.attachments &&
                                    snapshot.attachments.length > 0) ||
                                    snapshot.links.length > 0) && (
                                    <div className="mt-4 flex flex-wrap gap-2">
                                      {snapshot.attachments?.map((att) => {
                                        const isVideo =
                                          att.mimeType.startsWith('video/');
                                        const isPdf =
                                          att.mimeType.includes('pdf');
                                        return (
                                          <a
                                            key={att.id}
                                            href={att.url ?? '#'}
                                            target={
                                              att.url ? '_blank' : undefined
                                            }
                                            rel="noreferrer"
                                            onClick={(e) => {
                                              if (!att.url) {
                                                e.preventDefault();
                                                onReferenceLinkClick(att.name);
                                              }
                                            }}
                                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#F5F5F7] hover:bg-black/[0.06] text-[12px] font-medium text-[#1D1D1F] transition-colors"
                                          >
                                            {isVideo ? (
                                              <Film
                                                size={14}
                                                strokeWidth={1.75}
                                                className="text-[#86868B] shrink-0"
                                              />
                                            ) : isPdf ? (
                                              <FileText
                                                size={14}
                                                strokeWidth={1.75}
                                                className="text-[#86868B] shrink-0"
                                              />
                                            ) : (
                                              <Paperclip
                                                size={14}
                                                strokeWidth={1.75}
                                                className="text-[#86868B] shrink-0"
                                              />
                                            )}
                                            <span>{att.name}</span>
                                            <span className="text-[11px] text-[#AEAEB2] tabular-nums">
                                              {att.sizeLabel}
                                            </span>
                                          </a>
                                        );
                                      })}

                                      {snapshot.links.map((link) => (
                                        <a
                                          key={link.id}
                                          href={link.url}
                                          onClick={(e) => {
                                            e.preventDefault();
                                            onReferenceLinkClick(link.label);
                                          }}
                                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#F5F5F7] hover:bg-black/[0.06] text-[12px] font-medium text-[#1D1D1F] transition-colors"
                                        >
                                          <Link2
                                            size={14}
                                            strokeWidth={1.75}
                                            className="text-[#86868B] shrink-0"
                                          />
                                          <span>{link.label}</span>
                                          <ArrowUpRight
                                            size={13}
                                            strokeWidth={1.75}
                                            className="text-[#AEAEB2] shrink-0"
                                          />
                                        </a>
                                      ))}
                                    </div>
                                  )}

                                  {snapshot.clientFeedback ? (
                                    <BorderGlow
                                      borderRadius={12}
                                      backgroundColor="#F5F5F7"
                                      glowRadius={16}
                                      glowIntensity={0.34}
                                      fillOpacity={0.09}
                                      className="mt-5"
                                      style={{
                                        borderLeft: '3px solid #6E8CA0',
                                      }}
                                      innerClassName="px-4 py-3.5"
                                    >
                                      <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                                        <div className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#1D1D1F]">
                                          <MessageSquareText
                                            size={13.5}
                                            strokeWidth={1.75}
                                            className="text-[#6E8CA0]"
                                          />
                                          <span>客户反馈留档</span>
                                          <span className="text-[#AEAEB2]">
                                            ·
                                          </span>
                                          <span className="text-[#86868B] font-normal">
                                            {snapshot.clientFeedback.author}
                                          </span>
                                        </div>
                                        <span className="text-[12px] text-[#86868B] tabular-nums">
                                          {snapshot.clientFeedback.date}
                                        </span>
                                      </div>
                                      <p className="text-[13.5px] leading-[1.6] text-[#1D1D1F]/88">
                                        “{snapshot.clientFeedback.content}”
                                      </p>
                                    </BorderGlow>
                                  ) : (
                                    <div className="mt-4 pt-3 opacity-0 group-hover:opacity-100 transition-opacity" style={{ borderTop: '1px solid rgba(0,0,0,0.05)' }}>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          startEditVersion(snapshot)
                                        }
                                        className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#86868B] hover:text-[#0071E3] transition-colors cursor-pointer"
                                      >
                                        <MessageSquareText
                                          size={13}
                                          strokeWidth={1.75}
                                        />
                                        <span>+ 补充客户反馈留档</span>
                                      </button>
                                    </div>
                                  )}
                                </>
                              )}
                            </BorderGlow>
                          </div>
                        );
                      }}
                    />
                  </div>
                ) : (
                  <BorderGlow
                    borderRadius={16}
                    backgroundColor="#F5F5F7"
                    innerClassName="py-16 px-6 text-center items-center"
                  >
                    <div className="w-10 h-10 rounded-xl bg-white hairline-border mx-auto mb-3.5 flex items-center justify-center text-[#86868B]">
                      <Layers size={18} strokeWidth={1.75} />
                    </div>
                    <p className="text-[14px] font-medium text-[#1D1D1F]">
                      「{activeModule}」分项下暂无版本记录
                    </p>
                    <p className="mt-1 text-[13px] text-[#86868B]">
                      记录首版方案、导入参考图或附件，沉淀清晰的迭代脉络
                    </p>
                    <button
                      type="button"
                      onClick={() => onOpenNewVersion(activeModule)}
                      className="mt-5 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0071E3] hover:bg-[#0077ED] text-white text-[13px] font-medium transition-colors cursor-pointer"
                    >
                      <Plus size={15} strokeWidth={1.75} />
                      <span>为「{activeModule}」记录 V1</span>
                    </button>
                  </BorderGlow>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>
    </div>
  );
}
