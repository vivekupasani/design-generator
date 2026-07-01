import { useState } from "react";
import { motion } from "framer-motion";
import { Sparkles, Loader2 } from "lucide-react";
import { getAIProvider } from "@/ai/gemini";
import { buildSceneGraph } from "@/layout/engine";
import { useSceneStore } from "@/stores/sceneStore";
import { useGenerationStore } from "@/stores/generationStore";
import { useSelectionStore } from "@/stores/selectionStore";

const SUGGESTIONS = [
  "A minimalist landing page for an AI note-taking app called Nova",
  "SaaS analytics dashboard homepage for Prism",
  "Bold marketing site for a running shoe brand called Meridian",
  "Fintech landing page for a modern banking app called Ledger",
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
      const spec = await provider.generatePage(prompt);
      setStatus("designing");
      setStep("Composing sections…");
      // Simulate progressive reveal by revealing one section at a time.
      // The layout engine already assigns staggered `entranceStart` values.
      // We reveal sections by cloning the spec and appending sections gradually.
      for (let i = 1; i <= spec.sections.length; i++) {
        const partial = { ...spec, sections: spec.sections.slice(0, i) };
        const graph = buildSceneGraph(partial);
        setGraph(graph);
        setStep(`Designing ${spec.sections[i - 1].type}…`);
        await sleep(650);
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
