"use client";
import { Fade } from "react-awesome-reveal";
import SectionWrapper from "@/components/shared/SectionWrapper";
import SectionHeader from "@/components/shared/SectionHeader";
import ContentSplit from "@/components/shared/ContentSplit";
import medic from "@/assets/images/medic.webp";

export default function MissionSection() {
  return (
    <SectionWrapper id="mission" bg="bg-white">
      <SectionHeader title="Our Mission" />

      <ContentSplit
        image={medic}
        imageAlt="First responders team"
        imageSide="right"
        badge="Evidence-Based"
        badgeText="Prevention & Awareness"
        badgeColor="bg-brand-red"
      >
        <Fade triggerOnce duration={650}>
          <h2 className="text-2xl md:text-3xl font-bold text-brand-dark font-brand-heading leading-snug">
            To reduce first responder suicides through data-driven prevention.
          </h2>
        </Fade>
        <Fade triggerOnce duration={650}>
          <p>
            By creating visibility on the true scale of first responder
            suicides, the Flare Initiative will provide the evidence base
            for effective prevention programs and reduce stigma around first
            responder mental health.
          </p>
        </Fade>
        <Fade triggerOnce duration={650}>
          <p>
            Our goal is to establish a sustainable, national tracking
            system that enables organizations, governments, and mental
            health professionals to understand trends, measure the
            effectiveness of interventions, and ultimately save lives.
          </p>
        </Fade>
        <Fade triggerOnce duration={650}>
          <div className="border-l-2 border-brand-red pl-6 py-1">
            <p className="text-brand-dark font-semibold text-lg leading-snug font-brand">
              Through transparency, collaboration, and evidence-based
              action, we can break the silence and create lasting change
              for those who protect our communities.
            </p>
          </div>
        </Fade>
      </ContentSplit>
    </SectionWrapper>
  );
}
