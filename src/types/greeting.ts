export interface UploadedPhoto {
  id: string;
  name: string;
  url: string; // Local Object URL only — never uploaded to any server
  width: number;
  height: number;
}

export type BotanicalThemeId =
  | "midnight-bloom"
  | "lavender-dreams"
  | "enchanted-garden"
  | "golden-wishes";

export interface GreetingData {
  senderName: string;
  recipientName: string;
  message: string;
  photos: UploadedPhoto[];
  theme: BotanicalThemeId;
}

export type AppViewMode = "home" | "personalise" | "experience";

export interface SupportedVideoFormat {
  mimeType: string;
  extension: "mp4" | "webm";
  label: string;
}

export interface VideoDiagnostics {
  recordingDurationSeconds: number;
  blobSizeBytes: number;
  blobSizeMB: string;
  blobMimeType: string;
  detectedVideoCodec: string;
  configuredVideoBitrateBps: number;
  actualAverageBitrateMbps: string;
  configuredAudioBitrateBps: number | null;
  filename: string;
  actualDurationSeconds: number | null;
  chunkCount: number;
  recorderState: string;
  startTimestamp: string;
  stopTimestamp: string;
}

export interface GeneratedVideo {
  url: string;
  blob: Blob;
  format: SupportedVideoFormat;
  filename: string;
  diagnostics: VideoDiagnostics;
}
