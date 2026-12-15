#!/usr/bin/env python3
"""Regenerate the Listen recaps with Kokoro-82M, voice af_heart.

Kokoro-82M is Apache-2.0. af_heart is its highest-graded American English voice.
The script downloads the ONNX weights into ~/.cache/kokoro on first run.
Lessons whose script hash is unchanged are left in place. Pass --force to redo them.

  npm run listen:audio

Requires ffmpeg, espeak-ng, and: pip install kokoro-onnx soundfile
"""

from __future__ import annotations

import json
import os
import re
import subprocess
import sys
import urllib.request
from multiprocessing import Pool
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public" / "audio"
SCRIPTS = Path(os.environ.get("LISTEN_SCRIPTS", "/tmp/listen-scripts.json"))
CACHE = Path(os.environ.get("KOKORO_CACHE", Path.home() / ".cache" / "kokoro"))
MODEL_URL = "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.onnx"
VOICES_URL = "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin"
VOICE = "af_heart"
SAMPLE_RATE = 24000
CARD_GAP = 0.32
BITRATE = "40k"

# Spoken form only. The transcript on the page keeps the lesson wording.
SPOKEN = (
    ("CBUAE", "C.B.U.A.E."),
    ("IFRS", "I.F.R.S."),
    ("WHT", "W.H.T."),
    ("FTA", "F.T.A."),
    ("TRN", "T.R.N."),
    ("UAE", "U.A.E."),
    ("AED", "A.E.D."),
    ("SBR", "S.B.R."),
    ("MoF", "Ministry of Finance"),
)

_kokoro = None


def speakable(text: str) -> str:
    for source, dest in SPOKEN:
        text = re.sub(rf"\b{re.escape(source)}\b", dest, text)
    return text


def ensure_models() -> tuple[Path, Path]:
    CACHE.mkdir(parents=True, exist_ok=True)
    model = CACHE / "kokoro-v1.0.onnx"
    voices = CACHE / "voices-v1.0.bin"
    for path, url in ((model, MODEL_URL), (voices, VOICES_URL)):
        if path.exists() and path.stat().st_size > 1_000_000:
            continue
        print(f"downloading {path.name}", flush=True)
        urllib.request.urlretrieve(url, path)
    return model, voices


def engine():
    global _kokoro
    if _kokoro is None:
        os.environ.setdefault("OMP_NUM_THREADS", "1")
        from kokoro_onnx import Kokoro

        model, voices = ensure_models()
        _kokoro = Kokoro(str(model), str(voices))
    return _kokoro


def synth(job: dict) -> dict:
    kokoro = engine()
    parts: list[np.ndarray] = []
    cues = []
    cursor = 0
    cards = job["cards"]
    for index, card in enumerate(cards):
        audio, rate = kokoro.create(
            speakable(card["text"]),
            voice=VOICE,
            speed=1.0,
            lang="en-us",
            sentence_pause=0.22,
            clause_pause=0.1,
        )
        if rate != SAMPLE_RATE:
            raise RuntimeError(f"unexpected sample rate {rate}")
        start = cursor / SAMPLE_RATE
        parts.append(audio)
        cursor += len(audio)
        if index < len(cards) - 1:
            gap = np.zeros(int(CARD_GAP * SAMPLE_RATE), dtype=audio.dtype)
            parts.append(gap)
            cursor += len(gap)
        cues.append({"title": card["title"], "start": round(start, 3), "end": round(cursor / SAMPLE_RATE, 3)})
    wav = np.concatenate(parts) if parts else np.zeros(1, dtype=np.float32)
    destination = Path(job["wav"])
    destination.parent.mkdir(parents=True, exist_ok=True)
    import soundfile as sf

    sf.write(destination, wav, SAMPLE_RATE)
    return {"id": job["id"], "hash": job["hash"], "words": job["words"], "cards": cues, "wav": str(destination)}


def encode(wav: Path, mp3: Path) -> None:
    subprocess.run(
        ["ffmpeg", "-y", "-i", str(wav), "-codec:a", "libmp3lame", "-ac", "1", "-ar", "24000", "-b:a", BITRATE, str(mp3)],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )


def main() -> int:
    force = "--force" in sys.argv
    jobs = json.loads(SCRIPTS.read_text())
    OUT.mkdir(parents=True, exist_ok=True)
    pending = []
    kept = 0
    tmp = Path("/tmp/listen-wav")
    tmp.mkdir(parents=True, exist_ok=True)
    for job in jobs:
        mp3 = OUT / f"{job['id']}.mp3"
        meta = OUT / f"{job['id']}.json"
        if not force and mp3.exists() and meta.exists():
            current = json.loads(meta.read_text())
            if current.get("hash") == job["hash"] and current.get("voice") == VOICE:
                kept += 1
                continue
        job = dict(job)
        job["wav"] = str(tmp / f"{job['id']}.wav")
        pending.append(job)

    print(f"{len(jobs)} lessons, {kept} current, {len(pending)} to speak", flush=True)
    if not pending:
        return 0

    ensure_models()
    workers = min(3, os.cpu_count() or 1)
    written = []
    with Pool(workers) as pool:
        for result in pool.imap_unordered(synth, pending):
            mp3 = OUT / f"{result['id']}.mp3"
            encode(Path(result["wav"]), mp3)
            Path(result["wav"]).unlink(missing_ok=True)
            payload = {
                "model": "Kokoro-82M",
                "voice": VOICE,
                "license": "Apache-2.0",
                "hash": result["hash"],
                "cards": result["cards"],
            }
            (OUT / f"{result['id']}.json").write_text(json.dumps(payload, indent=2) + "\n")
            seconds = result["cards"][-1]["end"] if result["cards"] else 0
            print(f"{result['id']}: {seconds:.1f}s, {mp3.stat().st_size / 1000:.0f} KB", flush=True)
            written.append(mp3.stat().st_size)

    total = sum(path.stat().st_size for path in OUT.glob("*.mp3"))
    print(f"wrote {len(written)} files, total mp3 {total / 1_000_000:.1f} MB", flush=True)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
