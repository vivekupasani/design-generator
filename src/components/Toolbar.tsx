import { MousePointer2, Hand, ZoomIn, ZoomOut, Maximize2, Wand2 } from "lucide-react";
import { useUIStore } from "@/stores/uiStore";

export function Toolbar() {
  const { zoom, setZoom, fitToView, tool, setTool } = useUIStore();
  return (
    <div className="toolbar">
      <div className="toolbar-left">
        <div className="brand">
          <div className="brand-mark"><Wand2 size={16} /></div>
          <div className="brand-text">
            <div className="brand-name">Halo</div>
            <div className="brand-sub">AI Designer</div>
          </div>
        </div>
        <div className="divider" />
        <div className="tool-group">
          <button className={`tool ${tool === "cursor" ? "active" : ""}`} onClick={() => setTool("cursor")} title="Select"><MousePointer2 size={16} /></button>
          <button className={`tool ${tool === "hand" ? "active" : ""}`} onClick={() => setTool("hand")} title="Pan"><Hand size={16} /></button>
        </div>
      </div>

      <div className="toolbar-center">
        <span className="file-name">Untitled Design</span>
      </div>

      <div className="toolbar-right">
        <button className="tool" onClick={() => setZoom(Math.max(0.15, zoom - 0.1))}><ZoomOut size={16} /></button>
        <span className="zoom-label">{Math.round(zoom * 100)}%</span>
        <button className="tool" onClick={() => setZoom(Math.min(2, zoom + 0.1))}><ZoomIn size={16} /></button>
        <button className="tool" onClick={fitToView} title="Reset view"><Maximize2 size={16} /></button>
      </div>
    </div>
  );
}
