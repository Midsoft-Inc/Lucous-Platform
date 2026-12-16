import type { CreationKind } from "@/models/Creation";

/** Which Play Zone tool opens each kind of saved creation. Client-safe. */
export const KIND_TOOL: Record<CreationKind, { tool: string; label: string }> = {
  drawing: { tool: "art-studio", label: "Drawing" },
  comic: { tool: "comic-creator", label: "Comic" },
  story: { tool: "story-writer", label: "Story" },
  mindmap: { tool: "mind-map", label: "Mind map" },
  slides: { tool: "slide-maker", label: "Slides" },
  code: { tool: "code-lab", label: "Code" },
  atom: { tool: "atom-builder", label: "Atom model" },
  deck: { tool: "deck-maker", label: "Flashcard deck" },
};
