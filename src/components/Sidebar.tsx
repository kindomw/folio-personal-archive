import {
  Award,
  Check,
  HardDriveDownload,
  PanelLeftClose,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  ActiveRoute,
  CreativeProject,
  WorkbenchTab,
} from '../types';
import { BorderGlow } from './BorderGlow';
import { ColorPickerAnchor } from './ColorPickerPopover';
import { NavGlassIcon } from './NavGlassIcon';
import { ProjectIconBadge } from './ProjectIcon';
import { getLunarCycleById, getLunarYearId } from '../utils/dateUtils';

interface SidebarProps {
  projects: CreativeProject[];
  activeRoute: ActiveRoute;
  workbenchTab: WorkbenchTab;
  todayCount: number;
  waitingCount: number;
  isDemoMode: boolean;
  onCollapseSidebar: () => void;
  onSelectWorkbenchTab: (tab: WorkbenchTab) => void;
  onOpenProject: (projectId: string) => void;
  onDeleteProject: (project: CreativeProject) => void;
  onOpenAnnualSummary: () => void;
  onOpenQuickCapture: () => void;
  onOpenNewProject: () => void;
  onOpenBackup: () => void;
  onClearDemoData: () => void;
  onOpenColorPicker: (anchor: ColorPickerAnchor) => void;
}

export function Sidebar({
  projects,
  activeRoute,
  workbenchTab,
  todayCount,
  waitingCount,
  isDemoMode,
  onCollapseSidebar,
  onSelectWorkbenchTab,
  onOpenProject,
  onDeleteProject,
  onOpenAnnualSummary,
  onOpenQuickCapture,
  onOpenNewProject,
  onOpenBackup,
  onClearDemoData,
  onOpenColorPicker,
}: SidebarProps) {
  const isFocusActive =
    activeRoute.type === 'workbench' && workbenchTab === 'focus';
  const isBoardActive =
    activeRoute.type === 'workbench' && workbenchTab === 'board';
  const isAnnualActive = activeRoute.type === 'annual-summary';

  const currentLunarShort = getLunarCycleById(getLunarYearId()).ganzhi.replace(
    '年',
    ''
  );

  return (
    <aside
      className="w-[240px] shrink-0 h-full bg-[#F5F5F7] flex flex-col select-none"
      style={{ borderRight: '1px solid rgba(0, 0, 0, 0.06)' }}
    >
      {/* 1. 品牌头部：个人归档室 · Folio + 侧边栏折叠按钮 */}
      <div className="px-4 pt-5 pb-3.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <svg
            width="28"
            height="28"
            viewBox="0 0 28 28"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="shrink-0"
            aria-hidden="true"
          >
            <rect
              x="6.5"
              y="2.5"
              width="17"
              height="19"
              rx="4.2"
              fill="#D1D1D6"
              transform="rotate(5 15 12)"
            />
            <rect
              x="5"
              y="4.5"
              width="17"
              height="19"
              rx="4.2"
              fill="#A1A1A6"
              transform="rotate(-2.5 13.5 14)"
            />
            <rect
              x="3.5"
              y="6.5"
              width="17"
              height="19"
              rx="4.2"
              fill="#525257"
            />
            <rect
              x="7"
              y="11.5"
              width="10"
              height="1.6"
              rx="0.8"
              fill="#FFFFFF"
              fillOpacity="0.82"
            />
            <rect
              x="7"
              y="15.2"
              width="6.5"
              height="1.6"
              rx="0.8"
              fill="#FFFFFF"
              fillOpacity="0.52"
            />
          </svg>

          <div className="min-w-0 leading-tight">
            <div className="text-[14.5px] font-semibold tracking-[-0.02em] text-[#1D1D1F] truncate">
              个人归档室
            </div>
            <div className="text-[11px] font-normal tracking-[0.02em] text-[#86868B] mt-0.5 truncate">
              Folio
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onCollapseSidebar}
          title="收起侧边栏"
          aria-label="收起侧边栏"
          className="w-7 h-7 rounded-lg flex items-center justify-center text-[#86868B] hover:text-[#1D1D1F] hover:bg-black/[0.05] transition-colors cursor-pointer shrink-0"
        >
          <PanelLeftClose size={15.5} strokeWidth={1.75} />
        </button>
      </div>

      {/* 2. macOS 原生内凹式快速记录入口 */}
      <div className="px-3.5 pb-5">
        <BorderGlow
          borderRadius={8}
          backgroundColor="#ECECEF"
          glowRadius={14}
          glowIntensity={0.38}
          fillOpacity={0.1}
        >
          <button
            type="button"
            onClick={onOpenQuickCapture}
            className="w-full h-[32px] px-2.5 rounded-[7px] hover:bg-black/[0.03] active:bg-black/[0.06] flex items-center justify-between transition-colors cursor-pointer"
          >
            <span className="inline-flex items-center gap-2 text-[13px] text-[#86868B]">
              <Search size={14} strokeWidth={1.75} className="text-[#86868B]" />
              <span>快速记录...</span>
            </span>
            <span className="text-[11.5px] font-medium text-[#AEAEB2] tabular-nums">
              ⌘K
            </span>
          </button>
        </BorderGlow>
      </div>

      {/* 3. 中部双功能区 */}
      <div className="px-3 flex-1 overflow-y-auto space-y-6">
        <section aria-label="进度推进">
          <div className="px-2.5 mb-1.5 text-[11.5px] font-medium text-[#86868B]">
            进度推进
          </div>
          <div className="space-y-0.5">
            <button
              type="button"
              onClick={() => onSelectWorkbenchTab('focus')}
              className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-[13.5px] transition-colors cursor-pointer ${
                isFocusActive
                  ? 'bg-black/[0.07] text-[#1D1D1F] font-medium'
                  : 'text-[#1D1D1F]/80 hover:bg-black/[0.04]'
              }`}
            >
              <span className="flex items-center gap-2 min-w-0">
                <NavGlassIcon variant="focus" size="sm" active={isFocusActive} />
                <span className="truncate">今日聚焦</span>
              </span>
              <span className="px-2 py-0.5 rounded-full bg-black/[0.05] text-[11px] font-medium text-[#86868B] tabular-nums leading-none">
                {todayCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onSelectWorkbenchTab('board')}
              className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-[13.5px] transition-colors cursor-pointer ${
                isBoardActive
                  ? 'bg-black/[0.07] text-[#1D1D1F] font-medium'
                  : 'text-[#1D1D1F]/80 hover:bg-black/[0.04]'
              }`}
            >
              <span className="flex items-center gap-2 min-w-0">
                <NavGlassIcon variant="board" size="sm" active={isBoardActive} />
                <span className="truncate">推进看板</span>
              </span>
              {waitingCount > 0 ? (
                <span className="px-2 py-0.5 rounded-full bg-[#FFF4E5] text-[11px] font-medium text-[#B25E09] tabular-nums leading-none">
                  {waitingCount}
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded-full bg-black/[0.05] text-[11px] font-medium text-[#86868B] tabular-nums leading-none">
                  0
                </span>
              )}
            </button>
          </div>
        </section>

        <div
          className="mx-2"
          style={{ borderTop: '1px solid rgba(0, 0, 0, 0.06)' }}
        />

        {/* 分区二：当前项目 */}
        <section aria-label="当前项目">
          <div className="px-2.5 mb-1.5 flex items-center justify-between">
            <span className="text-[11.5px] font-medium text-[#86868B]">
              当前项目
            </span>
            <button
              type="button"
              onClick={onOpenNewProject}
              title="新建项目"
              aria-label="新建项目"
              className="w-5 h-5 rounded-md flex items-center justify-center text-[#86868B] hover:text-[#1D1D1F] hover:bg-black/[0.06] transition-colors cursor-pointer"
            >
              <Plus size={14} strokeWidth={1.75} />
            </button>
          </div>

          <div className="space-y-0.5">
            {projects.map((project) => {
              const isActive =
                activeRoute.type === 'project' &&
                activeRoute.projectId === project.id;
              const latestVersion = project.versions[0]?.version;

              return (
                <div
                  key={project.id}
                  onClick={() => onOpenProject(project.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onOpenProject(project.id);
                    }
                  }}
                  className={`w-full flex items-center justify-between gap-1.5 px-2 py-1.5 rounded-lg text-[13.5px] transition-colors cursor-pointer group ${
                    isActive
                      ? 'bg-black/[0.07] text-[#1D1D1F] font-medium'
                      : 'text-[#1D1D1F]/85 hover:bg-black/[0.04]'
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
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
                      className="rounded-[6px] transition-transform hover:scale-108 cursor-pointer shrink-0"
                    >
                      <ProjectIconBadge
                        icon={project.icon}
                        customIcon={project.customIcon}
                        color={project.dotColor}
                        size="sm"
                      />
                    </button>
                    <span className="truncate">{project.name}</span>
                  </span>

                  <span className="flex items-center shrink-0">
                    <button
                      type="button"
                      title={`删除「${project.name}」`}
                      aria-label={`删除「${project.name}」`}
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteProject(project);
                      }}
                      className="hidden group-hover:flex w-5 h-5 rounded-md items-center justify-center text-[#86868B] hover:text-[#D93025] hover:bg-[#FDECEC] transition-colors cursor-pointer"
                    >
                      <Trash2 size={12.5} strokeWidth={1.75} />
                    </button>

                    <span className="flex group-hover:hidden items-center gap-1">
                      {project.completed ? (
                        <span
                          title="已完结项目"
                          className="w-4 h-4 rounded-full bg-[#E8F8EE] text-[#1E8E3E] flex items-center justify-center shrink-0"
                        >
                          <Check size={10} strokeWidth={2.5} />
                        </span>
                      ) : (
                        latestVersion && (
                          <span className="px-2 py-0.5 rounded-full bg-black/[0.045] text-[11px] font-mono font-medium text-[#86868B] tabular-nums leading-none">
                            {latestVersion}
                          </span>
                        )
                      )}
                    </span>
                  </span>
                </div>
              );
            })}

            {projects.length === 0 && (
              <button
                type="button"
                onClick={onOpenNewProject}
                className="w-full px-2.5 py-3 rounded-lg text-left text-[12.5px] text-[#AEAEB2] hover:text-[#1D1D1F] hover:bg-black/[0.03] transition-colors cursor-pointer"
              >
                + 新建你的第一个项目
              </button>
            )}
          </div>
        </section>
      </div>

      {/* 演示模式一键清空轻提示 */}
      {isDemoMode && projects.length > 0 && (
        <div className="px-3 pb-2">
          <BorderGlow borderRadius={8} glowRadius={14} glowIntensity={0.36}>
            <button
              type="button"
              onClick={onClearDemoData}
              className="w-full px-2.5 py-2 rounded-[7px] flex items-center justify-between gap-2 text-[11.5px] text-[#86868B] hover:text-[#1D1D1F] transition-colors cursor-pointer"
            >
              <span className="inline-flex items-center gap-1.5">
                <Sparkles
                  size={12.5}
                  strokeWidth={1.75}
                  className="text-[#C88A4B]"
                />
                <span>当前为演示数据</span>
              </span>
              <span className="text-[#0071E3] font-medium">一键清空</span>
            </button>
          </BorderGlow>
        </div>
      )}

      {/* 4. 底部：年度总结 + 真实数据备份弹窗入口 */}
      <div
        className="px-3 py-2.5 space-y-0.5"
        style={{ borderTop: '1px solid rgba(0, 0, 0, 0.06)' }}
      >
        <button
          type="button"
          onClick={onOpenAnnualSummary}
          className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-[13px] transition-colors cursor-pointer ${
            isAnnualActive
              ? 'bg-black/[0.07] text-[#1D1D1F] font-medium'
              : 'text-[#1D1D1F]/80 hover:bg-black/[0.04]'
          }`}
        >
          <span className="inline-flex items-center gap-2">
            <Award
              size={16}
              strokeWidth={1.75}
              className={isAnnualActive ? 'text-[#0071E3]' : 'text-[#86868B]'}
            />
            <span>年度总结</span>
          </span>
          <span className="text-[11px] text-[#AEAEB2] tabular-nums">
            {currentLunarShort}
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenBackup}
          className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-[13px] text-[#86868B] hover:text-[#1D1D1F] hover:bg-black/[0.04] transition-colors cursor-pointer"
          aria-label="数据备份与恢复"
        >
          <span className="inline-flex items-center gap-2">
            <HardDriveDownload size={16} strokeWidth={1.75} />
            <span>数据备份</span>
          </span>
          <span className="text-[10.5px] text-[#AEAEB2]">本地已保存</span>
        </button>
      </div>
    </aside>
  );
}
