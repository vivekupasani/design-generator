import { useSceneStore } from "@/stores/sceneStore";
import { useSelectionStore } from "@/stores/selectionStore";

export function Inspector() {
  const { selectedId } = useSelectionStore();
  const graph = useSceneStore((s) => s.graph);
  const updateNode = useSceneStore((s) => s.updateNode);
  const removeNode = useSceneStore((s) => s.removeNode);
  const node = selectedId && graph ? graph.nodes[selectedId] : null;

  return (
    <div className="panel inspector">
      <div className="panel-header">Inspector</div>
      <div className="panel-body">
        {!node ? (
          <div className="empty">Select a layer to edit its properties.</div>
        ) : (
          <div className="insp-groups">
            <div className="insp-group">
              <div className="insp-title">Layer</div>
              <label className="insp-row">
                <span>Name</span>
                <input
                  className="insp-input"
                  value={node.name}
                  onChange={(e) => updateNode(node.id, { name: e.target.value })}
                />
              </label>
              <label className="insp-row">
                <span>Type</span>
                <input className="insp-input" value={node.type} disabled />
              </label>
            </div>

            <div className="insp-group">
              <div className="insp-title">Position & size</div>
              <div className="insp-grid-2">
                <NumberField label="X" value={node.x} onChange={(v) => updateNode(node.id, { x: v })} />
                <NumberField label="Y" value={node.y} onChange={(v) => updateNode(node.id, { y: v })} />
                <NumberField label="W" value={node.width} onChange={(v) => updateNode(node.id, { width: v })} />
                <NumberField label="H" value={node.height} onChange={(v) => updateNode(node.id, { height: v })} />
              </div>
            </div>

            <div className="insp-group">
              <div className="insp-title">Appearance</div>
              <label className="insp-row">
                <span>Opacity</span>
                <input
                  type="range" min={0} max={1} step={0.01}
                  value={node.opacity}
                  onChange={(e) => updateNode(node.id, { opacity: Number(e.target.value) })}
                />
                <span className="insp-value">{Math.round(node.opacity * 100)}%</span>
              </label>
              {node.radius !== undefined && (
                <NumberField label="Radius" value={node.radius} onChange={(v) => updateNode(node.id, { radius: v })} />
              )}
              {node.fill !== undefined && (
                <ColorField label="Fill" value={node.fill} onChange={(v) => updateNode(node.id, { fill: v })} />
              )}
            </div>

            {node.text !== undefined && (
              <div className="insp-group">
                <div className="insp-title">Text</div>
                <label className="insp-row insp-row-col">
                  <span>Content</span>
                  <textarea
                    className="insp-input insp-textarea"
                    value={node.text}
                    rows={3}
                    onChange={(e) => updateNode(node.id, { text: e.target.value })}
                  />
                </label>
                {node.fontSize !== undefined && (
                  <NumberField
                    label="Size" value={node.fontSize}
                    onChange={(v) => updateNode(node.id, { fontSize: v })}
                  />
                )}
                {node.textColor !== undefined && (
                  <ColorField
                    label="Color" value={node.textColor}
                    onChange={(v) => updateNode(node.id, { textColor: v })}
                  />
                )}
              </div>
            )}

            <div className="insp-actions">
              <button className="insp-btn danger" onClick={() => removeNode(node.id)}>
                Delete layer
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function NumberField({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <label className="insp-mini">
      <span>{label}</span>
      <input
        type="number"
        className="insp-input"
        value={Math.round(value)}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  );
}
function ColorField({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  const hex = "#" + value.toString(16).padStart(6, "0");
  return (
    <label className="insp-row">
      <span>{label}</span>
      <input
        type="color"
        className="insp-color"
        value={hex}
        onChange={(e) => onChange(parseInt(e.target.value.replace("#", ""), 16))}
      />
      <span className="insp-value mono">{hex}</span>
    </label>
  );
}
