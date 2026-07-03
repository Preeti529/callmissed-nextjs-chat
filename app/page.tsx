"use client";

import { useEffect, useRef, useState } from "react";
import { AlertCircle, Info, Sparkles } from "lucide-react";
import ChatMessage from "@/components/ChatMessage";
import Composer from "@/components/Composer";
import InfoPanel from "@/components/InfoPanel";
import EmptyState from "@/components/EmptyState";
import type { ChatStreamEvent, UIMessage } from "@/lib/types";

function uid() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export default function Home() {
  const [messages, setMessages] = useState<UIMessage[]>([]);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [showInfo, setShowInfo] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, status]);

  async function handleSend(text: string, image?: { url: string; name: string }) {
    setError(null);

    const userMessage: UIMessage = {
      id: uid(),
      role: "user",
      text,
      imageInput: image?.url,
      imageInputName: image?.name,
    };

    const assistantId = uid();
    const assistantPlaceholder: UIMessage = {
      id: assistantId,
      role: "assistant",
      text: "",
    };

    const nextMessages = [...messages, userMessage];
    setMessages([...nextMessages, assistantPlaceholder]);
    setIsStreaming(true);
    setStatus(null);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: nextMessages }),
        signal: controller.signal,
      });

      if (!res.ok || !res.body) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? `Request failed (${res.status}).`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const parts = buffer.split("\n\n");
        buffer = parts.pop() ?? "";

        for (const part of parts) {
          const line = part.trim();
          if (!line.startsWith("data:")) continue;
          const jsonStr = line.slice(5).trim();
          if (!jsonStr) continue;

          let event: ChatStreamEvent;
          try {
            event = JSON.parse(jsonStr);
          } catch {
            continue;
          }

          applyEvent(assistantId, event);
        }
      }
    } catch (err) {
      if ((err as Error).name === "AbortError") {
        setStatus(null);
      } else {
        const message = (err as Error).message || "Something went wrong.";
        setError(message);
        setMessages((prev) =>
          prev.filter((m) => !(m.id === assistantId && !m.text && !m.imageOutput))
        );
      }
    } finally {
      setIsStreaming(false);
      setStatus(null);
      abortRef.current = null;
    }
  }

  function applyEvent(assistantId: string, event: ChatStreamEvent) {
    if (event.type === "token") {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantId ? { ...m, text: m.text + event.text } : m
        )
      );
    } else if (event.type === "status") {
      setStatus(event.text);
    } else if (event.type === "image") {
      setStatus(null);
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantId
            ? { ...m, imageOutput: event.url, imageOutputPrompt: event.prompt }
            : m
        )
      );
    } else if (event.type === "error") {
      setStatus(null);
      setError(event.message);
    } else if (event.type === "done") {
      setStatus(null);
    }
  }

  function handleStop() {
    abortRef.current?.abort();
  }

  return (
    <div className="flex h-dvh flex-col bg-neutral-950 text-neutral-100">
      <header className="relative flex items-center justify-between border-b border-neutral-800 px-4 py-3">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600">
            <Sparkles size={15} className="text-white" />
          </div>
          <span className="font-medium">CallMissed Chat</span>
        </div>
        <button
          onClick={() => setShowInfo((v) => !v)}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-neutral-400 hover:bg-neutral-900 hover:text-neutral-200"
          aria-label="About this app"
        >
          <Info size={17} />
        </button>
        {showInfo && <InfoPanel onClose={() => setShowInfo(false)} />}
      </header>

      <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-4">
        {messages.length === 0 ? (
          <EmptyState onPick={(text) => handleSend(text)} />
        ) : (
          <div className="mx-auto flex max-w-2xl flex-col gap-5">
            {messages.map((m) => (
              <ChatMessage key={m.id} message={m} />
            ))}
            {status && (
              <div className="ml-11 flex items-center gap-2 text-xs text-neutral-500">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-indigo-400" />
                {status}
              </div>
            )}
          </div>
        )}
      </div>

      {error && (
        <div className="mx-auto mb-2 flex w-full max-w-2xl items-center gap-2 rounded-xl border border-red-900/50 bg-red-950/40 px-3.5 py-2 text-xs text-red-300">
          <AlertCircle size={14} className="shrink-0" />
          {error}
        </div>
      )}

      <div className="mx-auto w-full max-w-2xl">
        <Composer onSend={handleSend} disabled={isStreaming} onStop={handleStop} />
      </div>
    </div>
  );
}
