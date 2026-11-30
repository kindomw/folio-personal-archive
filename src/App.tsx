import {
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Check } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { INITIAL_PROJECTS, INITIAL_TASKS } from './data/mockData';
import {
  ActiveRoute,
  COMPLETION_QUOTES,
  CompletionCardData,
  CreativeProject,
  CustomProjectIcon,
  FileAttachment,
  FinalDeliverable,
  PROJECT_TEMPLATES,
  ProjectIconId,
  ProjectTemplateId,
  ReferenceImage,
  SPRING_TRANSITION,
  ScratchFinish,
  TaskColumn,
  TaskItem,
  VersionSnapshot,
  VersionStatus,
  WorkbenchTab,
} from './types';
import { Sidebar } from './components/Sidebar';
import { WorkbenchView } from './components/WorkbenchView';
import {
  ALL_MODULES_KEY,
  FINAL_CUT_KEY,
  VersionBoardView,
} from './components/VersionBoardView';
import { QuickLookModal } from './components/QuickLookModal';
import { QuickCaptureModal } from './components/QuickCaptureModal';
import { NewVersionModal } from './components/NewVersionModal';
import { NewProjectModal } from './components/NewProjectModal';
import { ProjectCompleteModal } from './components/ProjectCompleteModal';
import { DataBackupModal } from './components/DataBackupModal';
import { ConfirmDialog, ConfirmState } from './components/ConfirmDialog';
import {
  ColorPickerAnchor,
  ColorPickerPopover,
} from './components/ColorPickerPopover';
import {
  getLunarYearId,
  getNowDateTime,
  getTodayISO,
} from './utils/dateUtils';
import {
  deriveProjectFollowUps,
  getNextQuickStatus,
} from './utils/projectFollowUps';
import {
  PersistedWorkspace,
  clearAllPersistedData,
  loadPersistedWorkspace,
  savePersistedWorkspace,
} from './utils/storage';

// 按需代码分包：年度总结视图仅在访问时加载，降低首屏体积
const AnnualSummaryView = lazy(() =>
  import('./components/AnnualSummaryView').then((m) => ({
    default: m.AnnualSummaryView,
  }))
);

interface ToastState {
  message: string;
  undoLabel?: string;
  onUndo?: () => void;
}

/** 按需加载 canvas-confetti，呈现克制的香槟金、Apple 蓝与银白礼花动效 */
async function fireRefinedConfetti() {
  const { default: confetti } = await import('canvas-confetti');
  const colors = ['#D4B483', '#E8D5B5', '#0071E3', '#86B8F2', '#D1D1D6', '#FFFFFF'];

  confetti({
    particleCount: 55,
    spread: 62,
    startVelocity: 32,
    gravity: 0.9,
    ticks: 190,
    scalar: 0.85,
    origin: { x: 0.56, y: 0.42 },
    colors,
  });

  window.setTimeout(() => {
    confetti({
      particleCount: 30,
      angle: 60,
      spread: 48,
      startVelocity: 26,
      gravity: 0.95,
      scalar: 0.8,
      origin: { x: 0.34, y: 0.5 },
      colors,
    });
    confetti({
      particleCount: 30,
      angle: 120,
      spread: 48,
      startVelocity: 26,
      gravity: 0.95,
      scalar: 0.8,
      origin: { x: 0.78, y: 0.5 },
      colors,
    });
  }, 160);
}

export default function App() {
  const [projects, setProjects] = useState<CreativeProject[]>(INITIAL_PROJECTS);
  const [tasks, setTasks] = useState<TaskItem[]>(INITIAL_TASKS);
  const [activeRoute, setActiveRoute] = useState<ActiveRoute>({
    type: 'workbench',
  });
  const [workbenchTab, setWorkbenchTab] = useState<WorkbenchTab>('focus');
  const [selectedLunarYear, setSelectedLunarYear] = useState<string>(() =>
    getLunarYearId()
  );
  const [activeModuleByProject, setActiveModuleByProject] = useState<
    Record<string, string>
  >({});
  const [isDemoMode, setIsDemoMode] = useState(true);
  const [isHydrated, setIsHydrated] = useState(false);

  // 侧边栏折叠状态（小屏自动适配 + 手动折叠）
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  // QuickLook 状态
  const [quickLookImages, setQuickLookImages] = useState<ReferenceImage[]>([]);
  const [quickLookIndex, setQuickLookIndex] = useState<number | null>(null);

  // 弹窗状态
  const [isQuickCaptureOpen, setIsQuickCaptureOpen] = useState(false);
  const [isNewProjectOpen, setIsNewProjectOpen] = useState(false);
  const [isNewVersionOpen, setIsNewVersionOpen] = useState(false);
  const [isBackupModalOpen, setIsBackupModalOpen] = useState(false);
  const [newVersionDefaultModule, setNewVersionDefaultModule] = useState<
    string | undefined
  >(undefined);
  const [completedModalProjectId, setCompletedModalProjectId] = useState<
    string | null
  >(null);
  const [completedModalRevisit, setCompletedModalRevisit] = useState(false);
  const [confirmState, setConfirmState] = useState<ConfirmState | null>(null);

  // 项目自由换色/换图案 Popover 锚点
  const [colorPickerAnchor, setColorPickerAnchor] =
    useState<ColorPickerAnchor | null>(null);

  // 底部极简轻提示
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const saveTimerRef = useRef<number | null>(null);

  const showToast = useCallback(
    (message: string, options?: { undoLabel?: string; onUndo?: () => void }) => {
      setToast({
        message,
        undoLabel: options?.undoLabel,
        onUndo: options?.onUndo,
      });
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
      toastTimerRef.current = window.setTimeout(
        () => {
          setToast(null);
        },
        options?.onUndo ? 4200 : 2400
      );
    },
    []
  );

  // 启动时从 IndexedDB 恢复本地持久化数据（含图片/视频/自定义图标）
  useEffect(() => {
    let mounted = true;
    loadPersistedWorkspace().then((saved) => {
      if (!mounted) return;
      if (saved) {
        setProjects(saved.projects);
        setTasks(saved.tasks);
        setActiveModuleByProject(saved.activeModuleByProject ?? {});
        setIsDemoMode(Boolean(saved.isDemoMode));
      }
      setIsHydrated(true);
    });
    return () => {
      mounted = false;
    };
  }, []);

  // 状态变更防抖自动写入 IndexedDB
  useEffect(() => {
    if (!isHydrated) return;
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(() => {
      void savePersistedWorkspace({
        projects,
        tasks,
        activeModuleByProject,
        isDemoMode,
      });
    }, 220);
    return () => {
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    };
  }, [isHydrated, projects, tasks, activeModuleByProject, isDemoMode]);

  // 全局监听 Cmd+K / Ctrl+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsQuickCaptureOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleToggleTaskComplete = useCallback((taskId: string) => {
    setTasks((prev) =>
      prev.map((task) =>
        task.id === taskId ? { ...task, completed: !task.completed } : task
      )
    );
  }, []);

  const handleToggleTaskStatus = useCallback((taskId: string) => {
    const today = getTodayISO();
    setTasks((prev) =>
      prev.map((task) => {
        if (task.id !== taskId) return task;
        const nextStatus = task.workStatus === 'doing' ? 'waiting' : 'doing';
        return {
          ...task,
          workStatus: nextStatus,
          waitingSince:
            nextStatus === 'waiting' ? (task.waitingSince ?? today) : undefined,
          waitingDays:
            nextStatus === 'waiting' ? (task.waitingDays ?? 1) : task.waitingDays,
        };
      })
    );
  }, []);

  // 看板三栏拖拽流转
  const handleMoveTaskColumn = useCallback(
    (taskId: string, targetColumn: TaskColumn) => {
      const today = getTodayISO();
      setTasks((prev) =>
        prev.map((task) => {
          if (task.id !== taskId || task.column === targetColumn) return task;
          if (targetColumn === 'waiting') {
            return {
              ...task,
              column: targetColumn,
              workStatus: 'waiting',
              waitingSince: task.waitingSince ?? today,
              waitingDays: task.waitingDays ?? 1,
            };
          }
          return {
            ...task,
            column: targetColumn,
          };
        })
      );
    },
    []
  );

  // 任务标题行内编辑
  const handleUpdateTaskTitle = useCallback(
    (taskId: string, newTitle: string) => {
      setTasks((prev) =>
        prev.map((t) => (t.id === taskId ? { ...t, title: newTitle } : t))
      );
    },
    []
  );

  // 看板栏底快捷新增任务
  const handleAddTaskInColumn = useCallback(
    (column: TaskColumn, title: string, projectId: string) => {
      const today = getTodayISO();
      const newTask: TaskItem = {
        id: `task-${Date.now()}`,
        title,
        projectId,
        column,
        workStatus: column === 'waiting' ? 'waiting' : 'doing',
        waitingSince: column === 'waiting' ? today : undefined,
        waitingDays: column === 'waiting' ? 1 : undefined,
      };
      setTasks((prev) => [...prev, newTask]);
      setIsDemoMode(false);
    },
    []
  );

  const handleDeleteTask = useCallback(
    (taskId: string) => {
      const removedIndex = tasks.findIndex((t) => t.id === taskId);
      if (removedIndex === -1) return;
      const removed = tasks[removedIndex];
      setTasks((prev) => prev.filter((t) => t.id !== taskId));
      showToast('已删除任务', {
        undoLabel: '撤销',
        onUndo: () => {
          setTasks((prev) => {
            const copy = [...prev];
            copy.splice(Math.min(removedIndex, copy.length), 0, removed);
            return copy;
          });
          setToast(null);
        },
      });
    },
    [tasks, showToast]
  );

  const handleSelectWorkbenchTab = useCallback((tab: WorkbenchTab) => {
    setActiveRoute({ type: 'workbench' });
    setWorkbenchTab(tab);
  }, []);

  const handleOpenProject = useCallback((projectId: string) => {
    setActiveRoute({ type: 'project', projectId });
  }, []);

  const handleOpenProjectModule = useCallback(
    (projectId: string, moduleName: string) => {
      setActiveModuleByProject((prev) => ({
        ...prev,
        [projectId]: moduleName,
      }));
      setActiveRoute({ type: 'project', projectId });
    },
    []
  );

  // 工作台直接将某条项目实时跟进项标为「最终定稿」（支持撤销）
  const handleCompleteProjectFollowUp = useCallback(
    (projectId: string, versionId: string) => {
      const targetProj = projects.find((p) => p.id === projectId);
      const targetVer = targetProj?.versions.find((v) => v.id === versionId);
      if (!targetProj || !targetVer) return;

      const prevStatus = targetVer.status;
      const prevDeferred = targetVer.deferred;

      setProjects((prev) =>
        prev.map((proj) =>
          proj.id === projectId
            ? {
                ...proj,
                updatedAt: getTodayISO(),
                versions: proj.versions.map((v) =>
                  v.id === versionId
                    ? { ...v, status: 'approved', deferred: false }
                    : v
                ),
              }
            : proj
        )
      );

      showToast(
        `已将「${targetProj.name} · ${targetVer.module}」标为最终定稿`,
        {
          undoLabel: '撤销',
          onUndo: () => {
            setProjects((prev) =>
              prev.map((proj) =>
                proj.id === projectId
                  ? {
                      ...proj,
                      versions: proj.versions.map((v) =>
                        v.id === versionId
                          ? { ...v, status: prevStatus, deferred: prevDeferred }
                          : v
                      ),
                    }
                  : proj
              )
            );
            setToast(null);
          },
        }
      );
    },
    [projects, showToast]
  );

  // 工作台点击状态胶囊快速流转项目版本状态
  const handleCycleProjectFollowUpStatus = useCallback(
    (projectId: string, versionId: string) => {
      const targetProj = projects.find((p) => p.id === projectId);
      const targetVer = targetProj?.versions.find((v) => v.id === versionId);
      if (!targetProj || !targetVer) return;

      const nextStatus = getNextQuickStatus(targetVer.status);
      const today = getTodayISO();

      setProjects((prev) =>
        prev.map((proj) =>
          proj.id === projectId
            ? {
                ...proj,
                updatedAt: today,
                versions: proj.versions.map((v) =>
                  v.id === versionId
                    ? {
                        ...v,
                        status: nextStatus,
                        date: nextStatus === 'client_reviewing' ? today : v.date,
                        deferred: false,
                      }
                    : v
                ),
              }
            : proj
        )
      );

      showToast(
        nextStatus === 'client_reviewing'
          ? `「${targetVer.module}」已同步至看板「等反馈」`
          : `「${targetVer.module}」已切换为修改中`
      );
    },
    [projects, showToast]
  );

  // 推进看板三栏拖拽项目同步卡片：实时回写对应项目版本状态
  const handleMoveProjectFollowUpColumn = useCallback(
    (projectId: string, versionId: string, targetColumn: TaskColumn) => {
      const today = getTodayISO();
      setProjects((prev) =>
        prev.map((proj) => {
          if (proj.id !== projectId) return proj;
          return {
            ...proj,
            updatedAt: today,
            versions: proj.versions.map((v) => {
              if (v.id !== versionId) return v;
              if (targetColumn === 'waiting') {
                return {
                  ...v,
                  status: 'client_reviewing',
                  date: v.status === 'client_reviewing' ? v.date : today,
                  deferred: false,
                };
              }
              if (targetColumn === 'backlog') {
                return {
                  ...v,
                  deferred: true,
                };
              }
              return {
                ...v,
                status:
                  v.status === 'client_reviewing' ? 'in_progress' : v.status,
                deferred: false,
              };
            }),
          };
        })
      );
    },
    []
  );

  const handleOpenProjectFinalCut = useCallback((projectId: string) => {
    setActiveModuleByProject((prev) => ({
      ...prev,
      [projectId]: FINAL_CUT_KEY,
    }));
    setActiveRoute({ type: 'project', projectId });
  }, []);

  const handleQuickCaptureSubmit = useCallback(
    (title: string, projectId: string) => {
      const newTask: TaskItem = {
        id: `task-${Date.now()}`,
        title,
        projectId,
        column: 'backlog',
        workStatus: 'doing',
      };
      setTasks((prev) => [newTask, ...prev]);
      setIsDemoMode(false);
      showToast('已添加到待办池');
    },
    [showToast]
  );

  const handleChangeProjectColor = useCallback(
    (projectId: string, colorHex: string) => {
      setProjects((prev) =>
        prev.map((p) => (p.id === projectId ? { ...p, dotColor: colorHex } : p))
      );
      setColorPickerAnchor((prev) =>
        prev && prev.projectId === projectId
          ? { ...prev, currentColor: colorHex }
          : prev
      );
    },
    []
  );

  const handleChangeProjectIcon = useCallback(
    (
      projectId: string,
      icon: ProjectIconId,
      customIcon?: CustomProjectIcon
    ) => {
      setProjects((prev) =>
        prev.map((p) =>
          p.id === projectId ? { ...p, icon, customIcon } : p
        )
      );
      setColorPickerAnchor((prev) =>
        prev && prev.projectId === projectId
          ? { ...prev, currentIcon: icon, currentCustomIcon: customIcon }
          : prev
      );
    },
    []
  );

  const handleUpdateProjectMeta = useCallback(
    (projectId: string, patch: { name: string; description: string }) => {
      setProjects((prev) =>
        prev.map((p) =>
          p.id === projectId
            ? { ...p, ...patch, updatedAt: getTodayISO() }
            : p
        )
      );
      showToast('已更新项目信息');
    },
    [showToast]
  );

  const handleCreateProject = useCallback(
    (payload: {
      name: string;
      description: string;
      dotColor: string;
      icon: ProjectIconId;
      customIcon?: CustomProjectIcon;
      templateId: ProjectTemplateId;
    }) => {
      const today = getTodayISO();
      const tpl =
        PROJECT_TEMPLATES.find((t) => t.id === payload.templateId) ??
        PROJECT_TEMPLATES[2];
      const newId = `proj-${Date.now()}`;
      const newProject: CreativeProject = {
        id: newId,
        name: payload.name,
        description: payload.description,
        dotColor: payload.dotColor,
        icon: payload.icon,
        customIcon: payload.customIcon,
        client: '个人项目',
        createdAt: today,
        updatedAt: today,
        modules: [...tpl.modules],
        versions: [],
        completed: false,
      };
      setProjects((prev) => [newProject, ...prev]);
      setActiveRoute({ type: 'project', projectId: newId });
      setActiveModuleByProject((prev) => ({
        ...prev,
        [newId]: ALL_MODULES_KEY,
      }));
      setIsDemoMode(false);
      showToast(`已创建项目「${payload.name}」`);
    },
    [showToast]
  );

  const handleDeleteProjectDirect = useCallback(
    (project: CreativeProject) => {
      setProjects((prev) => prev.filter((p) => p.id !== project.id));
      setTasks((prev) => prev.filter((t) => t.projectId !== project.id));
      setActiveRoute((prev) =>
        prev.type === 'project' && prev.projectId === project.id
          ? { type: 'workbench' }
          : prev
      );
      showToast(`已删除项目「${project.name}」`);
    },
    [showToast]
  );

  const handleRequestDeleteProject = useCallback(
    (project: CreativeProject) => {
      setConfirmState({
        title: `删除项目「${project.name}」？`,
        description: `该项目下的 ${project.versions.length} 个版本快照及相关任务将一并移除，此操作无法恢复。`,
        confirmLabel: '确认删除',
        onConfirm: () => handleDeleteProjectDirect(project),
      });
    },
    [handleDeleteProjectDirect]
  );

  const handleAddModule = useCallback(
    (projectId: string, moduleName: string) => {
      setProjects((prev) =>
        prev.map((proj) => {
          if (proj.id !== projectId) return proj;
          if (proj.modules.includes(moduleName)) return proj;
          return { ...proj, modules: [...proj.modules, moduleName] };
        })
      );
      setActiveModuleByProject((prev) => ({ ...prev, [projectId]: moduleName }));
      showToast(`已添加分项「${moduleName}」`);
    },
    [showToast]
  );

  const handleRequestDeleteModule = useCallback(
    (projectId: string, moduleName: string) => {
      const targetProj = projects.find((p) => p.id === projectId);
      const affectedCount =
        targetProj?.versions.filter((v) => v.module === moduleName).length ?? 0;

      setConfirmState({
        title: `删除分项「${moduleName}」？`,
        description:
          affectedCount > 0
            ? `该分项下包含 ${affectedCount} 条版本快照记录，删除分项后将同步清空这些记录。`
            : '删除后可随时通过「+ 添加分项」重新建立。',
        confirmLabel: '删除分项',
        onConfirm: () => {
          setProjects((prev) =>
            prev.map((proj) => {
              if (proj.id !== projectId) return proj;
              return {
                ...proj,
                modules: proj.modules.filter((m) => m !== moduleName),
                versions: proj.versions.filter((v) => v.module !== moduleName),
              };
            })
          );
          setActiveModuleByProject((prev) =>
            prev[projectId] === moduleName
              ? { ...prev, [projectId]: ALL_MODULES_KEY }
              : prev
          );
          showToast(`已删除分项「${moduleName}」`);
        },
      });
    },
    [projects, showToast]
  );

  const handleUpdateVersion = useCallback(
    (
      projectId: string,
      versionId: string,
      patch: Partial<VersionSnapshot>
    ) => {
      setProjects((prev) =>
        prev.map((proj) => {
          if (proj.id !== projectId) return proj;
          return {
            ...proj,
            updatedAt: getTodayISO(),
            versions: proj.versions.map((v) =>
              v.id === versionId ? { ...v, ...patch } : v
            ),
          };
        })
      );
    },
    []
  );

  const handleDeleteVersion = useCallback(
    (projectId: string, versionId: string) => {
      const targetProj = projects.find((p) => p.id === projectId);
      if (!targetProj) return;
      const idx = targetProj.versions.findIndex((v) => v.id === versionId);
      if (idx === -1) return;
      const removed = targetProj.versions[idx];

      setProjects((prev) =>
        prev.map((proj) =>
          proj.id === projectId
            ? {
                ...proj,
                versions: proj.versions.filter((v) => v.id !== versionId),
              }
            : proj
        )
      );

      showToast(`已删除 ${removed.module} · ${removed.version}`, {
        undoLabel: '撤销',
        onUndo: () => {
          setProjects((prev) =>
            prev.map((proj) => {
              if (proj.id !== projectId) return proj;
              const copy = [...proj.versions];
              copy.splice(Math.min(idx, copy.length), 0, removed);
              return { ...proj, versions: copy };
            })
          );
          setToast(null);
        },
      });
    },
    [projects, showToast]
  );

  const handleUpdateFinalDeliverable = useCallback(
    (projectId: string, deliverable: FinalDeliverable | undefined) => {
      setProjects((prev) =>
        prev.map((proj) =>
          proj.id === projectId
            ? { ...proj, updatedAt: getTodayISO(), finalDeliverable: deliverable }
            : proj
        )
      );
    },
    []
  );

  const buildCompletionCard = useCallback(
    (
      project: CreativeProject,
      allProjects: CreativeProject[],
      completedDate: string,
      initialRevealed: boolean
    ): CompletionCardData => {
      const year = completedDate.slice(0, 4) || String(new Date().getFullYear());
      const sameYearDoneCount = allProjects.filter(
        (p) =>
          p.id !== project.id &&
          p.completed &&
          (p.completedAt?.startsWith(year) ?? false)
      ).length;
      const completedOrderInYear = sameYearDoneCount + 1;
      const serialCode = `FOLIO-${year}-${String(completedOrderInYear).padStart(
        2,
        '0'
      )}`;

      // 解析完结日星期（本地日期，避免 UTC 时区偏移）
      const [yNum, mNum, dNum] = completedDate.split('-').map(Number);
      const localDate =
        yNum && mNum && dNum ? new Date(yNum, mNum - 1, dNum) : new Date();
      const isFriday = localDate.getDay() === 5;
      const isMilestoneCount =
        completedOrderInYear === 5 || completedOrderInYear === 10;
      const isMilestone = isFriday || isMilestoneCount;

      let finish: ScratchFinish = 'silver';
      let milestoneReason: string | undefined;
      if (isMilestoneCount && isFriday) {
        finish = 'holographic';
        milestoneReason = `周五 · 年度第 ${completedOrderInYear} 座里程碑`;
      } else if (isMilestoneCount) {
        finish = 'gold';
        milestoneReason = `年度第 ${completedOrderInYear} 个收官里程碑`;
      } else if (isFriday) {
        finish = 'holographic';
        milestoneReason = '周五收官限定彩蛋';
      }

      // 从内置 8 句寄语中抽取不与其他已完结项目重复的一句
      const usedQuotes = new Set(
        allProjects
          .filter((p) => p.id !== project.id && p.completionCard?.quote)
          .map((p) => p.completionCard!.quote)
      );
      const pool = COMPLETION_QUOTES.filter((q) => !usedQuotes.has(q));
      const candidates = pool.length > 0 ? pool : COMPLETION_QUOTES;
      const quote =
        candidates[Math.floor(Math.random() * candidates.length)] ??
        COMPLETION_QUOTES[0];

      return {
        serialCode,
        finish,
        isMilestone,
        milestoneReason,
        quote,
        moduleCount: project.modules.length,
        versionCount: project.versions.length,
        completedAt: completedDate,
        revealed: initialRevealed,
      };
    },
    []
  );

  const handleOpenCompletionCard = useCallback(
    (project: CreativeProject) => {
      if (!project.completionCard) {
        const completedDate = project.completedAt ?? getTodayISO();
        const synthesized = buildCompletionCard(
          project,
          projects,
          completedDate,
          true
        );
        setProjects((prev) =>
          prev.map((p) =>
            p.id === project.id ? { ...p, completionCard: synthesized } : p
          )
        );
        setCompletedModalRevisit(true);
      } else {
        setCompletedModalRevisit(Boolean(project.completionCard.revealed));
      }
      setCompletedModalProjectId(project.id);
    },
    [buildCompletionCard, projects]
  );

  const handleCompleteProject = useCallback(
    (project: CreativeProject) => {
      if (project.completed) {
        handleOpenCompletionCard(project);
        return;
      }
      const today = getTodayISO();
      const lunar = getLunarYearId(today);
      const newCard = buildCompletionCard(project, projects, today, false);
      setProjects((prev) =>
        prev.map((p) =>
          p.id === project.id
            ? {
                ...p,
                completed: true,
                completedAt: today,
                lunarYear: lunar,
                updatedAt: today,
                completionCard: newCard,
              }
            : p
        )
      );
      setCompletedModalRevisit(false);
      setCompletedModalProjectId(project.id);
    },
    [buildCompletionCard, handleOpenCompletionCard, projects]
  );

  const handleRevealCompletionCard = useCallback(
    (projectId: string) => {
      const target = projects.find((p) => p.id === projectId);
      const wasRevealed = Boolean(target?.completionCard?.revealed);

      void fireRefinedConfetti();

      setProjects((prev) =>
        prev.map((p) => {
          if (p.id !== projectId) return p;
          const baseCard =
            p.completionCard ??
            buildCompletionCard(p, prev, p.completedAt ?? getTodayISO(), true);
          return {
            ...p,
            completionCard: {
              ...baseCard,
              revealed: true,
            },
          };
        })
      );

      if (!wasRevealed) {
        showToast('收官纪念卡已永久珍藏至「★ 最终成片」');
      }
    },
    [buildCompletionCard, projects, showToast]
  );

  const handleReopenProject = useCallback(
    (projectId: string) => {
      setProjects((prev) =>
        prev.map((p) =>
          p.id === projectId
            ? {
                ...p,
                completed: false,
                completedAt: undefined,
                lunarYear: undefined,
                completionCard: undefined,
              }
            : p
        )
      );
      showToast('已恢复为进行中状态');
    },
    [showToast]
  );

  // 直接清空全部数据（用于 HoldButton 长按防误触后直接生效）
  const handleClearToEmptyDirect = useCallback(() => {
    void clearAllPersistedData();
    setProjects([]);
    setTasks([]);
    setActiveModuleByProject({});
    setIsDemoMode(false);
    setActiveRoute({ type: 'workbench' });
    showToast('已清空工作台，欢迎开始你的专属归档');
  }, [showToast]);

  // 清空全部数据，进入干净的空白归档室（用于侧边栏单击提示）
  const handleRequestClearToEmpty = useCallback(() => {
    setConfirmState({
      title: '清空全部数据并重新开始？',
      description:
        '将清空当前所有演示/已有项目与任务，为你腾出一个纯净空白的个人归档室。如需留底，可先点击「数据备份」导出 JSON。',
      confirmLabel: '确认清空',
      onConfirm: handleClearToEmptyDirect,
    });
  }, [handleClearToEmptyDirect]);

  // 重新载入演示数据
  const handleRequestResetToDemo = useCallback(() => {
    setConfirmState({
      title: '恢复内置演示数据？',
      description: '当前本地数据将被替换为内置演示项目与任务，建议提前导出备份。',
      confirmLabel: '恢复演示数据',
      onConfirm: () => {
        void clearAllPersistedData();
        setProjects(INITIAL_PROJECTS);
        setTasks(INITIAL_TASKS);
        setActiveModuleByProject({});
        setIsDemoMode(true);
        setActiveRoute({ type: 'workbench' });
        showToast('已载入内置演示数据');
      },
    });
  }, [showToast]);

  // 导入 JSON 备份恢复
  const handleImportWorkspace = useCallback(
    (workspace: PersistedWorkspace) => {
      setProjects(workspace.projects);
      setTasks(workspace.tasks);
      setActiveModuleByProject(workspace.activeModuleByProject ?? {});
      setIsDemoMode(false);
      setActiveRoute({ type: 'workbench' });
      showToast(`已成功恢复 ${workspace.projects.length} 个项目与 ${workspace.tasks.length} 项任务`);
    },
    [showToast]
  );

  // 实时从当前未完结项目各分项最新版本派生待跟进事项（无数量上限）
  const projectFollowUps = useMemo(
    () => deriveProjectFollowUps(projects),
    [projects]
  );

  const todayCount =
    projectFollowUps.filter((f) => f.column === 'today').length +
    tasks.filter((t) => t.column === 'today' && !t.completed).length;
  const waitingCount =
    projectFollowUps.filter((f) => f.column === 'waiting').length +
    tasks.filter(
      (t) =>
        !t.completed && (t.column === 'waiting' || t.workStatus === 'waiting')
    ).length;

  const currentProject =
    activeRoute.type === 'project'
      ? projects.find((p) => p.id === activeRoute.projectId) ?? projects[0] ?? null
      : null;

  const completedModalProject = completedModalProjectId
    ? projects.find((p) => p.id === completedModalProjectId) ?? null
    : null;

  const currentProjectModule = currentProject
    ? activeModuleByProject[currentProject.id] ?? ALL_MODULES_KEY
    : ALL_MODULES_KEY;

  const defaultCaptureProjectId =
    currentProject?.id ?? projects[0]?.id ?? '';

  const getNextVersionLabel = useCallback(
    (moduleName: string) => {
      if (!currentProject) return 'V1';
      const countInModule = currentProject.versions.filter(
        (v) => v.module === moduleName
      ).length;
      return `V${countInModule + 1}`;
    },
    [currentProject]
  );

  const handleCreateVersion = useCallback(
    (payload: {
      version: string;
      summary: string;
      status: VersionStatus;
      customStatusLabel?: string;
      moduleName: string;
      images: ReferenceImage[];
      attachments: FileAttachment[];
      feedbackNote?: string;
    }) => {
      if (!currentProject) return;
      const todayStr = getTodayISO();
      const nowStr = getNowDateTime();

      setProjects((prev) =>
        prev.map((proj) => {
          if (proj.id !== currentProject.id) return proj;
          const nextModules = proj.modules.includes(payload.moduleName)
            ? proj.modules
            : [...proj.modules, payload.moduleName];
          return {
            ...proj,
            updatedAt: todayStr,
            modules: nextModules,
            versions: [
              {
                id: `${proj.id}-${Date.now()}`,
                version: payload.version,
                module: payload.moduleName,
                date: todayStr,
                status: payload.status,
                customStatusLabel: payload.customStatusLabel,
                summary: payload.summary,
                images: payload.images,
                attachments: payload.attachments,
                links: [],
                clientFeedback: payload.feedbackNote
                  ? {
                      author: `${proj.client} · 最新反馈`,
                      date: nowStr,
                      content: payload.feedbackNote,
                    }
                  : undefined,
              },
              ...proj.versions,
            ],
          };
        })
      );

      setActiveModuleByProject((prev) => ({
        ...prev,
        [currentProject.id]: payload.moduleName,
      }));
      setIsDemoMode(false);
      showToast(`已在「${payload.moduleName}」记录 ${payload.version}`);
    },
    [currentProject, showToast]
  );

  return (
    <div className="h-screen w-screen overflow-hidden flex bg-white text-[#1D1D1F]">
      {/* 可折叠的左侧 240px 侧边栏 */}
      <AnimatePresence initial={false}>
        {!sidebarCollapsed && (
          <motion.div
            key="app-sidebar"
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 240, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={SPRING_TRANSITION}
            className="h-full overflow-hidden shrink-0"
          >
            <Sidebar
              projects={projects}
              activeRoute={activeRoute}
              workbenchTab={workbenchTab}
              todayCount={todayCount}
              waitingCount={waitingCount}
              isDemoMode={isDemoMode}
              onCollapseSidebar={() => setSidebarCollapsed(true)}
              onSelectWorkbenchTab={handleSelectWorkbenchTab}
              onOpenProject={handleOpenProject}
              onDeleteProject={handleRequestDeleteProject}
              onOpenAnnualSummary={() =>
                setActiveRoute({ type: 'annual-summary' })
              }
              onOpenQuickCapture={() => setIsQuickCaptureOpen(true)}
              onOpenNewProject={() => setIsNewProjectOpen(true)}
              onOpenBackup={() => setIsBackupModalOpen(true)}
              onClearDemoData={handleRequestClearToEmpty}
              onOpenColorPicker={setColorPickerAnchor}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* 右侧主画布 */}
      <main className="flex-1 min-w-0 h-full overflow-hidden bg-white">
        <AnimatePresence mode="wait">
          {activeRoute.type === 'workbench' && (
            <motion.div
              key="route-workbench"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.14 }}
              className="h-full"
            >
              <WorkbenchView
                activeTab={workbenchTab}
                onChangeTab={setWorkbenchTab}
                tasks={tasks}
                projectFollowUps={projectFollowUps}
                projects={projects}
                sidebarCollapsed={sidebarCollapsed}
                onToggleSidebar={() => setSidebarCollapsed((v) => !v)}
                onToggleTaskComplete={handleToggleTaskComplete}
                onToggleTaskStatus={handleToggleTaskStatus}
                onMoveTaskColumn={handleMoveTaskColumn}
                onUpdateTaskTitle={handleUpdateTaskTitle}
                onAddTaskInColumn={handleAddTaskInColumn}
                onDeleteTask={handleDeleteTask}
                onOpenProject={handleOpenProject}
                onOpenProjectModule={handleOpenProjectModule}
                onCompleteProjectFollowUp={handleCompleteProjectFollowUp}
                onCycleProjectFollowUpStatus={handleCycleProjectFollowUpStatus}
                onMoveProjectFollowUpColumn={handleMoveProjectFollowUpColumn}
              />
            </motion.div>
          )}

          {activeRoute.type === 'project' && currentProject && (
            <motion.div
              key={`route-project-${currentProject.id}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.14 }}
              className="h-full"
            >
              <VersionBoardView
                project={currentProject}
                activeModule={currentProjectModule}
                sidebarCollapsed={sidebarCollapsed}
                onToggleSidebar={() => setSidebarCollapsed((v) => !v)}
                onChangeModule={(mod) =>
                  setActiveModuleByProject((prev) => ({
                    ...prev,
                    [currentProject.id]: mod,
                  }))
                }
                onAddModule={handleAddModule}
                onDeleteModule={handleRequestDeleteModule}
                onDeleteVersion={handleDeleteVersion}
                onUpdateVersion={handleUpdateVersion}
                onUpdateProjectMeta={handleUpdateProjectMeta}
                onDeleteProject={handleDeleteProjectDirect}
                onOpenNewVersion={(mod) => {
                  setNewVersionDefaultModule(mod);
                  setIsNewVersionOpen(true);
                }}
                onOpenQuickLook={(images, idx) => {
                  setQuickLookImages(images);
                  setQuickLookIndex(idx);
                }}
                onOpenColorPicker={setColorPickerAnchor}
                onCompleteProject={handleCompleteProject}
                onOpenCompletionCard={handleOpenCompletionCard}
                onUpdateFinalDeliverable={handleUpdateFinalDeliverable}
                onReferenceLinkClick={(label) =>
                  showToast(`已定位交付链接「${label}」`)
                }
                onNotify={showToast}
              />
            </motion.div>
          )}

          {activeRoute.type === 'annual-summary' && (
            <motion.div
              key="route-annual-summary"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.14 }}
              className="h-full"
            >
              <Suspense
                fallback={
                  <div className="h-full flex items-center justify-center text-[13px] text-[#AEAEB2]">
                    正在载入年度归档…
                  </div>
                }
              >
                <AnnualSummaryView
                  projects={projects}
                  selectedLunarYear={selectedLunarYear}
                  sidebarCollapsed={sidebarCollapsed}
                  onToggleSidebar={() => setSidebarCollapsed((v) => !v)}
                  onChangeLunarYear={setSelectedLunarYear}
                  onOpenProjectFinalCut={handleOpenProjectFinalCut}
                />
              </Suspense>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <ColorPickerPopover
        anchor={colorPickerAnchor}
        onSelectColor={handleChangeProjectColor}
        onSelectIcon={handleChangeProjectIcon}
        onClose={() => setColorPickerAnchor(null)}
      />

      <NewProjectModal
        isOpen={isNewProjectOpen}
        onClose={() => setIsNewProjectOpen(false)}
        onCreate={handleCreateProject}
      />

      <DataBackupModal
        isOpen={isBackupModalOpen}
        projects={projects}
        tasks={tasks}
        activeModuleByProject={activeModuleByProject}
        isDemoMode={isDemoMode}
        onClose={() => setIsBackupModalOpen(false)}
        onImportWorkspace={handleImportWorkspace}
        onClearToEmpty={handleClearToEmptyDirect}
        onResetToDemo={handleRequestResetToDemo}
        onNotify={showToast}
      />

      <ProjectCompleteModal
        project={completedModalProject}
        isRevisit={completedModalRevisit}
        onClose={() => setCompletedModalProjectId(null)}
        onRevealCard={handleRevealCompletionCard}
        onReopenProject={handleReopenProject}
        onGoToAnnualSummary={() => {
          setSelectedLunarYear(getLunarYearId());
          setActiveRoute({ type: 'annual-summary' });
        }}
        onNotify={showToast}
      />

      <ConfirmDialog
        state={confirmState}
        onClose={() => setConfirmState(null)}
      />

      <QuickLookModal
        images={quickLookImages}
        currentIndex={quickLookIndex}
        onChangeIndex={setQuickLookIndex}
        onClose={() => setQuickLookIndex(null)}
      />

      <QuickCaptureModal
        isOpen={isQuickCaptureOpen}
        projects={projects}
        tasks={tasks}
        defaultProjectId={defaultCaptureProjectId}
        onClose={() => setIsQuickCaptureOpen(false)}
        onSubmit={handleQuickCaptureSubmit}
        onOpenProject={handleOpenProject}
        onOpenProjectModule={handleOpenProjectModule}
      />

      {currentProject && (
        <NewVersionModal
          isOpen={isNewVersionOpen}
          projectName={currentProject.name}
          modules={currentProject.modules}
          defaultModule={newVersionDefaultModule}
          getNextVersionLabel={getNextVersionLabel}
          onClose={() => setIsNewVersionOpen(false)}
          onCreate={handleCreateVersion}
        />
      )}

      {/* 底部极简轻提示（支持可点击撤销） */}
      <AnimatePresence>
        {toast && (
          <motion.div
            key="global-toast"
            initial={{ opacity: 0, y: 14, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.96 }}
            transition={SPRING_TRANSITION}
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 glass-modal rounded-full px-4 py-2 flex items-center gap-2.5 text-[13px] font-medium text-[#1D1D1F]"
          >
            <span className="w-4 h-4 rounded-full bg-[#E8F8EE] text-[#1E8E3E] flex items-center justify-center shrink-0">
              <Check size={11} strokeWidth={2.4} />
            </span>
            <span>{toast.message}</span>
            {toast.onUndo && (
              <button
                type="button"
                onClick={toast.onUndo}
                className="ml-1 px-2 py-0.5 rounded-full bg-[#EBF4FF] hover:bg-[#DCEBFF] text-[#0071E3] text-[12px] font-medium transition-colors cursor-pointer"
              >
                {toast.undoLabel ?? '撤销'}
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
