export default function FeatureCard({ icon: Icon, number, title, description, accentColor, bgAccent, iconFill = false }) {
  return (
    <div className="relative flex flex-col p-8 sm:p-10 border border-brand-dark/[0.08] bg-gray-50 h-full">
      <span
        className="absolute top-4 right-5 text-6xl font-extrabold text-gray-500/20 font-brand-heading select-none pointer-events-none leading-none"
        aria-hidden="true"
      >
        {number}
      </span>
      <div className={`w-10 h-10 flex items-center justify-center mb-6 ${bgAccent}/10`}>
        <Icon className={`w-5 h-5 ${accentColor} ${iconFill ? "fill-brand-red" : ""}`} strokeWidth={1.75} />
      </div>
      <p className="text-xs font-bold text-brand-dark/25 font-brand tracking-[0.2em] uppercase mb-3">
        {number ? `Step ${number}` : ""}
      </p>
      <h3 className="text-2xl font-bold text-brand-dark font-brand-heading mb-3 leading-snug">
        {title}
      </h3>
      <p className="text-brand-dark/55 font-brand text-sm leading-relaxed flex-grow">
        {description}
      </p>
      <div className={`mt-8 h-[2px] w-8 ${bgAccent}`} />
    </div>
  );
}
