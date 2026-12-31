"use client";

import { useState } from "react";
import { INSTALL_COMMANDS } from "@/lib/docs";
import { Button } from "@/components/ui/button";
import { CopyCode } from "@/components/ui/copy-code";

export function InstallCommand() {
  const [selection, setSelection] = useState<(typeof INSTALL_COMMANDS)[number]["manager"]>("npm");
  const selected = INSTALL_COMMANDS.find(({ manager }) => manager === selection) ?? INSTALL_COMMANDS[0];

  return (
    <div className="docs-code-panel docs-install-panel">
      <div className="docs-managers" role="group" aria-label="Package manager">
        {INSTALL_COMMANDS.map(({ manager }) => (
          <Button key={manager} variant={manager === selection ? "primary" : "secondary"}
            aria-pressed={manager === selection} onClick={() => setSelection(manager)}>
            {manager}
          </Button>
        ))}
      </div>
      <CopyCode key={selected.manager} code={selected.command} name={`${selected.manager} install command`} />
    </div>
  );
}
