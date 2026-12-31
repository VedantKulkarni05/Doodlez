"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { copyText } from "@/lib/clipboard";

type CopyState = "idle" | "copying" | "copied" | "unavailable";

export function CopyCommand({ command }: { command: string }) {
  const [state, setState] = useState<CopyState>("idle");
  const code = useRef<HTMLElement>(null);
  const busy = useRef(false);

  useEffect(() => {
    if (state !== "copied") return;
    const timer = window.setTimeout(() => setState("idle"), 2200);
    return () => window.clearTimeout(timer);
  }, [state]);

  async function handleCopy() {
    if (busy.current) return;
    busy.current = true;
    setState("copying");
    let copied = false;
    try {
      copied = await copyText(command, navigator.clipboard);
    } catch {
      // Some browser policies block access to the clipboard itself.
    }
    busy.current = false;
    setState(copied ? "copied" : "unavailable");
    if (!copied && code.current) {
      // Leave a selectable command even when secure-context or permission checks fail.
      try {
        const range = document.createRange();
        range.selectNodeContents(code.current);
        const selection = window.getSelection();
        selection?.removeAllRanges();
        selection?.addRange(range);
      } catch {
        // The user can still select the text manually.
      }
    }
  }

  return (
    <div className="copy-command">
      <div className="copy-command-control">
        <code ref={code}>{command}</code>
        <Button
          variant="secondary"
          className="copy-command-button"
          onClick={handleCopy}
          aria-label={state === "copied" ? "Command copied" : "Copy install command"}
          aria-disabled={state === "copying"}
        >
          {state === "copied" ? "Copied" : "Copy"}
        </Button>
      </div>
      <span className={state === "unavailable" ? "copy-command-feedback" : "sr-only"} role="status" aria-live="polite">
        {state === "copied" ? "Install command copied." : state === "unavailable" ? "Copy unavailable. Select the command and copy manually." : ""}
      </span>
    </div>
  );
}
