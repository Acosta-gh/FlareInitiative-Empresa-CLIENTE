"use client";
import { Database, Eye, TrendingUp, Heart } from "lucide-react";
import { Fade } from "react-awesome-reveal";
import SectionWrapper from "@/components/shared/SectionWrapper";
import SectionHeader from "@/components/shared/SectionHeader";
import FeatureCard from "@/components/shared/FeatureCard";

const steps = [
  {
    number: "01",
    icon: Database,
    accentColor: "text-brand-blue",
    bgAccent: "bg-brand-blue",
    title: "Collect Data",
    description:
      "Build a secure national database with historical and current information on first responder suicides across Canada.",
  },
  {
    number: "02",
    icon: Eye,
    accentColor: "text-brand-orange",
    bgAccent: "bg-brand-orange",
    title: "Make It Visible",
    description:
      "Share suicide trends through transparent, trauma-informed reporting that respects those affected.",
  },
  {
    number: "03",
    icon: TrendingUp,
    accentColor: "text-brand-orange",
    bgAccent: "bg-brand-orange",
    title: "Drive Change",
    description:
      "Equip organizations with evidence to guide prevention programs and save lives.",
  },
  {
    number: "04",
    icon: Heart,
    accentColor: "text-brand-red",
    bgAccent: "bg-red-500",
    title: "Long-Term Impact",
    description:
      "Stronger prevention programs, national reporting standards, reduced stigma, and consistent support for families.",
    iconFill: true,
  },
];

export default function ApproachSection() {
  return (
    <SectionWrapper id="approach" bg="bg-white">
      <SectionHeader
        title="Our Approach"
        subtitle="A structured path from invisible data to national-level change."
        accentColor="bg-brand-blue"
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-1">
        {steps.map((step, i) => (
          <Fade key={step.number} triggerOnce duration={800} delay={i * 150}>
            <FeatureCard {...step} />
          </Fade>
        ))}
      </div>
    </SectionWrapper>
  );
}
