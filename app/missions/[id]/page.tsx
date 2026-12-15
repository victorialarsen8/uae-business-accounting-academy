import { notFound } from "next/navigation";
import { MissionPlay } from "@/components/missions/MissionPlay";
import { MISSIONS, missionById } from "@/content/missions";

export function generateStaticParams() {
  return MISSIONS.map((mission) => ({ id: mission.id }));
}

export default async function MissionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const mission = missionById(id);
  if (!mission) notFound();
  return <MissionPlay mission={mission} />;
}