export type StudioZoneId = 'papers' | 'thinkpad' | 'harness' | 'archive';

export type IdleActivity = 'typing' | 'writing' | 'coffee' | 'harness';

export interface StudioHotspotSpec {
  id: StudioZoneId;
  key: '1' | '2' | '3' | '4';
  /** Normalized 0..1 box on the 480x270 viewport */
  box: { x: number; y: number; w: number; h: number };
  /** Normalized 0..1 focal point for camera zoom & callout anchor */
  anchor: { x: number; y: number };
  /** Callout placement direction */
  calloutSide: 'left' | 'right' | 'top';
}

export const STUDIO_VIEW_W: number;
export const STUDIO_VIEW_H: number;
export const STUDIO_HOTSPOTS: readonly StudioHotspotSpec[];

export interface StudioSceneHandle {
  setHovered: (id: StudioZoneId | null) => void;
  setActive: (id: StudioZoneId | null) => void;
  setPointer: (nx: number, ny: number) => void;
  setPaused: (paused: boolean) => void;
  setMotionEnabled: (enabled: boolean) => void;
  getActivity: () => IdleActivity;
  seek: (seconds: number) => Promise<void>;
  destroy: () => void;
}

export function mountStudioScene(
  canvas: HTMLCanvasElement,
  opts?: {
    onActivityChange?: (activity: IdleActivity) => void;
    reducedMotion?: boolean;
  }
): Promise<StudioSceneHandle>;
