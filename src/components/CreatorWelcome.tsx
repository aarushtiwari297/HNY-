"use client";

import { useRef, useState } from "react";
import gsap from "gsap";
import { BotanicalFlower, type BotanicalFlowerHandle } from "@/components/BotanicalFlower";
import { BotanicalButton } from "@/components/ui/BotanicalButton";
import { CREATOR_WELCOME } from "@/lib/botanicalTheme";

interface CreatorWelcomeProps {
  onCreatePersonalised: () => void;
  onStartMusic: () => void;
}

export function CreatorWelcome({
  onCreatePersonalised,
  onStartMusic,
}: CreatorWelcomeProps) {
  const [opened, setOpened] = useState(false);
  const flowerRef = useRef<BotanicalFlowerHandle | null>(null);
  const wishCardRef = useRef<HTMLElement | null>(null);
  const inviteBandRef = useRef<HTMLDivElement | null>(null);

  const playWelcomeBloom = () => {
    setOpened(true);
    onStartMusic();

    requestAnimationFrame(() => {
      const card = wishCardRef.current;
      const invite = inviteBandRef.current;
      if (!card || !flowerRef.current) return;

      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const isShort = vh < 660;
      const isCompact = vh < 760 || vw < 520;
      const crownY = isShort
        ? -vh * 0.24
        : isCompact
          ? -vh * 0.22
          : -vh * 0.19;
      const crownScale = isShort ? 0.54 : isCompact ? 0.66 : 0.74;

      gsap.set(card, { opacity: 0, y: 24 });
      gsap.set(card.querySelectorAll(".welcome-reveal"), { opacity: 0, y: 12 });
      if (invite) gsap.set(invite, { opacity: 0, y: 14 });

      flowerRef.current.play(crownY, crownScale, () => {
        const tl = gsap.timeline();
        tl.to(card, { opacity: 1, y: 0, duration: 0.9, ease: "power3.out" }, 0.2)
          .to(
            card.querySelectorAll(".welcome-reveal"),
            { opacity: 1, y: 0, duration: 0.75, stagger: 0.15, ease: "power2.out" },
            0.35
          );
        if (invite) {
          tl.to(invite, { opacity: 1, y: 0, duration: 0.85, ease: "power3.out" }, 1.15);
        }
      });
    });
  };

  if (!opened) {
    return (
      <section className="intro" aria-label="Creator New Year 2027 Welcome">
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

        <p className="intro__eyebrow">A New Year Wish For You</p>
        <h1 className="intro__title">
          Something is waiting to <em>bloom</em>
        </h1>
        <p className="intro__subtitle">
          Tap below to unfold your New Year 2027 greeting with gentle instrumental music.
        </p>

        <div className="intro__actions">
          <BotanicalButton variant="primary" onClick={playWelcomeBloom}>
            Unfold Your 2027 Wish
          </BotanicalButton>
        </div>
      </section>
    );
  }

  return (
    <section className="experience is-active" aria-label="Creator New Year 2027 Greeting">
      <BotanicalFlower ref={flowerRef} />

      <article ref={wishCardRef} className="greeting">
        <p className="greeting__eyebrow welcome-reveal">Midnight Bloom · 2027</p>
        <h1 className="welcome-title welcome-reveal">{CREATOR_WELCOME.title}</h1>

        <div className="greeting__divider welcome-reveal" aria-hidden="true">
          <span className="divider-line" />
          <span className="divider-star">✦</span>
          <span className="divider-line" />
        </div>

        <p className="greeting__message welcome-reveal">{CREATOR_WELCOME.message}</p>

        {/* EXPERIENCE 2 INVITATION */}
        <div ref={inviteBandRef} className="welcome-invite">
          <p className="welcome-invite__heading">{CREATOR_WELCOME.inviteHeading}</p>
          <div className="welcome-invite__actions">
            <BotanicalButton variant="primary" onClick={onCreatePersonalised}>
              {CREATOR_WELCOME.inviteCta}
            </BotanicalButton>
            <button type="button" className="btn-subtle btn-subtle--ghost" onClick={playWelcomeBloom}>
              Replay Wish
            </button>
          </div>
        </div>
      </article>
    </section>
  );
}
