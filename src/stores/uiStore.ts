import { create } from "zustand";

type Tool = "cursor" | "hand";

interface UIState {
  zoom: number;
  panX: number;
  panY: number;
  tool: Tool;
  setZoom: (z: number) => void;
  setPan: (x: number, y: number) => void;
  fitToView: () => void;
  setTool: (tool: Tool) => void;
}

export const useUIStore = create<UIState>((set) => ({
  zoom: 0.6,
  panX: 0,
  panY: 0,
  tool: "cursor",
  setZoom: (zoom) => set({ zoom }),
  setPan: (panX, panY) => set({ panX, panY }),
  fitToView: () => set({ zoom: 0.6, panX: 0, panY: 0 }),
  setTool: (tool) => set({ tool }),
}));
