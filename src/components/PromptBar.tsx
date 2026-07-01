import { useState } from "react";
import { motion } from "framer-motion";
import { Sparkles, Loader2 } from "lucide-react";
import { getAIProvider } from "@/ai/gemini";
import { buildMultiPageSceneGraph } from "@/layout/engine";
import { useSceneStore } from "@/stores/sceneStore";
import { useGenerationStore } from "@/stores/generationStore";
import { useSelectionStore } from "@/stores/selectionStore";
import type { PageSpec } from "@/types/scene";

const SUGGESTIONS = [
  "A minimalist landing page for an AI note-taking app called Nova",
  "SaaS dashboard homepage for Prism",
  "Bold marketing site for a running shoe brand called Meridian",
  "Fintech landing page for a modern banking app called Ledger",
  "Build 3 pages for a startup called Arlo – landing, about, and contact",
];

export function PromptBar() {
  const [value, setValue] = useState("");
  const { status, step, setStatus, setStep, setPrompt, setError, reset } =
    useGenerationStore();
  const setGraph = useSceneStore((s) => s.setGraph);
  const selectionReset = useSelectionStore((s) => s.select);

  const busy = status === "planning" || status === "designing";

  async function run(prompt: string) {
    if (!prompt.trim() || busy) return;
    reset();
    setPrompt(prompt);
    selectionReset(null);
    setGraph(null);
    setStatus("planning");
    setStep("Planning layout…");
    try {
      const provider = getAIProvider();
      const pageCount = parsePageCount(prompt);
      const cleanPrompt = prompt.replace(/\d+\s*pages?\b/gi, "").trim();

      const specs: PageSpec[] = [];
      for (let p = 0; p < pageCount; p++) {
        const pagePrompt = pageCount > 1
          ? `Design page ${p + 1} of ${pageCount} for a website about: ${cleanPrompt}. Make it distinct and complementary.`
          : prompt;
        const spec = await provider.generatePage(pagePrompt);
        specs.push(spec);
      }

      setStatus("designing");
      setStep("Composing pages…");

      // Progressive reveal: reveal pages one by one
      for (let p = 1; p <= specs.length; p++) {
        const partialSpecs = specs.slice(0, p);
        const graph = buildMultiPageSceneGraph(partialSpecs);
        setGraph(graph);
        setStep(`Designing page ${p}…`);
        await sleep(800);
      }

      setStatus("done");
      setStep("Done");
    } catch (e) {
      console.error(e);
      setError(e instanceof Error ? e.message : "Generation failed");
      setStatus("error");
      setStep("Something went wrong");
    }
  }

  return (
    <div className="prompt-bar">
      <div className="prompt-shell">
        <div className="prompt-input-wrap">
          <Sparkles className="prompt-icon" size={18} />
          <input
            className="prompt-input"
            placeholder="Describe the website you want to design…"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") run(value);
            }}
            disabled={busy}
          />
          <motion.button
            className="prompt-btn"
            whileTap={{ scale: 0.97 }}
            onClick={() => run(value)}
            disabled={busy || !value.trim()}
          >
            {busy ? <Loader2 className="spin" size={16} /> : <Sparkles size={16} />}
            <span>{busy ? "Designing…" : "Generate"}</span>
          </motion.button>
        </div>
        <div className="prompt-suggestions">
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              className="suggestion-chip"
              onClick={() => {
                setValue(s);
                run(s);
              }}
              disabled={busy}
            >
              {s}
            </button>
          ))}
        </div>
        {busy && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            className="prompt-status"
          >
            <span className="status-dot" />
            <span>{step}</span>
          </motion.div>
        )}
      </div>
    </div>
  );
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

function parsePageCount(prompt: string): number {
  const match = prompt.match(/(\d+)\s*pages?\b/i);
  if (match) {
    return Math.max(1, Math.min(parseInt(match[1], 10), 10));
  }
  return 1;
}
