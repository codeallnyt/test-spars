import { create } from 'zustand';
import type { Component } from '../types/marks';

interface MarksEntryState {
  /** The offering this marks entry session is for */
  offeringId: string | null;
  /** Active component tab */
  activeComponent: Component;
  /** Mode selected by the teacher */
  mode: 'student-card' | 'question-first' | 'speed' | null;
  /** True if there are unsaved changes (used for navigation guard) */
  hasUnsavedChanges: boolean;

  setOffering: (offeringId: string) => void;
  setComponent: (c: Component) => void;
  setMode: (m: MarksEntryState['mode']) => void;
  setUnsaved: (v: boolean) => void;
  reset: () => void;
}

const INITIAL: Pick<
  MarksEntryState,
  'offeringId' | 'activeComponent' | 'mode' | 'hasUnsavedChanges'
> = {
  offeringId: null,
  activeComponent: 'MID_SEM',
  mode: null,
  hasUnsavedChanges: false,
};

export const useMarksEntryStore = create<MarksEntryState>()((set) => ({
  ...INITIAL,

  setOffering:    (offeringId)  => set({ offeringId }),
  setComponent:   (c)           => set({ activeComponent: c }),
  setMode:        (m)           => set({ mode: m }),
  setUnsaved:     (v)           => set({ hasUnsavedChanges: v }),
  reset:          ()            => set(INITIAL),
}));
