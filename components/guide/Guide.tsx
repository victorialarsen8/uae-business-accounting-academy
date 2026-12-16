"use client";

import Image from "next/image";
import { useState } from "react";
import { useAcademy } from "@/components/academy/AcademyProvider";
import { DEFAULT_GUIDE_ID, GUIDE_CHARACTERS, guideIdOrDefault, type GuidePose } from "@/lib/characters";

/** 1x and 2x intrinsic widths of the upscaled Founder poses. */
const FOUNDER_WIDTHS: Record<string, [number, number]> = {
  introduce: [332, 796],
  teach: [333, 800],
  think: [250, 600],
  calculate: [320, 772],
  celebrate: [352, 848],
  complete: [323, 776],
};

function GuideImage({
  preferred,
  fallback,
  srcSet,
  sizes,
  className,
  width,
  height,
  eager = false,
}: {
  preferred: string;
  fallback: string;
  srcSet?: string;
  sizes?: string;
  className: string;
  width: number;
  height: number;
  eager?: boolean;
}) {
  const [src, setSrc] = useState(preferred);
  const onError = () => {
    if (src !== fallback) setSrc(fallback);
    else if (!src.endsWith(`/characters/${DEFAULT_GUIDE_ID}/base.webp`)) setSrc(`/characters/${DEFAULT_GUIDE_ID}/base.webp`);
  };
  if (src === preferred && srcSet) {
    return (
      // Native img so the 1x/2x srcset is kept. next/image drops it.
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        srcSet={srcSet}
        sizes={sizes}
        alt=""
        width={width}
        height={height}
        loading={eager ? "eager" : "lazy"}
        decoding="async"
        className={className}
        onError={onError}
      />
    );
  }
  return (
    <Image
      src={src}
      alt=""
      width={width}
      height={height}
      unoptimized
      loading={eager ? "eager" : "lazy"}
      className={className}
      onError={onError}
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
  const founderSharp = id === DEFAULT_GUIDE_ID && hasPose && !compact;
  const founderWidth = founderSharp ? FOUNDER_WIDTHS[pose] : undefined;
  const srcSet = compact
    ? `/characters/${id}/avatar.webp 192w, /characters/${id}/avatar@2x.webp 384w, /characters/${id}/avatar@3x.webp 576w`
    : founderWidth
      ? `/characters/${id}/${pose}.webp ${founderWidth[0]}w, /characters/${id}/${pose}@2x.webp ${founderWidth[1]}w`
      : !hasPose
        ? `/characters/${id}/present.webp 512w, /characters/${id}/present@2x.webp 1024w`
        : undefined;
  const sizes = compact ? "120px" : srcSet ? (layout === "rail" ? "(max-width: 899px) 140px, 280px" : "112px") : undefined;
  const motion = pose === "celebrate" ? "guide-celebrate" : pose === "complete" ? "guide-complete" : pose === "introduce" ? "guide-introduce" : pose === "think" ? "guide-think" : "guide-idle";
  const imageClass = layout === "rail"
    ? "guide-rail-figure"
    : compact
      ? "guide-bust"
      : "h-auto w-28";

  const image = (
    <GuideImage
      key={preferred}
      preferred={preferred}
      fallback={fallback === preferred ? `/characters/${DEFAULT_GUIDE_ID}/base.webp` : fallback}
      srcSet={srcSet}
      sizes={sizes}
      width={compact ? 96 : founderWidth?.[0] ?? 160}
      height={compact ? 115 : founderWidth ? 840 : 400}
      eager={layout === "rail"}
      className={imageClass}
    />
  );
  const bubble = say ? <figcaption className={`guide-say ${layout === "rail" ? "guide-say-rail" : compact ? "guide-say-hint" : ""}`}>{say}</figcaption> : null;

  if (layout === "rail") {
    return (
      <figure className={`guide ${motion} guide-rail ${founderSharp ? "guide-source-tall" : "guide-source-standard"} ${className}`}>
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
