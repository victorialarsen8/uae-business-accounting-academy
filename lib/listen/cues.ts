export interface ListenCue {
  title: string;
  start: number;
  end: number;
}

/** Which recap card is being spoken at this playback time. */
export function cardIndexAt(time: number, cues: ListenCue[]): number {
  if (cues.length === 0) return 0;
  const index = cues.findIndex((cue, cueIndex) => time >= cue.start && (time < cue.end || cueIndex === cues.length - 1));
  if (index >= 0) return index;
  if (time < cues[0].start) return 0;
  return cues.length - 1;
}
