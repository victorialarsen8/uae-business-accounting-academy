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
  className = "",
}: {
  pose?: GuidePose;
  size?: "body" | "avatar";
  say?: string;
  className?: string;
}) {
  const { data } = useAcademy();
  const id = guideIdOrDefault(data.guideId);
  const preferred = size === "avatar" ? `/characters/${id}/avatar.webp` : `/characters/${id}/${pose}.webp`;
  const fallback = size === "avatar" ? `/characters/${DEFAULT_GUIDE_ID}/avatar.webp` : `/characters/${id}/base.webp`;
  const motion = pose === "celebrate" ? "guide-celebrate" : pose === "complete" ? "guide-complete" : pose === "introduce" ? "guide-introduce" : pose === "think" ? "guide-think" : "guide-idle";

  return (
    <figure className={`guide ${motion} ${size === "avatar" ? "guide-avatar" : ""} ${className}`}>
      <GuideImage
        key={preferred}
        preferred={preferred}
        fallback={fallback}
        width={size === "avatar" ? 96 : 160}
        height={size === "avatar" ? 115 : 370}
        className={size === "avatar" ? "h-11 w-11 rounded-full object-cover object-top" : "h-auto w-28"}
      />
      {say ? <figcaption className="guide-say">{say}</figcaption> : null}
    </figure>
  );
}
