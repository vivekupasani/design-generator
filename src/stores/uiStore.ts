import { create } from "zustand";

interface UIState {
  zoom: number;
  panX: number;
  panY: number;
  setZoom: (z: number) => void;
  setPan: (x: number, y: number) => void;
  fitToView: () => void;
}

export const useUIStore = create<UIState>((set) => ({
  zoom: 0.6,
  panX: 0,
  panY: 0,
  setZoom: (zoom) => set({ zoom }),
  setPan: (panX, panY) => set({ panX, panY }),
  fitToView: () => set({ zoom: 0.6, panX: 0, panY: 0 }),
}));
