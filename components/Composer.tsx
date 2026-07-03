"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { ImagePlus, Send, Square, X } from "lucide-react";

interface ComposerProps {
  onSend: (text: string, image?: { url: string; name: string }) => void;
  disabled: boolean;
  onStop?: () => void;
}

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5MB

export default function Composer({ onSend, disabled, onStop }: ComposerProps) {
  const [text, setText] = useState("");
  const [image, setImage] = useState<{ url: string; name: string } | null>(
    null
  );
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  function handleFile(file: File | undefined) {
    setError(null);
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Please attach an image file (PNG, JPEG, WebP).");
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setError("Image is too large (max 5MB).");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setImage({ url: reader.result as string, name: file.name });
    };
    reader.readAsDataURL(file);
  }

  function handleSubmit() {
    const trimmed = text.trim();
    if (!trimmed && !image) return;
    if (disabled) return;
    onSend(trimmed, image ?? undefined);
    setText("");
    setImage(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  }

  return (
    <div className="border-t border-neutral-800 bg-neutral-950/80 p-3 backdrop-blur">
      {image && (
        <div className="mb-2 flex items-center gap-2">
          <div className="relative">
            <img
              src={image.url}
              alt={image.name}
              className="h-14 w-14 rounded-lg border border-neutral-700 object-cover"
            />
            <button
              onClick={() => setImage(null)}
              className="absolute -right-1.5 -top-1.5 rounded-full bg-neutral-800 p-0.5 text-neutral-300 hover:bg-neutral-700"
              aria-label="Remove attached image"
            >
              <X size={12} />
            </button>
          </div>
          <span className="max-w-[16rem] truncate text-xs text-neutral-400">
            {image.name}
          </span>
        </div>
      )}

      {error && <p className="mb-2 text-xs text-red-400">{error}</p>}

      <div className="flex items-end gap-2">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="hidden"
          onChange={(e) => handleFile(e.target.files?.[0])}
        />
        <button
          onClick={() => fileInputRef.current?.click()}
          disabled={disabled}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-neutral-800 text-neutral-400 transition-colors hover:border-neutral-700 hover:text-neutral-200 disabled:opacity-40"
          aria-label="Attach an image"
          type="button"
        >
          <ImagePlus size={18} />
        </button>

        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={
            image
              ? "Ask something about this image…"
              : 'Message CallMissed… try "draw a neon city at night"'
          }
          rows={1}
          className="max-h-40 flex-1 resize-none rounded-xl border border-neutral-800 bg-neutral-900 px-3.5 py-2.5 text-sm text-neutral-100 placeholder:text-neutral-500 focus:border-indigo-600 focus:outline-none"
        />

        {disabled && onStop ? (
          <button
            onClick={onStop}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-neutral-800 text-neutral-200 hover:bg-neutral-700"
            aria-label="Stop generating"
            type="button"
          >
            <Square size={15} />
          </button>
        ) : (
          <button
            onClick={handleSubmit}
            disabled={disabled || (!text.trim() && !image)}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white transition-colors hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-40"
            aria-label="Send message"
            type="button"
          >
            <Send size={16} />
          </button>
        )}
      </div>
    </div>
  );
}
