"use client";

import Image from "next/image";
import { useState } from "react";
import { useAcademy } from "@/components/academy/AcademyProvider";
import { DEFAULT_GUIDE_ID, GUIDE_CHARACTERS, guideIdOrDefault, type GuidePose } from "@/lib/characters";

function GuideImage({
  preferred,
  fallback,
  srcSet,
  className,
  width,
  height,
}: {
  preferred: string;
  fallback: string;
  srcSet?: string;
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
      loading="lazy"
      {...(src === preferred && srcSet ? { srcSet } : {})}
      className={className}
      onError={() => {
        if (src !== fallback) setSrc(fallback);
        else if (!src.endsWith(`/characters/${DEFAULT_GUIDE_ID}/base.webp`)) setSrc(`/characters/${DEFAULT_GUIDE_ID}/base.webp`);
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
  const character = GUIDE_CHARACTERS.find((item) => item.id === id);
  const compact = size === "avatar" || layout === "hint";
  const hasPose = Boolean(character?.poses.includes(pose));
  const preferred = compact
    ? `/characters/${id}/avatar.webp`
    : hasPose
      ? `/characters/${id}/${pose}.webp`
      : `/characters/${id}/present.webp`;
  const fallback = compact ? `/characters/${DEFAULT_GUIDE_ID}/avatar.webp` : `/characters/${id}/present.webp`;
  const srcSet = !compact && !hasPose
    ? `/characters/${id}/present.webp 512w, /characters/${id}/present@2x.webp 1024w`
    : undefined;
  const motion = pose === "celebrate" ? "guide-celebrate" : pose === "complete" ? "guide-complete" : pose === "introduce" ? "guide-introduce" : pose === "think" ? "guide-think" : "guide-idle";
  const imageClass = layout === "rail"
    ? "guide-rail-figure"
    : compact
      ? "h-14 w-14 rounded-full object-cover object-top"
      : "h-auto w-28";

  const image = (
    <GuideImage
      key={preferred}
      preferred={preferred}
      fallback={fallback === preferred ? `/characters/${DEFAULT_GUIDE_ID}/base.webp` : fallback}
      srcSet={srcSet}
      width={compact ? 96 : 160}
      height={compact ? 115 : 400}
      className={imageClass}
    />
  );
  const bubble = say ? <figcaption className={`guide-say ${layout === "rail" ? "guide-say-rail" : compact ? "guide-say-hint" : ""}`}>{say}</figcaption> : null;

  if (layout === "rail") {
    return (
      <figure className={`guide ${motion} guide-rail ${className}`}>
        <div className="guide-rail-anchor">
          {bubble}
          {image}
        </div>
      </figure>
    );
  }

  return (
    <figure className={`guide ${motion} ${compact ? "guide-avatar guide-hint" : ""} ${className}`}>
      {image}
      {bubble}
    </figure>
  );
}
