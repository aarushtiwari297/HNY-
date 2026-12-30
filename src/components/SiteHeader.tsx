"use client";

import type { AppViewMode } from "@/types/greeting";

interface SiteHeaderProps {
  currentView: AppViewMode;
  musicPlaying: boolean;
  onToggleMusic: () => void;
  onNavigate: (view: AppViewMode) => void;
}

export function SiteHeader({
  currentView,
  musicPlaying,
  onToggleMusic,
  onNavigate,
}: SiteHeaderProps) {
  return (
    <header className="site-header">
      <div className="site-header__inner">
        <button
          type="button"
          className="brand-mark"
          onClick={() => onNavigate("home")}
          aria-label="Return to Welcome Screen"
        >
          <span className="brand-mark__icon" aria-hidden="true">
            ✿
          </span>
          <span className="brand-mark__text">Wishing Bloom</span>
        </button>

        <nav className="site-nav" aria-label="Primary Navigation">
          <button
            type="button"
            className={`nav-link ${currentView === "home" ? "is-active" : ""}`}
            onClick={() => onNavigate("home")}
          >
            Welcome
          </button>
          <button
            type="button"
            className={`nav-cta ${currentView === "personalise" ? "is-active" : ""}`}
            onClick={() => onNavigate("personalise")}
          >
            Create Your Personalised Greeting
          </button>
          <button
            type="button"
            className={`music-toggle ${musicPlaying ? "is-on" : ""}`}
            onClick={onToggleMusic}
            aria-pressed={musicPlaying}
            aria-label={musicPlaying ? "Mute background music" : "Play background music"}
            title={musicPlaying ? "Music On (click to mute)" : "Music Off (click to play)"}
          >
            {musicPlaying ? "♪ Music On" : "♪ Music Off"}
          </button>
        </nav>
      </div>
    </header>
  );
}
