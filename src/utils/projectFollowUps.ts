import {
  CreativeProject,
  TaskColumn,
  VersionSnapshot,
  VersionStatus,
} from '../types';
import { getTodayISO } from './dateUtils';

export interface ProjectFollowUpItem {
  id: string;
  projectId: string;
  versionId: string;
  project: CreativeProject;
  version: VersionSnapshot;
  moduleName: string;
  column: TaskColumn;
  priority: number;
  waitingDays: number;
}

/** 根据版本日期实时计算已等待天数（最少 1 天） */
function computeDaysSinceDate(dateStr: string): number {
  const today = getTodayISO();
  const [y1, m1, d1] = dateStr.split('-').map(Number);
  const [y2, m2, d2] = today.split('-').map(Number);
  if (!y1 || !m1 || !d1 || !y2 || !m2 || !d2) return 1;
  const start = new Date(y1, m1 - 1, d1).getTime();
  const end = new Date(y2, m2 - 1, d2).getTime();
  const diff = Math.floor((end - start) / 86400000);
  return Math.max(1, diff);
}

const STATUS_PRIORITY: Record<VersionStatus, number> = {
  rejected: 0,
  client_replied: 1,
  in_progress: 2,
  custom: 3,
  client_reviewing: 4,
  approved: 99,
};

/**
 * 从所有未完结项目的每个分项「最新版本快照」中实时派生待跟进事项：
 * - 客户打回 / 客户已反馈 / 修改中 / 自定义 → 今日聚焦 & 推进看板「今天必做」
 * - 客户反馈中 → 推进看板「等反馈」（动态计算等待天数）
 * - 手动暂缓（deferred）→ 推进看板「待办池」
 * - 最终定稿（approved）或项目已完结 → 自动移出待跟进
 */
export function deriveProjectFollowUps(
  projects: CreativeProject[]
): ProjectFollowUpItem[] {
  const items: ProjectFollowUpItem[] = [];

  for (const project of projects) {
    if (project.completed) continue;

    // 每个分项只取最新一条版本快照（versions 按最新在前排布）
    const latestByModule = new Map<string, VersionSnapshot>();
    for (const version of project.versions) {
      if (!latestByModule.has(version.module)) {
        latestByModule.set(version.module, version);
      }
    }

    for (const [moduleName, version] of latestByModule.entries()) {
      if (version.status === 'approved') continue;

      let column: TaskColumn;
      if (version.deferred) {
        column = 'backlog';
      } else if (version.status === 'client_reviewing') {
        column = 'waiting';
      } else {
        column = 'today';
      }

      items.push({
        id: `proj-ver::${project.id}::${version.id}`,
        projectId: project.id,
        versionId: version.id,
        project,
        version,
        moduleName,
        column,
        priority: STATUS_PRIORITY[version.status] ?? 3,
        waitingDays: computeDaysSinceDate(version.date),
      });
    }
  }

  items.sort((a, b) => {
    if (a.priority !== b.priority) return a.priority - b.priority;
    return b.version.date.localeCompare(a.version.date);
  });

  return items;
}

/** 在工作台点击状态胶囊时的快速流转规则 */
export function getNextQuickStatus(current: VersionStatus): VersionStatus {
  if (current === 'rejected' || current === 'client_replied') {
    return 'in_progress';
  }
  if (current === 'client_reviewing') {
    return 'in_progress';
  }
  return 'client_reviewing';
}
