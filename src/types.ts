export type TaskColumn = 'today' | 'waiting' | 'backlog';

export type TaskWorkStatus = 'doing' | 'waiting';

export type VersionStatus =
  | 'in_progress'
  | 'client_reviewing'
  | 'client_replied'
  | 'rejected'
  | 'approved'
  | 'custom';

export const VERSION_STATUS_META: Record<
  VersionStatus,
  { label: string; bg: string; text: string }
> = {
  in_progress: { label: '修改中', bg: '#EBF4FF', text: '#0071E3' },
  client_reviewing: { label: '客户反馈中', bg: '#FFF4E5', text: '#B25E09' },
  client_replied: { label: '客户已反馈', bg: '#F3EEFF', text: '#6E48B5' },
  rejected: { label: '客户打回', bg: '#FDECEC', text: '#D93025' },
  approved: { label: '最终定稿', bg: '#E8F8EE', text: '#1E8E3E' },
  custom: { label: '自定义状态', bg: 'rgba(0, 0, 0, 0.05)', text: '#1D1D1F' },
};

/** 解析版本状态展示（兼容自定义状态文案） */
export function resolveStatusMeta(status: VersionStatus, customLabel?: string) {
  const base = VERSION_STATUS_META[status] ?? VERSION_STATUS_META.in_progress;
  return status === 'custom' ? { ...base, label: customLabel || base.label } : base;
}

export const VERSION_STATUS_ORDER: VersionStatus[] = [
  'in_progress',
  'client_reviewing',
  'client_replied',
  'rejected',
  'approved',
];

export type ProjectTemplateId = 'tvc' | 'agency_4a' | 'blank';

export interface ProjectColorOption {
  id: string;
  name: string;
  hex: string;
}

/** 12 种低饱和度 macOS 精选色 */
export const PROJECT_COLORS: ProjectColorOption[] = [
  { id: 'slate-blue', name: '石板蓝', hex: '#5B7B9A' },
  { id: 'sage-green', name: '鼠尾草绿', hex: '#6B9078' },
  { id: 'warm-amber', name: '暖琥珀', hex: '#C88A4B' },
  { id: 'coral-red', name: '珊瑚红', hex: '#C86D65' },
  { id: 'lilac-purple', name: '丁香紫', hex: '#8C7AA9' },
  { id: 'terracotta', name: '暖陶土', hex: '#B87352' },
  { id: 'deep-teal', name: '深青灰', hex: '#587B7F' },
  { id: 'graphite', name: '石墨黑', hex: '#48484A' },
  { id: 'mist-blue', name: '雾霾蓝', hex: '#7393B3' },
  { id: 'olive-gray', name: '橄榄灰', hex: '#848B6B' },
  { id: 'dusty-rose', name: '干枯玫瑰', hex: '#B57C84' },
  { id: 'sand-brown', name: '沙砾棕', hex: '#9C856B' },
];

export type ProjectIconId =
  | 'clapperboard'
  | 'film'
  | 'camera'
  | 'palette'
  | 'megaphone'
  | 'file-text'
  | 'sparkles'
  | 'folder'
  | 'monitor'
  | 'layers'
  | 'music'
  | 'award';

export interface ProjectIconOption {
  id: ProjectIconId;
  label: string;
}

export type CustomProjectIcon =
  | { type: 'text'; value: string }
  | { type: 'image'; src: string };

export const PROJECT_ICONS: ProjectIconOption[] = [
  { id: 'clapperboard', label: '场记板' },
  { id: 'film', label: '胶片' },
  { id: 'camera', label: '相机' },
  { id: 'palette', label: '画板' },
  { id: 'megaphone', label: '喇叭' },
  { id: 'file-text', label: '文档' },
  { id: 'sparkles', label: '闪光' },
  { id: 'folder', label: '文件夹' },
  { id: 'monitor', label: '屏幕' },
  { id: 'layers', label: '图层' },
  { id: 'music', label: '音乐' },
  { id: 'award', label: '奖杯' },
];

export interface ProjectTemplate {
  id: ProjectTemplateId;
  name: string;
  description: string;
  modules: string[];
}

export const PROJECT_TEMPLATES: ProjectTemplate[] = [
  {
    id: 'tvc',
    name: 'TVC 影视制作',
    description: '适用于商业广告、品牌宣传片全流程分项归档',
    modules: [
      '创意',
      '导演脚本',
      '分镜脚本',
      '服化方案',
      '场地方案',
      '摄影方案',
      '演员',
      '美术道具',
    ],
  },
  {
    id: 'agency_4a',
    name: '4A 营销策划',
    description: '适用于整合营销、品牌战役与传播规划文档归档',
    modules: ['策略洞察', '营销方案', '创意策划', '传播规划', '执行排期'],
  },
  {
    id: 'blank',
    name: '空白自定义',
    description: '不预设分项结构，进入项目后按需自由添加',
    modules: [],
  },
];

export interface TaskItem {
  id: string;
  title: string;
  projectId: string;
  column: TaskColumn;
  workStatus: TaskWorkStatus;
  waitingDays?: number;
  waitingSince?: string; // ISO YYYY-MM-DD，用于动态计算真实等待天数
  completed?: boolean;
}

export interface ReferenceImage {
  id: string;
  title: string;
  subtitle: string;
  ratio: string;
  src: string;
}

export interface FileAttachment {
  id: string;
  name: string;
  sizeLabel: string;
  mimeType: string;
  url?: string;
}

export interface ReferenceLink {
  id: string;
  label: string;
  url: string;
  domain: string;
}

export interface ClientFeedback {
  author: string;
  date: string;
  content: string;
}

export interface VersionSnapshot {
  id: string;
  version: string; // e.g., "V3", "V2", "V1", "Final"
  module: string;
  date: string;
  status: VersionStatus;
  customStatusLabel?: string;
  deferred?: boolean; // 在推进看板中被手动移入待办池暂缓跟进时为 true
  summary: string;
  images: ReferenceImage[];
  attachments?: FileAttachment[];
  links: ReferenceLink[];
  clientFeedback?: ClientFeedback;
}

export interface FinalDeliverable {
  mediaType: 'video' | 'image';
  mediaUrl: string;
  mediaName: string;
  deliveryLink: string;
  closingNote: string;
  uploadedAt: string;
}

export interface LunarYearCycle {
  id: string;        // e.g., "2026", "2025"
  ganzhi: string;    // e.g., "丙午年"
  label: string;     // e.g., "丙午年 · 2026"
  rangeLabel: string; // e.g., "2026.02.17 — 2027.02.05"
}

export const LUNAR_YEAR_CYCLES: LunarYearCycle[] = [
  {
    id: '2026',
    ganzhi: '丙午年',
    label: '丙午年 · 2026',
    rangeLabel: '2026.02.17 — 2027.02.05 · 农历岁末归档',
  },
  {
    id: '2025',
    ganzhi: '乙巳年',
    label: '乙巳年 · 2025',
    rangeLabel: '2025.01.29 — 2026.02.16 · 农历岁末归档',
  },
];

export type ScratchFinish = 'silver' | 'gold' | 'holographic';

export interface CompletionCardData {
  serialCode: string; // e.g., "FOLIO-2026-08"
  finish: ScratchFinish;
  isMilestone: boolean;
  milestoneReason?: string;
  quote: string;
  moduleCount: number;
  versionCount: number;
  completedAt: string;
  revealed: boolean;
}

/** 内置 8 句不重复的温润收官寄语 */
export const COMPLETION_QUOTES: string[] = [
  '每一版 V1 到 Final 的反复推敲，都成了作品里的光',
  '甲方终于点了头，今晚允许自己彻底关掉电脑',
  '作品已入库，下一场好戏正在路上',
  '所有熬过的夜与推翻过的草图，此刻都有了名字',
  '又一次把脑海里的画面，稳稳落成了可以交付的作品',
  '收好这一帧的成就感，明天继续拍更有意思的片子',
  '从第一版灵感火花到最终定稿，每一次迭代都算数',
  '这支作品圆满落幕，记得请辛苦了这么久的自己吃顿好的',
];

export interface CreativeProject {
  id: string;
  name: string;
  description: string;
  dotColor: string;
  icon: ProjectIconId;
  customIcon?: CustomProjectIcon;
  client: string;
  createdAt: string;
  updatedAt: string;
  modules: string[];
  versions: VersionSnapshot[];
  finalDeliverable?: FinalDeliverable;
  completed?: boolean;
  completedAt?: string;
  lunarYear?: string; // e.g., "2026" | "2025"
  completionCard?: CompletionCardData;
}

export type ActiveRoute =
  | { type: 'workbench' }
  | { type: 'project'; projectId: string }
  | { type: 'annual-summary' };

export type WorkbenchTab = 'focus' | 'board';

export const SPRING_TRANSITION = {
  type: 'spring' as const,
  stiffness: 420,
  damping: 32,
  mass: 0.8,
};
