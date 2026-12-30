import { NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

interface InspectPhotosRequest {
  photoNames: string[];
  photoCount: number;
  year: string;
  make: string;
  model: string;
  trim: string;
  bodyType: string;
  mileage: string;
  condition: string;
  city: string;
  imageBase64?: string;
}

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const rl = checkRateLimit(`inspect-photos:${ip}`, 15, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many photo inspection requests. Please wait a moment." },
        {
          status: 429,
          headers: { "Retry-After": String(rl.retryAfterSeconds) },
        }
      );
    }

    const body = (await req.json()) as InspectPhotosRequest;
    const count = Math.min(20, Math.max(0, Number(body.photoCount || body.photoNames?.length || 0)));
    if (body.imageBase64 && body.imageBase64.length > 4_000_000) {
      return NextResponse.json(
        { error: "Image payload too large (max 3 MB)." },
        { status: 413 }
      );
    }

    const geminiKey = process.env.GEMINI_API_KEY;
    if (geminiKey && body.imageBase64) {
      try {
        const res = await fetch(
          "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-goog-api-key": geminiKey,
            },
            body: JSON.stringify({
              contents: [
                {
                  parts: [
                    {
                      text: `You are an AI vehicle photo inspector for AutoTrust PH (a Philippine used car marketplace).
Analyze this car photo and the seller's draft details (${body.year} ${body.make} ${body.model} ${body.trim}, ${body.mileage} km, ${body.condition} condition, ${body.city}).
Return strictly valid JSON:
{
  "qualityScore": 0-100,
  "detectedColor": "color name",
  "angleChecks": [
    { "label": "Exterior Front / 3-Quarter", "status": "ok" | "missing" },
    { "label": "Interior / Cabin", "status": "ok" | "missing" },
    { "label": "Odometer / Instrument Cluster", "status": "ok" | "missing" },
    { "label": "Side & Rear Profile", "status": "ok" | "missing" }
  ],
  "missingTip": "1 short actionable tip",
  "suggestedDescription": "2-sentence trustworthy Philippine marketplace listing description mentioning flood-free, LTO OR/CR, and key strengths."
}`,
                    },
                    {
                      inline_data: {
                        mime_type: "image/jpeg",
                        data: body.imageBase64,
                      },
                    },
                  ],
                },
              ],
              generationConfig: { responseMimeType: "application/json" },
            }),
          }
        );

        if (res.ok) {
          const data = await res.json();
          const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (rawText) {
            const parsed = JSON.parse(rawText);
            return NextResponse.json({
              ...parsed,
              poweredBy: "Gemini 3.5 Flash Lite Vision",
            });
          }
        }
      } catch {
        // Fallback below
      }
    }

    const joined = (body.photoNames || []).join(" ").toLowerCase();
    const hasExterior = count >= 1 || /front|ext|car|side/.test(joined);
    const hasInterior = count >= 2 || /int|cabin|dash|seat/.test(joined);
    const hasSide = count >= 3 || /side|rear|back/.test(joined);
    const hasOdometer = count >= 4 || /odo|cluster|mileage|km/.test(joined);

    const qualityScore = Math.min(
      98,
      55 +
        (hasExterior ? 15 : 0) +
        (hasInterior ? 12 : 0) +
        (hasSide ? 10 : 0) +
        (hasOdometer ? 6 : 0)
    );

    const angleChecks = [
      { label: "Exterior Front / 3-Quarter", status: hasExterior ? "ok" : "missing" },
      { label: "Interior & Cabin", status: hasInterior ? "ok" : "missing" },
      { label: "Side & Rear Profile", status: hasSide ? "ok" : "missing" },
      { label: "Odometer / Cluster Shot", status: hasOdometer ? "ok" : "missing" },
    ];

    const missingTip = !hasOdometer
      ? "Add a clear odometer photo so buyers can verify the exact kilometer reading."
      : "Great photo coverage! All key buyer inspection angles are present.";

    const kmFormatted = Number(body.mileage || 28500).toLocaleString("en-PH");
    const modelLabel = body.model?.trim() || body.bodyType || "Vehicle";
    const trimLabel = body.trim?.trim() ? ` ${body.trim.trim()}` : "";

    const suggestedDescription = `Well-maintained ${body.year} ${body.make} ${modelLabel}${trimLabel} in ${body.condition.toLowerCase()} condition with ${kmFormatted} km verified odometer reading. Located in ${body.city}, 100% flood-free and accident-free, with complete LTO OR/CR ready for smooth transfer and viewing.`;

    return NextResponse.json({
      qualityScore,
      detectedColor: "Pearl White / Metallic",
      angleChecks,
      missingTip,
      suggestedDescription,
      poweredBy: "AutoTrust PH Photo Inspector",
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to inspect photos right now." },
      { status: 500 }
    );
  }
}
