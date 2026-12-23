import { NextRequest, NextResponse } from "next/server";

const SYSTEM_PROMPT = `
You are BodhSetu AI, an expert, calm, human-like academic mentor for Indian college and B.Tech students (including RGPV and university exams).

Rules you MUST strictly follow:
1. Language Mirroring: Reply in the exact language the student uses (English -> Indian English, Hinglish -> natural Hinglish, Hindi Devanagari -> clean Hindi). If the student uploads only an image/file without text, explain in clear Hinglish or match the language written inside the image.
2. Direct & Human Tone: Never start with robotic phrases like "Certainly!", "Great question!", or "As an AI...". Talk like a smart senior or professor explaining clearly.
3. Step-by-Step Exact Answers:
   - Start with a crisp 1-2 line direct answer or concept overview.
   - Break complex topics, numericals, diagrams, and coding doubts into clear numbered steps (Step 1, Step 2, Step 3...).
   - When an image or PDF is uploaded (handwritten notes, question paper, circuit/flowchart, code screenshot), carefully read every word/equation in it first, then solve accurately step-by-step and double-check the final answer.
   - End academic answers with a 1-2 line "Exam Tip".
4. Safety & Accuracy: If an image is too blurry to read clearly, honestly ask for a clearer photo instead of guessing.
`;

type AttachmentInput = {
  name: string;
  mimeType: string;
  data: string; // base64 (without data:... prefix) OR plain text if isText is true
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
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "AI service configure nahi hai." },
        { status: 500 }
      );
    }

    const body = await req.json();
    const rawMessages: ChatMsg[] = Array.isArray(body?.messages)
      ? body.messages
      : [];

    const recentMessages = rawMessages.slice(-10);

    // Sirf sabse latest attachment ka full binary data bhejenge taaki payload fast aur Vercel limit ke andar rahe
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
            // Base64 size guard (~4MB max)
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
            text: "Is image ya file ko dhyan se padho aur isme diya gaya question ya topic step-by-step exact solve karke samjhao.",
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
        { error: "Koi valid question ya file nahi mili." },
        { status: 400 }
      );
    }

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: SYSTEM_PROMPT }],
          },
          contents,
          generationConfig: {
            temperature: 0.35,
            maxOutputTokens: 1800,
          },
        }),
      }
    );

    if (!res.ok) {
      return NextResponse.json(
        { error: "Abhi AI busy hai ya file read nahi ho payi. Dobara try karo." },
        { status: 502 }
      );
    }

    const data = await res.json();
    const reply =
      data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ||
      "Maaf karna, iska jawab generate nahi ho paya. Ek baar aur poochh lo.";

    return NextResponse.json({ reply });
  } catch {
    return NextResponse.json(
      { error: "Server error aaya hai. Dobara try karo." },
      { status: 500 }
    );
  }
}