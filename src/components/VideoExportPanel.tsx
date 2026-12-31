"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  detectSupportedVideoFormat,
  measureVideoBlobDuration,
  renderGreetingVideo,
  type RecordingStage,
} from "@/lib/videoRecorder";
import type { GeneratedVideo, GreetingData } from "@/types/greeting";

interface VideoExportPanelProps {
  data: GreetingData;
  onClose: () => void;
}

const STAGE_LABELS: Record<RecordingStage, string> = {
  preparing: "Preparing your greeting…",
  rendering: "Rendering animation…",
  recording: "Recording video…",
};

export function VideoExportPanel({ data, onClose }: VideoExportPanelProps) {
  const supportedFormat = useMemo(() => detectSupportedVideoFormat(), []);
  const [status, setStatus] = useState<"idle" | "active" | "done" | "error">("idle");
  const [includeMusic, setIncludeMusic] = useState(true);
  const [stage, setStage] = useState<RecordingStage>("preparing");
  const [progress, setProgress] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [shareNote, setShareNote] = useState<string | null>(null);
  const [isSharing, setIsSharing] = useState(false);
  const [video, setVideo] = useState<GeneratedVideo | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      if (video) {
        URL.revokeObjectURL(video.url);
      }
    };
  }, [video]);

  const handleGenerate = async () => {
    if (video) {
      URL.revokeObjectURL(video.url);
      setVideo(null);
    }

    const controller = new AbortController();
    abortRef.current = controller;
    setStatus("active");
    setStage("preparing");
    setProgress(0);
    setErrorMsg(null);
    setShareNote(null);

    try {
      const result = await renderGreetingVideo({
        data,
        includeMusic,
        onStageChange: (nextStage) => setStage(nextStage),
        onProgress: (p) => setProgress(p),
        signal: controller.signal,
      });
      setVideo(result);
      setStatus("done");
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        setStatus("idle");
        setProgress(0);
        return;
      }
      setErrorMsg(
        err instanceof Error ? err.message : "Could not generate video in this browser."
      );
      setStatus("error");
    }
  };

  const handleCancel = () => {
    abortRef.current?.abort();
  };

  const handleDownloadClick = () => {
    if (!video) return;
    console.info("[WishingBloom:Download]", {
      ...video.diagnostics,
      blobSizeBytes: video.blob.size,
      blobMimeType: video.blob.type,
      filename: video.filename,
    });
  };

  const handleShare = async () => {
    if (!video || status !== "done" || isSharing) return;
    setShareNote(null);
    setIsSharing(true);

    try {
      // Verify actual duration on the exact final Blob before sharing
      const verifiedDuration =
        video.diagnostics.actualDurationSeconds ?? (await measureVideoBlobDuration(video.blob));

      const shareMime = video.blob.type || video.format.mimeType;
      const file = new File([video.blob], video.filename, { type: shareMime });

      const canShareFiles =
        typeof navigator !== "undefined" &&
        typeof navigator.share === "function" &&
        typeof navigator.canShare === "function" &&
        navigator.canShare({ files: [file] });

      console.info("[WishingBloom:Share] Diagnostics", {
        ...video.diagnostics,
        verifiedDurationSeconds: verifiedDuration,
        fileSizeBytes: file.size,
        fileSizeMB: (file.size / (1024 * 1024)).toFixed(2),
        fileType: file.type,
        fileName: file.name,
        canShareFiles,
      });

      if (!canShareFiles) {
        setShareNote(
          `Direct sharing of ${video.format.label} (.${video.format.extension}) is not supported on this device/browser. Please use Download to save the complete ${verifiedDuration ? `${verifiedDuration.toFixed(1)}s ` : ""}video (${video.diagnostics.blobSizeMB} MB) and share it manually.`
        );
        return;
      }

      await navigator.share({
        files: [file],
        title: "Happy New Year 2027 — Wishing Bloom",
        text: data.recipientName.trim()
          ? `A New Year 2027 Wishing Bloom for ${data.recipientName.trim()}`
          : "A New Year 2027 Wishing Bloom",
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        return;
      }
      setShareNote(
        "Could not complete sharing in the receiving app. Please use Download to save the full original video."
      );
    } finally {
      setIsSharing(false);
    }
  };

  return (
    <div
      className="export-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Downloadable Video Generator"
    >
      <div className="export-modal">
        <div className="export-modal__head">
          <div>
            <p className="intro__eyebrow">Local Browser Recording</p>
            <h3 className="export-modal__title">Create Personalised Video</h3>
          </div>
          <button
            type="button"
            className="export-close"
            onClick={onClose}
            aria-label="Close video export"
          >
            ×
          </button>
        </div>

        <p className="export-modal__desc">
          Renders your 1080 × 1920 botanical flower bloom, personalised message, and optional photos directly in your browser. Nothing is uploaded.
        </p>

        {!supportedFormat ? (
          <div className="export-alert">
            Video recording via <code>MediaRecorder</code> is not supported in this browser. Please try a recent version of Chrome, Edge, or Firefox.
          </div>
        ) : (
          <>
            <div className="export-meta">
              <span>Resolution: 1080 × 1920 (30 FPS)</span>
              <span>
                Output Format: <strong>{supportedFormat.label}</strong> (.{supportedFormat.extension})
              </span>
              <label className="export-music-check">
                <input
                  type="checkbox"
                  checked={includeMusic}
                  disabled={status === "active"}
                  onChange={(e) => setIncludeMusic(e.target.checked)}
                />
                <span>Include gentle instrumental background music</span>
              </label>
            </div>

            {status === "idle" && (
              <div className="export-actions">
                <button type="button" className="btn-bloom" onClick={handleGenerate}>
                  <span className="btn-bloom__text">
                    Generate .{supportedFormat.extension.toUpperCase()} Video
                  </span>
                  <span className="btn-bloom__shine" aria-hidden="true" />
                </button>
              </div>
            )}

            {status === "active" && (
              <div className="export-progress">
                <div className="progress-bar">
                  <div
                    className="progress-bar__fill"
                    style={{ width: `${Math.round(progress * 100)}%` }}
                  />
                </div>
                <div className="progress-row">
                  <span>
                    {STAGE_LABELS[stage]} ({Math.round(progress * 100)}%)
                  </span>
                  <button
                    type="button"
                    className="btn-subtle btn-subtle--ghost"
                    onClick={handleCancel}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {status === "error" && (
              <div className="export-alert">
                <p>{errorMsg}</p>
                <button type="button" className="btn-subtle" onClick={handleGenerate}>
                  Try Again
                </button>
              </div>
            )}

            {status === "done" && video && (
              <div className="export-result">
                <p className="intro__eyebrow" style={{ textAlign: "center", marginBottom: "0.5rem" }}>
                  Video Ready · {video.format.label}
                  {video.diagnostics.actualDurationSeconds
                    ? ` · ${video.diagnostics.actualDurationSeconds.toFixed(1)}s`
                    : ""}
                  {` · ${video.diagnostics.blobSizeMB} MB`}
                </p>
                <video className="export-video" src={video.url} controls playsInline />
                {shareNote && (
                  <p className="field__error" style={{ textAlign: "center", marginBottom: "0.75rem" }}>
                    {shareNote}
                  </p>
                )}
                <div className="export-actions">
                  <a
                    className="btn-bloom"
                    href={video.url}
                    download={video.filename}
                    onClick={handleDownloadClick}
                  >
                    <span className="btn-bloom__text">
                      Download .{video.format.extension.toUpperCase()}
                    </span>
                    <span className="btn-bloom__shine" aria-hidden="true" />
                  </a>
                  <button
                    type="button"
                    className="btn-subtle"
                    disabled={isSharing}
                    onClick={handleShare}
                  >
                    {isSharing ? "Preparing Share…" : "Share Video"}
                  </button>
                  <button
                    type="button"
                    className="btn-subtle btn-subtle--ghost"
                    onClick={handleGenerate}
                  >
                    Re-record
                  </button>
                  <button
                    type="button"
                    className="btn-subtle btn-subtle--ghost"
                    onClick={onClose}
                  >
                    Return to Greeting
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
