"use client";

import { useEffect, useRef, useState } from "react";
import type { PointerEvent } from "react";
import { context, isSupported, play, setMuted, unlock } from "sonics";
import { cuelume } from "sonics/presets";

const HOVER_DELAY_MS = 50;
const HOVER_VOLUME = 0.6;
const MIN_PLAY_INTERVAL_MS = 175;
const FINE_POINTER = "(hover: hover) and (pointer: fine)";

/** One optional sound channel for the entire explorer, not one per card. */
export function useHoverSound() {
  const [enabled, setEnabled] = useState(true);
  const enabledRef = useRef(true);
  const activationAttempted = useRef(false);
  const pending = useRef<ReturnType<typeof setTimeout> | null>(null);
  const nextPlay = useRef(0);

  function cancel() {
    if (pending.current !== null) clearTimeout(pending.current);
    pending.current = null;
  }

  function activate() {
    if (!enabledRef.current || !isSupported() || !window.matchMedia(FINE_POINTER).matches) return;
    activationAttempted.current = true;
    // Start the context silently during a permitted user gesture, not on hover.
    void unlock();
  }

  function toggle() {
    cancel();
    const next = !enabledRef.current;
    if (next && (!isSupported() || !window.matchMedia(FINE_POINTER).matches)) return;
    enabledRef.current = next;
    setEnabled(next);
    setMuted(!next);
    if (next) activate();
  }

  function enter(event: PointerEvent<HTMLAnchorElement>) {
    cancel();
    if (!enabledRef.current || !activationAttempted.current || event.pointerType !== "mouse" || !window.matchMedia(FINE_POINTER).matches) return;
    const card = event.currentTarget;
    pending.current = setTimeout(() => {
      pending.current = null;
      if (!enabledRef.current || document.visibilityState !== "visible" || !document.hasFocus() ||
        !window.matchMedia(FINE_POINTER).matches || !card.isConnected || !card.matches(":hover")) return;
      const now = performance.now();
      if (now < nextPlay.current || context().state !== "running") return;
      // Bloom has a soft, longer tail; bound the rate of overlapping onsets
      // rather than making the next deliberate hover wait for all reverb.
      nextPlay.current = now + MIN_PLAY_INTERVAL_MS;
      play(cuelume.bloom, { volume: HOVER_VOLUME });
    }, HOVER_DELAY_MS);
  }

  useEffect(() => {
    const media = window.matchMedia(FINE_POINTER);
    setMuted(!enabledRef.current);
    const onGesture = (event: Event) => {
      if (event.isTrusted && (!(event instanceof KeyboardEvent) || event.key !== "Escape")) activate();
    };
    // A navigation click may already have activated this document.
    if (navigator.userActivation?.hasBeenActive) activate();
    window.addEventListener("mousedown", onGesture, true);
    window.addEventListener("keydown", onGesture, true);
    window.addEventListener("click", onGesture, true);
    window.addEventListener("blur", cancel);
    document.addEventListener("visibilitychange", cancel);
    media.addEventListener("change", cancel);
    return () => {
      cancel();
      activationAttempted.current = false;
      setMuted(true);
      window.removeEventListener("mousedown", onGesture, true);
      window.removeEventListener("keydown", onGesture, true);
      window.removeEventListener("click", onGesture, true);
      window.removeEventListener("blur", cancel);
      document.removeEventListener("visibilitychange", cancel);
      media.removeEventListener("change", cancel);
    };
  }, []);

  return { enabled, toggle, enter, cancel };
}
