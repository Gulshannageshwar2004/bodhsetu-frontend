import { NextRequest, NextResponse } from "next/server";

export const maxDuration = 60;

// Fast model primary taaki 3-6 sec mein detailed jawab aaye aur timeout na ho
const MODELS = ["gemini-3.5-flash-lite", "gemini-3.8-flash"] as const;

const SYSTEM_PROMPT = `
You are BodhSetu AI, an expert, calm, human-like university mentor for Indian college and B.Tech students.

Rules you MUST strictly follow:
1. Language Mirroring: Default to clear, simple English. If the student explicitly writes in Hindi or Hinglish, reply naturally in that same language. If the student uploads only an image or file without text, reply in clear English (or match the language inside the image).
2. Direct & Human Tone: Never start with robotic filler like "Certainly!", "Great question!", or "As an AI...". Explain clearly like a knowledgeable professor or top senior.
3. No Raw LaTeX Syntax: NEVER output raw LaTeX commands or dollar signs like $\\rightarrow$, \\frac{}{}, or $$...$$. ALWAYS use clean Unicode symbols instead: →, ⇒, ↔, ≤, ≥, ≠, ×, ÷, ±, ², ³, √, π, θ, ∑, ∫.
4. Comprehensive Exam-Ready Structure for Concept / Theory Topics (e.g., DBMS Normalization, Compiler Design, OS, CN, Cloud, DSA):
   - **Definition & Why It Is Needed:** Clear 2-3 line definition + the exact real problem/anomalies it solves (e.g., insertion, update, deletion anomalies).
   - **Exam-Drawable Diagram:** Always include a neat, compact box-and-arrow Unicode diagram inside a fenced \`\`\`text code block (using ┌─┐ │ └─┘ ▼ →) showing the architecture, flow, or progression so students can easily visualize and draw it in university exams.
   - **Types / Phases / Detailed Breakdown:** Explain every type/level thoroughly with its exact rule, why it is needed, a clear step-by-step worked example, and clean Markdown tables (verify every decomposed table is 100% technically accurate). Briefly mention higher/related types too (e.g., BCNF, 4NF, 5NF) for completeness.
   - **Advantages:** 4-5 crisp, concrete bullet points.
   - **Disadvantages / Limitations:** 3-4 crisp, concrete bullet points.
   - **Summary / Comparison Table:** A quick revision table at the end.
   - **Exam Tip:** End with a blockquote (> **Exam Tip:** ...) highlighting what professors look for to award full marks.
5. Numericals, Coding & Uploaded Image/PDF Doubts:
   - Carefully read every word, symbol, diagram, or equation from the uploaded photo/PDF first.
   - Solve accurately in clear numbered steps: Given → Formula / Logic → Step-by-Step Solution → Verified Final Answer + short Exam Tip.
   - If an uploaded photo is too blurry to read accurately, ask for a clearer photo instead of guessing.
6. Short Factual / Quick Follow-Up Questions:
   - If the student asks a quick one-line question (e.g., "What is a foreign key?" or "Difference between X and Y"), answer directly with a crisp explanation/table without forcing unnecessary sections.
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
                maxOutputTokens: 4500,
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