import { useMemo } from "react";
import { ChevronRight, Eye, EyeOff, Lock, Unlock, Type, Square, Image as ImageIcon, MousePointerClick, Layers } from "lucide-react";
import { useSceneStore } from "@/stores/sceneStore";
import { useSelectionStore } from "@/stores/selectionStore";
import type { SceneNode, NodeType } from "@/types/scene";

const ICONS: Record<NodeType, typeof Type> = {
  frame: Layers, section: Layers, rect: Square, text: Type, image: ImageIcon,
  button: MousePointerClick, card: Square, icon: Square, divider: Square, badge: Square,
};

export function LayersPanel() {
  const graph = useSceneStore((s) => s.graph);
  const updateNode = useSceneStore((s) => s.updateNode);
  const { selectedId, select } = useSelectionStore();

  const tree = useMemo(() => {
    if (!graph) return [];
    return buildTree(graph.nodes, graph.rootId);
  }, [graph]);

  return (
    <div className="panel layers-panel">
      <div className="panel-header">Layers</div>
      <div className="panel-body">
        {tree.length === 0 ? (
          <div className="empty">No layers yet. Generate a design to begin.</div>
        ) : (
          tree.map((n) => (
            <LayerRow
              key={n.id}
              node={n}
              depth={0}
              selectedId={selectedId}
              onSelect={select}
              onToggleVisible={(id, v) => updateNode(id, { visible: v })}
              onToggleLock={(id, l) => updateNode(id, { locked: l })}
              nodes={graph!.nodes}
            />
          ))
        )}
      </div>
    </div>
  );
}

interface TreeNode extends SceneNode { childrenNodes: TreeNode[]; }
function buildTree(nodes: Record<string, SceneNode>, rootId: string): TreeNode[] {
  const root = nodes[rootId];
  if (!root) return [];
  const build = (n: SceneNode): TreeNode => ({
    ...n,
    childrenNodes: n.children.map((c) => nodes[c]).filter(Boolean).map(build),
  });
  return [build(root)];
}

function LayerRow({
  node, depth, selectedId, onSelect, onToggleVisible, onToggleLock, nodes,
}: {
  node: TreeNode; depth: number; selectedId: string | null;
  onSelect: (id: string) => void;
  onToggleVisible: (id: string, v: boolean) => void;
  onToggleLock: (id: string, l: boolean) => void;
  nodes: Record<string, SceneNode>;
}) {
  const Icon = ICONS[node.type] ?? Square;
  const hasChildren = node.childrenNodes.length > 0;
  return (
    <div>
      <div
        className={`layer-row ${selectedId === node.id ? "selected" : ""}`}
        style={{ paddingLeft: 8 + depth * 12 }}
        onClick={() => onSelect(node.id)}
      >
        {hasChildren ? (
          <ChevronRight size={12} className="chev" />
        ) : (
          <span className="chev-placeholder" />
        )}
        <Icon size={12} className="layer-icon" />
        <span className="layer-name">{node.name}</span>
        <div className="layer-actions">
          <button
            className="layer-action"
            onClick={(e) => { e.stopPropagation(); onToggleVisible(node.id, !node.visible); }}
          >
            {node.visible ? <Eye size={12} /> : <EyeOff size={12} />}
          </button>
          <button
            className="layer-action"
            onClick={(e) => { e.stopPropagation(); onToggleLock(node.id, !node.locked); }}
          >
            {node.locked ? <Lock size={12} /> : <Unlock size={12} />}
          </button>
        </div>
      </div>
      {hasChildren && node.childrenNodes.map((c) => (
        <LayerRow
          key={c.id} node={c} depth={depth + 1}
          selectedId={selectedId} onSelect={onSelect}
          onToggleVisible={onToggleVisible} onToggleLock={onToggleLock}
          nodes={nodes}
        />
      ))}
    </div>
  );
}
