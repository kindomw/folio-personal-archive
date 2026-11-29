import { useState } from 'react';
import {
  ArrowUpRight,
  Check,
  GripVertical,
  PanelLeftOpen,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CreativeProject,
  SPRING_TRANSITION,
  TaskColumn,
  TaskItem,
  WorkbenchTab,
  resolveStatusMeta,
} from '../types';
import { BorderGlow } from './BorderGlow';
import { NavGlassIcon } from './NavGlassIcon';
import { ProjectIconGlyph } from './ProjectIcon';
import {
  computeWaitingDays,
  getTodayChineseHeader,
} from '../utils/dateUtils';
import { ProjectFollowUpItem } from '../utils/projectFollowUps';

interface WorkbenchViewProps {
  activeTab: WorkbenchTab;
  onChangeTab: (tab: WorkbenchTab) => void;
  tasks: TaskItem[];
  projectFollowUps: ProjectFollowUpItem[];
  projects: CreativeProject[];
  sidebarCollapsed: boolean;
  onToggleSidebar: () => void;
  onToggleTaskComplete: (taskId: string) => void;
  onToggleTaskStatus: (taskId: string) => void;
  onMoveTaskColumn: (taskId: string, targetColumn: TaskColumn) => void;
  onUpdateTaskTitle: (taskId: string, newTitle: string) => void;
  onAddTaskInColumn: (column: TaskColumn, title: string, projectId: string) => void;
  onDeleteTask: (taskId: string) => void;
  onOpenProject: (projectId: string) => void;
  onOpenProjectModule: (projectId: string, moduleName: string) => void;
  onCompleteProjectFollowUp: (projectId: string, versionId: string) => void;
  onCycleProjectFollowUpStatus: (projectId: string, versionId: string) => void;
  onMoveProjectFollowUpColumn: (
    projectId: string,
    versionId: string,
    targetColumn: TaskColumn
  ) => void;
}

const SEGMENTS: { id: WorkbenchTab; label: string }[] = [
  { id: 'focus', label: '今日聚焦' },
  { id: 'board', label: '推进看板' },
];

const COLUMNS: { id: TaskColumn; title: string }[] = [
  { id: 'today', title: '今天必做' },
  { id: 'waiting', title: '等反馈' },
  { id: 'backlog', title: '待办池' },
];

function TaskStatusPill({
  task,
  onToggle,
}: {
  task: TaskItem;
  onToggle: () => void;
}) {
  const isWaiting = task.workStatus === 'waiting';
  const days = computeWaitingDays(task);
  const isOverdue = isWaiting && days >= 3;

  return (
    <motion.button
      type="button"
      layout
      whileTap={{ scale: 0.94 }}
      transition={SPRING_TRANSITION}
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
      title="点击切换「正在做 / 等反馈」状态"
      className="shrink-0 inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[12px] font-medium tabular-nums cursor-pointer select-none transition-colors"
      style={{
        backgroundColor: isWaiting ? '#FFF4E5' : '#EBF4FF',
        color: isWaiting ? '#B25E09' : '#0071E3',
        border: isOverdue
          ? '1px solid rgba(217, 119, 6, 0.48)'
          : '1px solid transparent',
      }}
    >
      <AnimatePresence mode="wait" initial={false}>
        {isWaiting ? (
          <motion.span
            key="waiting"
            initial={{ opacity: 0, y: -3 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 3 }}
            transition={{ duration: 0.14 }}
            className="inline-flex items-center gap-1"
          >
            <span>等反馈 · {days}天</span>
          </motion.span>
        ) : (
          <motion.span
            key="doing"
            initial={{ opacity: 0, y: -3 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 3 }}
            transition={{ duration: 0.14 }}
            className="inline-flex items-center gap-1.5"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-[#0071E3]" />
            <span>正在做</span>
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  );
}

function FollowUpStatusPill({
  item,
  onCycle,
}: {
  item: ProjectFollowUpItem;
  onCycle: () => void;
}) {
  const isReviewing = item.version.status === 'client_reviewing';
  const meta = resolveStatusMeta(
    item.version.status,
    item.version.customStatusLabel
  );
  const isOverdue = isReviewing && item.waitingDays >= 3;

  return (
    <motion.button
      type="button"
      layout
      whileTap={{ scale: 0.94 }}
      transition={SPRING_TRANSITION}
      onClick={(e) => {
        e.stopPropagation();
        onCycle();
      }}
      title="点击快速流转项目版本状态"
      className="shrink-0 inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[12px] font-medium tabular-nums cursor-pointer select-none transition-colors"
      style={{
        backgroundColor: meta.bg,
        color: meta.text,
        border: isOverdue
          ? '1px solid rgba(217, 119, 6, 0.48)'
          : '1px solid transparent',
      }}
    >
      <span>
        {isReviewing ? `等反馈 · ${item.waitingDays}天` : meta.label}
      </span>
    </motion.button>
  );
}

export function WorkbenchView({
  activeTab,
  onChangeTab,
  tasks,
  projectFollowUps,
  projects,
  sidebarCollapsed,
  onToggleSidebar,
  onToggleTaskComplete,
  onToggleTaskStatus,
  onMoveTaskColumn,
  onUpdateTaskTitle,
  onAddTaskInColumn,
  onDeleteTask,
  onOpenProject,
  onOpenProjectModule,
  onCompleteProjectFollowUp,
  onCycleProjectFollowUpStatus,
  onMoveProjectFollowUpColumn,
}: WorkbenchViewProps) {
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState('');

  // 看板拖拽状态（支持普通任务与项目同步卡片）
  const [draggingKey, setDraggingKey] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<TaskColumn | null>(null);

  // 每栏底部快捷添加任务（含今日聚焦底部快捷添加）
  const [addingColumn, setAddingColumn] = useState<TaskColumn | null>(null);
  const [addingInFocus, setAddingInFocus] = useState(false);
  const [newTaskDraft, setNewTaskDraft] = useState('');

  const projectMap = new Map(projects.map((p) => [p.id, p]));
  const activeProjects = projects.filter((p) => !p.completed);
  const defaultNewTaskProjectId =
    activeProjects[0]?.id ?? projects[0]?.id ?? '';

  // 今日聚焦：不再限制 3 件，实时汇总「项目待跟进」+「所有手动今日任务」
  const focusFollowUps = projectFollowUps.filter((f) => f.column === 'today');
  const manualTodayTasks = tasks.filter((t) => t.column === 'today');
  const pendingFocusCount =
    focusFollowUps.length +
    manualTodayTasks.filter((t) => !t.completed).length;
  const totalFocusCount = focusFollowUps.length + manualTodayTasks.length;
  const totalBoardCount = projectFollowUps.length + tasks.length;

  const todayHeaderText = getTodayChineseHeader();

  const startEditTask = (task: TaskItem) => {
    setEditingTaskId(task.id);
    setEditDraft(task.title);
  };

  const commitEditTask = () => {
    if (editingTaskId && editDraft.trim()) {
      onUpdateTaskTitle(editingTaskId, editDraft.trim());
    }
    setEditingTaskId(null);
    setEditDraft('');
  };

  const commitAddInColumn = (col: TaskColumn) => {
    const trimmed = newTaskDraft.trim();
    if (trimmed) {
      onAddTaskInColumn(col, trimmed, defaultNewTaskProjectId);
    }
    setNewTaskDraft('');
    setAddingColumn(null);
    setAddingInFocus(false);
  };

  const handleDropToColumn = (rawKey: string, targetCol: TaskColumn) => {
    if (!rawKey) return;
    if (rawKey.startsWith('followup::')) {
      const parts = rawKey.split('::');
      if (parts.length === 3) {
        onMoveProjectFollowUpColumn(parts[1], parts[2], targetCol);
      }
    } else {
      onMoveTaskColumn(rawKey, targetCol);
    }
  };

  return (
    <div className="h-full flex flex-col bg-white">
      {/* 顶部栏：展开侧边栏按钮（折叠时）+ 居中分段切换胶囊 */}
      <header
        className="h-[64px] shrink-0 px-6 flex items-center justify-between bg-white/90 backdrop-blur-md sticky top-0 z-10"
        style={{ borderBottom: '1px solid rgba(0, 0, 0, 0.06)' }}
      >
        <div className="w-10 flex items-center">
          {sidebarCollapsed && (
            <button
              type="button"
              onClick={onToggleSidebar}
              title="展开侧边栏"
              aria-label="展开侧边栏"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-[#86868B] hover:text-[#1D1D1F] hover:bg-black/[0.05] transition-colors cursor-pointer"
            >
              <PanelLeftOpen size={17} strokeWidth={1.75} />
            </button>
          )}
        </div>

        <div
          className="inline-flex items-center p-1 rounded-full bg-[#F5F5F7]"
          style={{ border: '1px solid rgba(0, 0, 0, 0.06)' }}
          role="tablist"
          aria-label="进度推进视图切换"
        >
          {SEGMENTS.map((seg) => {
            const isActive = activeTab === seg.id;
            return (
              <button
                key={seg.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onChangeTab(seg.id)}
                className={`relative px-4 py-1.5 text-[13px] font-medium rounded-full transition-colors cursor-pointer ${
                  isActive
                    ? 'text-[#1D1D1F]'
                    : 'text-[#86868B] hover:text-[#1D1D1F]'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="workbench-segmented-pill"
                    transition={SPRING_TRANSITION}
                    className="absolute inset-0 bg-white rounded-full"
                    style={{
                      boxShadow: '0 1px 3px rgba(0, 0, 0, 0.08)',
                      border: '1px solid rgba(0, 0, 0, 0.04)',
                    }}
                  />
                )}
                <span className="relative z-10">{seg.label}</span>
              </button>
            );
          })}
        </div>

        <div className="w-10" />
      </header>

      <div className="flex-1 overflow-y-auto">
        <AnimatePresence mode="wait">
          {activeTab === 'focus' ? (
            <motion.section
              key="focus-view"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={SPRING_TRANSITION}
              className="max-w-[700px] mx-auto px-6 pt-12 pb-24"
            >
              {/* 页头：无色磨砂叠层专属图标 + 标题 + 动态同步提示 */}
              <div className="mb-9 flex items-start justify-between gap-4">
                <div className="flex items-center gap-3.5 min-w-0">
                  <NavGlassIcon variant="focus" size="lg" active />
                  <div className="min-w-0">
                    <h1 className="text-[22px] font-semibold tracking-[-0.02em] text-[#1D1D1F]">
                      今日聚焦
                    </h1>
                    <p className="mt-0.5 text-[13px] text-[#86868B] tabular-nums">
                      {focusFollowUps.length > 0
                        ? `${todayHeaderText} · 已实时同步 ${focusFollowUps.length} 项项目跟进，随版本状态自动更新`
                        : `${todayHeaderText} · 随当前项目版本实时更新待办，也可随时手动添加`}
                    </p>
                  </div>
                </div>
                <span className="pt-1.5 shrink-0 text-[12px] font-medium text-[#86868B] tabular-nums">
                  待推进 {pendingFocusCount} 项
                </span>
              </div>

              {/* 1. 来自当前项目的实时跟进事项 */}
              {focusFollowUps.length > 0 && (
                <div className="space-y-3">
                  <div className="px-1 flex items-center justify-between text-[11.5px] font-medium text-[#86868B]">
                    <span>项目实时跟进</span>
                    <span className="tabular-nums">
                      {focusFollowUps.length} 项 · 按紧迫度排序
                    </span>
                  </div>

                  {focusFollowUps.map((item) => {
                    const showFeedback =
                      (item.version.status === 'rejected' ||
                        item.version.status === 'client_replied') &&
                      Boolean(item.version.clientFeedback?.content);

                    return (
                      <motion.div
                        key={item.id}
                        layout
                        whileHover={{ y: -1 }}
                        transition={SPRING_TRANSITION}
                      >
                        <BorderGlow
                          borderRadius={12}
                          backgroundColor="#FFFFFF"
                          edgeSensitivity={18}
                          glowColor="212 80 56"
                          glowRadius={20}
                          glowIntensity={0.4}
                          coneSpread={26}
                          fillOpacity={0.14}
                          colors={[item.project.dotColor, '#86B8F2', '#C7C7CC']}
                          className="group"
                          innerClassName="px-5 py-4 !flex-row items-start justify-between gap-4"
                        >
                        <div className="flex items-start gap-4 min-w-0 flex-1">
                          <motion.button
                            type="button"
                            onClick={() =>
                              onCompleteProjectFollowUp(
                                item.projectId,
                                item.versionId
                              )
                            }
                            whileTap={{ scale: 0.84 }}
                            title="标为最终定稿（移出今日待办）"
                            aria-label={`将「${item.project.name} · ${item.moduleName}」标为最终定稿`}
                            className="mt-0.5 w-[22px] h-[22px] rounded-full shrink-0 flex items-center justify-center bg-white border-[1.5px] border-black/20 hover:border-[#1E8E3E] hover:bg-[#E8F8EE]/60 text-transparent hover:text-[#1E8E3E] transition-colors cursor-pointer"
                          >
                            <Check size={12.5} strokeWidth={2.4} />
                          </motion.button>

                          <div className="flex-1 min-w-0">
                            <button
                              type="button"
                              onClick={() =>
                                onOpenProjectModule(
                                  item.projectId,
                                  item.moduleName
                                )
                              }
                              className="text-left w-full cursor-pointer group/title"
                            >
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="px-1.5 py-0.5 rounded-md bg-black/[0.045] text-[11.5px] font-medium text-[#1D1D1F] shrink-0">
                                  {item.moduleName} · {item.version.version}
                                </span>
                                <span className="text-[14.5px] font-medium leading-[1.5] text-[#1D1D1F] group-hover/title:text-[#0071E3] transition-colors line-clamp-2">
                                  {item.version.summary}
                                </span>
                              </div>
                            </button>

                            {showFeedback && item.version.clientFeedback && (
                              <div className="mt-2 pl-2.5 border-l-2 border-black/[0.1] text-[12.5px] leading-[1.55] text-[#86868B] line-clamp-2">
                                <span className="font-medium text-[#1D1D1F]/70">
                                  客户反馈：
                                </span>
                                {item.version.clientFeedback.content}
                              </div>
                            )}

                            <div className="mt-2.5 flex items-center gap-2.5">
                              <button
                                type="button"
                                onClick={() =>
                                  onOpenProjectModule(
                                    item.projectId,
                                    item.moduleName
                                  )
                                }
                                className="inline-flex items-center gap-1.5 px-2 py-0.5 -ml-2 rounded-md text-[12px] font-medium text-[#86868B] hover:text-[#1D1D1F] hover:bg-black/[0.04] transition-colors cursor-pointer"
                              >
                                <ProjectIconGlyph
                                  icon={item.project.icon}
                                  customIcon={item.project.customIcon}
                                  color={item.project.dotColor}
                                  size={12.5}
                                />
                                <span>{item.project.name}</span>
                                <ArrowUpRight
                                  size={12}
                                  strokeWidth={1.75}
                                  className="opacity-0 group-hover:opacity-100 transition-opacity"
                                />
                              </button>
                              <span className="text-[11.5px] text-[#AEAEB2] tabular-nums">
                                更新于 {item.version.date}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="pt-0.5 shrink-0 flex items-center gap-1">
                          <FollowUpStatusPill
                            item={item}
                            onCycle={() =>
                              onCycleProjectFollowUpStatus(
                                item.projectId,
                                item.versionId
                              )
                            }
                          />
                        </div>
                        </BorderGlow>
                      </motion.div>
                    );
                  })}
                </div>
              )}

              {/* 2. 手动添加的个人今日待办 */}
              {manualTodayTasks.length > 0 && (
                <div
                  className={
                    focusFollowUps.length > 0 ? 'mt-7 space-y-3' : 'space-y-3'
                  }
                >
                  {focusFollowUps.length > 0 && (
                    <div className="px-1 flex items-center justify-between text-[11.5px] font-medium text-[#86868B]">
                      <span>手动待办</span>
                      <span className="tabular-nums">
                        {manualTodayTasks.length} 项 · 双击文字可编辑
                      </span>
                    </div>
                  )}

                  {manualTodayTasks.map((task) => {
                    const project = projectMap.get(task.projectId);
                    const isDone = Boolean(task.completed);
                    const isEditing = editingTaskId === task.id;

                    return (
                      <motion.div
                        key={task.id}
                        layout
                        whileHover={{ y: -1 }}
                        transition={SPRING_TRANSITION}
                      >
                        <BorderGlow
                          borderRadius={12}
                          backgroundColor="#FFFFFF"
                          edgeSensitivity={18}
                          glowColor="212 80 56"
                          glowRadius={20}
                          glowIntensity={0.38}
                          coneSpread={26}
                          fillOpacity={0.12}
                          colors={[
                            project?.dotColor ?? '#0071E3',
                            '#86B8F2',
                            '#C7C7CC',
                          ]}
                          className="group"
                          innerClassName="px-5 py-4 !flex-row items-start justify-between gap-4"
                        >
                        <div className="flex items-start gap-4 min-w-0 flex-1">
                          <motion.button
                            type="button"
                            onClick={() => onToggleTaskComplete(task.id)}
                            whileTap={{ scale: 0.84 }}
                            aria-label={isDone ? '取消完成' : '标记完成'}
                            className={`mt-0.5 w-[22px] h-[22px] rounded-full shrink-0 flex items-center justify-center transition-colors cursor-pointer ${
                              isDone
                                ? 'bg-[#0071E3] border border-[#0071E3]'
                                : 'bg-white border-[1.5px] border-black/20 hover:border-[#0071E3]'
                            }`}
                          >
                            <AnimatePresence initial={false}>
                              {isDone && (
                                <motion.span
                                  initial={{ scale: 0.4, opacity: 0 }}
                                  animate={{ scale: 1, opacity: 1 }}
                                  exit={{ scale: 0.4, opacity: 0 }}
                                  transition={SPRING_TRANSITION}
                                  className="flex items-center justify-center text-white"
                                >
                                  <Check size={13} strokeWidth={2.4} />
                                </motion.span>
                              )}
                            </AnimatePresence>
                          </motion.button>

                          <div className="flex-1 min-w-0">
                            {isEditing ? (
                              <input
                                type="text"
                                autoFocus
                                value={editDraft}
                                onChange={(e) => setEditDraft(e.target.value)}
                                onBlur={commitEditTask}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') commitEditTask();
                                  if (e.key === 'Escape') {
                                    setEditingTaskId(null);
                                    setEditDraft('');
                                  }
                                }}
                                className="w-full rounded-lg bg-[#F5F5F7] px-2.5 py-1 text-[15px] font-medium text-[#1D1D1F] focus:outline-none focus:ring-1 focus:ring-[#0071E3]"
                              />
                            ) : (
                              <div
                                onDoubleClick={() => startEditTask(task)}
                                onClick={() => onToggleTaskComplete(task.id)}
                                className="text-left w-full cursor-pointer"
                              >
                                <span className="relative inline text-[15px] font-medium leading-[1.55] transition-colors duration-200">
                                  <span
                                    className={
                                      isDone
                                        ? 'text-[#AEAEB2]'
                                        : 'text-[#1D1D1F]'
                                    }
                                  >
                                    {task.title}
                                  </span>
                                  {isDone && (
                                    <motion.span
                                      initial={{ scaleX: 0 }}
                                      animate={{ scaleX: 1 }}
                                      transition={{
                                        duration: 0.24,
                                        ease: [0.22, 1, 0.36, 1],
                                      }}
                                      style={{ transformOrigin: 'left center' }}
                                      className="absolute left-0 right-0 top-[52%] h-[1.5px] bg-[#AEAEB2]/80 pointer-events-none"
                                    />
                                  )}
                                </span>
                              </div>
                            )}

                            {project && (
                              <div className="mt-2">
                                <button
                                  type="button"
                                  onClick={() => onOpenProject(project.id)}
                                  className="inline-flex items-center gap-1.5 px-2 py-0.5 -ml-2 rounded-md text-[12px] font-medium text-[#86868B] hover:text-[#1D1D1F] hover:bg-black/[0.04] transition-colors cursor-pointer"
                                >
                                  <ProjectIconGlyph
                                    icon={project.icon}
                                    customIcon={project.customIcon}
                                    color={project.dotColor}
                                    size={12.5}
                                  />
                                  <span>{project.name}</span>
                                </button>
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="pt-0.5 shrink-0 flex items-center gap-1">
                          <TaskStatusPill
                            task={task}
                            onToggle={() => onToggleTaskStatus(task.id)}
                          />
                          <button
                            type="button"
                            title="编辑任务"
                            aria-label="编辑任务"
                            onClick={() => startEditTask(task)}
                            className="w-6 h-6 rounded-md flex items-center justify-center text-[#AEAEB2] hover:text-[#1D1D1F] hover:bg-black/[0.05] opacity-0 group-hover:opacity-100 transition-all cursor-pointer"
                          >
                            <Pencil size={12.5} strokeWidth={1.75} />
                          </button>
                          <button
                            type="button"
                            title="删除任务"
                            aria-label={`删除「${task.title}」`}
                            onClick={() => onDeleteTask(task.id)}
                            className="w-6 h-6 rounded-md flex items-center justify-center text-[#AEAEB2] hover:text-[#D93025] hover:bg-[#FDECEC] opacity-0 group-hover:opacity-100 transition-all cursor-pointer"
                          >
                            <Trash2 size={13} strokeWidth={1.75} />
                          </button>
                        </div>
                        </BorderGlow>
                      </motion.div>
                    );
                  })}
                </div>
              )}

              {/* 空状态 */}
              {totalFocusCount === 0 && (
                <div className="rounded-xl py-12 px-6 text-center text-[13.5px] text-[#AEAEB2] bg-[#F5F5F7]/50 hairline-border">
                  当前所有项目分项均已定稿或等待客户反馈中，暂无需要立刻推进的事项
                </div>
              )}

              {/* 底部快捷添加手动今日待办 */}
              <div className="mt-4">
                {addingInFocus ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      commitAddInColumn('today');
                    }}
                    className="rounded-xl bg-white p-3.5 hairline-border flex items-center gap-2.5"
                  >
                    <input
                      type="text"
                      autoFocus
                      value={newTaskDraft}
                      onChange={(e) => setNewTaskDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Escape') {
                          setAddingInFocus(false);
                          setNewTaskDraft('');
                        }
                      }}
                      placeholder="输入今天需要额外推进的待办事项，回车确认…"
                      className="flex-1 text-[14px] text-[#1D1D1F] placeholder:text-[#AEAEB2] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setAddingInFocus(false);
                        setNewTaskDraft('');
                      }}
                      className="w-7 h-7 rounded-lg flex items-center justify-center text-[#86868B] hover:bg-black/[0.05] cursor-pointer"
                    >
                      <X size={14} strokeWidth={1.75} />
                    </button>
                    <button
                      type="submit"
                      disabled={!newTaskDraft.trim()}
                      className="px-3 py-1.5 rounded-lg bg-[#0071E3] hover:bg-[#0077ED] disabled:opacity-40 text-white text-[12.5px] font-medium cursor-pointer"
                    >
                      添加
                    </button>
                  </form>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setAddingInFocus(true);
                      setAddingColumn(null);
                      setNewTaskDraft('');
                    }}
                    className="w-full py-2.5 px-3 rounded-xl text-[13px] font-medium text-[#86868B] hover:text-[#1D1D1F] hover:bg-black/[0.03] inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Plus size={14.5} strokeWidth={1.75} />
                    <span>添加今日临时待办</span>
                  </button>
                )}
              </div>

              <AnimatePresence>
                {pendingFocusCount === 0 && totalFocusCount > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 6 }}
                    transition={SPRING_TRANSITION}
                    className="mt-8 text-center text-[13px] text-[#86868B]"
                  >
                    今日待推进事项已全部处理完成，可以安心收工。
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.section>
          ) : (
            <motion.section
              key="board-view"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={SPRING_TRANSITION}
              className="max-w-[1180px] mx-auto px-8 pt-10 pb-20"
            >
              {/* 页头：无色磨砂叠层专属图标 + 标题 */}
              <div className="mb-7 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3.5 min-w-0">
                  <NavGlassIcon variant="board" size="lg" active />
                  <div className="min-w-0">
                    <h1 className="text-[22px] font-semibold tracking-[-0.02em] text-[#1D1D1F]">
                      推进看板
                    </h1>
                    <p className="mt-0.5 text-[13px] text-[#86868B]">
                      当前项目版本自动同步至此，支持三栏拖拽流转与点击直达分项档案
                    </p>
                  </div>
                </div>
                <span className="shrink-0 text-[12px] text-[#86868B] tabular-nums">
                  共 {totalBoardCount} 项
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
                {COLUMNS.map((col) => {
                  const colFollowUps = projectFollowUps.filter(
                    (f) => f.column === col.id
                  );
                  const colTasks = tasks.filter((t) => t.column === col.id);
                  const colCount = colFollowUps.length + colTasks.length;
                  const isDropTarget =
                    dragOverCol === col.id && draggingKey !== null;

                  return (
                    <div
                      key={col.id}
                      onDragOver={(e) => {
                        e.preventDefault();
                        if (dragOverCol !== col.id) setDragOverCol(col.id);
                      }}
                      onDragLeave={(e) => {
                        if (
                          !e.currentTarget.contains(e.relatedTarget as Node)
                        ) {
                          setDragOverCol(null);
                        }
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        const droppedKey =
                          e.dataTransfer.getData('text/plain') || draggingKey;
                        if (droppedKey) {
                          handleDropToColumn(droppedKey, col.id);
                        }
                        setDraggingKey(null);
                        setDragOverCol(null);
                      }}
                      className={`rounded-2xl p-3.5 transition-colors duration-150 ${
                        isDropTarget ? 'bg-[#EBF4FF]/65' : 'bg-[#F5F5F7]/70'
                      }`}
                      style={{
                        border: isDropTarget
                          ? '1px dashed rgba(0, 113, 227, 0.45)'
                          : '1px solid rgba(0, 0, 0, 0.05)',
                      }}
                    >
                      <div className="px-1.5 pb-3 flex items-center justify-between">
                        <h2 className="text-[14px] font-medium text-[#1D1D1F]">
                          {col.title}
                        </h2>
                        <span className="text-[12px] font-medium text-[#86868B] tabular-nums">
                          {colCount}
                        </span>
                      </div>

                      <div className="space-y-2.5 min-h-[60px]">
                        {/* 来自项目版本的实时同步卡片 */}
                        {colFollowUps.map((item) => {
                          const dragToken = `followup::${item.projectId}::${item.versionId}`;
                          const isBeingDragged = draggingKey === dragToken;

                          return (
                            <motion.div
                              key={item.id}
                              layout
                              whileHover={{ y: -1.5 }}
                              transition={SPRING_TRANSITION}
                            >
                              <article
                                draggable
                                onDragStart={(e) => {
                                  e.dataTransfer.setData(
                                    'text/plain',
                                    dragToken
                                  );
                                  e.dataTransfer.effectAllowed = 'move';
                                  setDraggingKey(dragToken);
                                }}
                                onDragEnd={() => {
                                  setDraggingKey(null);
                                  setDragOverCol(null);
                                }}
                                className={`group rounded-xl bg-white p-4 hairline-border card-hover-shadow transition-opacity cursor-grab active:cursor-grabbing ${
                                  isBeingDragged ? 'opacity-45' : 'opacity-100'
                                }`}
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div className="flex items-start gap-1.5 flex-1 min-w-0">
                                    <GripVertical
                                      size={14}
                                      strokeWidth={1.75}
                                      className="mt-0.5 -ml-1.5 text-[#D1D1D6] opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                                    />
                                    <div className="flex-1 min-w-0">
                                      <div className="flex items-center gap-1.5 mb-1">
                                        <span className="px-1.5 py-0.5 rounded bg-black/[0.045] text-[11px] font-medium text-[#1D1D1F] leading-none">
                                          {item.moduleName} ·{' '}
                                          {item.version.version}
                                        </span>
                                      </div>
                                      <p
                                        onClick={() =>
                                          onOpenProjectModule(
                                            item.projectId,
                                            item.moduleName
                                          )
                                        }
                                        className="text-[13.5px] font-medium leading-[1.5] text-[#1D1D1F] hover:text-[#0071E3] transition-colors line-clamp-2 cursor-pointer"
                                      >
                                        {item.version.summary}
                                      </p>
                                    </div>
                                  </div>

                                  <FollowUpStatusPill
                                    item={item}
                                    onCycle={() =>
                                      onCycleProjectFollowUpStatus(
                                        item.projectId,
                                        item.versionId
                                      )
                                    }
                                  />
                                </div>

                                <div className="mt-3 flex items-center justify-between gap-2">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onOpenProjectModule(
                                        item.projectId,
                                        item.moduleName
                                      )
                                    }
                                    className="inline-flex items-center gap-1.5 px-2 py-1 -ml-2 rounded-lg text-[12px] font-medium text-[#86868B] hover:text-[#1D1D1F] hover:bg-black/[0.04] transition-colors cursor-pointer min-w-0"
                                  >
                                    <ProjectIconGlyph
                                      icon={item.project.icon}
                                      customIcon={item.project.customIcon}
                                      color={item.project.dotColor}
                                      size={12.5}
                                    />
                                    <span className="truncate">
                                      {item.project.name}
                                    </span>
                                  </button>

                                  <button
                                    type="button"
                                    title="标为最终定稿"
                                    aria-label="标为最终定稿"
                                    onClick={() =>
                                      onCompleteProjectFollowUp(
                                        item.projectId,
                                        item.versionId
                                      )
                                    }
                                    className="w-6 h-6 rounded-md flex items-center justify-center text-[#AEAEB2] hover:text-[#1E8E3E] hover:bg-[#E8F8EE] opacity-0 group-hover:opacity-100 transition-all cursor-pointer shrink-0"
                                  >
                                    <Check size={13} strokeWidth={2.2} />
                                  </button>
                                </div>
                              </article>
                            </motion.div>
                          );
                        })}

                        {/* 手动任务卡片 */}
                        {colTasks.map((task) => {
                          const project = projectMap.get(task.projectId);
                          const isEditing = editingTaskId === task.id;
                          const isBeingDragged = draggingKey === task.id;

                          return (
                            <motion.div
                              key={task.id}
                              layout
                              whileHover={{ y: -1.5 }}
                              transition={SPRING_TRANSITION}
                            >
                              <article
                                draggable={!isEditing}
                                onDragStart={(e) => {
                                  e.dataTransfer.setData('text/plain', task.id);
                                  e.dataTransfer.effectAllowed = 'move';
                                  setDraggingKey(task.id);
                                }}
                                onDragEnd={() => {
                                  setDraggingKey(null);
                                  setDragOverCol(null);
                                }}
                                className={`group rounded-xl bg-white p-4 hairline-border card-hover-shadow transition-opacity ${
                                  isBeingDragged ? 'opacity-45' : 'opacity-100'
                                } ${
                                  !isEditing
                                    ? 'cursor-grab active:cursor-grabbing'
                                    : ''
                                }`}
                              >
                                <div className="flex items-start justify-between gap-2.5">
                                  <div className="flex items-start gap-1.5 flex-1 min-w-0">
                                    <GripVertical
                                      size={14}
                                      strokeWidth={1.75}
                                      className="mt-1 -ml-1.5 text-[#D1D1D6] opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                                    />
                                    {isEditing ? (
                                      <input
                                        type="text"
                                        autoFocus
                                        value={editDraft}
                                        onChange={(e) =>
                                          setEditDraft(e.target.value)
                                        }
                                        onBlur={commitEditTask}
                                        onKeyDown={(e) => {
                                          if (e.key === 'Enter')
                                            commitEditTask();
                                          if (e.key === 'Escape') {
                                            setEditingTaskId(null);
                                            setEditDraft('');
                                          }
                                        }}
                                        className="w-full rounded-md bg-[#F5F5F7] px-2 py-0.5 text-[14px] font-medium text-[#1D1D1F] focus:outline-none focus:ring-1 focus:ring-[#0071E3]"
                                      />
                                    ) : (
                                      <p
                                        onDoubleClick={() =>
                                          startEditTask(task)
                                        }
                                        className={`text-[14px] font-medium leading-[1.55] flex-1 min-w-0 ${
                                          task.completed
                                            ? 'line-through text-[#AEAEB2]'
                                            : 'text-[#1D1D1F]'
                                        }`}
                                      >
                                        {task.title}
                                      </p>
                                    )}
                                  </div>

                                  <TaskStatusPill
                                    task={task}
                                    onToggle={() => onToggleTaskStatus(task.id)}
                                  />
                                </div>

                                <div className="mt-3 flex items-center justify-between">
                                  {project ? (
                                    <button
                                      type="button"
                                      onClick={() => onOpenProject(project.id)}
                                      className="inline-flex items-center gap-1.5 px-2 py-1 -ml-2 rounded-lg text-[12px] font-medium text-[#86868B] hover:text-[#1D1D1F] hover:bg-black/[0.04] transition-colors cursor-pointer"
                                    >
                                      <ProjectIconGlyph
                                        icon={project.icon}
                                        customIcon={project.customIcon}
                                        color={project.dotColor}
                                        size={12.5}
                                      />
                                      <span>{project.name}</span>
                                    </button>
                                  ) : (
                                    <span />
                                  )}

                                  <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <button
                                      type="button"
                                      title="编辑任务"
                                      aria-label="编辑任务"
                                      onClick={() => startEditTask(task)}
                                      className="w-6 h-6 rounded-md flex items-center justify-center text-[#AEAEB2] hover:text-[#1D1D1F] hover:bg-black/[0.05] transition-colors cursor-pointer"
                                    >
                                      <Pencil size={12} strokeWidth={1.75} />
                                    </button>
                                    <button
                                      type="button"
                                      title="删除任务"
                                      aria-label={`删除「${task.title}」`}
                                      onClick={() => onDeleteTask(task.id)}
                                      className="w-6 h-6 rounded-md flex items-center justify-center text-[#AEAEB2] hover:text-[#D93025] hover:bg-[#FDECEC] transition-colors cursor-pointer"
                                    >
                                      <Trash2 size={12.5} strokeWidth={1.75} />
                                    </button>
                                  </div>
                                </div>
                              </article>
                            </motion.div>
                          );
                        })}

                        {colCount === 0 && addingColumn !== col.id && (
                          <div className="rounded-xl py-8 text-center text-[13px] text-[#AEAEB2]">
                            拖入卡片至此栏
                          </div>
                        )}
                      </div>

                      {/* 栏底快捷新增任务 */}
                      <div className="mt-2.5">
                        {addingColumn === col.id ? (
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              commitAddInColumn(col.id);
                            }}
                            className="rounded-xl bg-white p-2.5 hairline-border space-y-2"
                          >
                            <input
                              type="text"
                              autoFocus
                              value={newTaskDraft}
                              onChange={(e) => setNewTaskDraft(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Escape') {
                                  setAddingColumn(null);
                                  setNewTaskDraft('');
                                }
                              }}
                              placeholder={`添加到「${col.title}」…`}
                              className="w-full px-1.5 py-1 text-[13.5px] text-[#1D1D1F] placeholder:text-[#AEAEB2] focus:outline-none"
                            />
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setAddingColumn(null);
                                  setNewTaskDraft('');
                                }}
                                className="w-6 h-6 rounded-md flex items-center justify-center text-[#86868B] hover:bg-black/[0.05] cursor-pointer"
                              >
                                <X size={13} strokeWidth={1.75} />
                              </button>
                              <button
                                type="submit"
                                disabled={!newTaskDraft.trim()}
                                className="px-2.5 py-1 rounded-md bg-[#0071E3] hover:bg-[#0077ED] disabled:opacity-40 text-white text-[12px] font-medium cursor-pointer"
                              >
                                添加
                              </button>
                            </div>
                          </form>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setAddingColumn(col.id);
                              setAddingInFocus(false);
                              setNewTaskDraft('');
                            }}
                            className="w-full py-2 px-2.5 rounded-xl text-[12.5px] font-medium text-[#86868B] hover:text-[#1D1D1F] hover:bg-black/[0.04] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <Plus size={14} strokeWidth={1.75} />
                            <span>添加任务</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </motion.section>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
