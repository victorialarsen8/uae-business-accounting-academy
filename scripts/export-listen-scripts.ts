import { writeFileSync } from "node:fs";
import { lessons } from "@/lib/content/index";
import { listenScript, listenScriptHash } from "@/lib/listen/script";

const payload = lessons.map((lesson) => {
  const script = listenScript(lesson);
  return {
    id: lesson.id,
    title: lesson.title,
    words: script.words,
    hash: listenScriptHash(script.cards),
    cards: script.cards,
  };
});

const destination = process.argv[2] ?? "/tmp/listen-scripts.json";
writeFileSync(destination, JSON.stringify(payload));
console.log(`exported ${payload.length} listen scripts to ${destination}`);
