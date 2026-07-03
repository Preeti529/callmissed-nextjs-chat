"use client";

import { ExternalLink, Info, X } from "lucide-react";

export default function InfoPanel({ onClose }: { onClose: () => void }) {
  return (
    <div className="absolute right-3 top-14 z-20 w-80 rounded-2xl border border-neutral-800 bg-neutral-900 p-4 text-sm shadow-2xl">
      <div className="mb-2 flex items-center justify-between">
        <div className="flex items-center gap-1.5 font-medium text-neutral-100">
          <Info size={15} className="text-indigo-400" />
          About this app
        </div>
        <button
          onClick={onClose}
          className="text-neutral-500 hover:text-neutral-300"
          aria-label="Close info panel"
        >
          <X size={16} />
        </button>
      </div>

      <p className="mb-3 text-neutral-400">
        This chatbot runs on the{" "}
        <a
          href="https://docs.callmissed.com"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-0.5 text-indigo-400 hover:underline"
        >
          CallMissed API
          <ExternalLink size={11} />
        </a>
        , an OpenAI-compatible API for 300+ LLMs, image generation, and more.
      </p>

      <div className="mb-3 space-y-1.5">
        <div className="flex items-center justify-between rounded-lg bg-neutral-950 px-2.5 py-1.5">
          <span className="text-neutral-400">Chat + vision</span>
          <code className="text-xs text-indigo-300">kimi-k2.7-code</code>
        </div>
        <div className="flex items-center justify-between rounded-lg bg-neutral-950 px-2.5 py-1.5">
          <span className="text-neutral-400">Image generation</span>
          <code className="text-xs text-indigo-300">flux-2-klein-9b</code>
        </div>
      </div>

      <p className="text-xs text-neutral-500">
        Want to build your own? Grab a free API key at{" "}
        <a
          href="https://app.callmissed.com"
          target="_blank"
          rel="noreferrer"
          className="text-indigo-400 hover:underline"
        >
          app.callmissed.com
        </a>{" "}
        (Profile → API Keys) and see the docs at{" "}
        <a
          href="https://docs.callmissed.com"
          target="_blank"
          rel="noreferrer"
          className="text-indigo-400 hover:underline"
        >
          docs.callmissed.com
        </a>
        .
      </p>
    </div>
  );
}
