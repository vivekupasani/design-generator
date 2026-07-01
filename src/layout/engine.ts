// Layout engine: converts a PageSpec into a positioned SceneGraph.

import type {
  PageSpec,
  SceneGraph,
  SceneNode,
  SectionSpec,
  NavbarSpec,
  HeroSpec,
  FeaturesSpec,
  PricingSpec,
  CtaSpec,
  FooterSpec,
  TestimonialsSpec,
  EntranceAnimation,
} from "@/types/scene";

export const CANVAS_WIDTH = 1440;
export const PAGE_GAP = 80;
const PAD_X = 80;
const SECTION_GAP = 16;

let idCounter = 0;
const nextId = (t: string) => `${t}_${++idCounter}_${Math.random().toString(36).slice(2, 7)}`;

function hexToNum(hex: string): number {
  const s = hex.replace("#", "");
  return parseInt(s.length === 3 ? s.split("").map((c) => c + c).join("") : s, 16);
}
function mix(a: number, b: number, t: number): number {
  const ar = (a >> 16) & 0xff, ag = (a >> 8) & 0xff, ab = a & 0xff;
  const br = (b >> 16) & 0xff, bg = (b >> 8) & 0xff, bb = b & 0xff;
  const r = Math.round(ar + (br - ar) * t);
  const g = Math.round(ag + (bg - ag) * t);
  const bl = Math.round(ab + (bb - ab) * t);
  return (r << 16) | (g << 8) | bl;
}

interface Ctx {
  nodes: Record<string, SceneNode>;
  order: string[];
  primary: number;
  accent: number;
  bg: number;
  surface: number;
  textPrimary: number;
  textMuted: number;
  border: number;
  timeCursor: number; // ms for entrance staggering
}

function makeNode(ctx: Ctx, partial: Partial<SceneNode> & { type: SceneNode["type"]; name: string }): SceneNode {
  const id = nextId(partial.type);
  const node: SceneNode = {
    x: 0, y: 0, width: 0, height: 0,
    opacity: 1, visible: true, locked: false, rotation: 0, scale: 1,
    children: [],
    ...partial,
    id,
  };
  ctx.nodes[id] = node;
  ctx.order.push(id);
  return node;
}

function entrance(kind: EntranceAnimation["kind"], delay: number, duration = 700): EntranceAnimation {
  return { kind, delay, duration };
}

export function buildSceneGraph(spec: PageSpec): SceneGraph {
  idCounter = 0;
  const primary = hexToNum(spec.primaryColor);
  const accent = hexToNum(spec.accentColor ?? spec.primaryColor);
  const bg = hexToNum(spec.backgroundColor ?? (spec.theme === "dark" ? "#0B0B12" : "#FFFFFF"));
  const isDark = spec.theme === "dark";
  const ctx: Ctx = {
    nodes: {},
    order: [],
    primary,
    accent,
    bg,
    surface: isDark ? mix(bg, 0xffffff, 0.06) : mix(bg, 0x000000, 0.04),
    textPrimary: isDark ? 0xf5f5f7 : 0x0a0a0f,
    textMuted: isDark ? 0x9aa0aa : 0x555b66,
    border: isDark ? mix(bg, 0xffffff, 0.12) : mix(bg, 0x000000, 0.1),
    timeCursor: 0,
  };

  // Root frame – we compute total height after sections
  const root = makeNode(ctx, {
    type: "frame",
    name: "Page",
    x: 0, y: 0, width: CANVAS_WIDTH, height: 0,
    fill: bg, fillAlpha: 1,
    entrance: entrance("fade", 0, 400),
    entranceStart: 0,
  });

  let y = 0;
  ctx.timeCursor = 300; // give background a beat

  for (const section of spec.sections) {
    const sectionNode = makeNode(ctx, {
      type: "section",
      name: section.type,
      x: 0, y, width: CANVAS_WIDTH, height: 0,
      fill: ctx.bg, fillAlpha: 0,
      parentId: root.id,
    });
    root.children.push(sectionNode.id);

    const sectionStart = ctx.timeCursor;
    const height = layoutSection(ctx, sectionNode, section);
    sectionNode.height = height;
    y += height + SECTION_GAP;

    // Section entrance: slide up
    sectionNode.entrance = entrance(section.type === "navbar" ? "slide-down" : "slide-up", 0, 600);
    sectionNode.entranceStart = sectionStart;

    // Advance the global time cursor past this section's staggered children.
    ctx.timeCursor = Math.max(ctx.timeCursor, sectionStart + 700);
  }

  root.height = y;
  return { rootId: root.id, nodes: ctx.nodes, order: ctx.order };
}

// -------------------- section layouts --------------------

function layoutSection(ctx: Ctx, parent: SceneNode, spec: SectionSpec): number {
  switch (spec.type) {
    case "navbar":   return layoutNavbar(ctx, parent, spec);
    case "hero":     return layoutHero(ctx, parent, spec);
    case "features": return layoutFeatures(ctx, parent, spec);
    case "pricing":  return layoutPricing(ctx, parent, spec);
    case "testimonials": return layoutTestimonials(ctx, parent, spec);
    case "cta":      return layoutCta(ctx, parent, spec);
    case "footer":   return layoutFooter(ctx, parent, spec);
  }
}

function addChild(parent: SceneNode, node: SceneNode) {
  node.parentId = parent.id;
  parent.children.push(node.id);
}

// ---- Navbar
function layoutNavbar(ctx: Ctx, parent: SceneNode, s: NavbarSpec): number {
  const H = 72;
  const cy = parent.y + H / 2;
  const start = ctx.timeCursor;

  const logo = makeNode(ctx, {
    type: "text", name: "Logo",
    x: PAD_X, y: cy - 14, width: 200, height: 28,
    text: s.logo, fontSize: 22, fontWeight: "700", textColor: ctx.textPrimary,
    entrance: entrance("fade", 100, 500), entranceStart: start,
  });
  addChild(parent, logo);

  // Nav items right-aligned
  const gap = 28;
  const itemWidths = s.items.map((t) => Math.max(40, t.length * 8 + 8));
  const ctaWidth = s.cta ? 130 : 0;
  const totalRight = itemWidths.reduce((a, b) => a + b, 0) + gap * (s.items.length - 1) + (s.cta ? gap + ctaWidth : 0);
  let xr = CANVAS_WIDTH - PAD_X - totalRight;
  s.items.forEach((label, i) => {
    const w = itemWidths[i];
    const item = makeNode(ctx, {
      type: "text", name: label,
      x: xr, y: cy - 9, width: w, height: 18,
      text: label, fontSize: 14, fontWeight: "500", textColor: ctx.textMuted, align: "center",
      entrance: entrance("fade", 200 + i * 60, 400), entranceStart: start,
    });
    addChild(parent, item);
    xr += w + gap;
  });

  if (s.cta) {
    const btn = makeNode(ctx, {
      type: "button", name: "CTA",
      x: xr, y: cy - 20, width: ctaWidth, height: 40,
      fill: ctx.primary, fillAlpha: 1, radius: 20,
      text: s.cta, fontSize: 14, fontWeight: "600", textColor: 0xffffff, align: "center",
      entrance: entrance("scale", 400, 500), entranceStart: start,
    });
    addChild(parent, btn);
  }
  return H;
}

// ---- Hero
function layoutHero(ctx: Ctx, parent: SceneNode, s: HeroSpec): number {
  const start = ctx.timeCursor;
  let y = parent.y + 80;
  const contentW = CANVAS_WIDTH - PAD_X * 2;

  if (s.eyebrow) {
    const eb = makeNode(ctx, {
      type: "badge", name: "Eyebrow",
      x: PAD_X + contentW / 2 - 110, y, width: 220, height: 30,
      fill: ctx.surface, fillAlpha: 1, radius: 15, stroke: ctx.border, strokeWidth: 1,
      text: s.eyebrow, fontSize: 12, fontWeight: "500", textColor: ctx.textMuted, align: "center",
      entrance: entrance("fade", 0, 500), entranceStart: start,
    });
    addChild(parent, eb);
    y += 46;
  }

  const titleH = 140;
  const title = makeNode(ctx, {
    type: "text", name: "Heading",
    x: PAD_X, y, width: contentW, height: titleH,
    text: s.title, fontSize: 64, fontWeight: "800", textColor: ctx.textPrimary, align: "center",
    entrance: entrance("slide-up", 150, 700), entranceStart: start,
  });
  addChild(parent, title);
  y += titleH + 12;

  const sub = makeNode(ctx, {
    type: "text", name: "Subtitle",
    x: PAD_X + contentW * 0.15, y, width: contentW * 0.7, height: 56,
    text: s.subtitle, fontSize: 19, fontWeight: "400", textColor: ctx.textMuted, align: "center",
    entrance: entrance("slide-up", 300, 700), entranceStart: start,
  });
  addChild(parent, sub);
  y += 80;

  // Buttons
  const bw = 160, bh = 48, gap = 12;
  const total = s.secondaryButton ? bw * 2 + gap : bw;
  const bx = PAD_X + contentW / 2 - total / 2;
  const primary = makeNode(ctx, {
    type: "button", name: "Primary CTA",
    x: bx, y, width: bw, height: bh,
    fill: ctx.primary, fillAlpha: 1, radius: 24,
    text: s.primaryButton, fontSize: 15, fontWeight: "600", textColor: 0xffffff, align: "center",
    shadow: { x: 0, y: 12, blur: 32, color: ctx.primary, alpha: 0.45 },
    entrance: entrance("scale", 500, 500), entranceStart: start,
  });
  addChild(parent, primary);
  if (s.secondaryButton) {
    const sec = makeNode(ctx, {
      type: "button", name: "Secondary CTA",
      x: bx + bw + gap, y, width: bw, height: bh,
      fill: ctx.surface, fillAlpha: 1, radius: 24, stroke: ctx.border, strokeWidth: 1,
      text: s.secondaryButton, fontSize: 15, fontWeight: "600", textColor: ctx.textPrimary, align: "center",
      entrance: entrance("scale", 600, 500), entranceStart: start,
    });
    addChild(parent, sec);
  }
  y += bh + 60;

  // Illustration placeholder
  const illH = 380;
  const ill = makeNode(ctx, {
    type: "image", name: "Hero visual",
    x: PAD_X + 40, y, width: contentW - 80, height: illH,
    fill: ctx.surface, fillAlpha: 1, radius: 24, stroke: ctx.border, strokeWidth: 1,
    shadow: { x: 0, y: 30, blur: 60, color: 0x000000, alpha: 0.35 },
    entrance: entrance("fade", 750, 900), entranceStart: start,
  });
  addChild(parent, ill);
  y += illH + 80;

  return y - parent.y;
}

// ---- Features
function layoutFeatures(ctx: Ctx, parent: SceneNode, s: FeaturesSpec): number {
  const start = ctx.timeCursor;
  let y = parent.y + 80;
  const contentW = CANVAS_WIDTH - PAD_X * 2;

  const title = makeNode(ctx, {
    type: "text", name: "Title",
    x: PAD_X, y, width: contentW, height: 60,
    text: s.title, fontSize: 44, fontWeight: "700", textColor: ctx.textPrimary, align: "center",
    entrance: entrance("slide-up", 0, 600), entranceStart: start,
  });
  addChild(parent, title);
  y += 68;

  if (s.subtitle) {
    const sub = makeNode(ctx, {
      type: "text", name: "Subtitle",
      x: PAD_X, y, width: contentW, height: 28,
      text: s.subtitle, fontSize: 17, fontWeight: "400", textColor: ctx.textMuted, align: "center",
      entrance: entrance("fade", 150, 500), entranceStart: start,
    });
    addChild(parent, sub);
    y += 48;
  }
  y += 24;

  const cols = 3;
  const gap = 24;
  const cardW = (contentW - gap * (cols - 1)) / cols;
  const cardH = 200;
  s.items.forEach((f, i) => {
    const row = Math.floor(i / cols);
    const col = i % cols;
    const cx = PAD_X + col * (cardW + gap);
    const cy = y + row * (cardH + gap);
    const card = makeNode(ctx, {
      type: "card", name: f.title,
      x: cx, y: cy, width: cardW, height: cardH,
      fill: ctx.surface, fillAlpha: 1, radius: 20, stroke: ctx.border, strokeWidth: 1,
      entrance: entrance("scale", 200 + i * 90, 500), entranceStart: start,
    });
    addChild(parent, card);
    const icon = makeNode(ctx, {
      type: "rect", name: "Icon",
      x: cx + 24, y: cy + 24, width: 44, height: 44,
      fill: ctx.primary, fillAlpha: 0.18, radius: 12,
      entrance: entrance("scale", 250 + i * 90, 400), entranceStart: start,
    });
    addChild(parent, icon);
    const t = makeNode(ctx, {
      type: "text", name: "Title",
      x: cx + 24, y: cy + 84, width: cardW - 48, height: 26,
      text: f.title, fontSize: 18, fontWeight: "600", textColor: ctx.textPrimary,
      entrance: entrance("fade", 300 + i * 90, 400), entranceStart: start,
    });
    addChild(parent, t);
    const d = makeNode(ctx, {
      type: "text", name: "Desc",
      x: cx + 24, y: cy + 116, width: cardW - 48, height: 60,
      text: f.description, fontSize: 14, fontWeight: "400", textColor: ctx.textMuted,
      entrance: entrance("fade", 350 + i * 90, 400), entranceStart: start,
    });
    addChild(parent, d);
  });
  const rows = Math.ceil(s.items.length / cols);
  y += rows * cardH + (rows - 1) * gap + 100;
  return y - parent.y;
}

// ---- Pricing
function layoutPricing(ctx: Ctx, parent: SceneNode, s: PricingSpec): number {
  const start = ctx.timeCursor;
  let y = parent.y + 80;
  const contentW = CANVAS_WIDTH - PAD_X * 2;

  const title = makeNode(ctx, {
    type: "text", name: "Title",
    x: PAD_X, y, width: contentW, height: 60,
    text: s.title, fontSize: 44, fontWeight: "700", textColor: ctx.textPrimary, align: "center",
    entrance: entrance("slide-up", 0, 600), entranceStart: start,
  });
  addChild(parent, title);
  y += 92;

  const cols = s.plans.length;
  const gap = 20;
  const cardW = (contentW - gap * (cols - 1)) / cols;
  const cardH = 340;
  s.plans.forEach((p, i) => {
    const cx = PAD_X + i * (cardW + gap);
    const card = makeNode(ctx, {
      type: "card", name: p.name,
      x: cx, y, width: cardW, height: cardH,
      fill: p.highlight ? ctx.primary : ctx.surface, fillAlpha: p.highlight ? 0.14 : 1,
      radius: 24,
      stroke: p.highlight ? ctx.primary : ctx.border, strokeWidth: p.highlight ? 2 : 1,
      entrance: entrance("slide-up", 100 + i * 120, 600), entranceStart: start,
    });
    addChild(parent, card);
    const name = makeNode(ctx, {
      type: "text", name: "Plan name",
      x: cx + 28, y: y + 28, width: cardW - 56, height: 24,
      text: p.name, fontSize: 16, fontWeight: "600", textColor: ctx.textMuted,
      entrance: entrance("fade", 200 + i * 120, 400), entranceStart: start,
    });
    addChild(parent, name);
    const price = makeNode(ctx, {
      type: "text", name: "Price",
      x: cx + 28, y: y + 60, width: cardW - 56, height: 60,
      text: p.price, fontSize: 46, fontWeight: "800", textColor: ctx.textPrimary,
      entrance: entrance("fade", 250 + i * 120, 400), entranceStart: start,
    });
    addChild(parent, price);
    p.features.forEach((f, fi) => {
      const feat = makeNode(ctx, {
        type: "text", name: f,
        x: cx + 28, y: y + 140 + fi * 26, width: cardW - 56, height: 22,
        text: `✓  ${f}`, fontSize: 14, fontWeight: "400", textColor: ctx.textPrimary,
        entrance: entrance("fade", 300 + i * 120 + fi * 40, 300), entranceStart: start,
      });
      addChild(parent, feat);
    });
    const btn = makeNode(ctx, {
      type: "button", name: "Choose",
      x: cx + 28, y: y + cardH - 60, width: cardW - 56, height: 42,
      fill: p.highlight ? ctx.primary : ctx.surface, fillAlpha: 1, radius: 21,
      stroke: p.highlight ? ctx.primary : ctx.border, strokeWidth: 1,
      text: p.highlight ? "Start Free Trial" : "Choose plan",
      fontSize: 14, fontWeight: "600",
      textColor: p.highlight ? 0xffffff : ctx.textPrimary, align: "center",
      entrance: entrance("scale", 500 + i * 120, 400), entranceStart: start,
    });
    addChild(parent, btn);
  });
  y += cardH + 100;
  return y - parent.y;
}

// ---- Testimonials
function layoutTestimonials(ctx: Ctx, parent: SceneNode, s: TestimonialsSpec): number {
  const start = ctx.timeCursor;
  let y = parent.y + 80;
  const contentW = CANVAS_WIDTH - PAD_X * 2;

  const title = makeNode(ctx, {
    type: "text", name: "Title",
    x: PAD_X, y, width: contentW, height: 60,
    text: s.title, fontSize: 40, fontWeight: "700", textColor: ctx.textPrimary, align: "center",
    entrance: entrance("slide-up", 0, 500), entranceStart: start,
  });
  addChild(parent, title);
  y += 90;

  const cols = Math.min(3, s.items.length);
  const gap = 20;
  const cardW = (contentW - gap * (cols - 1)) / cols;
  const cardH = 200;
  s.items.slice(0, cols).forEach((t, i) => {
    const cx = PAD_X + i * (cardW + gap);
    const card = makeNode(ctx, {
      type: "card", name: t.author,
      x: cx, y, width: cardW, height: cardH,
      fill: ctx.surface, fillAlpha: 1, radius: 20, stroke: ctx.border, strokeWidth: 1,
      entrance: entrance("scale", 100 + i * 120, 500), entranceStart: start,
    });
    addChild(parent, card);
    addChild(parent, makeNode(ctx, {
      type: "text", name: "Quote",
      x: cx + 24, y: y + 24, width: cardW - 48, height: 100,
      text: `"${t.quote}"`, fontSize: 15, fontWeight: "400", textColor: ctx.textPrimary,
      entrance: entrance("fade", 200 + i * 120, 400), entranceStart: start,
    }));
    addChild(parent, makeNode(ctx, {
      type: "text", name: "Author",
      x: cx + 24, y: y + cardH - 44, width: cardW - 48, height: 20,
      text: t.author + (t.role ? ` · ${t.role}` : ""),
      fontSize: 13, fontWeight: "600", textColor: ctx.textMuted,
      entrance: entrance("fade", 300 + i * 120, 400), entranceStart: start,
    }));
  });
  y += cardH + 100;
  return y - parent.y;
}

// ---- CTA
function layoutCta(ctx: Ctx, parent: SceneNode, s: CtaSpec): number {
  const start = ctx.timeCursor;
  const y = parent.y + 60;
  const contentW = CANVAS_WIDTH - PAD_X * 2;
  const bannerH = 220;
  const banner = makeNode(ctx, {
    type: "rect", name: "CTA banner",
    x: PAD_X, y, width: contentW, height: bannerH,
    fill: ctx.primary, fillAlpha: 1, radius: 28,
    shadow: { x: 0, y: 30, blur: 60, color: ctx.primary, alpha: 0.4 },
    entrance: entrance("scale", 0, 600), entranceStart: start,
  });
  addChild(parent, banner);
  addChild(parent, makeNode(ctx, {
    type: "text", name: "CTA title",
    x: PAD_X + 40, y: y + 60, width: contentW - 80, height: 44,
    text: s.title, fontSize: 34, fontWeight: "700", textColor: 0xffffff, align: "center",
    entrance: entrance("slide-up", 200, 500), entranceStart: start,
  }));
  if (s.subtitle) {
    addChild(parent, makeNode(ctx, {
      type: "text", name: "CTA sub",
      x: PAD_X + 40, y: y + 108, width: contentW - 80, height: 24,
      text: s.subtitle, fontSize: 15, fontWeight: "400", textColor: 0xffffff, align: "center",
      entrance: entrance("fade", 300, 500), entranceStart: start,
    }));
  }
  const bw = 200, bh = 48;
  addChild(parent, makeNode(ctx, {
    type: "button", name: "CTA button",
    x: PAD_X + contentW / 2 - bw / 2, y: y + bannerH - 80, width: bw, height: bh,
    fill: 0xffffff, fillAlpha: 1, radius: 24,
    text: s.button, fontSize: 15, fontWeight: "700", textColor: ctx.primary, align: "center",
    entrance: entrance("scale", 500, 500), entranceStart: start,
  }));
  return bannerH + 120;
}

// ---- Footer
function layoutFooter(ctx: Ctx, parent: SceneNode, s: FooterSpec): number {
  const start = ctx.timeCursor;
  const H = 260;
  const y = parent.y;
  const bg = makeNode(ctx, {
    type: "rect", name: "Footer bg",
    x: 0, y, width: CANVAS_WIDTH, height: H,
    fill: ctx.surface, fillAlpha: 1,
    entrance: entrance("fade", 0, 500), entranceStart: start,
  });
  addChild(parent, bg);

  addChild(parent, makeNode(ctx, {
    type: "text", name: "Logo",
    x: PAD_X, y: y + 40, width: 240, height: 28,
    text: s.logo, fontSize: 22, fontWeight: "700", textColor: ctx.textPrimary,
    entrance: entrance("fade", 100, 400), entranceStart: start,
  }));

  const cols = s.columns ?? [];
  const colW = 160;
  const gap = 32;
  const totalW = cols.length * colW + (cols.length - 1) * gap;
  let xr = CANVAS_WIDTH - PAD_X - totalW;
  cols.forEach((c, i) => {
    addChild(parent, makeNode(ctx, {
      type: "text", name: c.title,
      x: xr, y: y + 40, width: colW, height: 22,
      text: c.title, fontSize: 13, fontWeight: "700", textColor: ctx.textPrimary,
      entrance: entrance("fade", 200 + i * 100, 400), entranceStart: start,
    }));
    c.links.forEach((l, li) => {
      addChild(parent, makeNode(ctx, {
        type: "text", name: l,
        x: xr, y: y + 74 + li * 24, width: colW, height: 20,
        text: l, fontSize: 13, fontWeight: "400", textColor: ctx.textMuted,
        entrance: entrance("fade", 250 + i * 100 + li * 40, 300), entranceStart: start,
      }));
    });
    xr += colW + gap;
  });

  addChild(parent, makeNode(ctx, {
    type: "text", name: "Copyright",
    x: PAD_X, y: y + H - 40, width: CANVAS_WIDTH - PAD_X * 2, height: 18,
    text: s.copyright ?? "", fontSize: 12, fontWeight: "400", textColor: ctx.textMuted,
    entrance: entrance("fade", 600, 400), entranceStart: start,
  }));
  return H;
}

export function buildMultiPageSceneGraph(specs: PageSpec[]): SceneGraph {
  const graphs: SceneGraph[] = [];

  for (let i = 0; i < specs.length; i++) {
    const graph = buildSceneGraph(specs[i]);
    const offsetX = i * (CANVAS_WIDTH + PAGE_GAP);
    for (const id of graph.order) {
      graph.nodes[id].x += offsetX;
    }
    if (graph.nodes[graph.rootId]) {
      graph.nodes[graph.rootId].name = `Page ${i + 1}`;
    }
    graphs.push(graph);
  }

  const allNodes: Record<string, SceneNode> = {};
  const allOrder: string[] = [];
  let maxHeight = 0;

  for (const g of graphs) {
    Object.assign(allNodes, g.nodes);
    allOrder.push(...g.order);
    maxHeight = Math.max(maxHeight, g.nodes[g.rootId]?.height ?? 0);
  }

  const wrapperId = `wrapper_${Math.random().toString(36).slice(2, 7)}`;
  const totalWidth = specs.length * (CANVAS_WIDTH + PAGE_GAP) - PAGE_GAP;
  const extraPad = 80;

  allNodes[wrapperId] = {
    id: wrapperId,
    type: "frame",
    name: "Pages",
    x: 0, y: 0,
    width: totalWidth,
    height: maxHeight + extraPad,
    opacity: 1, visible: true, locked: false, rotation: 0, scale: 1,
    children: graphs.map((g) => g.rootId),
    fill: 0x000000, fillAlpha: 0,
  };
  allOrder.unshift(wrapperId);

  return { rootId: wrapperId, nodes: allNodes, order: allOrder };
}
