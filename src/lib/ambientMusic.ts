/**
 * Legally usable, copyright-free procedural instrumental music (Web Audio API)
 * shared between the interactive website welcome and the MediaRecorder video pipeline.
 */

const CHORD_PROGRESSION: Array<{ freqs: number[]; dur: number }> = [
  { freqs: [174.61, 220.0, 261.63, 329.63], dur: 4.0 }, // Fmaj7
  { freqs: [196.0, 246.94, 293.66, 329.63], dur: 4.0 }, // G6
  { freqs: [164.81, 246.94, 293.66, 392.0], dur: 4.0 }, // Em7
  { freqs: [220.0, 261.63, 329.63, 493.88], dur: 4.0 }, // Am9
];

const MELODY_NOTES = [523.25, 659.25, 587.33, 783.99, 659.25, 587.33, 880.0, 783.99];

function scheduleChime(ctx: AudioContext, dest: AudioNode, time: number, freq: number, gainPeak = 0.055) {
  const osc = ctx.createOscillator();
  const over = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = "sine";
  osc.frequency.setValueAtTime(freq, time);
  over.type = "triangle";
  over.frequency.setValueAtTime(freq * 2, time);

  const overGain = ctx.createGain();
  overGain.gain.setValueAtTime(0.18, time);

  gain.gain.setValueAtTime(0.0001, time);
  gain.gain.linearRampToValueAtTime(gainPeak, time + 0.03);
  gain.gain.exponentialRampToValueAtTime(0.0001, time + 2.2);

  osc.connect(gain);
  over.connect(overGain);
  overGain.connect(gain);
  gain.connect(dest);

  osc.start(time);
  over.start(time);
  osc.stop(time + 2.3);
  over.stop(time + 2.3);
}

function schedulePadChord(
  ctx: AudioContext,
  dest: AudioNode,
  startTime: number,
  dur: number,
  freqs: number[]
) {
  const padGain = ctx.createGain();
  padGain.gain.setValueAtTime(0.0001, startTime);
  padGain.gain.linearRampToValueAtTime(0.045, startTime + 1.1);
  padGain.gain.setValueAtTime(0.045, startTime + Math.max(1.2, dur - 1.2));
  padGain.gain.linearRampToValueAtTime(0.0001, startTime + dur);
  padGain.connect(dest);

  freqs.forEach((f) => {
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(f, startTime);
    osc.connect(padGain);
    osc.start(startTime);
    osc.stop(startTime + dur + 0.1);
  });
}

export class AmbientMusicPlayer {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private timerId: number | null = null;
  private step = 0;
  private playing = false;

  get isPlaying(): boolean {
    return this.playing;
  }

  async start(): Promise<boolean> {
    if (typeof window === "undefined") return false;
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return false;
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.setValueAtTime(0.0001, this.ctx.currentTime);
        this.masterGain.connect(this.ctx.destination);
      }

      if (this.ctx.state === "suspended") {
        await this.ctx.resume();
      }

      if (this.playing) return true;
      this.playing = true;

      const now = this.ctx.currentTime;
      this.masterGain?.gain.cancelScheduledValues(now);
      this.masterGain?.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
      this.masterGain?.gain.linearRampToValueAtTime(0.75, now + 1.4);

      this.scheduleBar();
      this.timerId = window.setInterval(() => {
        if (this.playing) this.scheduleBar();
      }, 3800);

      return true;
    } catch {
      this.playing = false;
      return false;
    }
  }

  private scheduleBar() {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime + 0.05;
    const chord = CHORD_PROGRESSION[this.step % CHORD_PROGRESSION.length];
    schedulePadChord(this.ctx, this.masterGain, now, chord.dur, chord.freqs);

    const n1 = MELODY_NOTES[(this.step * 2) % MELODY_NOTES.length];
    const n2 = MELODY_NOTES[(this.step * 2 + 1) % MELODY_NOTES.length];
    scheduleChime(this.ctx, this.masterGain, now + 0.4, n1, 0.048);
    scheduleChime(this.ctx, this.masterGain, now + 2.1, n2, 0.042);

    this.step += 1;
  }

  stop(): void {
    if (!this.ctx || !this.masterGain || !this.playing) return;
    this.playing = false;
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
    this.masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.8);
  }

  dispose(): void {
    this.stop();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
      this.masterGain = null;
    }
  }
}

/**
 * Creates a live Web Audio MediaStreamTrack for MediaRecorder video export
 * using the exact same gentle instrumental chord progression & celesta notes.
 */
export function createRecordingAudioStream(durationSec: number): {
  track: MediaStreamTrack | null;
  cleanup: () => void;
} {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return { track: null, cleanup: () => {} };

    const ctx = new AudioCtx();
    const master = ctx.createGain();
    const dest = ctx.createMediaStreamDestination();
    master.connect(dest);

    const start = ctx.currentTime + 0.05;
    master.gain.setValueAtTime(0.0001, start);
    master.gain.linearRampToValueAtTime(0.75, start + 1.2);
    master.gain.setValueAtTime(0.75, start + Math.max(1.5, durationSec - 1.6));
    master.gain.linearRampToValueAtTime(0.0001, start + durationSec);

    let offset = 0;
    let bar = 0;
    while (offset < durationSec) {
      const chord = CHORD_PROGRESSION[bar % CHORD_PROGRESSION.length];
      const barDur = Math.min(chord.dur, durationSec - offset);
      schedulePadChord(ctx, master, start + offset, barDur, chord.freqs);
      if (offset + 0.4 < durationSec) {
        scheduleChime(ctx, master, start + offset + 0.4, MELODY_NOTES[(bar * 2) % MELODY_NOTES.length], 0.05);
      }
      if (offset + 2.1 < durationSec) {
        scheduleChime(ctx, master, start + offset + 2.1, MELODY_NOTES[(bar * 2 + 1) % MELODY_NOTES.length], 0.045);
      }
      offset += chord.dur;
      bar += 1;
    }

    const track = dest.stream.getAudioTracks()[0] ?? null;
    return {
      track,
      cleanup: () => {
        track?.stop();
        void ctx.close();
      },
    };
  } catch {
    return { track: null, cleanup: () => {} };
  }
}

/**
 * Renders the exact same gentle instrumental track offline into a sample-accurate
 * stereo AudioBuffer for WebCodecs AAC encoding inside an MP4 container.
 */
export async function renderOfflineAudioPCM(
  durationSec: number,
  sampleRate = 48000
): Promise<AudioBuffer | null> {
  if (typeof window === "undefined" || typeof OfflineAudioContext === "undefined") {
    return null;
  }
  try {
    const totalSamples = Math.ceil(durationSec * sampleRate);
    const offline = new OfflineAudioContext(2, totalSamples, sampleRate);
    const master = offline.createGain();
    master.connect(offline.destination);

    master.gain.setValueAtTime(0.0001, 0.0);
    master.gain.linearRampToValueAtTime(0.75, 1.2);
    master.gain.setValueAtTime(0.75, Math.max(1.5, durationSec - 1.6));
    master.gain.linearRampToValueAtTime(0.0001, durationSec);

    let offset = 0;
    let bar = 0;
    while (offset < durationSec) {
      const chord = CHORD_PROGRESSION[bar % CHORD_PROGRESSION.length];
      const barDur = Math.min(chord.dur, durationSec - offset);
      schedulePadChord(
        offline as unknown as AudioContext,
        master,
        offset,
        barDur,
        chord.freqs
      );
      if (offset + 0.4 < durationSec) {
        scheduleChime(
          offline as unknown as AudioContext,
          master,
          offset + 0.4,
          MELODY_NOTES[(bar * 2) % MELODY_NOTES.length],
          0.05
        );
      }
      if (offset + 2.1 < durationSec) {
        scheduleChime(
          offline as unknown as AudioContext,
          master,
          offset + 2.1,
          MELODY_NOTES[(bar * 2 + 1) % MELODY_NOTES.length],
          0.045
        );
      }
      offset += chord.dur;
      bar += 1;
    }

    return await offline.startRendering();
  } catch {
    return null;
  }
}
