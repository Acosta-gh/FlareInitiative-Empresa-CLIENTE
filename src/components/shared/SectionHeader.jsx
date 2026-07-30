export default function SectionHeader({ title, subtitle, badge, accentColor = "bg-brand-orange", align = "center", className = "" }) {
  const alignClasses = {
    center: "text-center",
    left: "text-left",
  };

  return (
    <div className={`${alignClasses[align]} mb-12 ${className}`}>
      {badge && (
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-dark/40 font-brand mb-4">
          {badge}
        </p>
      )}
      <h2 className="text-3xl md:text-4xl font-bold text-brand-dark mb-4 font-brand-heading">
        {title}
      </h2>
      {subtitle && (
        <p className="text-brand-dark/50 font-brand text-base max-w-xl leading-relaxed mx-auto">
          {subtitle}
        </p>
      )}
      <div className={`w-20 h-1 ${accentColor} mx-auto rounded-full mt-4`}></div>
    </div>
  );
}
