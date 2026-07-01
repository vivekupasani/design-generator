import { useEffect, useRef } from "react";
import { CanvasRenderer } from "./renderer";
import { useSceneStore } from "@/stores/sceneStore";
import { useSelectionStore } from "@/stores/selectionStore";
import { useUIStore } from "@/stores/uiStore";

export function CanvasView() {
  const hostRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<CanvasRenderer | null>(null);
  const select = useSelectionStore((s) => s.select);
  const selectedId = useSelectionStore((s) => s.selectedId);
  const graph = useSceneStore((s) => s.graph);
  const { zoom, panX, panY, setZoom, setPan } = useUIStore();

  useEffect(() => {
    if (!canvasRef.current || !hostRef.current) return;
    let disposed = false;
    const host = hostRef.current;
    const r = new CanvasRenderer({ onSelect: (id) => select(id) });
    rendererRef.current = r;
    const { width, height } = host.getBoundingClientRect();
    r.init(canvasRef.current, width, height).then(() => {
      if (disposed) r.destroy();
    });
    const ro = new ResizeObserver(() => {
      const { width: w, height: h } = host.getBoundingClientRect();
      r.resize(w, h);
    });
    ro.observe(host);
    return () => {
      disposed = true;
      ro.disconnect();
      r.destroy();
      rendererRef.current = null;
    };
  }, [select]);

  useEffect(() => {
    rendererRef.current?.setGraph(graph);
  }, [graph]);

  useEffect(() => {
    rendererRef.current?.setSelection(selectedId);
  }, [selectedId]);

  useEffect(() => {
    rendererRef.current?.setViewport(zoom, panX, panY);
  }, [zoom, panX, panY]);

  // Wheel zoom + drag pan
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        const next = Math.min(2, Math.max(0.15, zoom * (1 - e.deltaY * 0.002)));
        setZoom(next);
      } else {
        e.preventDefault();
        setPan(panX - e.deltaX, panY - e.deltaY);
      }
    };
    host.addEventListener("wheel", onWheel, { passive: false });
    return () => host.removeEventListener("wheel", onWheel);
  }, [zoom, panX, panY, setZoom, setPan]);

  return (
    <div ref={hostRef} className="canvas-host">
      <div className="canvas-grid" aria-hidden />
      <canvas ref={canvasRef} className="canvas-el" />
    </div>
  );
}
