/*
 * Vishwakarma Enterprises — isolated desktop intro.
 * Never block the homepage until the controller is ready. A mobile or
 * returning visitor never loads the heavy iframe in the first place.
 */
(() => {
  "use strict";

  const config = window.VE_INTRO_CONFIG || {};
  const root = document.documentElement;
  const sessionKey = "ve-intro-seen-v1";

  const shouldPlay = () => {
    try {
      if (!config.enabled || !config.introSrc || !window.matchMedia) return false;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
          window.matchMedia("(max-width: 900px)").matches ||
          window.matchMedia("(hover: none) and (pointer: coarse)").matches) return false;
      const connection = window.navigator?.connection;
      if (connection?.saveData || ["slow-2g", "2g", "3g"].includes(connection?.effectiveType)) return false;
      if (config.playEveryVisit === true) return true;
      // Storage failure should not repeatedly block access to the shop.
      if (window.sessionStorage.getItem(sessionKey)) return false;
      window.sessionStorage.setItem(sessionKey, "1");
      return true;
    } catch {
      return false;
    }
  };

  const initialiseIntro = () => {
    const overlay = document.getElementById("ve-intro-overlay");
    const frame = document.getElementById("ve-intro-frame");
    const skipButton = document.getElementById("ve-intro-skip");

    let finished = false;
    let readyTimer = null;
    let maxTimer = null;
    let fadeTimer = null;

    const revealWebsite = () => {
      root.classList.remove("ve-intro-pending");
      if (overlay) {
        overlay.hidden = true;
        overlay.setAttribute("aria-hidden", "true");
        overlay.classList.remove("ve-intro-exiting");
      }
      // Removing the iframe destroys the animation document, canvas and
      // audio instead of leaving a hidden animation running.
      frame?.remove();
      if (fadeTimer !== null) window.clearTimeout(fadeTimer);
      window.removeEventListener("pagehide", onPageHide);
    };

    const cleanup = () => {
      if (readyTimer !== null) window.clearTimeout(readyTimer);
      if (maxTimer !== null) window.clearTimeout(maxTimer);
      window.removeEventListener("message", onMessage);
      skipButton?.removeEventListener("click", skip);
      frame?.removeEventListener("error", failOpen);
    };

    const finishIntro = (fade = false) => {
      if (finished) return;
      finished = true;
      cleanup();
      root.classList.remove("ve-intro-pending");
      if (fade && overlay) {
        overlay.setAttribute("aria-hidden", "true");
        overlay.classList.add("ve-intro-exiting");
        fadeTimer = window.setTimeout(revealWebsite, config.fadeDurationMs ?? 650);
      } else {
        revealWebsite();
      }
    };

    const skip = () => finishIntro(false);
    const failOpen = () => finishIntro(false);
    const onPageHide = () => {
      finishIntro(false);
      revealWebsite(); // Also clean up if navigation occurs during a fade.
    };

    const onMessage = (event) => {
      if (event.origin !== window.location.origin || event.source !== frame.contentWindow) return;
      const message = event.data;
      if (message === "VE_INTRO_READY" || message?.type === "VE_INTRO_READY") {
        if (readyTimer !== null) window.clearTimeout(readyTimer);
        readyTimer = null;
      }
      if (message === "VE_INTRO_FINISHED" || message?.type === "VE_INTRO_FINISHED") {
        finishIntro(true);
      }
    };

    if (!overlay || !frame || !skipButton || !shouldPlay()) {
      revealWebsite();
      return;
    }

    // Keep both watchdogs bounded even if the animation cannot initialize.
    const readyTimeoutMs = Math.min(5000, Math.max(1000, Number(config.readyTimeoutMs) || 3500));
    const maxDurationMs = Math.min(15000, Math.max(readyTimeoutMs, Number(config.maxDurationMs) || 14000));

    root.classList.add("ve-intro-pending");
    overlay.hidden = false;
    overlay.setAttribute("aria-hidden", "false");
    skipButton.addEventListener("click", skip, { once: true });
    window.addEventListener("message", onMessage);
    window.addEventListener("pagehide", onPageHide);
    readyTimer = window.setTimeout(failOpen, readyTimeoutMs);
    maxTimer = window.setTimeout(failOpen, maxDurationMs);
    frame.addEventListener("error", failOpen, { once: true });
    try {
      frame.src = config.introSrc;
    } catch {
      failOpen();
    }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initialiseIntro, { once: true });
  } else {
    initialiseIntro();
  }
})();
