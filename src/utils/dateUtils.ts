import { CreativeProject, LunarYearCycle, TaskItem } from '../types';

const WEEKDAYS = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];

/** 获取当前本地 ISO 日期 YYYY-MM-DD */
export function getTodayISO(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** 获取当前本地日期与时间 YYYY-MM-DD HH:mm */
export function getNowDateTime(): string {
  const d = new Date();
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${getTodayISO()} ${hh}:${mm}`;
}

/** 获取「今日聚焦」顶部中文日期展示 */
export function getTodayChineseHeader(): string {
  const d = new Date();
  return `${d.getMonth() + 1} 月 ${d.getDate()} 日 · ${WEEKDAYS[d.getDay()]}`;
}

/** 根据任务 waitingSince 动态计算真实等待天数 */
export function computeWaitingDays(task: TaskItem): number {
  if (task.waitingSince) {
    const start = new Date(task.waitingSince);
    const now = new Date(getTodayISO());
    if (!Number.isNaN(start.getTime())) {
      const diff = Math.floor(
        (now.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)
      );
      return Math.max(1, diff + 1);
    }
  }
  return Math.max(1, task.waitingDays ?? 1);
}

/** 精确中国农历新年公历起止表（2024–2029） */
const KNOWN_LUNAR_CYCLES: {
  id: string;
  ganzhi: string;
  start: string;
  end: string;
}[] = [
  { id: '2029', ganzhi: '己酉年', start: '2029-02-13', end: '2030-02-02' },
  { id: '2028', ganzhi: '戊申年', start: '2028-01-26', end: '2029-02-12' },
  { id: '2027', ganzhi: '丁未年', start: '2027-02-06', end: '2028-01-25' },
  { id: '2026', ganzhi: '丙午年', start: '2026-02-17', end: '2027-02-05' },
  { id: '2025', ganzhi: '乙巳年', start: '2025-01-29', end: '2026-02-16' },
  { id: '2024', ganzhi: '甲辰年', start: '2024-02-10', end: '2025-01-28' },
];

/** 按真实春节界线计算任意日期所属农历年份 ID */
export function getLunarYearId(dateStr?: string): string {
  const iso = dateStr ?? getTodayISO();
  for (const cycle of KNOWN_LUNAR_CYCLES) {
    if (iso >= cycle.start && iso <= cycle.end) {
      return cycle.id;
    }
  }
  return iso.slice(0, 4);
}

export function getLunarCycleById(yearId: string): LunarYearCycle {
  const found = KNOWN_LUNAR_CYCLES.find((c) => c.id === yearId);
  if (found) {
    return {
      id: found.id,
      ganzhi: found.ganzhi,
      label: `${found.ganzhi} · ${found.id}`,
      rangeLabel: `${found.start.replace(/-/g, '.')} — ${found.end.replace(/-/g, '.')} · 农历岁末归档`,
    };
  }
  return {
    id: yearId,
    ganzhi: `${yearId} 农历年`,
    label: `${yearId} 年`,
    rangeLabel: `${yearId} 年度岁末归档`,
  };
}

/** 动态生成年度总结可选的农历周期列表（自动包含当前农历年 + 已有完结作品的年份） */
export function getAvailableLunarCycles(
  projects: CreativeProject[]
): LunarYearCycle[] {
  const currentLunar = getLunarYearId();
  const prevLunar = String(Number(currentLunar) - 1);
  const yearSet = new Set<string>([currentLunar, prevLunar]);

  projects.forEach((p) => {
    if (p.completed) {
      yearSet.add(p.lunarYear ?? getLunarYearId(p.completedAt ?? p.updatedAt));
    }
  });

  return Array.from(yearSet)
    .sort((a, b) => Number(b) - Number(a))
    .map(getLunarCycleById);
}
