"use client";

import { BotanicalButton } from "@/components/ui/BotanicalButton";

interface GreetingIntroProps {
  onCreateGreeting: () => void;
  onPreviewBloom: () => void;
}

export function GreetingIntro({ onCreateGreeting, onPreviewBloom }: GreetingIntroProps) {
  return (
    <section className="intro" aria-label="New Year 2027 Greeting Introduction">
      <div className="intro__medallion" aria-hidden="true">
        <svg className="medallion-svg" viewBox="0 0 120 120" width="96" height="96">
          <defs>
            <radialGradient id="medallionGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#F2CFA0" stopOpacity="0.32" />
              <stop offset="65%" stopColor="#B993C7" stopOpacity="0.12" />
              <stop offset="100%" stopColor="#0B0D17" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="goldRing" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#E7C88E" />
              <stop offset="50%" stopColor="#B5894A" />
              <stop offset="100%" stopColor="#E7C88E" />
            </linearGradient>
          </defs>
          <circle cx="60" cy="60" r="54" fill="url(#medallionGlow)" />
          <circle
            cx="60"
            cy="60"
            r="41"
            fill="none"
            stroke="url(#goldRing)"
            strokeWidth="0.9"
            strokeDasharray="2.5 4.5"
            opacity="0.68"
          />
          <circle
            cx="60"
            cy="60"
            r="34"
            fill="rgba(16, 16, 29, 0.78)"
            stroke="url(#goldRing)"
            strokeWidth="0.9"
            opacity="0.92"
          />
          <path d="M60 76 C60 66, 60 58, 60 52" stroke="#6E8F74" strokeWidth="1.8" strokeLinecap="round" fill="none" />
          <path d="M60 66 C53 63, 50 57, 54 54 C57 56, 59 61, 60 66 Z" fill="#63836A" />
          <path d="M60 64 C67 61, 70 55, 66 52 C63 54, 61 59, 60 64 Z" fill="#56755D" />
          <path d="M60 36 C53 43, 53 52, 60 54 C67 52, 67 43, 60 36 Z" fill="#E8A9B8" />
          <path d="M60 38 C56 44, 57 51, 60 53 C63 51, 64 44, 60 38 Z" fill="#F6D5C9" />
        </svg>
      </div>

      <p className="intro__eyebrow">A 2027 Botanical Keepsake</p>
      <h1 className="intro__title">
        A quiet wish, ready to <em>bloom</em>
      </h1>
      <p className="intro__subtitle">
        Send a delicate, personalised New Year 2027 flower greeting—crafted with your own words, wrapped in midnight light and champagne gold.
      </p>

      <div className="intro__actions">
        <BotanicalButton variant="primary" onClick={onCreateGreeting}>
          Create Your Greeting
        </BotanicalButton>
        <BotanicalButton variant="secondary" onClick={onPreviewBloom}>
          Preview the 2027 Bloom
        </BotanicalButton>
      </div>
    </section>
  );
}
