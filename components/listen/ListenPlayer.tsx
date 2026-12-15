"use client";

import { useEffect, useMemo, useState } from "react";
import type { Lesson } from "@/lib/content/types";
import { listenScript } from "@/lib/listen/script";

const SPEEDS = [0.85, 1, 1.15, 1.3];

export function ListenPlayer({ lesson }: { lesson: Lesson }) {
  const script = useMemo(() => listenScript(lesson), [lesson]);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [fileOk, setFileOk] = useState(false);
  const [mini, setMini] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch(`/audio/${lesson.id}.mp3`, { method: "HEAD" })
      .then((response) => { if (!cancelled) setFileOk(response.ok); })
      .catch(() => { if (!cancelled) setFileOk(false); });
    return () => { cancelled = true; };
  }, [lesson.id]);

  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && window.speechSynthesis) window.speechSynthesis.cancel();
    };
  }, []);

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

  function play() {
    setPlaying(true);
    setMini(true);
    if (!fileOk) speakFrom(index, speed);
  }

  function stop() {
    setPlaying(false);
    if (typeof window !== "undefined" && window.speechSynthesis) window.speechSynthesis.cancel();
  }

  function chooseSpeed(next: number) {
    setSpeed(next);
    if (playing && !fileOk) speakFrom(index, next);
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
      <p className="mt-2 text-sm leading-6 text-muted">{fileOk ? "Playing the recorded recap." : "No recorded file is on the server, so this device will read the script aloud."}</p>
      <article className="mt-4 rounded-2xl border border-line bg-bg p-4" aria-live="polite">
        <p className="text-xs text-gold">{card?.title}</p>
        <p className="mt-2 leading-7">{card?.text}</p>
      </article>
      <ol className="mt-3 flex gap-1" aria-label="Recap sections">
        {script.cards.map((item, cardIndex) => (
          <li key={item.title} className="flex-1">
            <button type="button" className={`h-1.5 w-full rounded-full ${cardIndex === index ? "bg-[#6e1d2b]" : "bg-line"}`} aria-label={item.title} onClick={() => { setIndex(cardIndex); if (playing && !fileOk) speakFrom(cardIndex, speed); }} />
          </li>
        ))}
      </ol>
      <details className="mt-4">
        <summary className="cursor-pointer text-sm text-gold">Transcript</summary>
        <div className="mt-2 space-y-2 text-sm leading-6">
          {script.cards.map((item) => <p key={item.title}><span className="text-gold">{item.title}. </span>{item.text}</p>)}
        </div>
      </details>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {playing ? (
          <button type="button" className="rounded-full bg-[#6e1d2b] px-4 py-2 text-sm text-[#fbf7f0]" onClick={stop}>Stop</button>
        ) : (
          <button type="button" className="rounded-full bg-[#6e1d2b] px-4 py-2 text-sm text-[#fbf7f0]" onClick={play}>Play</button>
        )}
        {SPEEDS.map((value) => (
          <button key={value} type="button" aria-pressed={speed === value} className={`rounded-full border px-3 py-1 text-sm ${speed === value ? "border-[#6e1d2b]" : "border-line"}`} onClick={() => chooseSpeed(value)}>{value}×</button>
        ))}
      </div>
      {fileOk ? (
        <audio
          className="mt-3 w-full"
          controls
          src={`/audio/${lesson.id}.mp3`}
          onPlay={() => { setPlaying(true); setMini(true); }}
          onPause={() => setPlaying(false)}
          onTimeUpdate={(event) => {
            const ratio = event.currentTarget.duration ? event.currentTarget.currentTime / event.currentTarget.duration : 0;
            setIndex(Math.min(script.cards.length - 1, Math.floor(ratio * script.cards.length)));
          }}
        />
      ) : null}
      {mini ? (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper/95 px-4 py-3 backdrop-blur md:px-8" style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}>
          <div className="mx-auto flex max-w-3xl items-center gap-3">
            <button type="button" className="rounded-full bg-[#6e1d2b] px-3 py-1 text-sm text-[#fbf7f0]" onClick={() => (playing ? stop() : play())}>{playing ? "Stop" : "Play"}</button>
            <p className="min-w-0 flex-1 truncate text-sm">{lesson.title} · {card?.title}</p>
            <button type="button" className="text-sm text-muted" onClick={() => { stop(); setMini(false); }}>Close</button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
