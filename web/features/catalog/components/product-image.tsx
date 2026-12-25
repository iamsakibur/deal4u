"use client";

import { useState } from "react";
import Image from "next/image";

export function ProductImage({
  src,
  alt,
}: {
  src: string | null | undefined;
  alt: string;
}) {
  const [aspectRatio, setAspectRatio] = useState("4 / 3");

  function matchImageRatio(image: HTMLImageElement) {
    if (image.naturalWidth && image.naturalHeight) {
      setAspectRatio(`${image.naturalWidth} / ${image.naturalHeight}`);
    }
  }

  return (
    <div
      className="relative sticky top-28 aspect-[4/3] self-start overflow-hidden rounded-card border border-line bg-gradient-to-br from-[#fbfcfa] to-[#f1f5ef] shadow-card max-[1050px]:row-span-2 max-sm:relative max-sm:top-auto max-sm:row-auto max-sm:mx-auto max-sm:w-full max-sm:max-w-[560px]"
      style={{ aspectRatio }}
    >
      {src ? (
        <>
          <Image
            src={src}
            alt=""
            aria-hidden="true"
            fill
            sizes="(max-width: 760px) 100vw, 50vw"
            unoptimized
            className="absolute inset-0 z-0 h-full w-full scale-[1.12] object-cover opacity-20 blur-[28px] saturate-[0.8]"
          />
          <Image
            src={src}
            alt={alt}
            fill
            sizes="(max-width: 760px) 100vw, 50vw"
            unoptimized
            onLoad={(event) => matchImageRatio(event.currentTarget)}
            className="absolute inset-0 z-10 h-full w-full object-contain p-[clamp(8px,1.5vw,18px)]"
          />
        </>
      ) : (
        <span className="grid h-full place-items-center text-sm text-muted">
          No image
        </span>
      )}
    </div>
  );
}
