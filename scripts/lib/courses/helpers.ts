import { getActivity3D } from "@/lib/activities3d";

/** Lesson title and summary for a built-in 3D activity, read from the registry. */
export function act(key: string) {
  const a = getActivity3D(key);
  if (!a) throw new Error(`Unknown 3D activity: ${key}`);
  return { key, title: `${a.kind === "simulation" ? "Simulation" : "Game"}: ${a.title}`, summary: a.blurb };
}

/** Standard course description built from the chapter list. */
export function describe(intro: string, chapters: string[], extras: string[], finalTitle: string) {
  return `${intro}

Every chapter follows the same simple learning path:

1. **Watch** – a short video explains the idea with everyday examples.
2. **Explore** – a hands-on 3D simulation lets your child move, build and test the idea.
3. **Play** – a 3D educational game with 10 rounds, stars and read-aloud questions.
4. **Check** – a short multiple-choice quiz with answers and explanations.
5. **Practise and submit** – an assignment with key points and questions to solve in a notebook, uploaded as a photo for the teacher to grade.

The course ends with the **${finalTitle}**, a final assessment covering every chapter, with a detailed result and weak-topic report.

**What makes it special**
${extras.map((e) => `- ${e}`).join("\n")}

**Chapters**
${chapters.map((c, i) => `${i + 1}. ${c}`).join("\n")}`;
}
