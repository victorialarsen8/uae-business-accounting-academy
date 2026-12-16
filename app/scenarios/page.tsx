import Link from "next/link";
import { SCENARIOS } from "@/content/scenarios";
import { difficultyLabel } from "@/lib/paths";

export default function ScenariosPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <p className="text-xs tracking-[0.18em] text-gold uppercase">What would you do?</p>
      <h1 className="font-display mt-2 text-5xl">Branching stories</h1>
      <p className="mt-3 leading-7 text-muted">Each choice has a consequence. The debrief names the best path. Your score is saved with your progress.</p>
      <ul className="mt-6 space-y-3">
        {SCENARIOS.map((scenario) => (
          <li key={scenario.id}>
            <Link className="panel block p-4" href={`/scenarios/${scenario.id}`}>
              <span className="text-xs text-gold">{difficultyLabel(scenario.difficulty)} · module {scenario.moduleId.slice(1)}</span>
              <span className="mt-1 block text-lg">Start story · {scenario.title}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
