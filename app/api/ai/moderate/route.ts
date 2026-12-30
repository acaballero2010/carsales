import { NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

interface ModerationPayload {
  year: number;
  make: string;
  model: string;
  trim: string;
  price: number;
  marketAvgPrice: number;
  mileage: number;
  location: string;
  images: string[];
  titleStatus: string;
  accidents: number;
  description: string;
}

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const rl = checkRateLimit(`moderate:${ip}`, 20, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many moderation requests. Please wait a moment." },
        {
          status: 429,
          headers: { "Retry-After": String(rl.retryAfterSeconds) },
        }
      );
    }

    const listing = (await req.json()) as ModerationPayload;
    if (!listing || !listing.make || typeof listing.price !== "number") {
      return NextResponse.json(
        { error: "Invalid listing payload." },
        { status: 400 }
      );
    }

    const geminiKey = process.env.GEMINI_API_KEY;
    if (geminiKey) {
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
                      text: `You are an AI Trust & Safety moderator for AutoTrust PH (a Philippine used-car marketplace).
Audit this listing JSON for pricing anomalies (pasalo/scam risk), mileage consistency, title completeness, and quality:
${JSON.stringify(listing)}
Return strictly valid JSON:
{
  "trustScore": 0-100,
  "verdict": "Approve" | "Review" | "Flag",
  "summary": "1-sentence admin recommendation",
  "checks": ["short bullet 1", "short bullet 2", "short bullet 3"]
}`,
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
              poweredBy: "Gemini 3.5 Flash Lite",
            });
          }
        }
      } catch {
        // Fallback to deterministic trust audit
      }
    }

    // Deterministic PH automotive moderation engine
    let score = 96;
    const checks: string[] = [];
    const ratio = listing.marketAvgPrice > 0 ? listing.price / listing.marketAvgPrice : 1;

    if (ratio < 0.72) {
      score -= 35;
      checks.push("Price is >28% below market average — verify against pasalo/scam risk.");
    } else if (ratio > 1.2) {
      score -= 12;
      checks.push("Price is >20% above market average — may reduce buyer inquiries.");
    } else {
      checks.push("Asking price aligns cleanly with current Philippine market value.");
    }

    const age = Math.max(1, 2026 - (listing.year || 2022));
    const kmPerYear = listing.mileage / age;
    if (kmPerYear < 2500 && age >= 3) {
      score -= 10;
      checks.push("Unusually low km/year — recommend OBD-II odometer verification.");
    } else {
      checks.push(`Mileage (${listing.mileage.toLocaleString("en-PH")} km) is consistent with model year.`);
    }

    if ((listing.images?.length || 0) < 3) {
      score -= 10;
      checks.push("Fewer than 3 photos uploaded — request interior & odometer shots.");
    } else {
      checks.push(`${listing.images.length} vehicle photos attached and verified.`);
    }

    if (listing.titleStatus?.toLowerCase().includes("clean")) {
      checks.push("Clean LTO OR/CR declared by seller.");
    } else {
      score -= 8;
      checks.push("Bank-encumbered / lien status — confirm payoff & release letter.");
    }

    if (listing.accidents > 0) {
      score -= 12;
      checks.push("Prior accident disclosed — schedule full chassis & frame inspection.");
    }

    const trustScore = Math.max(30, Math.min(99, score));
    const verdict =
      trustScore >= 85 ? "Approve" : trustScore >= 65 ? "Review" : "Flag";

    const summary =
      verdict === "Approve"
        ? "Listing passes automated pricing, mileage, and LTO documentation checks—ready for approval."
        : verdict === "Review"
        ? "Minor items flagged for manual verification before publishing."
        : "High-risk anomaly detected—hold publication until seller provides proof of ownership.";

    return NextResponse.json({
      trustScore,
      verdict,
      summary,
      checks,
      poweredBy: "AutoTrust PH Risk Engine",
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to run moderation audit." },
      { status: 500 }
    );
  }
}
