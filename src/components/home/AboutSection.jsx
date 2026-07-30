"use client";
import { Fade } from "react-awesome-reveal";
import SectionWrapper from "@/components/shared/SectionWrapper";
import SectionHeader from "@/components/shared/SectionHeader";
import ContentSplit from "@/components/shared/ContentSplit";
import police from "@/assets/images/police.webp";

export default function AboutSection() {
  return (
    <SectionWrapper id="about" bg="bg-white">
      <SectionHeader title="Who We Are" />

      <ContentSplit
        image={police}
        imageAlt="Firefighter in uniform"
        imageSide="left"
        badge="National"
        badgeText="First Responder Suicide Data Initiative"
        badgeColor="bg-brand-blue"
      >
        <Fade triggerOnce duration={650}>
          <h2 className="text-2xl md:text-3xl font-bold text-brand-dark font-brand-heading leading-snug">
            Breaking the silence on first responder suicide.
          </h2>
        </Fade>
        <Fade triggerOnce duration={650}>
          <p>
            The Flare Initiative was created in response to a critical gap
            in suicide tracking for first responders. Canada currently has
            no consistent system to track suicides among police, fire,
            EMS, corrections, or dispatch personnel.
          </p>
        </Fade>
        <Fade triggerOnce duration={650}>
          <p>
            Existing information is fragmented, inconsistent, and
            inaccessible, leaving first responder agencies and mental
            health organizations unable to fully understand the scope of
            the issue or evaluate prevention efforts.
          </p>
        </Fade>
        <Fade triggerOnce duration={650}>
          <div className="border-l-2 border-brand-orange pl-6 py-1">
            <p className="text-brand-dark font-semibold text-lg leading-snug font-brand">
              We&apos;re building the first national database to track first
              responder suicides in Canada — creating the visibility needed
              to drive evidence-based prevention and reduce stigma around mental
              health.
            </p>
          </div>
        </Fade>
      </ContentSplit>
    </SectionWrapper>
  );
}
