// Core scene graph & page spec types

export type NodeType =
  | "frame"
  | "section"
  | "rect"
  | "text"
  | "image"
  | "button"
  | "card"
  | "icon"
  | "divider"
  | "badge";

export interface Shadow {
  x: number;
  y: number;
  blur: number;
  color: number;
  alpha: number;
}

export interface SceneNode {
  id: string;
  type: NodeType;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  opacity: number;
  visible: boolean;
  locked: boolean;
  rotation: number;
  scale: number;
  // Style
  fill?: number; // hex 0xRRGGBB
  fillAlpha?: number;
  stroke?: number;
  strokeWidth?: number;
  radius?: number;
  shadow?: Shadow;
  // Text
  text?: string;
  fontSize?: number;
  fontWeight?: string;
  fontFamily?: string;
  textColor?: number;
  align?: "left" | "center" | "right";
  // Image
  imageUrl?: string;
  // Icon (lucide name)
  icon?: string;
  // Composition
  parentId?: string;
  children: string[];
  // Animation entrance
  entrance?: EntranceAnimation;
  entranceStart?: number; // ms since generation start
}

export interface EntranceAnimation {
  kind: "fade" | "slide-down" | "slide-up" | "scale" | "blur";
  duration: number;
  delay: number;
}

export interface SceneGraph {
  rootId: string;
  nodes: Record<string, SceneNode>;
  order: string[]; // draw order
}

// -------------------- AI PageSpec --------------------

export interface PageSpec {
  theme: "dark" | "light";
  primaryColor: string;
  accentColor?: string;
  backgroundColor?: string;
  sections: SectionSpec[];
}

export type SectionSpec =
  | NavbarSpec
  | HeroSpec
  | FeaturesSpec
  | PricingSpec
  | TestimonialsSpec
  | CtaSpec
  | FooterSpec;

export interface NavbarSpec {
  type: "navbar";
  logo: string;
  items: string[];
  cta?: string;
}
export interface HeroSpec {
  type: "hero";
  eyebrow?: string;
  title: string;
  subtitle: string;
  primaryButton: string;
  secondaryButton?: string;
}
export interface FeaturesSpec {
  type: "features";
  title: string;
  subtitle?: string;
  items: { icon?: string; title: string; description: string }[];
}
export interface PricingSpec {
  type: "pricing";
  title: string;
  plans: { name: string; price: string; features: string[]; highlight?: boolean }[];
}
export interface TestimonialsSpec {
  type: "testimonials";
  title: string;
  items: { quote: string; author: string; role?: string }[];
}
export interface CtaSpec {
  type: "cta";
  title: string;
  subtitle?: string;
  button: string;
}
export interface FooterSpec {
  type: "footer";
  logo: string;
  columns?: { title: string; links: string[] }[];
  copyright?: string;
}
