import { create } from "zustand";

export type GenStatus = "idle" | "planning" | "designing" | "done" | "error";

interface GenerationState {
  status: GenStatus;
  progress: number; // 0..1
  step: string;
  prompt: string;
  error: string | null;
  setStatus: (s: GenStatus) => void;
  setProgress: (p: number) => void;
  setStep: (s: string) => void;
  setPrompt: (p: string) => void;
  setError: (e: string | null) => void;
  reset: () => void;
}

export const useGenerationStore = create<GenerationState>((set) => ({
  status: "idle",
  progress: 0,
  step: "",
  prompt: "",
  error: null,
  setStatus: (status) => set({ status }),
  setProgress: (progress) => set({ progress }),
  setStep: (step) => set({ step }),
  setPrompt: (prompt) => set({ prompt }),
  setError: (error) => set({ error }),
  reset: () => set({ status: "idle", progress: 0, step: "", error: null }),
}));
