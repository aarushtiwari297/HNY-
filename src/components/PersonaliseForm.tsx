"use client";

import { useRef, useState } from "react";
import { LiveGreetingPreview } from "@/components/LiveGreetingPreview";
import { BotanicalButton } from "@/components/ui/BotanicalButton";
import { DEFAULT_GREETING_MESSAGE, THEME_PALETTES } from "@/lib/botanicalTheme";
import { MAX_PHOTOS, processLocalPhoto } from "@/lib/imageProcessor";
import type { BotanicalThemeId, GreetingData, UploadedPhoto } from "@/types/greeting";

interface PersonaliseFormProps {
  data: GreetingData;
  onChange: (next: GreetingData) => void;
  onPreview: () => void;
  onBackHome: () => void;
}

export function PersonaliseForm({
  data,
  onChange,
  onPreview,
  onBackHome,
}: PersonaliseFormProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const handleFilesSelected = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploadError(null);

    const remaining = MAX_PHOTOS - data.photos.length;
    if (remaining <= 0) {
      setUploadError(`You can include up to ${MAX_PHOTOS} photographs.`);
      return;
    }

    setIsProcessing(true);
    const accepted: UploadedPhoto[] = [];
    const errors: string[] = [];

    for (const file of Array.from(files).slice(0, remaining)) {
      const res = await processLocalPhoto(file);
      if (res.photo) {
        accepted.push(res.photo);
      } else if (res.error) {
        errors.push(res.error);
      }
    }

    if (accepted.length > 0) {
      onChange({ ...data, photos: [...data.photos, ...accepted] });
    }
    if (errors.length > 0) {
      setUploadError(errors[0]);
    }
    setIsProcessing(false);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleRemovePhoto = (id: string) => {
    const target = data.photos.find((p) => p.id === id);
    if (target) {
      URL.revokeObjectURL(target.url);
    }
    setUploadError(null);
    onChange({
      ...data,
      photos: data.photos.filter((p) => p.id !== id),
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedMessage = data.message.trim() || DEFAULT_GREETING_MESSAGE;
    if (cleanedMessage !== data.message) {
      onChange({ ...data, message: cleanedMessage });
    }
    onPreview();
  };

  return (
    <div className="studio-layout">
      <section className="studio-card" aria-label="Personalise your New Year 2027 greeting">
        <div className="studio-card__header">
          <p className="intro__eyebrow">Personalise Your Keepsake</p>
          <h2 className="studio-card__title">Craft a 2027 Botanical Greeting</h2>
          <p className="studio-card__note">
            Processed locally in your browser — photographs are resized on your device and never uploaded.
          </p>
        </div>

        <form className="studio-form" onSubmit={handleSubmit}>
          <div className="field">
            <span className="field__label">Choose Botanical Template</span>
            <div className="template-grid" role="radiogroup" aria-label="Botanical Template">
              {(Object.keys(THEME_PALETTES) as BotanicalThemeId[]).map((themeId) => {
                const tpl = THEME_PALETTES[themeId];
                const isSelected = data.theme === themeId;
                return (
                  <button
                    key={themeId}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    className={`template-card ${isSelected ? "is-selected" : ""}`}
                    onClick={() => onChange({ ...data, theme: themeId })}
                  >
                    <span
                      className="template-swatch"
                      style={{
                        background: `radial-gradient(circle at 35% 35%, ${tpl.petalOuter[2]}, ${tpl.bgGlow})`,
                        borderColor: tpl.accent,
                      }}
                      aria-hidden="true"
                    />
                    <span className="template-info">
                      <span className="template-name">{tpl.name}</span>
                      <span className="template-tag">{tpl.tagline}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="form-row">
            <label className="field">
              <span className="field__label">Recipient&apos;s Name</span>
              <input
                type="text"
                className="field__input"
                placeholder="e.g. Aakarshan"
                maxLength={48}
                value={data.recipientName}
                onChange={(e) => onChange({ ...data, recipientName: e.target.value })}
              />
            </label>

            <label className="field">
              <span className="field__label">Your Name</span>
              <input
                type="text"
                className="field__input"
                placeholder="e.g. Aarush"
                maxLength={48}
                value={data.senderName}
                onChange={(e) => onChange({ ...data, senderName: e.target.value })}
              />
            </label>
          </div>

          <label className="field">
            <div className="field__label-row">
              <span className="field__label">Personalised Message</span>
              <button
                type="button"
                className="link-reset"
                onClick={() => onChange({ ...data, message: DEFAULT_GREETING_MESSAGE })}
              >
                Use default wish
              </button>
            </div>
            <textarea
              className="field__input field__textarea"
              rows={3}
              maxLength={220}
              value={data.message}
              onChange={(e) => onChange({ ...data, message: e.target.value })}
              placeholder={DEFAULT_GREETING_MESSAGE}
            />
            <span className="field__hint">{data.message.length}/220 characters</span>
          </label>

          <div className="field">
            <div className="field__label-row">
              <span className="field__label">Optional Photographs (JPG, PNG, WebP)</span>
              <span className="field__hint">
                {data.photos.length}/{MAX_PHOTOS} added
              </span>
            </div>

            <div className="photo-grid">
              {data.photos.map((photo) => (
                <div key={photo.id} className="photo-thumb">
                  <img src={photo.url} alt={photo.name} />
                  <button
                    type="button"
                    className="photo-thumb__remove"
                    aria-label={`Remove ${photo.name}`}
                    onClick={() => handleRemovePhoto(photo.id)}
                  >
                    ×
                  </button>
                </div>
              ))}

              {data.photos.length < MAX_PHOTOS && (
                <button
                  type="button"
                  className="photo-add"
                  disabled={isProcessing}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <span>{isProcessing ? "Resizing…" : "+ Add Photo"}</span>
                </button>
              )}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              hidden
              onChange={(e) => handleFilesSelected(e.target.files)}
            />
            {uploadError && <p className="field__error">{uploadError}</p>}
          </div>

          <div className="studio-actions">
            <BotanicalButton type="submit" variant="primary">
              Launch Flower Bloom Preview
            </BotanicalButton>

            <BotanicalButton type="button" variant="ghost" onClick={onBackHome}>
              Back to Home
            </BotanicalButton>
          </div>
        </form>
      </section>

      <LiveGreetingPreview data={data} />
    </div>
  );
}
