import React from 'react';

/**
 * TextureOverlay
 *
 * Hidden SVG filter definitions for the Archival Risograph tactile system:
 *  - mh-cotton-paper   : feTurbulence + feDiffuseLighting embossed cotton grain
 *  - mh-ink-edge       : feTurbulence + feDisplacementMap risograph ink roughness
 *
 * Also renders the visible .mh-paper-grain layer consumed by maruwahal-theme.css.
 */
export function TextureOverlay() {
  return (
    <>
      <svg
        width="0"
        height="0"
        aria-hidden="true"
        style={{ position: 'absolute', pointerEvents: 'none' }}
      >
        <defs>
          <filter id="mh-cotton-paper">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.78"
              numOctaves="5"
              seed="17"
              result="noise"
            />
            <feDiffuseLighting
              in="noise"
              lightingColor="#FFFDF6"
              surfaceScale="1.35"
              result="lighting"
            >
              <feDistantLight azimuth="45" elevation="60" />
            </feDiffuseLighting>
            <feColorMatrix
              in="lighting"
              type="saturate"
              values="0.2"
            />
          </filter>
          <filter id="mh-ink-edge">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.6"
              numOctaves="2"
              seed="11"
              result="noise"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="noise"
              scale="1.3"
            />
          </filter>
        </defs>
      </svg>
      <div className="mh-paper-grain" aria-hidden="true" />
    </>
  );
}
