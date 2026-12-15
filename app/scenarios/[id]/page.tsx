import { notFound } from "next/navigation";
import { ScenarioPlay } from "@/components/scenarios/ScenarioPlay";
import { SCENARIOS, scenarioById } from "@/content/scenarios";

export function generateStaticParams() {
  return SCENARIOS.map((scenario) => ({ id: scenario.id }));
}

export default async function ScenarioPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const scenario = scenarioById(id);
  if (!scenario) notFound();
  return <ScenarioPlay scenario={scenario} />;
}
