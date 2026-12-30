# Happy New Year 2027 — Botanical Greeting & Video Creator

A client-first **Next.js + React + TypeScript** personalised New Year 2027 greeting platform featuring a dark botanical aesthetic, a 6-stage GSAP/SVG flower-bloom animation, local photograph processing, and browser-side `1080 × 1920` video generation.

## Project Structure

```text
├── next.config.ts                     # Static export config (output: "export")
├── package.json                       # Next.js 15, React 19, TypeScript, GSAP
├── public/fonts/                      # Local editorial & script TTF fonts
└── src/
    ├── app/
    │   ├── globals.css                # Dark botanical theme, responsive layout, modal styles
    │   ├── layout.tsx                 # Root metadata & layout
    │   └── page.tsx                   # View orchestration & shared GreetingData state
    ├── components/
    │   ├── AmbientBackdrop.tsx        # 3D z-projected particles & volumetric mist
    │   ├── BotanicalFlower.tsx        # 6-stage GSAP/SVG nocturnal flower bloom
    │   ├── GreetingExperience.tsx     # Interactive flower + personalised greeting & actions
    │   ├── GreetingIntro.tsx          # Hero introduction with closed-bud medallion
    │   ├── LandingPage.tsx            # Landing view composition
    │   ├── LandingSections.tsx        # 3-step story cards & keepsake CTA band
    │   ├── LiveGreetingPreview.tsx    # Real-time card preview while editing
    │   ├── PersonaliseForm.tsx        # Names, message, and local photo uploader
    │   ├── SiteFooter.tsx             # Privacy note & quick navigation
    │   ├── SiteHeader.tsx             # Sticky dark botanical navigation bar
    │   ├── VideoExportPanel.tsx       # MediaRecorder video generation & download UI
    │   └── ui/BotanicalButton.tsx     # Shared button component
    ├── lib/
    │   ├── botanicalTheme.ts          # Shared palette, petal geometry, and easing helpers
    │   ├── imageProcessor.ts          # Local file validation & Canvas downscaling (<=1200px)
    │   └── videoRecorder.ts           # 1080x1920 Canvas renderer & MediaRecorder export
    └── types/
        └── greeting.ts                # Shared TypeScript interfaces
```

## Installation & Local Development

```powershell
npm install
npm run dev
```

Open `http://localhost:3000`.

## Production Build & Static Deployment

This project is configured for **zero-cost static hosting** (`output: "export"` in `next.config.ts`), with no backend server or database required.

```powershell
npm run typecheck
npm run build
```

The static production bundle is generated in `out/`.

### Hosting Options
- **Vercel**: Connect the repository or run `npx vercel --prod` (framework preset: Next.js, or deploy `out/`).
- **Netlify**: Publish directory `out` with build command `npm run build`.
- **Cloudflare Pages**: Build command `npm run build`, build output directory `out`.

## Privacy & Security

- Uploaded photographs are validated (`JPG`, `PNG`, `WebP`, `<= 15 MB`), downscaled locally in the browser, and stored only as temporary `ObjectURL`s that are revoked on removal or unmount.
- Videos are rendered and recorded locally via `HTMLCanvasElement.captureStream(30)` + `MediaRecorder` and downloaded via temporary `Blob` URLs. Nothing is uploaded or stored on any server.

## Browser Compatibility & Known Limitations

- **Chrome / Edge (Desktop & Android)**: Full support for interactive bloom, photo resizing, and `MediaRecorder` video export (`.webm` VP9/VP8 or `.mp4` where hardware/browser supports `video/mp4`).
- **Firefox (Desktop)**: Full support for interactive bloom and `.webm` video export.
- **Safari / iOS**: Interactive website, personalisation, and flower bloom work cleanly; `MediaRecorder` + `canvas.captureStream` support varies by iOS/Safari version—unsupported browsers display a clear fallback message rather than failing silently.
- **Tab Backgrounding**: Video recording pauses clock accumulation if the browser tab is hidden to prevent skipped frames, so keeping the tab visible during the ~11.5s recording produces the smoothest result.
