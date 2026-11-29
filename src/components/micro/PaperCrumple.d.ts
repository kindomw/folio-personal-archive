import { CSSProperties, ReactNode } from 'react';

export type PaperCrumpleState = 'flat' | 'holding' | 'crumpled' | 'creased';
export type PaperCrumpleReleaseMode = 'restore' | 'creased' | 'stay';

export interface PaperCrumpleProps {
  src?: string;
  alt?: string;
  width?: number;
  height?: number;
  sceneHeight?: number;
  paperColor?: string;
  shadowOpacity?: number;
  imageFit?: 'cover' | 'contain';
  releaseBehavior?: PaperCrumpleReleaseMode;
  releaseMode?: PaperCrumpleReleaseMode;
  returnToOrigin?: boolean;
  resetKey?: number | string;
  crumpleStrength?: number;
  crumpleSpeed?: number;
  disabled?: boolean;
  onStateChange?: (state: PaperCrumpleState) => void;
  className?: string;
  style?: CSSProperties;
}

export default function PaperCrumple(props: PaperCrumpleProps): ReactNode;
