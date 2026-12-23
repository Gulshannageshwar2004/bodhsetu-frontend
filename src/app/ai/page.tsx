"use client";

import {
  useState,
  useRef,
  useEffect,
  isValidElement,
  ChangeEvent,
  ClipboardEvent,
  DragEvent,
  KeyboardEvent,
  ReactNode,
} from "react";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

type Attachment = {
  name: string;
  mimeType: string;
  data: string;
  previewUrl?: string;
  sizeLabel: string;
  isText?: boolean;
};

type Message = {
  id: string;
  role: "user" | "assistant";
  content: string;
  attachment?: Attachment | null;
};

const MAX_CHARS = 2000;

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

function createId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function sanitizeFileName(name: string) {
  return name.replace(/[^\w.\-() ]+/g, "_").slice(0, 100) || "attached-file";
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function extractText(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(extractText).join("");
  if (isValidElement<{ children?: ReactNode }>(node)) {
    return extractText(node.props.children);
  }
  return "";
}

async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const el = document.createElement("textarea");
    el.value = text;
    el.style.position = "fixed";
    el.style.opacity = "0";
    document.body.appendChild(el);
    el.select();
    document.execCommand("copy");
    document.body.removeChild(el);
    return true;
  } catch {
    return false;
  }
}

function CodeBlock({ children }: { children?: ReactNode }) {
  const [copied, setCopied] = useState(false);

  async function onCopyCode() {
    const raw = extractText(children).replace(/\n$/, "");
    const ok = await copyToClipboard(raw);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    }
  }

  return (
    <div className="my-3 overflow-hidden rounded-xl border border-slate-800 bg-slate-950">
      <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900 px-3 py-1.5 text-[11px] text-slate-300">
        <span className="font-mono uppercase tracking-wide text-slate-400">
          Code
        </span>
        <button
          type="button"
          onClick={onCopyCode}
          className="rounded-md px-2 py-0.5 text-[11px] font-medium text-slate-200 transition hover:bg-slate-800"
        >
          {copied ? "Copied!" : "Copy"}
        </button>
      </div>
      <pre className="overflow-x-auto p-3.5 text-xs leading-relaxed text-slate-100 [&_code]:bg-transparent [&_code]:p-0 [&_code]:text-slate-100">
        {children}
      </pre>
    </div>
  );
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
  const [canRetry, setCanRetry] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const [attachment, setAttachment] = useState<Attachment | null>(null);
  const [isFileLoading, setIsFileLoading] = useState(false);
  const [loadingFileName, setLoadingFileName] = useState("");
  const [tempPreviewUrl, setTempPreviewUrl] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  // Auto-resize textarea height
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
  }, [input]);

  // Cleanup temp preview URL safely
  useEffect(() => {
    return () => {
      if (tempPreviewUrl) URL.revokeObjectURL(tempPreviewUrl);
    };
  }, [tempPreviewUrl]);

  // Abort active request only when leaving the page
  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const canSubmit =
    !loading &&
    !isFileLoading &&
    (input.trim().length > 0 || attachment !== null);

  async function processFile(file: File) {
    if (loading || isFileLoading) return;

    const safeName = sanitizeFileName(file.name);
    setError("");
    setCanRetry(false);
    setAttachment(null);
    setIsFileLoading(true);
    setLoadingFileName(safeName);

    const lowerName = safeName.toLowerCase();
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
          name: safeName,
          mimeType: compressed.mimeType,
          data: compressed.data,
          previewUrl: compressed.previewUrl,
          sizeLabel: compressed.sizeLabel,
        });
      } else if (isPdf) {
        if (file.size > 3 * 1024 * 1024) {
          throw new Error("PDF size must be under 3 MB.");
        }
        const header = await file.slice(0, 5).text();
        if (header !== "%PDF-") {
          throw new Error("Invalid PDF file. Please upload a valid PDF.");
        }
        const dataUrl = await readAsDataUrl(file);
        const base64 = dataUrl.split(",")[1] || "";
        setAttachment({
          name: safeName,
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
          name: safeName,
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

  function handleFileSelect(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (file) processFile(file);
  }

  function handlePaste(e: ClipboardEvent<HTMLTextAreaElement>) {
    const items = e.clipboardData?.files;
    if (items && items.length > 0) {
      e.preventDefault();
      processFile(items[0]);
    }
  }

  function handleDragOver(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    if (!loading && !isFileLoading) setIsDragging(true);
  }

  function handleDragLeave(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
      setIsDragging(false);
    }
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) processFile(file);
  }

  function removeAttachment() {
    setAttachment(null);
    setError("");
  }

  function stopGeneration() {
    abortRef.current?.abort();
    abortRef.current = null;
    setLoading(false);
  }

  async function callApi(conversation: Message[]) {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setError("");
    setCanRetry(false);
    setLoading(true);

    try {
      const apiMessages = conversation.map((m) => ({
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
        signal: controller.signal,
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(
          data.error || `Server error (${res.status}). Please try again.`
        );
        setCanRetry(true);
      } else if (typeof data.reply === "string" && data.reply.trim()) {
        setMessages((prev) => [
          ...prev,
          { id: createId(), role: "assistant", content: data.reply },
        ]);
      } else {
        setError("Received an empty response. Please try again.");
        setCanRetry(true);
      }
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        return;
      }
      setError("Network error. Please check your internet connection.");
      setCanRetry(true);
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
      }
      setLoading(false);
    }
  }

  async function sendQuestion(customText?: string) {
    if (isFileLoading || loading) return;

    const text = (customText ?? input).trim().slice(0, MAX_CHARS);
    const currentAttachment = customText ? null : attachment;

    if (!text && !currentAttachment) return;

    const userMessage: Message = {
      id: createId(),
      role: "user",
      content: text,
      attachment: currentAttachment,
    };

    const updated = [...messages, userMessage];
    setMessages(updated);
    setInput("");
    setAttachment(null);
    await callApi(updated);
  }

  async function handleRetry() {
    if (loading || messages.length === 0) return;
    await callApi(messages);
  }

  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (canSubmit) sendQuestion();
    }
  }

  async function handleCopyAnswer(text: string, id: string) {
    const ok = await copyToClipboard(text);
    if (ok) {
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    }
  }

  function handleNewChat() {
    abortRef.current?.abort();
    abortRef.current = null;
    setMessages([]);
    setAttachment(null);
    setError("");
    setCanRetry(false);
    setLoading(false);
  }

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className="relative flex min-h-[calc(100dvh-64px)] flex-col bg-slate-50 pb-20 sm:pb-4"
    >
      {/* Drag & Drop Overlay */}
      {isDragging && (
        <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm">
          <div className="rounded-2xl border-2 border-dashed border-white bg-slate-900/90 px-6 py-5 text-center text-white shadow-xl">
            <p className="text-sm font-semibold">
              Drop image, PDF, or code file here
            </p>
            <p className="mt-1 text-xs text-slate-300">
              JPG, PNG, WebP, PDF (max 3 MB), or code files
            </p>
          </div>
        </div>
      )}

      {/* Top Clean Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
          >
            ← Back
          </Link>
          <div>
            <div className="flex items-center gap-1.5">
              <h1 className="text-base font-bold text-slate-900">BodhSetu AI</h1>
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
            </div>
            <p className="text-[11px] text-slate-500">
              Text, Photo & PDF step-by-step doubt solver
            </p>
          </div>
        </div>

        {messages.length > 0 && (
          <button
            type="button"
            onClick={handleNewChat}
            className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
          >
            New Chat
          </button>
        )}
      </header>

      {/* Messages Area */}
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-4 overflow-x-hidden px-3 py-5 sm:px-4 sm:py-6">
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
              Type a doubt, paste a screenshot, or upload a photo/PDF of your
              notes for clear step-by-step solutions.
            </p>

            <div className="mt-6 grid w-full grid-cols-1 gap-2.5 sm:grid-cols-2">
              {STARTER_PROMPTS.map((q, i) => (
                <button
                  key={q}
                  type="button"
                  onClick={() =>
                    i === 3 ? fileInputRef.current?.click() : sendQuestion(q)
                  }
                  className="rounded-xl border border-slate-200 bg-white p-3.5 text-left text-sm text-slate-700 shadow-sm transition hover:border-slate-400 hover:bg-slate-50 active:scale-[0.99]"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex min-w-0 flex-col ${
                msg.role === "user" ? "items-end" : "items-start"
              }`}
            >
              <div
                className={`min-w-0 max-w-[94%] break-words rounded-2xl px-4 py-3 text-sm leading-relaxed sm:max-w-[86%] ${
                  msg.role === "user"
                    ? "bg-[#0f172a] text-white shadow-sm"
                    : "w-full border border-slate-200 bg-white text-slate-800 shadow-sm sm:w-auto"
                }`}
              >
                {msg.attachment && (
                  <div className="mb-2.5">
                    {msg.attachment.previewUrl ? (
                      <img
                        src={msg.attachment.previewUrl}
                        alt={msg.attachment.name}
                        className="max-h-60 w-auto rounded-xl border border-white/20 object-contain"
                      />
                    ) : (
                      <div className="flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2 text-xs">
                        <span className="rounded bg-white/20 px-1.5 py-0.5 font-semibold uppercase">
                          {msg.attachment.mimeType === "application/pdf"
                            ? "PDF"
                            : "FILE"}
                        </span>
                        <span className="max-w-[180px] truncate font-medium">
                          {msg.attachment.name}
                        </span>
                        <span className="opacity-70">
                          ({msg.attachment.sizeLabel})
                        </span>
                      </div>
                    )}
                  </div>
                )}

                {msg.content &&
                  (msg.role === "user" ? (
                    <div className="whitespace-pre-wrap">{msg.content}</div>
                  ) : (
                    <div className="min-w-0 text-sm text-slate-800">
                      <ReactMarkdown
                        remarkPlugins={[remarkGfm]}
                        components={{
                          h1: ({ children }) => (
                            <h1 className="mt-4 mb-2 text-lg font-bold text-slate-900 first:mt-0">
                              {children}
                            </h1>
                          ),
                          h2: ({ children }) => (
                            <h2 className="mt-4 mb-2 border-b border-slate-100 pb-1 text-base font-bold text-slate-900 first:mt-0">
                              {children}
                            </h2>
                          ),
                          h3: ({ children }) => (
                            <h3 className="mt-3.5 mb-1.5 text-[15px] font-semibold text-slate-900 first:mt-0">
                              {children}
                            </h3>
                          ),
                          h4: ({ children }) => (
                            <h4 className="mt-3 mb-1 text-sm font-semibold text-slate-900 first:mt-0">
                              {children}
                            </h4>
                          ),
                          p: ({ children }) => (
                            <p className="mb-2.5 leading-relaxed last:mb-0">
                              {children}
                            </p>
                          ),
                          ul: ({ children }) => (
                            <ul className="mb-3 list-disc space-y-1.5 pl-5 last:mb-0">
                              {children}
                            </ul>
                          ),
                          ol: ({ children }) => (
                            <ol className="mb-3 list-decimal space-y-1.5 pl-5 last:mb-0">
                              {children}
                            </ol>
                          ),
                          li: ({ children }) => (
                            <li className="leading-relaxed">{children}</li>
                          ),
                          strong: ({ children }) => (
                            <strong className="font-semibold text-slate-950">
                              {children}
                            </strong>
                          ),
                          hr: () => <hr className="my-3.5 border-slate-200" />,
                          blockquote: ({ children }) => (
                            <blockquote className="my-3 rounded-r-lg border-l-4 border-slate-300 bg-slate-50 py-2 pl-3.5 pr-3 text-slate-700">
                              {children}
                            </blockquote>
                          ),
                          a: ({ href, children }) => {
                            const safeHref =
                              typeof href === "string" &&
                              /^(https?:\/\/|mailto:)/i.test(href.trim())
                                ? href.trim()
                                : null;
                            if (!safeHref) {
                              return (
                                <span className="underline decoration-slate-400">
                                  {children}
                                </span>
                              );
                            }
                            return (
                              <a
                                href={safeHref}
                                target="_blank"
                                rel="noopener noreferrer nofollow"
                                className="font-medium text-blue-600 underline decoration-blue-300 underline-offset-2 hover:text-blue-800"
                              >
                                {children}
                              </a>
                            );
                          },
                          img: ({ alt }) => (
                            <span className="text-xs italic text-slate-500">
                              [Image: {alt || "unavailable"}]
                            </span>
                          ),
                          table: ({ children }) => (
                            <div className="my-3 w-full overflow-x-auto rounded-xl border border-slate-200">
                              <table className="min-w-full border-collapse text-left text-xs sm:text-sm">
                                {children}
                              </table>
                            </div>
                          ),
                          thead: ({ children }) => (
                            <thead className="bg-slate-100 text-slate-900">
                              {children}
                            </thead>
                          ),
                          tbody: ({ children }) => (
                            <tbody className="divide-y divide-slate-100 bg-white">
                              {children}
                            </tbody>
                          ),
                          th: ({ children }) => (
                            <th className="whitespace-nowrap border-b border-slate-200 px-3 py-2 font-semibold">
                              {children}
                            </th>
                          ),
                          td: ({ children }) => (
                            <td className="px-3 py-2 text-slate-700">
                              {children}
                            </td>
                          ),
                          pre: ({ children }) => (
                            <CodeBlock>{children}</CodeBlock>
                          ),
                          code: ({ children }) => (
                            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[12px] text-slate-900">
                              {children}
                            </code>
                          ),
                        }}
                      >
                        {msg.content}
                      </ReactMarkdown>
                    </div>
                  ))}
              </div>

              {msg.role === "assistant" && (
                <button
                  type="button"
                  onClick={() => handleCopyAnswer(msg.content, msg.id)}
                  className="mt-1.5 px-1 text-[11px] font-medium text-slate-500 transition hover:text-slate-900"
                >
                  {copiedId === msg.id ? "✓ Copied" : "Copy answer"}
                </button>
              )}
            </div>
          ))
        )}

        {loading && (
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-2.5 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600 shadow-sm">
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-slate-800" />
              <span>BodhSetu AI is thinking...</span>
            </div>
            <button
              type="button"
              onClick={stopGeneration}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
            >
              Stop
            </button>
          </div>
        )}

        {error && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700">
            <span>{error}</span>
            {canRetry && (
              <button
                type="button"
                onClick={handleRetry}
                className="shrink-0 rounded-lg bg-red-600 px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-red-700"
              >
                Retry
              </button>
            )}
          </div>
        )}

        <div ref={bottomRef} />
      </main>

      {/* Integrated Input + File Preview Dock */}
      <div className="sticky bottom-16 z-20 border-t border-slate-200 bg-white/95 px-3 py-2.5 backdrop-blur sm:bottom-0">
        <div className="mx-auto max-w-3xl">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,.pdf,.txt,.md,.py,.java,.c,.cpp,.js,.ts,.html,.css,.json,.sql"
            onChange={handleFileSelect}
            className="hidden"
          />

          <div className="rounded-2xl border border-slate-300 bg-slate-50 p-2 transition focus-within:border-slate-900 focus-within:bg-white">
            {/* File Loading OR Ready Preview */}
            {(isFileLoading || attachment) && (
              <div className="mb-2 flex items-center justify-between rounded-xl border border-slate-200 bg-white p-2 shadow-sm">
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
                    className="ml-2 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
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
              className="flex items-end gap-2"
            >
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={loading || isFileLoading}
                title="Upload image, PDF, or code file"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-600 transition hover:bg-slate-200/70 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-40"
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

              <textarea
                ref={textareaRef}
                rows={1}
                value={input}
                onChange={(e) => setInput(e.target.value.slice(0, MAX_CHARS))}
                onKeyDown={handleKeyDown}
                onPaste={handlePaste}
                placeholder={
                  isFileLoading
                    ? "Loading file, please wait..."
                    : attachment
                    ? "Ask a question about this file (optional)..."
                    : "Ask a doubt, paste screenshot, or upload photo/PDF..."
                }
                maxLength={MAX_CHARS}
                className="max-h-36 flex-1 resize-none bg-transparent px-1 py-2 text-sm text-slate-900 outline-none placeholder:text-slate-400"
              />

              <button
                type="submit"
                disabled={!canSubmit}
                className="flex h-10 shrink-0 items-center justify-center rounded-xl bg-[#0f172a] px-4 text-sm font-semibold text-white transition-all duration-150 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-[#0f172a]"
              >
                {isFileLoading ? "Loading..." : "Send"}
              </button>
            </form>

            {input.length > 1600 && (
              <div className="mt-1 px-2 text-right text-[10px] text-slate-400">
                {input.length} / {MAX_CHARS}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}