"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { BotanicalFlower, type BotanicalFlowerHandle } from "@/components/BotanicalFlower";
import { VideoExportPanel } from "@/components/VideoExportPanel";
import type { GreetingData } from "@/types/greeting";

interface GreetingExperienceProps {
  data: GreetingData;
  onBackHome: () => void;
  onEdit: () => void;
}

export function GreetingExperience({ data, onBackHome, onEdit }: GreetingExperienceProps) {
  const flowerRef = useRef<BotanicalFlowerHandle | null>(null);
  const greetingCardRef = useRef<HTMLElement | null>(null);
  const [showExport, setShowExport] = useState(false);

  const playSequence = () => {
    const card = greetingCardRef.current;
    if (!card || !flowerRef.current) return;

    const hasPhotos = data.photos.length > 0;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const isShort = vh < 660;
    const isCompact = vh < 760 || vw < 520;
    const crownY = isShort
      ? -vh * (hasPhotos ? 0.27 : 0.24)
      : hasPhotos
        ? isCompact
          ? -vh * 0.25
          : -vh * 0.22
        : isCompact
          ? -vh * 0.20
          : -vh * 0.17;
    const crownScale = isShort
      ? hasPhotos
        ? 0.48
        : 0.54
      : hasPhotos
        ? isCompact
          ? 0.60
          : 0.70
        : isCompact
          ? 0.70
          : 0.78;

    gsap.set(card, { opacity: 0, y: 24 });
    gsap.set(card.querySelectorAll(".reveal-item"), { opacity: 0, y: 12 });

    flowerRef.current.play(crownY, crownScale, () => {
      const revealTl = gsap.timeline();
      revealTl
        .to(card, { opacity: 1, y: 0, duration: 0.9, ease: "power3.out" }, 0.25)
        .to(
          card.querySelectorAll(".reveal-item"),
          { opacity: 1, y: 0, duration: 0.7, stagger: 0.12, ease: "power2.out" },
          0.4
        );
    });
  };

  useEffect(() => {
    playSequence();
    return () => {
      flowerRef.current?.reset();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const hasRecipient = data.recipientName.trim().length > 0;
  const hasSender = data.senderName.trim().length > 0;

  return (
    <section className="experience is-active" aria-label="Personalised New Year 2027 Experience">
      <BotanicalFlower ref={flowerRef} theme={data.theme} />

      <article ref={greetingCardRef} className="greeting">
        {hasRecipient && (
          <p className="greeting__recipient reveal-item">For {data.recipientName.trim()}</p>
        )}
        <p className="greeting__eyebrow reveal-item">Happy New Year</p>
        <h2 className="greeting__year reveal-item">2027</h2>

        <div className="greeting__divider reveal-item" aria-hidden="true">
          <span className="divider-line" />
          <span className="divider-star">✦</span>
          <span className="divider-line" />
        </div>

        <p className="greeting__message reveal-item">{data.message}</p>

        {data.photos.length > 0 && (
          <div className="greeting__photos reveal-item">
            {data.photos.map((photo) => (
              <div key={photo.id} className="greeting__photo-frame">
                <img src={photo.url} alt={photo.name} />
              </div>
            ))}
          </div>
        )}

        <p className="greeting__signoff reveal-item">
          {hasSender ? `With warmth, ${data.senderName.trim()}` : "With warmth & wonder"}
        </p>

        <div className="greeting__actions reveal-item">
          <button type="button" className="btn-subtle" onClick={() => setShowExport(true)}>
            Download Video
          </button>
          <button type="button" className="btn-subtle btn-subtle--ghost" onClick={onEdit}>
            Personalise
          </button>
          <button type="button" className="btn-subtle btn-subtle--ghost" onClick={playSequence}>
            Replay Bloom
          </button>
          <button type="button" className="btn-subtle btn-subtle--ghost" onClick={onBackHome}>
            Back to Home
          </button>
        </div>
      </article>

      {showExport && (
        <VideoExportPanel data={data} onClose={() => setShowExport(false)} />
      )}
    </section>
  );
}
