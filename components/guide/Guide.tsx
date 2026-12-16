"use client";

import Image from "next/image";
import { useState } from "react";
import { useAcademy } from "@/components/academy/AcademyProvider";
import { DEFAULT_GUIDE_ID, guideIdOrDefault, type GuidePose } from "@/lib/characters";

function GuideImage({
  preferred,
  fallback,
  className,
  width,
  height,
}: {
  preferred: string;
  fallback: string;
  className: string;
  width: number;
  height: number;
}) {
  const [src, setSrc] = useState(preferred);
  return (
    <Image
      src={src}
      alt=""
      width={width}
      height={height}
      unoptimized
      className={className}
      onError={() => {
        if (src !== fallback) setSrc(fallback);
        else if (src !== `/characters/${DEFAULT_GUIDE_ID}/base.webp`) setSrc(`/characters/${DEFAULT_GUIDE_ID}/base.webp`);
      }}
    />
  );
}

export function Guide({
  pose = "teach",
  size = "body",
  say,
  layout = "body",
  className = "",
}: {
  pose?: GuidePose;
  size?: "body" | "avatar";
  say?: string;
  layout?: "body" | "rail" | "hint";
  className?: string;
}) {
  const { data } = useAcademy();
  const id = guideIdOrDefault(data.guideId);
  const compact = size === "avatar" || layout === "hint";
  const preferred = compact ? `/characters/${id}/avatar.webp` : `/characters/${id}/${pose}.webp`;
  const fallback = compact ? `/characters/${DEFAULT_GUIDE_ID}/avatar.webp` : `/characters/${id}/base.webp`;
  const motion = pose === "celebrate" ? "guide-celebrate" : pose === "complete" ? "guide-complete" : pose === "introduce" ? "guide-introduce" : pose === "think" ? "guide-think" : "guide-idle";
  const imageClass = layout === "rail"
    ? "guide-rail-figure"
    : compact
      ? "h-14 w-14 rounded-full object-cover object-top"
      : "h-auto w-28";

  return (
    <figure className={`guide ${motion} ${layout === "rail" ? "guide-rail" : ""} ${compact ? "guide-avatar" : ""} ${className}`}>
      {layout === "rail" && say ? <figcaption className="guide-say guide-say-left">{say}</figcaption> : null}
      <GuideImage
        key={preferred}
        preferred={preferred}
        fallback={fallback}
        width={compact ? 96 : 160}
        height={compact ? 115 : 400}
        className={imageClass}
      />
      {layout !== "rail" && say ? <figcaption className="guide-say">{say}</figcaption> : null}
    </figure>
  );
}
