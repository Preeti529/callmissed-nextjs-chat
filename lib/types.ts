export type ChatRole = "user" | "assistant";

/** Message shape used by the UI and sent to /api/chat. */
export interface UIMessage {
  id: string;
  role: ChatRole;
  text: string;
  /** data: URL of an image the user attached (vision input). */
  imageInput?: string;
  imageInputName?: string;
  /** data: URL of an image the assistant generated (flux output). */
  imageOutput?: string;
  imageOutputPrompt?: string;
}

/** Events streamed from /api/chat as `data: <json>\n\n` (SSE). */
export type ChatStreamEvent =
  | { type: "token"; text: string }
  | { type: "status"; text: string }
  | { type: "image"; url: string; prompt: string }
  | { type: "error"; message: string }
  | { type: "done" };
