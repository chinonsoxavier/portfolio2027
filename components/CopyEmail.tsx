"use client";

import { useState } from "react";

export function CopyEmail({ email }: { email: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      aria-live="polite"
      className="rounded-full border border-[#29263B] px-4 py-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-[#9895A8] transition-colors hover:border-[#8B5CF6] hover:text-[#F5F3FF]"
    >
      {copied ? "Copied ✓" : "Copy"}
    </button>
  );
}
