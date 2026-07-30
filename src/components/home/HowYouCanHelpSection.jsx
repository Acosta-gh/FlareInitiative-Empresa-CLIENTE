"use client";
import { Fade } from "react-awesome-reveal";
import SectionWrapper from "@/components/shared/SectionWrapper";
import SectionHeader from "@/components/shared/SectionHeader";
import ActionCard from "@/components/shared/ActionCard";

const cards = [
  {
    badge: "Partner",
    badgeColor: "bg-brand-blue/10 text-brand-blue",
    accentBar: "bg-brand-blue",
    title: "Build With Us",
    description:
      "Collaborate on creating a secure, national suicide tracking system. We're looking for research institutions, mental health organizations, and government partners.",
    cta: "Get in Touch",
    ctaHref: "#contact",
    disableCta: true,
  },
  {
    badge: "Donate",
    badgeColor: "bg-brand-orange/10 text-brand-orange",
    accentBar: "bg-brand-orange",
    title: "Support Our Mission",
    description:
      "Fund the database that will drive evidence-based prevention. Every contribution helps us build the infrastructure needed to save lives.",
    cta: "Donate Now",
    ctaHref: "https://www.zeffy.com/en-CA/donation-form/donate-to-help-first-responders-2",
    external: true,
  },
  {
    badge: "Advocate",
    badgeColor: "bg-brand-red/10 text-brand-red",
    accentBar: "bg-brand-red",
    title: "Spread Awareness",
    description:
      "Help bring visibility to this critical mental health issue. Share our mission, host a conversation, or engage your community.",
    cta: "Wear the Cause",
    ctaHref: "https://store.flareinitiative.org/",
    external: true,
  },
];

export default function HowYouCanHelpSection() {
  return (
    <SectionWrapper id="help" bg="bg-gray-50">
      <SectionHeader
        title="How You Can Help"
        subtitle="There are many ways to contribute — choose what resonates with you."
        accentColor="bg-brand-orange"
      />

      <div className="grid md:grid-cols-3 gap-2">
        {cards.map((card, index) => (
          <Fade key={index} triggerOnce duration={800} delay={index * 150}>
            <ActionCard {...card} />
          </Fade>
        ))}
      </div>
    </SectionWrapper>
  );
}
