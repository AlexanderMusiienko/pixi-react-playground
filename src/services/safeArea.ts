/** Space to keep clear on each side, in CSS pixels */
export type Insets = {
  top: number;
  right: number;
  bottom: number;
  left: number;
};

/**
 * The screen's safe area: how much of each edge is covered by a notch, a
 * rounded corner or the home bar. Browsers expose it only to CSS, as
 * `env(safe-area-inset-top)` and so on (and only when index.html's viewport
 * meta has `viewport-fit=cover`; without it the browser keeps the page
 * inside the safe area itself and reports 0).
 *
 * To read it from code, put the values into a hidden element's padding
 * and ask for its computed style.
 */
export function readSafeArea(): Insets {
  const probe = document.createElement("div");
  probe.style.cssText =
    "position: fixed; visibility: hidden; pointer-events: none;" +
    "padding: env(safe-area-inset-top) env(safe-area-inset-right)" +
    " env(safe-area-inset-bottom) env(safe-area-inset-left);";
  document.body.appendChild(probe);
  const style = getComputedStyle(probe);
  const insets = {
    top: parseFloat(style.paddingTop) || 0,
    right: parseFloat(style.paddingRight) || 0,
    bottom: parseFloat(style.paddingBottom) || 0,
    left: parseFloat(style.paddingLeft) || 0,
  };
  probe.remove();
  return insets;
}

/**
 * The safe area insets as they fall on `element` rather than on the whole
 * window. The canvas doesn't cover the window (the tabs sit above it), so
 * a notch at the top of the phone may be over the tabs, not the canvas.
 */
export function insetsOn(element: HTMLElement, screen: Insets): Insets {
  const box = element.getBoundingClientRect();
  return {
    top: Math.max(0, screen.top - box.top),
    left: Math.max(0, screen.left - box.left),
    right: Math.max(0, screen.right - (window.innerWidth - box.right)),
    bottom: Math.max(0, screen.bottom - (window.innerHeight - box.bottom)),
  };
}
