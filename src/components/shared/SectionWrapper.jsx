export default function SectionWrapper({ id, bg, className = "", padding = "py-20 md:py-28", containerWidth = "max-w-6xl", children }) {
  return (
    <section id={id} className={`${padding} ${bg} ${className}`}>
      <div className={`container mx-auto px-6 ${containerWidth}`}>
        {children}
      </div>
    </section>
  );
}
