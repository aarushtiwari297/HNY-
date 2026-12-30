"use client";

import { GreetingIntro } from "@/components/GreetingIntro";
import { LandingSections } from "@/components/LandingSections";

interface LandingPageProps {
  onCreateGreeting: () => void;
  onPreviewBloom: () => void;
}

export function LandingPage({ onCreateGreeting, onPreviewBloom }: LandingPageProps) {
  return (
    <div className="landing-page">
      <GreetingIntro
        onCreateGreeting={onCreateGreeting}
        onPreviewBloom={onPreviewBloom}
      />
      <LandingSections onCreateGreeting={onCreateGreeting} />
    </div>
  );
}
