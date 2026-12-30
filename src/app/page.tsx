"use client";

import { useEffect, useRef, useState } from "react";
import { AmbientBackdrop } from "@/components/AmbientBackdrop";
import { CreatorWelcome } from "@/components/CreatorWelcome";
import { GreetingExperience } from "@/components/GreetingExperience";
import { PersonaliseForm } from "@/components/PersonaliseForm";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { AmbientMusicPlayer } from "@/lib/ambientMusic";
import { DEFAULT_GREETING_MESSAGE } from "@/lib/botanicalTheme";
import type { AppViewMode, GreetingData } from "@/types/greeting";

export default function HomePage() {
  const [view, setView] = useState<AppViewMode>("home");
  const [musicPlaying, setMusicPlaying] = useState(false);
  const musicRef = useRef<AmbientMusicPlayer | null>(null);

  const [data, setData] = useState<GreetingData>({
    senderName: "",
    recipientName: "Aakarshan",
    message: DEFAULT_GREETING_MESSAGE,
    photos: [],
    theme: "midnight-bloom",
  });

  const photosRef = useRef(data.photos);
  photosRef.current = data.photos;

  useEffect(() => {
    musicRef.current = new AmbientMusicPlayer();
    return () => {
      musicRef.current?.dispose();
      photosRef.current.forEach((p) => URL.revokeObjectURL(p.url));
    };
  }, []);

  const startMusicOnInteraction = async () => {
    if (!musicRef.current) return;
    if (!musicRef.current.isPlaying) {
      const ok = await musicRef.current.start();
      setMusicPlaying(ok);
    }
  };

  const toggleMusic = async () => {
    if (!musicRef.current) return;
    if (musicRef.current.isPlaying) {
      musicRef.current.stop();
      setMusicPlaying(false);
    } else {
      const ok = await musicRef.current.start();
      setMusicPlaying(ok);
    }
  };

  const navigateTo = (nextView: AppViewMode) => {
    setView(nextView);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const activeTheme = view === "home" ? "midnight-bloom" : data.theme;

  return (
    <div className="app-shell" data-theme={activeTheme}>
      <AmbientBackdrop />
      <SiteHeader
        currentView={view}
        musicPlaying={musicPlaying}
        onToggleMusic={toggleMusic}
        onNavigate={navigateTo}
      />

      <main className="stage">
        {view === "home" && (
          <CreatorWelcome
            onCreatePersonalised={() => navigateTo("personalise")}
            onStartMusic={startMusicOnInteraction}
          />
        )}

        {view === "personalise" && (
          <PersonaliseForm
            data={data}
            onChange={setData}
            onPreview={() => navigateTo("experience")}
            onBackHome={() => navigateTo("home")}
          />
        )}

        {view === "experience" && (
          <GreetingExperience
            data={data}
            onBackHome={() => navigateTo("home")}
            onEdit={() => navigateTo("personalise")}
          />
        )}
      </main>

      {view === "personalise" && <SiteFooter onNavigate={navigateTo} />}
    </div>
  );
}
