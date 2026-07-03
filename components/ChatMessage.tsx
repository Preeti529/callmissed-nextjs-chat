"use client";

import ReactMarkdown from "react-markdown";
import { Download, Sparkles, User } from "lucide-react";
import type { UIMessage } from "@/lib/types";

function downloadImage(url: string, prompt: string) {
  const a = document.createElement("a");
  a.href = url;
  const slug = prompt
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 40) || "image";
  a.download = `${slug}.png`;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

export default function ChatMessage({ message }: { message: UIMessage }) {
  const isUser = message.role === "user";

  return (
    <div className={`flex gap-3 ${isUser ? "flex-row-reverse" : ""}`}>
      <div
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
          isUser
            ? "bg-indigo-600 text-white"
            : "bg-neutral-800 text-indigo-300"
        }`}
        aria-hidden
      >
        {isUser ? <User size={16} /> : <Sparkles size={16} />}
      </div>

      <div
        className={`flex max-w-[85%] flex-col gap-2 ${
          isUser ? "items-end" : "items-start"
        }`}
      >
        {message.imageInput && (
          <img
            src={message.imageInput}
            alt={message.imageInputName ?? "Attached image"}
            className="max-h-56 rounded-xl border border-neutral-800 object-cover"
          />
        )}

        {message.text && (
          <div
            className={`rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
              isUser
                ? "rounded-tr-sm bg-indigo-600 text-white"
                : "rounded-tl-sm bg-neutral-900 text-neutral-100"
            }`}
          >
            <div className="prose prose-invert prose-sm max-w-none prose-p:my-1 prose-pre:my-2">
              <ReactMarkdown>{message.text}</ReactMarkdown>
            </div>
          </div>
        )}

        {message.imageOutput && (
          <div className="group relative overflow-hidden rounded-xl border border-neutral-800">
            <img
              src={message.imageOutput}
              alt={message.imageOutputPrompt ?? "Generated image"}
              className="max-h-80 object-cover"
            />
            <button
              onClick={() =>
                downloadImage(
                  message.imageOutput!,
                  message.imageOutputPrompt ?? "image"
                )
              }
              className="absolute bottom-2 right-2 flex items-center gap-1 rounded-lg bg-black/70 px-2.5 py-1.5 text-xs text-white opacity-0 backdrop-blur transition-opacity group-hover:opacity-100 focus:opacity-100"
              aria-label="Download generated image"
            >
              <Download size={13} />
              Download
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
