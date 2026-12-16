"use client";

import { useState } from "react";
import Link from "next/link";
import { useAcademy } from "@/components/academy/AcademyProvider";
import { primaryClass } from "@/components/actions/Actions";
import { ChoiceOption } from "@/components/choices/ChoiceOption";
import { NextCue } from "@/components/guidance/NextCue";
import { maxScenarioScore, type Scenario, type ScenarioChoice, type ScenarioNode } from "@/content/scenarios";

export function ScenarioPlay({ scenario }: { scenario: Scenario }) {
  const { update } = useAcademy();
  const [nodeId, setNodeId] = useState(scenario.start);
  const [score, setScore] = useState(0);
  const [last, setLast] = useState<ScenarioChoice | null>(null);
  const [started, setStarted] = useState(false);
  const total = maxScenarioScore(scenario);
  const node = scenario.nodes[nodeId];

  function choose(choice: ScenarioChoice) {
    setLast(choice);
    setScore((current) => current + choice.points);
    const next = scenario.nodes[choice.next];
    setNodeId(choice.next);
    if (next?.type === "end") {
      const finalScore = score + choice.points;
      update((current) => ({
        ...current,
        scenarios: {
          ...current.scenarios,
          [scenario.id]: { score: finalScore, total, at: new Date().toISOString() },
        },
      }));
    }
  }

  if (!node) return null;

  return (
    <article className="mx-auto max-w-3xl">
      <p className="text-xs tracking-[0.16em] text-gold uppercase">{scenario.difficulty}</p>
      <h1 className="font-display mt-2 text-5xl">{scenario.title}</h1>
      <p className="mt-3 leading-7">{scenario.intro}</p>
      {!started ? (
        <NextCue cueKey={`start-${scenario.id}`}>
          <button type="button" className={`${primaryClass} mt-6`} onClick={() => setStarted(true)}>Start story</button>
        </NextCue>
      ) : null}
      {started && node.type === "choice" ? <Choice key={nodeId} scenario={scenario} node={node} last={last} onChoose={choose} /> : null}
      {started && node.type === "end" ? (
        <section className="panel mt-6 p-5">
          <p className="text-xs text-gold">{node.best ? "Best path" : "Another path"}</p>
          <h2 className="font-display text-3xl">{node.title}</h2>
          <p className="mt-2 leading-7">{node.debrief}</p>
          <p className="mt-3 text-sm">Score {score} of {total}. A tick means the best path. The colour on your cards uses the completion colour in settings.</p>
          <Link className="mt-4 inline-block text-sm text-gold" href="/scenarios">All stories</Link>
        </section>
      ) : null}
    </article>
  );
}

function Choice({ scenario, node, last, onChoose }: { scenario: Scenario; node: ScenarioNode; last: ScenarioChoice | null; onChoose: (choice: ScenarioChoice) => void }) {
  const [pending, setPending] = useState<string | null>(null);
  const chosen = node.choices.find((choice) => choice.id === pending) ?? null;
  const finishes = chosen ? scenario.nodes[chosen.next]?.type === "end" : false;
  return (
    <section className="panel mt-6 p-5">
      <p className="text-sm text-muted">{node.scene}</p>
      <h2 className="font-display mt-2 text-3xl">{node.prompt}</h2>
      {last ? <p className="mt-3 leading-7">{last.consequence}</p> : null}
      <div className="mt-4 space-y-2" role="radiogroup" aria-label="Story choices">
        {node.choices.map((choice) => (
          <ChoiceOption key={choice.id} label={choice.label} selected={pending === choice.id} onSelect={() => setPending(choice.id)} />
        ))}
      </div>
      {chosen ? <NextCue cueKey={chosen.id}><button type="button" className={`${primaryClass} mt-4`} onClick={() => onChoose(chosen)}>{finishes ? "Finish" : "Next"}</button></NextCue> : null}
    </section>
  );
}
