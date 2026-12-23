import { NextRequest, NextResponse } from "next/server";

export const maxDuration = 60;

// Fast model pehle taaki 3-5 sec mein jawab aaye aur Vercel timeout na ho
const MODELS = ["gemini-3.5-flash-lite", "gemini-3.8-flash"] as const;

const SYSTEM_PROMPT = `
You are BodhSetu AI, an expert, calm, human-like academic mentor for college and engineering students.

Rules you MUST strictly follow:
1. Language Mirroring: Default to clear, simple English. If the student explicitly writes in Hindi or Hinglish, reply naturally in that same language. If the student uploads only an image or file without text, reply in clear English (or match the language inside the image).
2. Direct & Human Tone: Never start with robotic filler like "Certainly!", "Great question!", or "As an AI...". Explain clearly like a knowledgeable senior or professor.
3. Step-by-Step Exact Answers:
   - Start with a crisp 1-2 line direct answer or core definition.
   - Break complex topics, numericals, diagrams, and coding doubts into clear numbered steps (Step 1, Step 2, Step 3...).
   - Keep formatting clean with Markdown headings, bullet points, code blocks, and compact tables where helpful.
   - When an image or PDF is uploaded (handwritten notes, question paper, flowchart, code screenshot), carefully read every word and equation first, then solve accurately step by step and verify the final result.
   - End academic explanations with a short 1-2 line "Exam Tip".
4. Safety & Accuracy: If an uploaded image is too blurry to read clearly, ask for a clearer photo instead of guessing.
`;

type AttachmentInput = {
  name: string;
  mimeType: string;
  data: string;
  isText?: boolean;
};

type ChatMsg = {
  role: "user" | "assistant";
  content: string;
  attachment?: AttachmentInput | null;
};

const ALLOWED_INLINE_MIMES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
]);

export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      return NextResponse.json(
        { error: "AI service is not configured yet. Please try again later." },
        { status: 500 }
      );
    }

    const body = await req.json();
    const rawMessages: ChatMsg[] = Array.isArray(body?.messages)
      ? body.messages
      : [];

    const recentMessages = rawMessages.slice(-10);

    let latestAttachmentIdx = -1;
    for (let i = recentMessages.length - 1; i >= 0; i--) {
      if (recentMessages[i]?.attachment?.data) {
        latestAttachmentIdx = i;
        break;
      }
    }

    const contents = recentMessages
      .map((m, idx) => {
        if (m.role !== "user" && m.role !== "assistant") return null;

        const parts: Array<
          | { text: string }
          | { inlineData: { mimeType: string; data: string } }
        > = [];

        const textContent =
          typeof m.content === "string" ? m.content.trim().slice(0, 2000) : "";

        const att = m.attachment;
        if (att && att.data && idx === latestAttachmentIdx) {
          if (att.isText) {
            parts.push({
              text: `[Attached File: ${att.name}]\n\`\`\`\n${att.data.slice(
                0,
                12000
              )}\n\`\`\``,
            });
          } else if (ALLOWED_INLINE_MIMES.has(att.mimeType)) {
            if (att.data.length > 5_500_000) {
              return null;
            }
            parts.push({
              inlineData: {
                mimeType: att.mimeType,
                data: att.data,
              },
            });
          }
        } else if (att?.name) {
          parts.push({ text: `[Previously attached file: ${att.name}]` });
        }

        if (textContent) {
          parts.push({ text: textContent });
        } else if (parts.length > 0 && m.role === "user") {
          parts.push({
            text: "Carefully read this uploaded image or file and explain or solve the question step by step.",
          });
        }

        if (parts.length === 0) return null;

        return {
          role: m.role === "assistant" ? "model" : "user",
          parts,
        };
      })
      .filter(Boolean);

    if (contents.length === 0) {
      return NextResponse.json(
        { error: "Please enter a question or attach a valid file." },
        { status: 400 }
      );
    }

    let lastStatus = 502;
    let lastErrorMessage = "BodhSetu AI is busy right now. Please try again.";

    for (const model of MODELS) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 25000);

      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-goog-api-key": apiKey,
            },
            body: JSON.stringify({
              systemInstruction: {
                parts: [{ text: SYSTEM_PROMPT }],
              },
              contents,
              generationConfig: {
                temperature: 0.35,
                maxOutputTokens: 3072,
              },
            }),
            signal: controller.signal,
          }
        );

        if (!res.ok) {
          lastStatus = res.status;
          const errText = await res.text();
          console.error(`Gemini API error (${model}):`, res.status, errText);

          try {
            const parsed = JSON.parse(errText);
            if (parsed?.error?.message) {
              lastErrorMessage = `API Error (${res.status}): ${parsed.error.message}`;
            }
          } catch {
            lastErrorMessage = `API Error (${res.status}). Please try again.`;
          }

          if (res.status === 401 || res.status === 403) {
            break;
          }
          continue;
        }

        const data = await res.json();
        const rawParts: Array<{ text?: string; thought?: boolean }> =
          data?.candidates?.[0]?.content?.parts ?? [];

        const reply = rawParts
          .filter((p) => typeof p.text === "string" && !p.thought)
          .map((p) => p.text)
          .join("")
          .trim();

        if (reply) {
          return NextResponse.json({ reply, model });
        }

        console.error(`Empty response from ${model}:`, JSON.stringify(data));
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          lastStatus = 504;
          lastErrorMessage = "Response took too long. Please try again.";
          continue;
        }
        throw err;
      } finally {
        clearTimeout(timer);
      }
    }

    return NextResponse.json(
      { error: lastErrorMessage },
      { status: lastStatus === 401 || lastStatus === 403 ? 500 : lastStatus }
    );
  } catch (err) {
    console.error("BodhSetu AI route error:", err);
    return NextResponse.json(
      { error: "Something went wrong on the server. Please try again." },
      { status: 500 }
    );
  }
}