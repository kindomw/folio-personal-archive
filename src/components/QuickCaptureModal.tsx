import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Clock,
  CornerDownLeft,
  Layers,
  Search,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { CreativeProject, SPRING_TRANSITION, TaskItem } from '../types';
import { BorderGlow } from './BorderGlow';
import { ProjectIconGlyph } from './ProjectIcon';
import { AnimatedList } from './micro/AnimatedList';

interface QuickCaptureModalProps {
  isOpen: boolean;
  projects: CreativeProject[];
  tasks: TaskItem[];
  defaultProjectId: string;
  onClose: () => void;
  onSubmit: (title: string, projectId: string) => void;
  onOpenProject: (projectId: string) => void;
  onOpenProjectModule: (projectId: string, moduleName: string) => void;
}

interface SearchShortcutItem {
  id: string;
  kind: 'project' | 'version' | 'task';
  title: string;
  subtitle: string;
  badge?: string;
  project?: CreativeProject;
  moduleName?: string;
}

export function QuickCaptureModal({
  isOpen,
  projects,
  tasks,
  defaultProjectId,
  onClose,
  onSubmit,
  onOpenProject,
  onOpenProjectModule,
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

  const projectMap = useMemo(
    () => new Map(projects.map((p) => [p.id, p])),
    [projects]
  );

  // 搜索与历史快捷列表（空输入展示最近项目/版本/待办，输入关键词实时检索）
  const shortcutItems = useMemo<SearchShortcutItem[]>(() => {
    const q = text.trim().toLowerCase();
    const list: SearchShortcutItem[] = [];

    for (const p of projects) {
      const matchesProject =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q);
      if (matchesProject) {
        list.push({
          id: `proj-${p.id}`,
          kind: 'project',
          title: p.name,
          subtitle: p.completed
            ? `已完结 · 共 ${p.versions.length} 版`
            : `${p.modules.length} 个分项 · 最近更新 ${p.updatedAt}`,
          badge: p.completed ? '已完结' : '项目',
          project: p,
        });
      }

      for (const v of p.versions.slice(0, q ? 8 : 2)) {
        const matchesVer =
          !q ||
          v.module.toLowerCase().includes(q) ||
          v.version.toLowerCase().includes(q) ||
          v.summary.toLowerCase().includes(q) ||
          p.name.toLowerCase().includes(q);
        if (matchesVer && (q || !p.completed)) {
          list.push({
            id: `ver-${p.id}-${v.id}`,
            kind: 'version',
            title: `${v.module} · ${v.version}`,
            subtitle: `${p.name} — ${v.summary}`,
            badge: v.date,
            project: p,
            moduleName: v.module,
          });
        }
      }
    }

    for (const t of tasks.slice(0, q ? 12 : 3)) {
      const proj = projectMap.get(t.projectId);
      const matchesTask =
        !q ||
        t.title.toLowerCase().includes(q) ||
        (proj?.name.toLowerCase().includes(q) ?? false);
      if (matchesTask) {
        list.push({
          id: `task-${t.id}`,
          kind: 'task',
          title: t.title,
          subtitle: proj ? `关联项目：${proj.name}` : '个人待办',
          badge: t.column === 'today' ? '今日聚焦' : t.column === 'waiting' ? '等反馈' : '待办池',
          project: proj,
        });
      }
    }

    return list.slice(0, 10);
  }, [text, projects, tasks, projectMap]);

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;
    onSubmit(trimmed, selectedProjectId);
    setText('');
    onClose();
  };

  const handleSelectShortcut = (item: SearchShortcutItem) => {
    if (item.kind === 'version' && item.project && item.moduleName) {
      onOpenProjectModule(item.project.id, item.moduleName);
      onClose();
      return;
    }
    if (item.project) {
      onOpenProject(item.project.id);
      onClose();
    }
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
          className="fixed inset-0 z-50 flex items-start justify-center pt-[14vh] px-4 bg-black/18 backdrop-blur-[3px]"
        >
          <motion.form
            key="cmdk-box"
            onSubmit={handleFormSubmit}
            onClick={(e) => e.stopPropagation()}
            initial={{ opacity: 0, scale: 0.98, y: -6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: -6 }}
            transition={SPRING_TRANSITION}
            className="w-full max-w-[580px]"
          >
            <BorderGlow
              surface="modal"
              borderRadius={16}
              innerClassName="overflow-hidden"
            >
              {/* 主输入区（macOS 聚焦搜索 + 快速记录） */}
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
                  placeholder="速记一条灵感/待办，或输入关键词搜索项目与版本…"
                  className="w-full bg-transparent text-[15px] text-[#1D1D1F] placeholder:text-[#AEAEB2] focus:outline-none"
                />
              </div>

              {/* 搜索结果与历史快捷列表（AnimatedList 浅色微弹簧 + 上下渐隐遮罩 + 键盘方向键） */}
              {shortcutItems.length > 0 && (
                <div
                  className="px-3.5 py-2.5 bg-white/85"
                  style={{ borderTop: '1px solid rgba(0, 0, 0, 0.06)' }}
                >
                  <div className="px-2 pb-1.5 flex items-center justify-between text-[11px] font-medium text-[#86868B]">
                    <span>{text.trim() ? '匹配结果' : '最近项目与快捷跳转'}</span>
                    <span className="tabular-nums text-[#AEAEB2]">
                      ↑↓ 切换 · 点击直达
                    </span>
                  </div>

                  <AnimatedList
                    items={shortcutItems}
                    getKey={(item) => item.id}
                    maxHeight={232}
                    showGradients
                    enableArrowNavigation
                    stagger={0.03}
                    listClassName="space-y-1"
                    onItemSelect={handleSelectShortcut}
                    ariaLabel="快速搜索与历史快捷列表"
                    renderItem={(item) => (
                      <div className="px-2.5 py-2 rounded-xl flex items-center justify-between gap-3 cursor-pointer">
                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                          {item.project ? (
                            <span className="w-6 h-6 rounded-lg bg-[#F5F5F7] flex items-center justify-center shrink-0">
                              <ProjectIconGlyph
                                icon={item.project.icon}
                                customIcon={item.project.customIcon}
                                color={item.project.dotColor}
                                size={13}
                              />
                            </span>
                          ) : item.kind === 'version' ? (
                            <span className="w-6 h-6 rounded-lg bg-[#F5F5F7] text-[#86868B] flex items-center justify-center shrink-0">
                              <Layers size={13} strokeWidth={1.75} />
                            </span>
                          ) : (
                            <span className="w-6 h-6 rounded-lg bg-[#F5F5F7] text-[#86868B] flex items-center justify-center shrink-0">
                              <Clock size={13} strokeWidth={1.75} />
                            </span>
                          )}

                          <div className="min-w-0 flex-1">
                            <div className="text-[13px] font-medium text-[#1D1D1F] truncate">
                              {item.title}
                            </div>
                            <div className="text-[11.5px] text-[#86868B] truncate">
                              {item.subtitle}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {item.badge && (
                            <span className="px-2 py-0.5 rounded-full bg-black/[0.045] text-[11px] font-medium text-[#86868B] tabular-nums">
                              {item.badge}
                            </span>
                          )}
                          <ArrowUpRight
                            size={13}
                            strokeWidth={1.75}
                            className="text-[#AEAEB2]"
                          />
                        </div>
                      </div>
                    )}
                  />
                </div>
              )}

              {/* 底部归属项目快速选择与回车提示 */}
              <div
                className="px-5 py-3 flex flex-wrap items-center justify-between gap-2 bg-black/[0.02]"
                style={{ borderTop: '1px solid rgba(0, 0, 0, 0.06)' }}
              >
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[12px] text-[#86868B] mr-1">
                    归属项目
                  </span>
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
                  <CornerDownLeft
                    size={13}
                    strokeWidth={1.75}
                    className="text-[#AEAEB2]"
                  />
                </div>
              </div>
            </BorderGlow>
          </motion.form>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
