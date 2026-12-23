"use client";

import { useState, useRef, useEffect, ChangeEvent } from "react";
import Link from "next/link";

type Attachment = {
  name: string;
  mimeType: string;
  data: string;
  previewUrl?: string;
  sizeLabel: string;
  isText?: boolean;
};

type Message = {
  role: "user" | "assistant";
  content: string;
  attachment?: Attachment | null;
};

const STARTER_PROMPTS = [
  "Explain the 6 phases of Compiler Design step by step",
  "Explain DBMS Normalization (1NF, 2NF, 3NF) with examples",
  "What is Deadlock in OS and how can we prevent it?",
  "Upload a photo or PDF to solve any question step by step",
];

const TEXT_EXTENSIONS = [
  ".txt",
  ".md",
  ".py",
  ".java",
  ".c",
  ".cpp",
  ".js",
  ".ts",
  ".tsx",
  ".jsx",
  ".html",
  ".css",
  ".json",
  ".sql",
];

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function compressImage(
  file: File
): Promise<{
  data: string;
  previewUrl: string;
  mimeType: string;
  sizeLabel: string;
}> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read the image file."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Please select a valid image file."));
      img.onload = () => {
        const MAX_DIM = 1400;
        let { width, height } = img;
        if (width > MAX_DIM || height > MAX_DIM) {
          if (width > height) {
            height = Math.round((height * MAX_DIM) / width);
            width = MAX_DIM;
          } else {
            width = Math.round((width * MAX_DIM) / height);
            height = MAX_DIM;
          }
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Could not process the image."));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);

        const dataUrl = canvas.toDataURL("image/jpeg", 0.82);
        const base64 = dataUrl.split(",")[1] || "";
        const approxBytes = Math.round((base64.length * 3) / 4);

        resolve({
          data: base64,
          previewUrl: dataUrl,
          mimeType: "image/jpeg",
          sizeLabel: formatBytes(approxBytes),
        });
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read the file."));
    reader.onload = () => resolve(String(reader.result));
    reader.readAsDataURL(file);
  });
}

function readAsText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read the text file."));
    reader.onload = () => resolve(String(reader.result));
    reader.readAsText(file);
  });
}

export default function BodhSetuAIPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  const [attachment, setAttachment] = useState<Attachment | null>(null);
  const [isFileLoading, setIsFileLoading] = useState(false);
  const [loadingFileName, setLoadingFileName] = useState("");
  const [tempPreviewUrl, setTempPreviewUrl] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  useEffect(() => {
    return () => {
      if (tempPreviewUrl) URL.revokeObjectURL(tempPreviewUrl);
    };
  }, [tempPreviewUrl]);

  const canSubmit =
    !loading &&
    !isFileLoading &&
    (input.trim().length > 0 || attachment !== null);

  async function handleFileSelect(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setError("");
    setAttachment(null);
    setIsFileLoading(true);
    setLoadingFileName(file.name);

    const lowerName = file.name.toLowerCase();
    const isImage = file.type.startsWith("image/");
    const isPdf = file.type === "application/pdf" || lowerName.endsWith(".pdf");
    const isTextFile =
      file.type.startsWith("text/") ||
      TEXT_EXTENSIONS.some((ext) => lowerName.endsWith(ext));

    let createdTempUrl: string | null = null;
    if (isImage) {
      createdTempUrl = URL.createObjectURL(file);
      setTempPreviewUrl(createdTempUrl);
    } else {
      setTempPreviewUrl(null);
    }

    try {
      if (isImage) {
        if (file.size > 12 * 1024 * 1024) {
          throw new Error("Image size must be under 12 MB.");
        }
        const compressed = await compressImage(file);
        setAttachment({
          name: file.name,
          mimeType: compressed.mimeType,
          data: compressed.data,
          previewUrl: compressed.previewUrl,
          sizeLabel: compressed.sizeLabel,
        });
      } else if (isPdf) {
        if (file.size > 3 * 1024 * 1024) {
          throw new Error("PDF size must be under 3 MB.");
        }
        const dataUrl = await readAsDataUrl(file);
        const base64 = dataUrl.split(",")[1] || "";
        setAttachment({
          name: file.name,
          mimeType: "application/pdf",
          data: base64,
          sizeLabel: formatBytes(file.size),
        });
      } else if (isTextFile) {
        if (file.size > 500 * 1024) {
          throw new Error("Text or code file must be under 500 KB.");
        }
        const textData = await readAsText(file);
        setAttachment({
          name: file.name,
          mimeType: "text/plain",
          data: textData,
          sizeLabel: formatBytes(file.size),
          isText: true,
        });
      } else {
        throw new Error(
          "Only images (JPG, PNG, WebP), PDFs, and code/text files are supported."
        );
      }
    } catch (err) {
      setAttachment(null);
      setError(
        err instanceof Error ? err.message : "Failed to load the file."
      );
    } finally {
      setIsFileLoading(false);
      setLoadingFileName("");
      if (createdTempUrl) {
        URL.revokeObjectURL(createdTempUrl);
        setTempPreviewUrl(null);
      }
    }
  }

  function removeAttachment() {
    setAttachment(null);
    setError("");
  }

  async function sendQuestion(customText?: string) {
    if (isFileLoading || loading) return;

    const text = (customText ?? input).trim();
    const currentAttachment = customText ? null : attachment;

    if (!text && !currentAttachment) return;

    const userMessage: Message = {
      role: "user",
      content: text,
      attachment: currentAttachment,
    };

    const updated: Message[] = [...messages, userMessage];
    setMessages(updated);
    setInput("");
    setAttachment(null);
    setError("");
    setLoading(true);

    try {
      const apiMessages = updated.map((m) => ({
        role: m.role,
        content: m.content,
        attachment: m.attachment
          ? {
              name: m.attachment.name,
              mimeType: m.attachment.mimeType,
              data: m.attachment.data,
              isText: m.attachment.isText,
            }
          : null,
      }));

      const res = await fetch("/api/bodhsetu-ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: apiMessages }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not get a response. Please try again.");
      } else {
        setMessages((prev) => [
          ...prev,
          { role: "assistant", content: data.reply },
        ]);
      }
    } catch {
      setError("Network error. Please check your internet connection.");
    } finally {
      setLoading(false);
    }
  }

  function handleCopy(text: string, idx: number) {
    navigator.clipboard.writeText(text);
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 1500);
  }

  return (
    <div className="flex min-h-[calc(100dvh-64px)] flex-col bg-slate-50 pb-20 sm:pb-4">
      {/* Top Clean Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
          >
            ← Back
          </Link>
          <div>
            <h1 className="text-base font-bold text-slate-900">BodhSetu AI</h1>
            <p className="text-[11px] text-slate-500">
              Text, Photo & PDF step-by-step doubt solver
            </p>
          </div>
        </div>

        {messages.length > 0 && (
          <button
            onClick={() => {
              setMessages([]);
              setAttachment(null);
              setError("");
            }}
            className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
          >
            New Chat
          </button>
        )}
      </header>

      {/* Messages Area */}
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-4 px-4 py-6">
        {messages.length === 0 ? (
          <div className="my-auto flex flex-col items-center text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#0f172a] text-white shadow-md">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-7 w-7"
              >
                <path d="M12 4V2" />
                <circle cx="12" cy="2" r="0.8" fill="currentColor" />
                <rect x="4" y="6" width="16" height="12" rx="4" />
                <circle cx="9.5" cy="11.5" r="1.2" fill="currentColor" stroke="none" />
                <circle cx="14.5" cy="11.5" r="1.2" fill="currentColor" stroke="none" />
                <path d="M9.5 15c1.5 1 3.5 1 5 0" />
              </svg>
            </div>
            <h2 className="text-xl font-bold text-slate-900">
              Ask BodhSetu AI anything
            </h2>
            <p className="mt-1.5 max-w-md text-sm text-slate-600">
              Type your question or upload a photo of your notes, exam paper, or
              PDF for clear step-by-step solutions.
            </p>

            <div className="mt-6 grid w-full grid-cols-1 gap-2.5 sm:grid-cols-2">
              {STARTER_PROMPTS.map((q, i) => (
                <button
                  key={q}
                  onClick={() =>
                    i === 3 ? fileInputRef.current?.click() : sendQuestion(q)
                  }
                  className="rounded-xl border border-slate-200 bg-white p-3.5 text-left text-sm text-slate-700 shadow-sm transition hover:border-slate-400 hover:bg-slate-50"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg, idx) => (
            <div
              key={idx}
              className={`flex flex-col ${
                msg.role === "user" ? "items-end" : "items-start"
              }`}
            >
              <div
                className={`max-w-[90%] sm:max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  msg.role === "user"
                    ? "bg-[#0f172a] text-white"
                    : "border border-slate-200 bg-white text-slate-800 shadow-sm"
                }`}
              >
                {msg.attachment && (
                  <div className="mb-2.5">
                    {msg.attachment.previewUrl ? (
                      <img
                        src={msg.attachment.previewUrl}
                        alt={msg.attachment.name}
                        className="max-h-56 w-auto rounded-xl border border-white/20 object-contain"
                      />
                    ) : (
                      <div className="flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2 text-xs">
                        <span className="rounded bg-white/20 px-1.5 py-0.5 font-semibold uppercase">
                          {msg.attachment.mimeType === "application/pdf"
                            ? "PDF"
                            : "FILE"}
                        </span>
                        <span className="truncate max-w-[180px] font-medium">
                          {msg.attachment.name}
                        </span>
                        <span className="opacity-70">
                          ({msg.attachment.sizeLabel})
                        </span>
                      </div>
                    )}
                  </div>
                )}

                {msg.content && (
                  <div className="whitespace-pre-wrap">{msg.content}</div>
                )}
              </div>

              {msg.role === "assistant" && (
                <button
                  onClick={() => handleCopy(msg.content, idx)}
                  className="mt-1.5 px-1 text-[11px] font-medium text-slate-500 hover:text-slate-800"
                >
                  {copiedIdx === idx ? "Copied!" : "Copy answer"}
                </button>
              )}
            </div>
          ))
        )}

        {loading && (
          <div className="flex items-start">
            <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600 shadow-sm">
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-slate-800" />
              <span>BodhSetu AI is thinking...</span>
            </div>
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700">
            {error}
          </div>
        )}

        <div ref={bottomRef} />
      </main>

      {/* Integrated Input + File Preview Dock */}
      <div className="sticky bottom-16 sm:bottom-0 border-t border-slate-200 bg-white px-3 py-2.5">
        <div className="mx-auto max-w-3xl">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,.pdf,.txt,.md,.py,.java,.c,.cpp,.js,.ts,.html,.css,.json,.sql"
            onChange={handleFileSelect}
            className="hidden"
          />

          <div className="rounded-2xl border border-slate-300 bg-slate-50 p-2 transition focus-within:border-slate-900 focus-within:bg-white">
            {(isFileLoading || attachment) && (
              <div className="mb-2 flex items-center justify-between rounded-xl border border-slate-200 bg-white p-2 shadow-xs">
                <div className="flex items-center gap-2.5 overflow-hidden">
                  <div className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                    {isFileLoading ? (
                      <>
                        {tempPreviewUrl && (
                          <img
                            src={tempPreviewUrl}
                            alt="Loading preview"
                            className="h-full w-full object-cover opacity-40"
                          />
                        )}
                        <div className="absolute inset-0 flex items-center justify-center bg-slate-900/25">
                          <span className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                        </div>
                      </>
                    ) : attachment?.previewUrl ? (
                      <img
                        src={attachment.previewUrl}
                        alt={attachment.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span className="text-[11px] font-bold text-slate-700">
                        {attachment?.mimeType === "application/pdf"
                          ? "PDF"
                          : "FILE"}
                      </span>
                    )}
                  </div>

                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-slate-800">
                      {isFileLoading ? loadingFileName : attachment?.name}
                    </p>
                    {isFileLoading ? (
                      <p className="mt-0.5 flex items-center gap-1.5 text-[11px] font-medium text-amber-600">
                        <span className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-amber-500" />
                        Loading file...
                      </p>
                    ) : (
                      <p className="mt-0.5 flex items-center gap-1.5 text-[11px] font-medium text-emerald-600">
                        <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-500" />
                        Ready to send • {attachment?.sizeLabel}
                      </p>
                    )}
                  </div>
                </div>

                {!isFileLoading && attachment && (
                  <button
                    type="button"
                    onClick={removeAttachment}
                    aria-label="Remove file"
                    className="ml-2 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                  >
                    ✕
                  </button>
                )}
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (canSubmit) sendQuestion();
              }}
              className="flex items-center gap-2"
            >
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={loading || isFileLoading}
                title="Upload image or PDF"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-600 transition hover:bg-slate-200/70 hover:text-slate-900 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-5 w-5"
                >
                  <rect x="3" y="3" width="18" height="18" rx="3" />
                  <circle cx="8.5" cy="8.5" r="1.5" />
                  <path d="m21 15-5-5L5 21" />
                </svg>
              </button>

              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={
                  isFileLoading
                    ? "Loading file, please wait..."
                    : attachment
                    ? "Ask a question about this file (optional)..."
                    : "Ask a doubt or upload a photo / PDF..."
                }
                maxLength={2000}
                className="flex-1 bg-transparent px-1 py-2 text-sm text-slate-900 outline-none placeholder:text-slate-400"
              />

              <button
                type="submit"
                disabled={!canSubmit}
                className="flex h-10 shrink-0 items-center justify-center rounded-xl bg-[#0f172a] px-4 text-sm font-semibold text-white transition-all duration-150 hover:bg-slate-800 disabled:opacity-35 disabled:cursor-not-allowed disabled:hover:bg-[#0f172a]"
              >
                {isFileLoading ? "Loading..." : "Send"}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}