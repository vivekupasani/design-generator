// PixiJS renderer that reads a SceneGraph and draws it on a canvas.
// Handles entrance animations, selection, and viewport transform.

import {
  Application,
  Container,
  Graphics,
  Text,
  TextStyle,
  type Renderer,
} from "pixi.js";
import type { SceneGraph, SceneNode, EntranceAnimation } from "@/types/scene";

interface RenderedNode {
  node: SceneNode;
  container: Container;
  graphics: Graphics;
  text?: Text;
  // Entrance
  entranceProgress: number; // 0..1
  entranceStarted: boolean;
}

export interface RendererCallbacks {
  onSelect: (id: string | null) => void;
}

export class CanvasRenderer {
  app: Application;
  world: Container;
  selectionLayer: Container;
  rendered = new Map<string, RenderedNode>();
  private startTime = performance.now();
  private selectedId: string | null = null;
  private callbacks: RendererCallbacks;
  private zoom = 0.6;
  private panX = 0;
  private panY = 0;
  private hostWidth = 800;
  private hostHeight = 600;
  private canvasContentWidth = 1440;
  private canvasContentHeight = 900;
  private contentOffsetX = 0;

  constructor(callbacks: RendererCallbacks) {
    this.callbacks = callbacks;
    this.app = new Application();
    this.world = new Container();
    this.selectionLayer = new Container();
  }

  async init(canvas: HTMLCanvasElement, width: number, height: number) {
    await this.app.init({
      canvas,
      width,
      height,
      backgroundAlpha: 0,
      antialias: true,
      resolution: window.devicePixelRatio || 1,
      autoDensity: true,
    });
    this.hostWidth = width;
    this.hostHeight = height;
    this.app.stage.addChild(this.world);
    this.app.stage.addChild(this.selectionLayer);

    this.app.stage.eventMode = "static";
    this.app.stage.hitArea = this.app.screen;
    this.app.stage.on("pointerdown", (e) => {
      if (e.target === this.app.stage) {
        this.setSelection(null);
        this.callbacks.onSelect(null);
      }
    });

    this.app.ticker.add(() => this.tick());
  }

  resize(width: number, height: number) {
    this.hostWidth = width;
    this.hostHeight = height;
    (this.app.renderer as Renderer).resize(width, height);
    this.applyViewport();
  }

  setViewport(zoom: number, panX: number, panY: number) {
    this.zoom = zoom;
    this.panX = panX;
    this.panY = panY;
    this.applyViewport();
  }

  private applyViewport() {
    // Center the design horizontally, apply zoom + pan
    const cx = this.hostWidth / 2 - (this.canvasContentWidth * this.zoom) / 2;
    this.world.position.set(cx + this.panX, 40 + this.panY);
    this.world.scale.set(this.zoom);
    this.selectionLayer.position.copyFrom(this.world.position);
    this.selectionLayer.scale.set(this.zoom);
  }

  setGraph(graph: SceneGraph | null) {
    // Diff: remove nodes no longer present
    const nextIds = new Set(graph ? graph.order : []);
    for (const [id, r] of this.rendered) {
      if (!nextIds.has(id)) {
        r.container.destroy({ children: true });
        this.rendered.delete(id);
      }
    }
    if (!graph) {
      this.canvasContentHeight = 900;
      this.applyViewport();
      return;
    }
    // Add/refresh nodes
    for (const id of graph.order) {
      const node = graph.nodes[id];
      if (!node) continue;
      const existing = this.rendered.get(id);
      if (existing) {
        existing.node = node;
        this.drawNode(existing);
      } else {
        this.createNode(node);
      }
    }
    // Update content dimensions for viewport
    const root = graph.nodes[graph.rootId];
    if (root) {
      this.canvasContentWidth = root.width;
      this.canvasContentHeight = root.height;
    }
    this.applyViewport();
  }

  setSelection(id: string | null) {
    this.selectedId = id;
    this.drawSelection();
  }

  private createNode(node: SceneNode) {
    const container = new Container();
    container.eventMode = "static";
    container.cursor = "pointer";
    container.on("pointerdown", (e) => {
      e.stopPropagation();
      this.setSelection(node.id);
      this.callbacks.onSelect(node.id);
    });
    const graphics = new Graphics();
    container.addChild(graphics);
    this.world.addChild(container);
    const r: RenderedNode = {
      node,
      container,
      graphics,
      entranceProgress: node.entrance ? 0 : 1,
      entranceStarted: !node.entrance,
    };
    this.rendered.set(node.id, r);
    this.drawNode(r);
  }

  private drawNode(r: RenderedNode) {
    const n = r.node;
    r.container.visible = n.visible;
    r.container.position.set(n.x, n.y);
    r.container.rotation = (n.rotation * Math.PI) / 180;

    const g = r.graphics;
    g.clear();

    // Shadow (very approximate: draw a soft rect underneath by drawing many low-alpha layers)
    if (n.shadow && (n.type === "button" || n.type === "card" || n.type === "rect" || n.type === "image")) {
      const s = n.shadow;
      const layers = 6;
      for (let i = 0; i < layers; i++) {
        const t = (i + 1) / layers;
        const spread = s.blur * t;
        g.roundRect(-spread + s.x, -spread + s.y, n.width + spread * 2, n.height + spread * 2, (n.radius ?? 0) + spread);
        g.fill({ color: s.color, alpha: (s.alpha / layers) * (1 - t) * 0.9 });
      }
    }

    switch (n.type) {
      case "frame":
      case "section":
      case "rect":
      case "card":
      case "button":
      case "image":
      case "badge":
      case "icon": {
        const radius = n.radius ?? 0;
        if (radius > 0) g.roundRect(0, 0, n.width, n.height, radius);
        else g.rect(0, 0, n.width, n.height);
        if (n.fill !== undefined) g.fill({ color: n.fill, alpha: n.fillAlpha ?? 1 });
        if (n.stroke !== undefined && n.strokeWidth) {
          g.stroke({ color: n.stroke, width: n.strokeWidth, alpha: 1 });
        }
        // Image placeholder gradient
        if (n.type === "image") {
          // simple diagonal accent
          g.moveTo(0, n.height * 0.6);
          g.lineTo(n.width, n.height * 0.2);
          g.lineTo(n.width, n.height);
          g.lineTo(0, n.height);
          g.closePath();
          g.fill({ color: 0xffffff, alpha: 0.04 });
        }
        break;
      }
      case "divider": {
        g.rect(0, 0, n.width, n.height);
        g.fill({ color: n.fill ?? 0x333333, alpha: n.fillAlpha ?? 1 });
        break;
      }
      case "text":
        // handled below via Text
        break;
    }

    // Text overlay (for text, button, badge)
    const label = n.text;
    if (label && (n.type === "text" || n.type === "button" || n.type === "badge")) {
      if (!r.text) {
        r.text = new Text({ text: label });
        r.container.addChild(r.text);
      }
      const style = new TextStyle({
        fill: n.textColor ?? 0xffffff,
        fontSize: n.fontSize ?? 14,
        fontWeight: (n.fontWeight ?? "400") as TextStyle["fontWeight"],
        fontFamily:
          n.fontFamily ??
          "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
        wordWrap: true,
        wordWrapWidth: n.width,
        align: n.align ?? "left",
        lineHeight: (n.fontSize ?? 14) * 1.25,
      });
      r.text.text = label;
      r.text.style = style;
      const metrics = r.text;
      let tx = 0;
      if (n.align === "center") tx = (n.width - metrics.width) / 2;
      else if (n.align === "right") tx = n.width - metrics.width;
      let ty = 0;
      if (n.type === "button" || n.type === "badge") {
        tx = (n.width - metrics.width) / 2;
        ty = (n.height - metrics.height) / 2;
      }
      r.text.position.set(tx, ty);
    } else if (r.text && !label) {
      r.text.destroy();
      r.text = undefined;
    }

    // Apply entrance transform
    this.applyEntrance(r);
  }

  private applyEntrance(r: RenderedNode) {
    const n = r.node;
    const e = n.entrance;
    if (!e) {
      r.container.alpha = n.opacity;
      r.container.scale.set(n.scale);
      return;
    }
    const p = r.entranceProgress;
    const eased = easeOutCubic(p);
    let alpha = eased * n.opacity;
    let scale = n.scale;
    let dx = 0, dy = 0;
    switch (e.kind) {
      case "fade": break;
      case "slide-down": dy = (1 - eased) * -30; break;
      case "slide-up":   dy = (1 - eased) * 40; break;
      case "scale":      scale = n.scale * (0.85 + 0.15 * eased); break;
      case "blur":       break; // filter cost too high, approximate with fade
    }
    r.container.alpha = alpha;
    r.container.scale.set(scale);
    r.container.position.set(n.x + dx, n.y + dy);
  }

  private tick() {
    const now = performance.now();
    for (const r of this.rendered.values()) {
      const e = r.node.entrance;
      if (!e) continue;
      const start = this.startTime + (r.node.entranceStart ?? 0) + e.delay;
      if (now < start) {
        r.container.alpha = 0;
        continue;
      }
      if (r.entranceProgress < 1) {
        const t = Math.min(1, (now - start) / e.duration);
        r.entranceProgress = t;
        this.applyEntrance(r);
      }
    }
    this.drawSelection();
  }

  // Reset the clock so newly added nodes animate in relative to now.
  resetEntranceClock() {
    this.startTime = performance.now();
    for (const r of this.rendered.values()) {
      r.entranceProgress = r.node.entrance ? 0 : 1;
    }
  }

  private drawSelection() {
    this.selectionLayer.removeChildren();
    if (!this.selectedId) return;
    const r = this.rendered.get(this.selectedId);
    if (!r) return;
    const n = r.node;
    const g = new Graphics();
    g.rect(n.x - 2, n.y - 2, n.width + 4, n.height + 4);
    g.stroke({ color: 0x6366f1, width: 2, alpha: 1 });
    // handles
    const handles = [
      [n.x - 4, n.y - 4],
      [n.x + n.width - 4, n.y - 4],
      [n.x - 4, n.y + n.height - 4],
      [n.x + n.width - 4, n.y + n.height - 4],
    ];
    for (const [hx, hy] of handles) {
      g.rect(hx, hy, 8, 8);
      g.fill({ color: 0xffffff, alpha: 1 });
      g.stroke({ color: 0x6366f1, width: 1.5 });
    }
    this.selectionLayer.addChild(g);
  }

  destroy() {
    this.app.destroy(true, { children: true });
    this.rendered.clear();
  }
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}
