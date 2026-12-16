import manifest from "@/public/characters/manifest.json";

export const GUIDE_POSES = ["introduce", "teach", "calculate", "celebrate", "think", "complete"] as const;

export type GuidePose = (typeof GUIDE_POSES)[number];

export interface GuideCharacter {
  id: string;
  name: string;
  description: string;
  gender: string;
  thumbnail: string;
  poses: string[];
}

export const DEFAULT_GUIDE_ID = "founder-default";

export const GUIDE_CHARACTERS = manifest.characters as GuideCharacter[];

export function guideIdOrDefault(id: string | undefined): string {
  if (id && GUIDE_CHARACTERS.some((character) => character.id === id)) return id;
  return DEFAULT_GUIDE_ID;
}

export function guideById(id: string | undefined): GuideCharacter {
  const resolved = guideIdOrDefault(id);
  return GUIDE_CHARACTERS.find((character) => character.id === resolved) ?? GUIDE_CHARACTERS[0];
}
