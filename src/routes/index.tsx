import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/AppShell";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Halo — AI Website Designer" },
      {
        name: "description",
        content:
          "Watch an AI designer compose beautiful, editable websites in real time on a Figma-like canvas.",
      },
      { property: "og:title", content: "Halo — AI Website Designer" },
      {
        property: "og:description",
        content:
          "A client-side AI design tool that renders progressive website designs on a PixiJS canvas.",
      },
    ],
  }),
  component: IndexPage,
});

function IndexPage() {
  return <AppShell />;
}
