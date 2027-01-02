export const STUDIO_SOUND_KEY: string;
export const STUDIO_MOTION_KEY: string;

export type StudioSoundKind = 'tick' | 'shutter' | 'chime' | 'dismiss' | 'error';

export interface StudioSoundOptions {
  force?: boolean;
  volume?: number;
}

export function isStudioSoundEnabled(): boolean;
export function setStudioSoundEnabled(enabled: boolean): void;
export function isStudioReducedMotion(): boolean;
export function applyStudioMotionPreference(reduced?: boolean): void;
export function setStudioReducedMotion(reduced: boolean): void;
export function playStudioSound(kind?: StudioSoundKind, options?: StudioSoundOptions): void;
