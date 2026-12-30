"use client";

import type { AppViewMode } from "@/types/greeting";

interface SiteFooterProps {
  onNavigate: (view: AppViewMode) => void;
}

export function SiteFooter({ onNavigate }: SiteFooterProps) {
  return (
    <footer className="site-footer">
      <div className="site-footer__inner">
        <p className="site-footer__copy">
          Wishing Bloom · 2027 — Privacy-first: your photos and generated videos stay locally in your browser and are never uploaded or stored.
        </p>
        <div className="site-footer__links">
          <button type="button" className="footer-link" onClick={() => onNavigate("home")}>
            Home
          </button>
          <span aria-hidden="true">·</span>
          <button type="button" className="footer-link" onClick={() => onNavigate("personalise")}>
            Create Your Greeting
          </button>
        </div>
      </div>
    </footer>
  );
}
