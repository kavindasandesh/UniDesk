import type { ReactNode } from "react";

export type WorkspaceBannerImage =
  | "/images/career-booth.jpg"
  | "/images/library.jpg"
  | "/images/lab-coats.jpg"
  | "/images/campus-collage.jpg"
  | "/images/graduation.jpg"
  | "/images/lecture-qa.jpg"
  | "/images/alumni-talk.jpg";

interface PageHeroBannerProps {
  image: WorkspaceBannerImage;
  kicker: string;
  kickerIcon?: ReactNode;
  titlePrefix: string;
  titleBold: string;
  subtitle: string;
  actions?: ReactNode;
  imagePosition?: string;
}

export function PageHeroBanner({
  image,
  kicker,
  kickerIcon,
  titlePrefix,
  titleBold,
  subtitle,
  actions,
  imagePosition = "center",
}: PageHeroBannerProps) {
  return (
    <section className="ud-pband relative flex min-h-[220px] flex-col justify-end gap-5 p-6 sm:min-h-[240px] sm:flex-row sm:items-end sm:justify-between sm:p-9">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={image}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover"
        style={{ objectPosition: imagePosition }}
      />
      <div
        aria-hidden="true"
        className="ud-pband-overlay pointer-events-none absolute inset-0"
      />

      <div className="relative z-10 max-w-[640px] min-w-0">
        <span className="inline-flex h-[30px] items-center gap-2 rounded-full bg-white/15 px-3.5 text-[12px] font-semibold text-white backdrop-blur-md">
          {kickerIcon}
          <span>{kicker}</span>
        </span>
        <h1 className="mt-2.5 text-[32px] font-normal leading-[1.06] tracking-[-0.04em] text-white sm:text-[44px]">
          {titlePrefix}{" "}
          <strong className="font-bold text-white">{titleBold}</strong>
        </h1>
        <p className="mt-2 max-w-[560px] text-[14.5px] leading-relaxed text-[#D9DAE0]">
          {subtitle}
        </p>
      </div>

      {actions && (
        <div className="relative z-10 flex shrink-0 flex-wrap items-center gap-2.5">
          {actions}
        </div>
      )}
    </section>
  );
}
