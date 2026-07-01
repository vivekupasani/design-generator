import { lazy, Suspense } from "react";
import { Toolbar } from "./Toolbar";
import { PromptBar } from "./PromptBar";
import { LayersPanel } from "./LayersPanel";
import { Inspector } from "./Inspector";

// Canvas depends on PixiJS (browser only) — lazy-load to keep SSR safe.
const CanvasView = lazy(() =>
  import("@/canvas/CanvasView").then((m) => ({ default: m.CanvasView })),
);

export function AppShell() {
  return (
    <div className="app-shell">
      <Toolbar />
      <PromptBar />
      <div className="workspace">
        <LayersPanel />
        <div className="canvas-wrap">
          <Suspense fallback={<div className="canvas-fallback">Loading canvas…</div>}>
            <CanvasView />
          </Suspense>
        </div>
        <Inspector />
      </div>
    </div>
  );
}
