import Anthropic from "@anthropic-ai/sdk";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 60;

const MODEL = "claude-sonnet-4-5-20250929";

const ACTIVITY_PROMPT = `You are reading a screenshot from a health/fitness app (typically the iPhone Health app's step view or activity summary). Extract the activity data shown.

Respond ONLY with valid JSON, no markdown formatting, no backticks, no extra text. Use exactly this shape:

{"steps": 0, "distance_km": 0, "active_calories_burned": 0, "confidence": "low|medium|high", "date_detected": "YYYY-MM-DD or null", "note": "..."}

Rules:
- steps: the step count shown. 0 if not visible.
- distance_km: walking/running distance in kilometers. Convert if shown in miles. 0 if not visible.
- active_calories_burned: active/move calories if visible. If not visible but steps are, estimate roughly 0.04 kcal per step and say so in note.
- confidence: "high" if this is clearly a health-app screenshot with readable numbers, "medium" if partially readable, "low" if unclear.
- date_detected: the date the data refers to if visible in the screenshot, else null. Use YYYY-MM-DD.
- note: one short sentence in Swedish, e.g. what you read or what was estimated.
- If the image does NOT look like a health/activity screenshot at all: set confidence "low", all numbers to 0, and note to a short Swedish explanation of what the image seems to show instead.`;

interface RequestBody {
  image?: string;
  mediaType?: string;
}

const ALLOWED_MEDIA_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"] as const;
type AllowedMediaType = (typeof ALLOWED_MEDIA_TYPES)[number];

function extractJson(text: string): unknown {
  const cleaned = text.trim().replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start !== -1 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1));
    }
    throw new Error("Kunde inte tolka modellens svar som JSON");
  }
}

export async function POST(request: Request) {
  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json(
      { error: "config", message: "ANTHROPIC_API_KEY saknas i .env.local" },
      { status: 500 }
    );
  }

  let body: RequestBody;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "bad_request", message: "Ogiltig request body" },
      { status: 400 }
    );
  }

  const { image, mediaType } = body;
  if (!image || !mediaType || !ALLOWED_MEDIA_TYPES.includes(mediaType as AllowedMediaType)) {
    return NextResponse.json(
      { error: "bad_request", message: "Bilddata saknas eller har fel format" },
      { status: 400 }
    );
  }

  const client = new Anthropic();

  try {
    const response = await client.messages.create({
      model: MODEL,
      max_tokens: 1024,
      messages: [
        {
          role: "user",
          content: [
            {
              type: "image",
              source: {
                type: "base64",
                media_type: mediaType as AllowedMediaType,
                data: image,
              },
            },
            { type: "text", text: ACTIVITY_PROMPT },
          ],
        },
      ],
    });

    const textBlock = response.content.find((b) => b.type === "text");
    if (!textBlock || textBlock.type !== "text") {
      return NextResponse.json(
        { error: "empty_response", message: "AI:n gav inget svar. Försök igen." },
        { status: 502 }
      );
    }

    const parsed = extractJson(textBlock.text) as Record<string, unknown>;

    return NextResponse.json({
      steps: Math.max(0, Math.round(Number(parsed.steps) || 0)),
      distance_km: Math.max(0, Math.round((Number(parsed.distance_km) || 0) * 100) / 100),
      active_calories_burned: Math.max(
        0,
        Math.round(Number(parsed.active_calories_burned) || 0)
      ),
      confidence: ["low", "medium", "high"].includes(String(parsed.confidence))
        ? parsed.confidence
        : "low",
      date_detected:
        typeof parsed.date_detected === "string" && /^\d{4}-\d{2}-\d{2}$/.test(parsed.date_detected)
          ? parsed.date_detected
          : null,
      note: typeof parsed.note === "string" ? parsed.note : "",
    });
  } catch (err) {
    if (err instanceof Anthropic.RateLimitError) {
      return NextResponse.json(
        { error: "rate_limit", message: "För många förfrågningar just nu. Vänta en stund." },
        { status: 429 }
      );
    }
    if (err instanceof Anthropic.AuthenticationError) {
      return NextResponse.json(
        { error: "auth", message: "Ogiltig API-nyckel. Kontrollera ANTHROPIC_API_KEY." },
        { status: 500 }
      );
    }
    if (err instanceof Anthropic.APIError) {
      return NextResponse.json(
        { error: "api_error", message: "AI-tjänsten svarade med ett fel. Försök igen." },
        { status: 502 }
      );
    }
    return NextResponse.json(
      { error: "unknown", message: "Något gick fel vid analysen. Försök igen." },
      { status: 500 }
    );
  }
}
