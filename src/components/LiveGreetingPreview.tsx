"use client";

import { DEFAULT_GREETING_MESSAGE, THEME_PALETTES } from "@/lib/botanicalTheme";
import type { GreetingData } from "@/types/greeting";

interface LiveGreetingPreviewProps {
  data: GreetingData;
}

export function LiveGreetingPreview({ data }: LiveGreetingPreviewProps) {
  const recipient = data.recipientName.trim();
  const sender = data.senderName.trim();
  const message = data.message.trim() || DEFAULT_GREETING_MESSAGE;
  const palette = THEME_PALETTES[data.theme] ?? THEME_PALETTES["midnight-bloom"];

  return (
    <aside className="live-preview" aria-label="Live Personalisation Preview">
      <p className="live-preview__label">Live Preview · {palette.name}</p>

      <div
        className="live-preview__card"
        style={{
          background: `linear-gradient(180deg, ${palette.bgGlow}cc 0%, ${palette.bgDeep}e8 100%)`,
          borderColor: `${palette.accent}48`,
        }}
      >
        <div
          className="live-preview__blossom"
          style={{ color: palette.petalOuter[2] }}
          aria-hidden="true"
        >
          ✿
        </div>

        {recipient ? (
          <p className="greeting__recipient">For {recipient}</p>
        ) : (
          <p className="greeting__recipient is-placeholder">For someone special</p>
        )}

        <p className="greeting__eyebrow">Happy New Year</p>
        <h3 className="live-preview__year">2027</h3>

        <div className="greeting__divider" aria-hidden="true">
          <span className="divider-line" />
          <span className="divider-star">✦</span>
          <span className="divider-line" />
        </div>

        <p className="live-preview__message">{message}</p>

        {data.photos.length > 0 && (
          <div className="greeting__photos">
            {data.photos.map((photo) => (
              <div key={photo.id} className="greeting__photo-frame">
                <img src={photo.url} alt={photo.name} />
              </div>
            ))}
          </div>
        )}

        <p className="greeting__signoff">
          {sender ? `With warmth, ${sender}` : "With warmth & wonder"}
        </p>
      </div>
    </aside>
  );
}
