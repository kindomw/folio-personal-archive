import type { CSSProperties, ReactNode } from 'react';

export type ScratchCardFinish = 'silver' | 'gold' | 'holographic';
export type ScratchCardRevealStyle = 'crumble' | 'fade' | 'instant';

export interface ScratchCardProps {
  width?: number;
  height?: number;
  radius?: number;
  finish?: ScratchCardFinish;
  brushSize?: number;
  threshold?: number;
  flakes?: boolean;
  revealStyle?: ScratchCardRevealStyle;
  label?: string;
  initiallyRevealed?: boolean;
  onReveal?: () => void;
  onProgress?: (ratio: number) => void;
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
}

declare function ScratchCard(props: ScratchCardProps): JSX.Element;

export default ScratchCard;
