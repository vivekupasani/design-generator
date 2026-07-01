import { create } from "zustand";
import type { SceneGraph, SceneNode } from "@/types/scene";

interface SceneState {
  graph: SceneGraph | null;
  setGraph: (g: SceneGraph | null) => void;
  addNode: (n: SceneNode) => void;
  updateNode: (id: string, patch: Partial<SceneNode>) => void;
  removeNode: (id: string) => void;
  reset: () => void;
}

export const useSceneStore = create<SceneState>((set) => ({
  graph: null,
  setGraph: (g) => set({ graph: g }),
  addNode: (n) =>
    set((s) => {
      if (!s.graph) {
        return { graph: { rootId: n.id, nodes: { [n.id]: n }, order: [n.id] } };
      }
      return {
        graph: {
          ...s.graph,
          nodes: { ...s.graph.nodes, [n.id]: n },
          order: [...s.graph.order, n.id],
        },
      };
    }),
  updateNode: (id, patch) =>
    set((s) => {
      if (!s.graph || !s.graph.nodes[id]) return s;
      return {
        graph: {
          ...s.graph,
          nodes: { ...s.graph.nodes, [id]: { ...s.graph.nodes[id], ...patch } },
        },
      };
    }),
  removeNode: (id) =>
    set((s) => {
      if (!s.graph) return s;
      const { [id]: _removed, ...rest } = s.graph.nodes;
      return {
        graph: {
          ...s.graph,
          nodes: rest,
          order: s.graph.order.filter((x) => x !== id),
        },
      };
    }),
  reset: () => set({ graph: null }),
}));
