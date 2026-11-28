import {
  Award,
  Camera,
  Clapperboard,
  FileText,
  Film,
  Folder,
  Layers,
  Megaphone,
  Monitor,
  Music,
  Palette,
  Sparkles,
} from 'lucide-react';
import { CustomProjectIcon, ProjectIconId } from '../types';

const ICON_MAP = {
  clapperboard: Clapperboard,
  film: Film,
  camera: Camera,
  palette: Palette,
  megaphone: Megaphone,
  'file-text': FileText,
  sparkles: Sparkles,
  folder: Folder,
  monitor: Monitor,
  layers: Layers,
  music: Music,
  award: Award,
} as const;

interface ProjectIconGlyphProps {
  icon: ProjectIconId;
  customIcon?: CustomProjectIcon;
  size?: number;
  className?: string;
  color?: string;
}

export function ProjectIconGlyph({
  icon,
  customIcon,
  size = 14,
  className,
  color,
}: ProjectIconGlyphProps) {
  if (customIcon?.type === 'image') {
    return (
      <img
        src={customIcon.src}
        alt=""
        style={{ width: size, height: size }}
        className={`rounded-[3px] object-cover shrink-0 ${className ?? ''}`}
      />
    );
  }

  if (customIcon?.type === 'text' && customIcon.value.trim()) {
    return (
      <span
        style={{
          fontSize: Math.max(10, size - 1),
          lineHeight: 1,
          color: color ?? 'currentColor',
        }}
        className={`inline-flex items-center justify-center font-semibold shrink-0 ${className ?? ''}`}
      >
        {customIcon.value.trim().slice(0, 2)}
      </span>
    );
  }

  const IconComp = ICON_MAP[icon] ?? Folder;
  return (
    <IconComp
      size={size}
      strokeWidth={1.75}
      className={className}
      style={color ? { color } : undefined}
    />
  );
}

interface ProjectIconBadgeProps {
  icon: ProjectIconId;
  customIcon?: CustomProjectIcon;
  color: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
}

const SIZE_STYLES = {
  xs: { box: 'w-4 h-4 rounded-[5px]', icon: 10, text: 'text-[9px]' },
  sm: { box: 'w-5 h-5 rounded-[6px]', icon: 12, text: 'text-[10.5px]' },
  md: { box: 'w-7 h-7 rounded-[8px]', icon: 15, text: 'text-[13px]' },
  lg: { box: 'w-9 h-9 rounded-[10px]', icon: 18, text: 'text-[16px]' },
};

/**
 * Apple 提醒事项风格的克制项目图案徽章（支持内置图标、自定义字符/表情与自定义上传图片）
 */
export function ProjectIconBadge({
  icon,
  customIcon,
  color,
  size = 'sm',
}: ProjectIconBadgeProps) {
  const s = SIZE_STYLES[size];

  if (customIcon?.type === 'image') {
    return (
      <span
        className={`${s.box} shrink-0 inline-flex items-center justify-center overflow-hidden bg-[#F5F5F7]`}
        style={{ boxShadow: 'inset 0 0 0 1px rgba(0, 0, 0, 0.08)' }}
      >
        <img
          src={customIcon.src}
          alt=""
          className="w-full h-full object-cover"
        />
      </span>
    );
  }

  if (customIcon?.type === 'text' && customIcon.value.trim()) {
    return (
      <span
        className={`${s.box} shrink-0 inline-flex items-center justify-center text-white font-semibold leading-none transition-colors select-none ${s.text}`}
        style={{
          backgroundColor: color,
          boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.18)',
        }}
      >
        {customIcon.value.trim().slice(0, 2)}
      </span>
    );
  }

  return (
    <span
      className={`${s.box} shrink-0 inline-flex items-center justify-center text-white transition-colors`}
      style={{
        backgroundColor: color,
        boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.18)',
      }}
    >
      <ProjectIconGlyph icon={icon} size={s.icon} />
    </span>
  );
}
