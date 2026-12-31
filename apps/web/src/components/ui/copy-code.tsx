"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "./button";
import { StableLabel } from "./stable-label";
import { copyText } from "@/lib/clipboard";

/** For snippets as well as commands. A denied clipboard always leaves the code available. */
export function CopyCode({ code, label = "Copy", name = "code", showCode = true, variant = "secondary" }: {
  code: string; label?: string; name?: string; showCode?: boolean; variant?: "primary" | "secondary";
}) {
  const [status, setStatus] = useState<"idle" | "copied" | "unavailable">("idle");
  const busy = useRef(false);

  useEffect(() => {
    if (status !== "copied") return;
    const timer = window.setTimeout(() => setStatus("idle"), 2200);
    return () => window.clearTimeout(timer);
  }, [status]);

  async function copy() {
    if (busy.current) return;
    busy.current = true;
    let ok = false;
    try { ok = await copyText(code, navigator.clipboard); }
    catch { /* Clipboard access may be denied. */ }
    busy.current = false;
    setStatus(ok ? "copied" : "unavailable");
  }

  return (
    <div className={showCode ? "code-copy" : "export-copy"}>
      {showCode && <pre><code>{code}</code></pre>}
      <Button variant={variant} className="code-copy-button" onClick={copy} aria-label={status === "copied" ? `${name} copied` : `Copy ${name}`}>
        <StableLabel idle={label} active="Copied" showActive={status === "copied"} />
      </Button>
      <span role="status" className={status === "unavailable" ? "copy-command-feedback" : "sr-only"}>
        {status === "copied" ? `${name} copied.` : status === "unavailable" ? "Clipboard unavailable. Select and copy the code manually." : ""}
      </span>
      {!showCode && status === "unavailable" && <pre className="manual-code"><code>{code}</code></pre>}
    </div>
  );
}
