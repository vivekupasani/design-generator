import type { AIProvider } from "./provider";
import type { PageSpec } from "@/types/scene";

// Deterministic mock provider used when no API key is configured or Gemini fails.
export class MockProvider implements AIProvider {
  async generatePage(prompt: string): Promise<PageSpec> {
    const brand = extractBrand(prompt);
    const seed = hash(prompt);

    const palettes = [
      { primary: "#6366F1", accent: "#22D3EE", bg: "#0B0B12" },
      { primary: "#F97316", accent: "#EAB308", bg: "#0C0A09" },
      { primary: "#10B981", accent: "#84CC16", bg: "#04140F" },
      { primary: "#EC4899", accent: "#8B5CF6", bg: "#0E0715" },
      { primary: "#3B82F6", accent: "#06B6D4", bg: "#050B18" },
    ];
    const p = palettes[seed % palettes.length];

    return {
      theme: "dark",
      primaryColor: p.primary,
      accentColor: p.accent,
      backgroundColor: p.bg,
      sections: [
        {
          type: "navbar",
          logo: brand,
          items: ["Product", "Features", "Pricing", "Docs"],
          cta: "Get Started",
        },
        {
          type: "hero",
          eyebrow: "New · v2 launch",
          title: `Build ${brand} products at the speed of thought`,
          subtitle:
            "Ship polished, production-grade experiences in minutes with an AI-native design surface built for teams.",
          primaryButton: "Start free",
          secondaryButton: "Watch demo",
        },
        {
          type: "features",
          title: "Everything you need to ship",
          subtitle: "A modern toolkit for design-forward teams.",
          items: [
            { title: "Realtime canvas", description: "60fps GPU-accelerated rendering.", icon: "sparkles" },
            { title: "AI copilots", description: "Design, iterate, and refine with intent.", icon: "wand" },
            { title: "Composable blocks", description: "Reusable sections that adapt to any brand.", icon: "layers" },
            { title: "Version history", description: "Time-travel through every revision.", icon: "history" },
            { title: "Team spaces", description: "Collaborate without stepping on toes.", icon: "users" },
            { title: "One-click export", description: "Ship code, images, or full sites.", icon: "download" },
          ],
        },
        {
          type: "pricing",
          title: "Simple pricing",
          plans: [
            { name: "Starter", price: "$0", features: ["1 project", "Community support", "Basic export"] },
            { name: "Pro", price: "$24", features: ["Unlimited projects", "AI copilots", "Priority support"], highlight: true },
            { name: "Team", price: "$99", features: ["Team spaces", "SSO", "Audit logs"] },
          ],
        },
        {
          type: "cta",
          title: "Ready to design at the speed of AI?",
          subtitle: "Join thousands of teams building the future.",
          button: "Get Started Free",
        },
        {
          type: "footer",
          logo: brand,
          columns: [
            { title: "Product", links: ["Features", "Pricing", "Changelog"] },
            { title: "Company", links: ["About", "Careers", "Contact"] },
            { title: "Resources", links: ["Docs", "Blog", "Support"] },
          ],
          copyright: `© ${new Date().getFullYear()} ${brand}. All rights reserved.`,
        },
      ],
    };
  }
}

function extractBrand(prompt: string): string {
  const words = prompt.replace(/[^\w\s]/g, "").split(/\s+/).filter(Boolean);
  const cap = words.find((w) => /^[A-Z]/.test(w));
  if (cap) return cap;
  const first = words[0] ?? "Nova";
  return first.charAt(0).toUpperCase() + first.slice(1);
}

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}
