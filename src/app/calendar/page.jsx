export const revalidate = 604800;

import { Fade } from "react-awesome-reveal";

import BackToHome from "@/components/shared/BackToHome";
import SectionWrapper from "@/components/shared/SectionWrapper";
import EventsSection from "@/components/events/EventsSection";

export default async function AboutPage({ searchParams }) {
  const params = await searchParams;

  const page = Number(params.page) || 1;

  console.log("PAGE:", page);


  return (
    <main className="min-h-screen bg-white pt-20">
      <div className="pt-16 md:pt-24 pb-4">
        <div className="container mx-auto px-6 max-w-6xl">
          <Fade triggerOnce direction="down">
            <BackToHome />
          </Fade>
        </div>
      </div>

      {page < 2 &&
        <>
          <section className="pb-0 pt-16 md:pb-0 overflow-hidden">
            <div className="container mx-auto px-6 max-w-6xl relative z-10">
              <div className="max-w-3xl">
                <span className="text-brand-blue font-bold uppercase tracking-[0.3em] text-xs mb-6 block">
                  Flare Initiative Events
                </span>

                <h1 className="text-5xl md:text-7xl font-bold text-brand-dark font-brand-heading leading-[1.1] mb-8">
                  Turning <span className="text-brand-red italic">Momentum</span> into Action.
                </h1>

                <p className="text-xl md:text-2xl text-brand-dark/60 font-brand leading-relaxed max-w-2xl">
                  Discover upcoming gatherings, workshops, and community moments from the Flare Initiative.
                </p>
              </div>
            </div>
          </section>

          <section className="py-5 md:py-8">

          </section>
        </>
      }


      <SectionWrapper id="values" bg="bg-white">
        <EventsSection page={page} />
      </SectionWrapper>

    </main>
  );
}
