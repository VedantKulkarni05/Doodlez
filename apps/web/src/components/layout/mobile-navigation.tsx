"use client";

import Link from "next/link";

import { useEffect, useRef } from "react";
import { NavigationLinks } from "./navigation-links";
import { ThemeSelect } from "@/components/ui/theme-select";

export function MobileNavigation() {
  const disclosure = useRef<HTMLDetailsElement>(null);
  const trigger = useRef<HTMLElement>(null);

  useEffect(() => {
    const onOutsidePress = (event: PointerEvent) => {
      const menu = disclosure.current;
      if (menu?.open && event.target instanceof Node && !menu.contains(event.target)) menu.open = false;
    };
    document.addEventListener("pointerdown", onOutsidePress);
    return () => document.removeEventListener("pointerdown", onOutsidePress);
  }, []);

  function close() {
    if (disclosure.current) disclosure.current.open = false;
  }

  return (
    <details
      ref={disclosure}
      className="mobile-navigation"
      onKeyDown={(event) => {
        if (event.key === "Escape" && disclosure.current?.open) {
          close();
          trigger.current?.focus();
          event.preventDefault();
        }
      }}
    >
      <summary ref={trigger} className="button button--secondary">Menu</summary>
      <nav
        className="mobile-navigation-panel"
        aria-label="Mobile navigation"
        onClick={(event) => {
          if (event.target instanceof Element && event.target.closest("a[href]")) close();
        }}
      >
        <NavigationLinks />
        <div className="mobile-appearance"><span>Appearance</span><ThemeSelect /></div>
        <Link className="button button--primary" href="/docs/installation/">Install guide</Link>
      </nav>
    </details>
  );
}
