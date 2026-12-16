"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Lesson } from "@/lib/content/types";
import { cardIndexAt, type ListenCue } from "@/lib/listen/cues";
import { LISTEN_SPEEDS } from "@/lib/listen/playback";
import { listenScript } from "@/lib/listen/script";

export function ListenPlayer({ lesson }: { lesson: Lesson }) {
  const script = useMemo(() => listenScript(lesson), [lesson]);
  const audioRef = useRef<HTMLAudioElement>(null);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [fileOk, setFileOk] = useState(false);
  const [cues, setCues] = useState<ListenCue[]>([]);
  const [mini, setMini] = useState(false);
  const timed = fileOk && cues.length === script.cards.length;

  useEffect(() => {
    document.documentElement.toggleAttribute("data-listen", mini);
    return () => document.documentElement.removeAttribute("data-listen");
  }, [mini]);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      fetch(`/audio/${lesson.id}.mp3`, { method: "HEAD" }).then((response) => response.ok).catch(() => false),
      fetch(`/audio/${lesson.id}.json`).then((response) => (response.ok ? response.json() : null)).catch(() => null),
    ]).then(([ok, manifest]) => {
      if (cancelled) return;
      setFileOk(ok);
      const cards = manifest && Array.isArray(manifest.cards) ? manifest.cards : [];
      setCues(cards.filter((card: ListenCue) => typeof card?.start === "number" && typeof card?.end === "number"));
    });
    return () => {
      cancelled = true;
      if (typeof window !== "undefined" && window.speechSynthesis) window.speechSynthesis.cancel();
    };
  }, [lesson.id]);

  function speakFrom(start: number, rate: number) {
    if (typeof window === "undefined" || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utter = (cardIndex: number) => {
      if (cardIndex >= script.cards.length) {
        setPlaying(false);
        return;
      }
      const utterance = new SpeechSynthesisUtterance(script.cards[cardIndex].text);
      utterance.rate = rate;
      utterance.onstart = () => setIndex(cardIndex);
      utterance.onend = () => utter(cardIndex + 1);
      utterance.onerror = () => setPlaying(false);
      window.speechSynthesis.speak(utterance);
    };
    utter(start);
  }

  function playRecorded() {
    const audio = audioRef.current;
    if (!audio) return;
    setMini(true);
    audio.playbackRate = speed;
    const cue = cues[index];
    if (audio.ended) audio.currentTime = cue?.start ?? 0;
    else if (cue && (audio.currentTime < cue.start - 0.08 || audio.currentTime >= cue.end - 0.02)) audio.currentTime = cue.start;
    void audio.play();
  }

  function play() {
    setMini(true);
    if (fileOk) {
      playRecorded();
      return;
    }
    setPlaying(true);
    speakFrom(index, speed);
  }

  function stop() {
    setPlaying(false);
    audioRef.current?.pause();
    if (typeof window !== "undefined" && window.speechSynthesis) window.speechSynthesis.cancel();
  }

  function chooseSpeed(next: number) {
    setSpeed(next);
    if (audioRef.current) audioRef.current.playbackRate = next;
    if (playing && !fileOk) speakFrom(index, next);
  }

  function chooseCard(cardIndex: number) {
    setIndex(cardIndex);
    if (fileOk && audioRef.current) {
      audioRef.current.currentTime = cues[cardIndex]?.start ?? 0;
      if (playing) void audioRef.current.play();
      return;
    }
    if (playing && !fileOk) speakFrom(cardIndex, speed);
  }

  const card = script.cards[index];

  return (
    <section className="panel p-5" aria-label="Listen recap">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs tracking-[0.16em] text-gold uppercase">Listen</p>
          <h2 className="font-display text-3xl">A short recap</h2>
        </div>
        <p className="text-sm text-muted">{script.words} words · about {Math.max(1, Math.round(script.words / 150))} min</p>
      </div>
      <p className="mt-2 text-sm leading-6 text-muted">{fileOk ? "Recorded recap. The browser voice is used only if this file cannot play." : "No recorded file is on the server, so this device will read the script aloud."}</p>
      <article className="mt-4 rounded-2xl border border-line bg-bg p-4" aria-live="polite">
        <p className="text-xs text-gold">{card?.title}</p>
        <p className="mt-2 leading-7">{card?.text}</p>
      </article>
      <ol className="mt-3 flex gap-1" aria-label="Recap sections">
        {script.cards.map((item, cardIndex) => {
          const span = timed ? Math.max(0.35, cues[cardIndex].end - cues[cardIndex].start) : 1;
          return (
            <li key={`${item.title}-${cardIndex}`} style={{ flexGrow: span, flexBasis: 0 }}>
              <button type="button" className={`h-1.5 w-full rounded-full ${cardIndex === index ? "bg-[#6e1d2b]" : "bg-line"}`} aria-label={item.title} aria-current={cardIndex === index ? "true" : undefined} onClick={() => chooseCard(cardIndex)} />
            </li>
          );
        })}
      </ol>
      <details className="mt-4">
        <summary className="cursor-pointer text-sm text-gold">Transcript</summary>
        <div className="mt-2 space-y-2 text-sm leading-6">
          {script.cards.map((item, cardIndex) => (
            <button key={`${item.title}-${cardIndex}`} type="button" className={`block w-full rounded-xl px-2 py-1 text-left ${cardIndex === index ? "bg-bg" : ""}`} aria-current={cardIndex === index ? "true" : undefined} onClick={() => chooseCard(cardIndex)}>
              <span className="text-gold">{item.title}. </span>{item.text}
            </button>
          ))}
        </div>
      </details>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {playing ? (
          <button type="button" className="rounded-full bg-[#6e1d2b] px-4 py-2 text-sm text-[#fbf7f0]" onClick={stop}>Stop</button>
        ) : (
          <button type="button" className="rounded-full bg-[#6e1d2b] px-4 py-2 text-sm text-[#fbf7f0]" onClick={play}>Play</button>
        )}
        <SpeedButtons speed={speed} onChoose={chooseSpeed} />
      </div>
      {fileOk ? (
        <audio
          ref={audioRef}
          className="mt-3 w-full"
          controls
          preload="metadata"
          src={`/audio/${lesson.id}.mp3`}
          onPlay={() => { setPlaying(true); setMini(true); }}
          onPause={() => setPlaying(false)}
          onTimeUpdate={(event) => {
            const time = event.currentTarget.currentTime;
            const next = timed
              ? cardIndexAt(time, cues)
              : Math.min(script.cards.length - 1, Math.floor((event.currentTarget.duration ? time / event.currentTarget.duration : 0) * script.cards.length));
            setIndex((current) => (current === next ? current : next));
          }}
        />
      ) : null}
      {mini ? (
        <div className="listen-bar fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper/95 py-3 backdrop-blur">
          <div className="mx-auto flex w-full max-w-3xl items-center gap-3 px-4">
            <button type="button" className="shrink-0 rounded-full bg-[#6e1d2b] px-3 py-2 text-sm text-[#fbf7f0]" onClick={() => (playing ? stop() : play())}>{playing ? "Stop" : "Play"}</button>
            <p className="min-w-0 flex-1 truncate text-sm">{lesson.title} · {card?.title}</p>
            <SpeedButtons speed={speed} onChoose={chooseSpeed} />
            <button type="button" className="text-sm text-muted" onClick={() => { stop(); setMini(false); }}>Close</button>
          </div>
        </div>
      ) : null}
    </section>
  );
}

function SpeedButtons({ speed, onChoose }: { speed: number; onChoose: (next: number) => void }) {
  return (
    <div className="flex flex-wrap gap-1" role="group" aria-label="Playback speed">
      {LISTEN_SPEEDS.map((value) => (
        <button key={value} type="button" aria-pressed={speed === value} aria-label={`${value} times speed`} className={`rounded-full border px-3 py-1 text-sm ${speed === value ? "border-[#6e1d2b]" : "border-line"}`} onClick={() => onChoose(value)}>{value}×</button>
      ))}
    </div>
  );
}
