"use client";

import { ImageIcon, MessageSquare, ScanEye } from "lucide-react";

const EXAMPLES = [
  { icon: MessageSquare, text: "Explain how transformers work, briefly" },
  { icon: ImageIcon, text: "Draw a neon city skyline at night, cyberpunk style" },
  { icon: ScanEye, text: "Attach a photo and ask what's in it" },
];

export default function EmptyState({
  onPick,
}: {
  onPick: (text: string) => void;
}) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-6 px-6 text-center">
      <div>
        <h2 className="text-lg font-medium text-neutral-100">
          Chat, generate images, or ask about a picture
        </h2>
        <p className="mt-1 text-sm text-neutral-500">
          Powered by kimi-k2.7-code and flux-2-klein-9b via the CallMissed API.
        </p>
      </div>

      <div className="grid w-full max-w-md gap-2">
        {EXAMPLES.map(({ icon: Icon, text }) => (
          <button
            key={text}
            onClick={() => onPick(text)}
            className="flex items-center gap-2.5 rounded-xl border border-neutral-800 bg-neutral-900/60 px-3.5 py-2.5 text-left text-sm text-neutral-300 transition-colors hover:border-neutral-700 hover:bg-neutral-900"
          >
            <Icon size={15} className="shrink-0 text-indigo-400" />
            {text}
          </button>
        ))}
      </div>
    </div>
  );
}
