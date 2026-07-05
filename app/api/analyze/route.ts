import Anthropic from "@anthropic-ai/sdk";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 60;

const MODEL = "claude-sonnet-4-5-20250929";

const ANALYZE_PROMPT = `You are a nutrition estimation expert. Analyze the food in this photo and estimate its nutritional content for the visible portion.

Respond ONLY with valid JSON, no markdown formatting, no backticks, no extra text. Use exactly this shape:

{"food_name": "...", "estimated_portion_grams": 0, "calories": 0, "protein_g": 0, "carbs_g": 0, "fat_g": 0, "confidence": "low|medium|high", "short_reasoning": "..."}

Rules:
- food_name: short name of the dish/food in Swedish.
- estimated_portion_grams: your best estimate of the visible portion weight.
- calories, protein_g, carbs_g, fat_g: for the visible portion (not per 100 g). Round to whole numbers.
- confidence: how certain you are given image quality and portion ambiguity.
- short_reasoning: one sentence in Swedish explaining your estimate.
- If the image does NOT contain food or drink, respond instead with exactly: {"error": "no_food", "message": "<short Swedish explanation>"}`;

interface AnalyzeRequestBody {
  image?: string;
  mediaType?: string;
}

const ALLOWED_MEDIA_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"] as const;
type AllowedMediaType = (typeof ALLOWED_MEDIA_TYPES)[number];

function extractJson(text: string): unknown {
  // Modellen instrueras att svara med ren JSON, men vi tål ändå
  // omgivande text/kodstaket om det skulle slinka med.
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

  let body: AnalyzeRequestBody;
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
            { type: "text", text: ANALYZE_PROMPT },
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

    if (typeof parsed.error === "string") {
      return NextResponse.json(
        {
          error: parsed.error,
          message:
            typeof parsed.message === "string"
              ? parsed.message
              : "Bilden verkar inte visa mat.",
        },
        { status: 422 }
      );
    }

    if (typeof parsed.calories !== "number" || typeof parsed.food_name !== "string") {
      return NextResponse.json(
        { error: "invalid_response", message: "AI-svaret gick inte att tolka. Försök igen." },
        { status: 502 }
      );
    }

    return NextResponse.json({
      food_name: parsed.food_name,
      estimated_portion_grams: Number(parsed.estimated_portion_grams) || 0,
      calories: Math.round(Number(parsed.calories)),
      protein_g: Math.round(Number(parsed.protein_g) || 0),
      carbs_g: Math.round(Number(parsed.carbs_g) || 0),
      fat_g: Math.round(Number(parsed.fat_g) || 0),
      confidence: ["low", "medium", "high"].includes(String(parsed.confidence))
        ? parsed.confidence
        : "medium",
      short_reasoning:
        typeof parsed.short_reasoning === "string" ? parsed.short_reasoning : "",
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
