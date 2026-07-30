export default function SectionWrapper({ id, bg, className = "", containerWidth = "max-w-6xl", children }) {
  return (
    <section id={id} className={`py-20 md:py-28 ${bg} ${className}`}>
      <div className={`container mx-auto px-6 ${containerWidth}`}>
        {children}
      </div>
    </section>
  );
}
