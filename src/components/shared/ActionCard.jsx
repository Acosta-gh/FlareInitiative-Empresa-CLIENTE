import { ArrowRight } from "lucide-react";

export default function ActionCard({ badge, badgeColor, accentBar, title, description, cta, ctaHref, external = false, disableCta = false }) {
  return (
    <div className="bg-white border border-brand-dark/[0.08] flex flex-col p-8 lg:p-10 h-full">
      <div className={`h-[3px] w-10 ${accentBar} mb-8`} />
      <span className={`inline-block self-start px-3 py-1 text-xs font-bold rounded-full uppercase tracking-widest mb-6 ${badgeColor}`}>
        {badge}
      </span>
      <h3 className="text-2xl md:text-3xl font-bold font-brand-heading leading-tight mb-4 text-brand-dark">
        {title}
      </h3>
      <p className="font-brand text-sm leading-relaxed flex-grow mb-8 text-brand-dark/60">
        {description}
      </p>
      {!disableCta && (
        <a
          href={ctaHref}
          target={external ? "_blank" : undefined}
          rel={external ? "noopener noreferrer" : undefined}
          className="inline-flex items-center gap-2 self-start px-6 py-3 text-xs font-semibold uppercase tracking-widest bg-brand-dark text-white hover:bg-brand-dark/85 transition-colors duration-150"
        >
          {cta}
          <ArrowRight className="w-3.5 h-3.5" />
        </a>
      )}
    </div>
  );
}
