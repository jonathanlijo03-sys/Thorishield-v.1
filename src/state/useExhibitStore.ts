import { create } from 'zustand';
import type { ReadingLevel } from '../content/loadScript';

const LEVEL_STORAGE_KEY = 'thorishield_reading_level_v2';
const MOTION_STORAGE_KEY = 'thorishield_pause_motion_v2';

function readStoredLevel(): ReadingLevel {
  try {
    const raw = window.localStorage.getItem(LEVEL_STORAGE_KEY);
    if (raw === 'kid' || raw === 'engineer') return raw;
  } catch {
    // localStorage blocked
  }
  return 'kid';
}

function readStoredPauseMotion(): boolean {
  try {
    const raw = window.localStorage.getItem(MOTION_STORAGE_KEY);
    if (raw === 'true') return true;
    if (raw === 'false') return false;
  } catch {
    // localStorage blocked
  }
  return false;
}

export type SectionAxis = 'none' | 'x' | 'y' | 'z' | 'wedge';
export type CadViewMode = 'off' | 'dark' | 'paper';
export type QualityTier = 'HIGH' | 'MEDIUM' | 'LOW';

export interface CameraReadout {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export interface ExhibitState {
  readingLevel: ReadingLevel;
  pauseMotion: boolean;
  osReducedMotion: boolean;
  loaderProgress: number;
  loaderDone: boolean;
  webglFailed: boolean;
  scrollProgress: number;
  activeActIndex: number; // 1..11, 12 = outro
  activeTourPart: number; // 1..13
  explodeAmount: number; // 0..1
  selectedPartNo: string | null;
  sectionAxis: SectionAxis;
  sectionPos: number; // -1..1
  cadView: CadViewMode;
  functionColours: boolean;
  glassHousing: boolean;
  flowActive: boolean;
  flowSpeed: number;
  flowPaused: boolean;
  flowStepNonce: number;
  cutPowerTriggered: boolean;
  cutPowerElapsed: number; // 0..13.5
  qualityTier: QualityTier;
  cameraReadout: CameraReadout;
  resetCameraNonce: number;
  setReadingLevel: (level: ReadingLevel) => void;
  togglePauseMotion: () => void;
  setOsReducedMotion: (val: boolean) => void;
  setLoaderProgress: (p: number) => void;
  setLoaderDone: (done: boolean) => void;
  setWebglFailed: (failed: boolean) => void;
  setScrollState: (progress: number, actIndex: number, tourPart: number) => void;
  setExplodeAmount: (val: number) => void;
  setSelectedPartNo: (partNo: string | null) => void;
  setSectionAxis: (axis: SectionAxis) => void;
  setSectionPos: (pos: number) => void;
  setCadView: (mode: CadViewMode) => void;
  setFunctionColours: (val: boolean) => void;
  setGlassHousing: (val: boolean) => void;
  setFlowActive: (val: boolean) => void;
  setFlowSpeed: (speed: number) => void;
  setFlowPaused: (paused: boolean) => void;
  stepFlow: () => void;
  triggerCutPower: () => void;
  resetCutPower: () => void;
  advanceCutPower: (dt: number) => void;
  setQualityTier: (tier: QualityTier) => void;
  setCameraReadout: (x: number, y: number, z: number) => void;
  triggerResetCamera: () => void;
}

export const useExhibitStore = create<ExhibitState>((set) => ({
  readingLevel: typeof window !== 'undefined' ? readStoredLevel() : 'kid',
  pauseMotion: typeof window !== 'undefined' ? readStoredPauseMotion() : false,
  osReducedMotion: false,
  loaderProgress: 0,
  loaderDone: false,
  webglFailed: false,
  scrollProgress: 0,
  activeActIndex: 1,
  activeTourPart: 1,
  explodeAmount: 0,
  selectedPartNo: null,
  sectionAxis: 'none',
  sectionPos: 0,
  cadView: 'off',
  functionColours: false,
  glassHousing: false,
  flowActive: false,
  flowSpeed: 1,
  flowPaused: false,
  flowStepNonce: 0,
  cutPowerTriggered: false,
  cutPowerElapsed: 0,
  qualityTier: 'HIGH',
  cameraReadout: { x: -13, y: 3.4, z: 13.5 },
  resetCameraNonce: 0,

  setReadingLevel: (level) => {
    try {
      window.localStorage.setItem(LEVEL_STORAGE_KEY, level);
    } catch {
      // ignore
    }
    set({ readingLevel: level });
  },

  togglePauseMotion: () =>
    set((s) => {
      const next = !s.pauseMotion;
      try {
        window.localStorage.setItem(MOTION_STORAGE_KEY, String(next));
      } catch {
        // ignore
      }
      return { pauseMotion: next };
    }),

  setOsReducedMotion: (val) => set({ osReducedMotion: val }),
  setLoaderProgress: (p) => set({ loaderProgress: p }),
  setLoaderDone: (done) => set({ loaderDone: done }),
  setWebglFailed: (failed) => set({ webglFailed: failed }),
  setScrollState: (scrollProgress, activeActIndex, activeTourPart) =>
    set({ scrollProgress, activeActIndex, activeTourPart }),
  setExplodeAmount: (explodeAmount) => set({ explodeAmount }),
  setSelectedPartNo: (selectedPartNo) => set({ selectedPartNo }),
  setSectionAxis: (sectionAxis) => set({ sectionAxis }),
  setSectionPos: (sectionPos) => set({ sectionPos }),
  setCadView: (cadView) => set({ cadView }),
  setFunctionColours: (functionColours) => set({ functionColours }),
  setGlassHousing: (glassHousing) => set({ glassHousing }),
  setFlowActive: (flowActive) => set({ flowActive }),
  setFlowSpeed: (flowSpeed) => set({ flowSpeed }),
  setFlowPaused: (flowPaused) => set({ flowPaused }),
  stepFlow: () => set((s) => ({ flowStepNonce: s.flowStepNonce + 1 })),
  triggerCutPower: () => set({ cutPowerTriggered: true, cutPowerElapsed: 0 }),
  resetCutPower: () => set({ cutPowerTriggered: false, cutPowerElapsed: 0 }),
  advanceCutPower: (dt) =>
    set((s) => {
      if (!s.cutPowerTriggered || s.cutPowerElapsed >= 13.5) return s;
      return { cutPowerElapsed: Math.min(13.5, s.cutPowerElapsed + dt) };
    }),
  setQualityTier: (qualityTier) => set({ qualityTier }),
  setCameraReadout: (x, y, z) => set({ cameraReadout: { x, y, z } }),
  triggerResetCamera: () =>
    set((s) => ({
      resetCameraNonce: s.resetCameraNonce + 1,
      selectedPartNo: null,
      explodeAmount: 0,
      sectionAxis: 'none',
      cadView: 'off',
      functionColours: false,
      glassHousing: false,
    })),
}));
