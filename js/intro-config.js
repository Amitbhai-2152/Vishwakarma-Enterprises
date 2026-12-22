/*
 * Vishwakarma Enterprises — homepage HTML intro configuration
 * Active intro: intro/vishwakarma_enterprises_4k_intro_showcase.html
 * To disable automatic intro altogether, change enabled to false.
 * Phones/coarse pointers, reduced motion and slow/data-saving connections
 * always bypass the heavy animation.
 */
window.VE_INTRO_CONFIG = Object.freeze({
  enabled: true,
  playEveryVisit: false,
  introSrc: "intro/vishwakarma_enterprises_4k_intro_showcase.html",
  readyTimeoutMs: 3500,
  maxDurationMs: 14000,
  fadeDurationMs: 650
});
