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
  const { zoom, panX, panY, setZoom, setPan, tool } = useUIStore();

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

  // Drag pan when hand tool is selected
  useEffect(() => {
    if (tool !== "hand") return;
    const host = hostRef.current;
    if (!host) return;

    let isPanning = false;
    let lastX = 0;
    let lastY = 0;

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return; // Only left click
      isPanning = true;
      lastX = e.clientX;
      lastY = e.clientY;
      host.classList.add("grabbing");
      host.setPointerCapture(e.pointerId);
      e.preventDefault();
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isPanning) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      setPan(panX + dx, panY + dy);
      lastX = e.clientX;
      lastY = e.clientY;
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!isPanning) return;
      isPanning = false;
      host.classList.remove("grabbing");
      host.releasePointerCapture(e.pointerId);
    };

    host.addEventListener("pointerdown", onPointerDown);
    host.addEventListener("pointermove", onPointerMove);
    host.addEventListener("pointerup", onPointerUp);
    host.addEventListener("pointerleave", onPointerUp);
    host.addEventListener("pointercancel", onPointerUp);

    return () => {
      host.removeEventListener("pointerdown", onPointerDown);
      host.removeEventListener("pointermove", onPointerMove);
      host.removeEventListener("pointerup", onPointerUp);
      host.removeEventListener("pointerleave", onPointerUp);
      host.removeEventListener("pointercancel", onPointerUp);
      host.classList.remove("grabbing");
    };
  }, [tool, panX, panY, setPan]);

  return (
    <div ref={hostRef} className="canvas-host" style={{ cursor: tool === "hand" ? "grab" : "default" }}>
      <div className="canvas-grid" aria-hidden />
      <canvas ref={canvasRef} className="canvas-el" />
    </div>
  );
}
