import Link from "next/link";
import { NextCue } from "@/components/guidance/NextCue";
import { MISSIONS } from "@/content/missions";
import { difficultyLabel } from "@/lib/paths";

export default function MissionsPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <p className="text-xs tracking-[0.18em] text-gold uppercase">Run the company</p>
      <h1 className="font-display mt-2 text-5xl">Case missions</h1>
      <p className="mt-3 leading-7 text-muted">An inbox, a bank list, and a VAT figure. The model answer shows the profit and the balance sheet. Progress is saved with your account when you are signed in, and on this device when you are not.</p>
      <ul className="mt-6 space-y-3">
        {MISSIONS.map((mission, index) => (
          <li key={mission.id}>
            {index === 0 ? (
              <NextCue cueKey={mission.id}>
                <Link className="panel block p-4" href={`/missions/${mission.id}`}>
                  <span className="text-xs text-gold">{difficultyLabel(mission.difficulty)} · {mission.companyName}</span>
                  <span className="mt-1 block text-lg">Start mission · {mission.title}</span>
                  <span className="mt-1 block text-sm text-muted">{mission.period} · {mission.place}</span>
                </Link>
              </NextCue>
            ) : (
              <Link className="panel block p-4" href={`/missions/${mission.id}`}>
                <span className="text-xs text-gold">{difficultyLabel(mission.difficulty)} · {mission.companyName}</span>
                  <span className="mt-1 block text-lg">Start mission · {mission.title}</span>
                <span className="mt-1 block text-sm text-muted">{mission.period} · {mission.place}</span>
              </Link>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
