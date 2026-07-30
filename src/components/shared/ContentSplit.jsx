"use client";
import { Slide, Fade } from "react-awesome-reveal";
import Image from "next/image";

export default function ContentSplit({
  image,
  imageAlt,
  imageSide = "left",
  imageClassName = "w-full lg:w-80 h-72 lg:h-96 object-cover border-4 border-white",
  badge,
  badgeText,
  badgeColor = "bg-brand-blue",
  children,
}) {
  const imageContent = (
    <div className="relative w-full max-w-sm lg:max-w-none mx-auto">
      <Slide direction={imageSide === "left" ? "left" : "right"} triggerOnce duration={1200}>
        <Image
          src={image}
          alt={imageAlt}
          className={imageClassName}
          sizes="(max-width: 1024px) 100vw, 320px"
        />
      </Slide>
      {badge && (
        <div className="hidden lg:block absolute left-[-10px] bottom-[-68px]">
          <Fade triggerOnce duration={650}>
            <div className={`${badgeColor} text-white px-5 py-3`}>
              <p className="font-bold text-base leading-none font-brand-heading">{badge}</p>
              <p className="text-xs leading-snug mt-1 text-white/70 font-brand">
                {badgeText}
              </p>
            </div>
          </Fade>
        </div>
      )}
    </div>
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-16 items-start mt-12">
      <div className={`lg:col-span-5 ${imageSide === "right" ? "order-1 lg:order-2" : ""}`}>
        {imageContent}
      </div>
      <div className={`lg:col-span-7 space-y-6 text-brand-dark/70 leading-relaxed text-base font-brand mt-8 lg:mt-0 ${imageSide === "right" ? "order-2 lg:order-1" : ""}`}>
        {children}
      </div>
    </div>
  );
}
