import type { ReactNode } from "react";
import { CopyCode } from "@/components/ui/copy-code";

export function CodeExample({ code, name, children, previewTheme }: { code: string; name: string; children?: ReactNode; previewTheme?: "light" | "dark" }) {
  return (
    <div className="docs-code-panel">
      {children && <div className="docs-example-art" data-surface={previewTheme}>{children}</div>}
      <CopyCode code={code} name={name} />
    </div>
  );
}
