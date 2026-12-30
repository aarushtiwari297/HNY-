"use client";

import { forwardRef, useImperativeHandle, useRef } from "react";
import gsap from "gsap";
import {
  INNER_PETAL_ANGLES,
  MID_PETAL_ANGLES,
  OUTER_PETAL_ANGLES,
  THEME_PALETTES,
} from "@/lib/botanicalTheme";
import type { BotanicalThemeId } from "@/types/greeting";

export interface BotanicalFlowerHandle {
  play: (crownY: number, crownScale: number, onRevealReady?: () => void) => void;
  reset: () => void;
}

interface BotanicalFlowerProps {
  theme?: BotanicalThemeId;
}

export const BotanicalFlower = forwardRef<BotanicalFlowerHandle, BotanicalFlowerProps>(
  function BotanicalFlower({ theme = "midnight-bloom" }, ref) {
  const palette = THEME_PALETTES[theme];
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const idleRef = useRef<gsap.core.Tween | null>(null);

  const reset = () => {
    if (tlRef.current) {
      tlRef.current.kill();
      tlRef.current = null;
    }
    if (idleRef.current) {
      idleRef.current.kill();
      idleRef.current = null;
    }

    const svg = svgRef.current;
    const wrap = wrapRef.current;
    if (!svg || !wrap) return;

    const stem = svg.querySelector<SVGPathElement>("#flower-stem");
    if (stem) {
      const len = stem.getTotalLength();
      gsap.set(stem, { strokeDasharray: len, strokeDashoffset: len });
    }

    svg.querySelectorAll<SVGPathElement>(".flower-tendril").forEach((tendril) => {
      const len = tendril.getTotalLength();
      gsap.set(tendril, { strokeDasharray: len, strokeDashoffset: len, opacity: 0 });
    });

    gsap.set(svg.querySelector("#base-mound"), { opacity: 0, scaleX: 0.35, transformOrigin: "50% 50%" });
    gsap.set(svg.querySelector("#bloom-aura"), { opacity: 0, scale: 0.4, transformOrigin: "50% 50%" });
    gsap.set(svg.querySelector("#finish-halo"), { opacity: 0, scale: 0.75, transformOrigin: "50% 50%" });
    gsap.set(svg.querySelector("#blossom-head"), { scale: 0.92, rotation: 0, transformOrigin: "0px 0px" });
    gsap.set(svg.querySelector("#calyx"), { opacity: 0, scale: 0.4, transformOrigin: "0px 10px" });
    gsap.set(svg.querySelector("#sepals"), { opacity: 0, scaleX: 0.5, scaleY: 0.2, transformOrigin: "0px 4px" });
    gsap.set(svg.querySelector("#flower-core"), { opacity: 0, scale: 0.2, transformOrigin: "0px 0px" });
    gsap.set(svg.querySelectorAll(".flower-leaf"), { opacity: 0, scale: 0.08, transformOrigin: "0px 0px" });
    gsap.set(svg.querySelectorAll(".petal-outer"), { scaleX: 0.32, scaleY: 0.14, y: 4, opacity: 0, transformOrigin: "0px 0px" });
    gsap.set(svg.querySelectorAll(".petal-mid"), { scaleX: 0.3, scaleY: 0.12, y: 4, opacity: 0, transformOrigin: "0px 0px" });
    gsap.set(svg.querySelectorAll(".petal-inner"), { scaleX: 0.28, scaleY: 0.1, y: 3, opacity: 0, transformOrigin: "0px 0px" });
    gsap.set(wrap, { y: 0, scale: 1.06 });
  };

  const play = (crownY: number, crownScale: number, onRevealReady?: () => void) => {
    reset();
    const svg = svgRef.current;
    const wrap = wrapRef.current;
    if (!svg || !wrap) return;

    const blossomHead = svg.querySelector("#blossom-head");
    const tl = gsap.timeline({
      onComplete: () => {
        if (blossomHead) {
          idleRef.current = gsap.to(blossomHead, {
            rotation: 1.5,
            scale: 1.016,
            duration: 4.0,
            ease: "sine.inOut",
            yoyo: true,
            repeat: -1,
          });
        }
      },
    });
    tlRef.current = tl;

    // Stage 1: Grounded shadow & smooth stem growth
    tl.to(svg.querySelector("#base-mound"), { opacity: 0.55, scaleX: 1, duration: 0.55, ease: "power2.out" }, 0.05)
      .to(svg.querySelector("#flower-stem"), { strokeDashoffset: 0, duration: 1.45, ease: "power2.inOut" }, 0.15)

      // Stage 2: Leaves & delicate tendrils emerge in sync with stem height
      .to(svg.querySelector("#leaf-ll"), { opacity: 1, scale: 1, duration: 0.85, ease: "power3.out" }, 0.62)
      .to(svg.querySelector("#leaf-lr"), { opacity: 1, scale: 1, duration: 0.85, ease: "power3.out" }, 0.84)
      .to(svg.querySelector("#leaf-ul"), { opacity: 1, scale: 1, duration: 0.8, ease: "power3.out" }, 1.1)
      .to(svg.querySelector("#leaf-ur"), { opacity: 1, scale: 1, duration: 0.8, ease: "power3.out" }, 1.3)
      .to(
        svg.querySelectorAll(".flower-tendril"),
        { strokeDashoffset: 0, opacity: 0.72, duration: 0.9, stagger: 0.18, ease: "power2.out" },
        1.15
      )

      // Stage 3: Calyx & sepals develop at the flower head
      .to(svg.querySelector("#calyx"), { opacity: 1, scale: 1, duration: 0.6, ease: "power2.out" }, 1.45)
      .to(svg.querySelector("#sepals"), { opacity: 1, scaleX: 1, scaleY: 1, duration: 0.75, ease: "power2.out" }, 1.55)
      .to(svg.querySelector("#bloom-aura"), { opacity: 1, scale: 1, duration: 2.1, ease: "power2.out" }, 1.7)

      // Stage 4: Individual petals unfold radially in 3 coordinated waves
      .to(
        svg.querySelectorAll(".petal-outer"),
        { opacity: 0.94, scaleX: 1, scaleY: 1, y: 0, duration: 1.3, stagger: 0.055, ease: "power3.out" },
        1.8
      )
      .to(
        svg.querySelectorAll(".petal-mid"),
        { opacity: 0.96, scaleX: 1, scaleY: 1, y: 0, duration: 1.2, stagger: 0.055, ease: "power3.out" },
        2.12
      )
      .to(
        svg.querySelectorAll(".petal-inner"),
        { opacity: 1, scaleX: 1, scaleY: 1, y: 0, duration: 1.1, stagger: 0.06, ease: "power3.out" },
        2.45
      )

      // Stage 5: Golden core & stamen filaments illuminate
      .to(svg.querySelector("#flower-core"), { opacity: 1, scale: 1, duration: 0.85, ease: "power3.out" }, 2.78)
      .to(blossomHead, { scale: 1, duration: 1.0, ease: "power2.out" }, 2.68)

      // Stage 6: Subtle finishing light halo & smooth transition to crown position
      .to(svg.querySelector("#finish-halo"), { opacity: 0.55, scale: 1, duration: 1.15, ease: "sine.out" }, 2.95)
      .to(svg.querySelector("#finish-halo"), { opacity: 0.22, duration: 1.2, ease: "sine.inOut" }, 4.1)
      .to(
        wrap,
        {
          y: crownY,
          scale: crownScale,
          duration: 1.25,
          ease: "power3.inOut",
          onStart: () => {
            onRevealReady?.();
          },
        },
        3.25
      );
  };

  useImperativeHandle(ref, () => ({ play, reset }));

  return (
    <div className="flower-stage">
      <div className="flower-wrap" ref={wrapRef} aria-label="Nocturnal botanical flower in bloom">
        <svg ref={svgRef} className="flower-svg" viewBox="0 0 360 380" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <radialGradient id="bloomAura" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FFE9C7" stopOpacity="0.40" />
              <stop offset="38%" stopColor="#DDA8C2" stopOpacity="0.18" />
              <stop offset="72%" stopColor="#7B5E99" stopOpacity="0.07" />
              <stop offset="100%" stopColor="#0B0D17" stopOpacity="0" />
            </radialGradient>

            <radialGradient id="finishHalo" cx="50%" cy="50%" r="50%">
              <stop offset="55%" stopColor="#FFE7C4" stopOpacity="0" />
              <stop offset="82%" stopColor="#FFE7C4" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#FFE7C4" stopOpacity="0" />
            </radialGradient>

            <linearGradient id="stemGrad" x1="0%" y1="100%" x2="0%" y2="0%">
              <stop offset="0%" stopColor="#354C3D" />
              <stop offset="55%" stopColor="#587A61" />
              <stop offset="100%" stopColor="#7CA383" />
            </linearGradient>
            <linearGradient id="leafGradL" x1="100%" y1="50%" x2="0%" y2="0%">
              <stop offset="0%" stopColor="#45634E" />
              <stop offset="100%" stopColor="#83AA89" />
            </linearGradient>
            <linearGradient id="leafGradR" x1="0%" y1="50%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#3D5946" />
              <stop offset="100%" stopColor="#789F7F" />
            </linearGradient>

            <linearGradient id="petalOuter" x1="50%" y1="100%" x2="50%" y2="0%">
              <stop offset="0%" stopColor={palette.petalOuter[0]} />
              <stop offset="35%" stopColor={palette.petalOuter[1]} />
              <stop offset="78%" stopColor={palette.petalOuter[2]} />
              <stop offset="100%" stopColor={palette.petalOuter[3]} />
            </linearGradient>
            <linearGradient id="petalMid" x1="50%" y1="100%" x2="50%" y2="0%">
              <stop offset="0%" stopColor={palette.petalMid[0]} />
              <stop offset="35%" stopColor={palette.petalMid[1]} />
              <stop offset="80%" stopColor={palette.petalMid[2]} />
              <stop offset="100%" stopColor={palette.petalMid[3]} />
            </linearGradient>
            <linearGradient id="petalInner" x1="50%" y1="100%" x2="50%" y2="0%">
              <stop offset="0%" stopColor={palette.petalInner[0]} />
              <stop offset="40%" stopColor={palette.petalInner[1]} />
              <stop offset="82%" stopColor={palette.petalInner[2]} />
              <stop offset="100%" stopColor={palette.petalInner[3]} />
            </linearGradient>

            <radialGradient id="coreGrad" cx="45%" cy="40%" r="58%">
              <stop offset="0%" stopColor="#FFF9E6" />
              <stop offset="50%" stopColor="#EBC272" />
              <stop offset="100%" stopColor="#A87431" />
            </radialGradient>

            <filter id="softGlow" x="-35%" y="-35%" width="170%" height="170%">
              <feGaussianBlur stdDeviation="4.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <circle id="bloom-aura" cx="180" cy="146" r="150" fill="url(#bloomAura)" opacity="0" />
          <circle id="finish-halo" cx="180" cy="146" r="118" fill="url(#finishHalo)" opacity="0" />
          <ellipse id="base-mound" cx="180" cy="352" rx="32" ry="6" fill="#2A263D" opacity="0" />

          {/* Main Stem */}
          <path
            id="flower-stem"
            d="M180 352 C176 300, 187 250, 181 200 C177 175, 180 158, 180 146"
            fill="none"
            stroke="url(#stemGrad)"
            strokeWidth="4"
            strokeLinecap="round"
          />

          {/* Secondary botanical tendrils */}
          <path
            className="flower-tendril"
            d="M180 242 C164 238, 152 224, 158 214 C162 208, 168 214, 164 220"
            fill="none"
            stroke="#6D9174"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          <path
            className="flower-tendril"
            d="M181 224 C196 218, 206 206, 200 197 C196 192, 191 198, 195 203"
            fill="none"
            stroke="#6D9174"
            strokeWidth="1.3"
            strokeLinecap="round"
          />

          {/* Veined Leaves */}
          <g id="leaf-ll" className="flower-leaf" transform="translate(179, 286)">
            <path d="M0 0 C-20 -7, -43 -24, -50 -42 C-31 -40, -11 -22, 0 0 Z" fill="url(#leafGradL)" />
            <path d="M-2 -1 C-17 -10, -32 -23, -43 -36" fill="none" stroke="#B7D2BA" strokeWidth="0.9" opacity="0.45" />
          </g>
          <g id="leaf-lr" className="flower-leaf" transform="translate(182, 260)">
            <path d="M0 0 C20 -9, 41 -28, 47 -45 C28 -41, 9 -22, 0 0 Z" fill="url(#leafGradR)" />
            <path d="M2 -1 C16 -11, 30 -25, 40 -38" fill="none" stroke="#B7D2BA" strokeWidth="0.9" opacity="0.45" />
          </g>
          <g id="leaf-ul" className="flower-leaf" transform="translate(179, 214)">
            <path d="M0 0 C-15 -6, -32 -17, -36 -30 C-21 -28, -7 -15, 0 0 Z" fill="url(#leafGradL)" />
            <path d="M-1 -1 C-12 -8, -22 -16, -31 -26" fill="none" stroke="#B7D2BA" strokeWidth="0.8" opacity="0.4" />
          </g>
          <g id="leaf-ur" className="flower-leaf" transform="translate(181, 198)">
            <path d="M0 0 C14 -6, 29 -18, 32 -29 C19 -26, 6 -14, 0 0 Z" fill="url(#leafGradR)" />
            <path d="M1 -1 C11 -8, 21 -16, 27 -24" fill="none" stroke="#B7D2BA" strokeWidth="0.8" opacity="0.4" />
          </g>

          {/* Flower Head */}
          <g id="blossom-head" transform="translate(180, 146)">
            <path id="calyx" d="M-7 8 Q0 2 7 8 L4 18 Q0 22 -4 18 Z" fill="#5D7F64" />

            <g id="sepals">
              <path d="M0 4 C-11 9, -20 17, -24 25 C-13 22, -4 14, 0 4 Z" fill="#54735B" />
              <path d="M0 4 C11 9, 20 17, 24 25 C13 22, 4 14, 0 4 Z" fill="#4B6852" />
              <path d="M0 6 C-3 16, -1.5 26, 0 32 C1.5 26, 3 16, 0 6 Z" fill="#5E7E65" />
            </g>

            {/* Outer Petals with delicate midrib vein */}
            <g id="petals-outer">
              {OUTER_PETAL_ANGLES.map((angle) => (
                <g key={angle} transform={`rotate(${angle})`}>
                  <g className="petal-outer">
                    <path d="M0 0 C-20 -24, -24 -62, 0 -86 C24 -62, 20 -24, 0 0 Z" fill="url(#petalOuter)" />
                    <path d="M0 -4 Q-1 -38 0 -72" fill="none" stroke="rgba(255, 245, 248, 0.22)" strokeWidth="0.9" />
                  </g>
                </g>
              ))}
            </g>

            {/* Middle Petals with delicate midrib vein */}
            <g id="petals-mid">
              {MID_PETAL_ANGLES.map((angle) => (
                <g key={angle} transform={`rotate(${angle})`}>
                  <g className="petal-mid">
                    <path d="M0 0 C-17 -19, -20 -50, 0 -70 C20 -50, 17 -19, 0 0 Z" fill="url(#petalMid)" />
                    <path d="M0 -3 Q1 -30 0 -58" fill="none" stroke="rgba(255, 245, 248, 0.24)" strokeWidth="0.8" />
                  </g>
                </g>
              ))}
            </g>

            {/* Inner Petals */}
            <g id="petals-inner">
              {INNER_PETAL_ANGLES.map((angle) => (
                <g key={angle} transform={`rotate(${angle})`}>
                  <path
                    className="petal-inner"
                    d="M0 0 C-13 -14, -15 -36, 0 -50 C15 -36, 13 -14, 0 0 Z"
                    fill="url(#petalInner)"
                  />
                </g>
              ))}
            </g>

            {/* Golden Core & Stamen Filaments */}
            <g id="flower-core" filter="url(#softGlow)">
              {[0, 45, 90, 135, 180, 225, 270, 315].map((deg, idx) => {
                const rad = (deg * Math.PI) / 180;
                const ex = Math.cos(rad) * 18;
                const ey = Math.sin(rad) * 18;
                return (
                  <g key={deg}>
                    <line
                      x1={Math.cos(rad) * 9}
                      y1={Math.sin(rad) * 9}
                      x2={ex}
                      y2={ey}
                      stroke="#DFB97A"
                      strokeWidth="0.9"
                      opacity="0.75"
                    />
                    <circle
                      cx={ex}
                      cy={ey}
                      r={idx % 2 === 0 ? 1.8 : 1.65}
                      fill={idx % 2 === 0 ? "#E8BE6E" : "#F2CF88"}
                    />
                  </g>
                );
              })}
              <circle cx="0" cy="0" r="11.5" fill="url(#coreGrad)" />
              <circle cx="-3.2" cy="-3.2" r="2.5" fill="#FFFDF4" opacity="0.85" />
            </g>
          </g>
        </svg>
      </div>
    </div>
  );
});
