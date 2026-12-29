/**
 * TextureOverlay
 *
 * Ultra-lightweight static CSS tactile dot overlay (zero SVG feTurbulence filter
 * compositing cost over the WebGL canvas).
 */
export function TextureOverlay() {
  return <div className="mh-paper-grain" aria-hidden="true" />;
}
