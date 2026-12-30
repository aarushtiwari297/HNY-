"use client";

import { BotanicalButton } from "@/components/ui/BotanicalButton";

interface LandingSectionsProps {
  onCreateGreeting: () => void;
}

const STORY_STEPS = [
  {
    numeral: "01",
    title: "Personalise the Wish",
    desc: "Add your name, the recipient’s name, and a heartfelt message for 2027.",
  },
  {
    numeral: "02",
    title: "The Flower Unfolds",
    desc: "A delicate nocturnal flower grows, unfurls its leaves, and blooms to reveal your note.",
  },
  {
    numeral: "03",
    title: "Private by Design",
    desc: "Everything runs directly in your browser—warm, personal, and effortless to revisit.",
  },
];

export function LandingSections({ onCreateGreeting }: LandingSectionsProps) {
  return (
    <section className="landing-story" aria-label="How the greeting unfolds">
      <div className="story-grid">
        {STORY_STEPS.map((step) => (
          <article key={step.numeral} className="story-card">
            <span className="story-card__num">{step.numeral}</span>
            <h2 className="story-card__title">{step.title}</h2>
            <p className="story-card__desc">{step.desc}</p>
          </article>
        ))}
      </div>

      <div className="landing-cta-band">
        <p className="landing-cta-band__quote">
          &ldquo;May this year bring you happiness, beautiful surprises and countless reasons to smile.&rdquo;
        </p>
        <BotanicalButton variant="primary" onClick={onCreateGreeting}>
          Create Your Greeting
        </BotanicalButton>
      </div>
    </section>
  );
}
