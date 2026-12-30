import { NextResponse } from "next/server";
import { BodyType, FuelType, VEHICLES } from "@/lib/mock-data";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

interface CarMatchRequest {
  prompt: string;
  vehicles?: {
    id: string;
    year: number;
    make: string;
    model: string;
    trim: string;
    bodyType: BodyType;
    price: number;
    mileage: number;
    fuelType: FuelType;
    transmission: string;
    location: string;
    fuelEconomy: string;
  }[];
}

interface ParsedFilters {
  maxPrice?: number;
  bodyTypes?: BodyType[];
  fuelTypes?: FuelType[];
  location?: string;
  make?: string;
}

function parsePhilippineBuyerIntent(prompt: string): {
  filters: ParsedFilters;
  notes: string[];
} {
  const lower = prompt.toLowerCase();
  const filters: ParsedFilters = {};
  const notes: string[] = [];

  // Budget extraction (e.g., "1.2m", "1.5 million", "800k", "950,000")
  const millionMatch = lower.match(/(\d+(?:\.\d+)?)\s*(?:m|million)\b/);
  const thousandMatch = lower.match(/(\d{3,4})\s*k\b/);
  const rawPriceMatch = lower.match(/(?:₱|php\s*)?(\d{1,2}),(\d{3}),(\d{3})|(\d{3}),(\d{3})/);

  if (millionMatch) {
    filters.maxPrice = Math.round(parseFloat(millionMatch[1]) * 1_000_000);
    notes.push(`Budget cap detected at ₱${filters.maxPrice.toLocaleString("en-PH")}`);
  } else if (thousandMatch) {
    filters.maxPrice = Math.round(parseFloat(thousandMatch[1]) * 1_000);
    notes.push(`Budget cap detected at ₱${filters.maxPrice.toLocaleString("en-PH")}`);
  } else if (rawPriceMatch) {
    const num = Number(rawPriceMatch[0].replace(/[^\d]/g, ""));
    if (num >= 300_000 && num <= 5_000_000) {
      filters.maxPrice = num;
      notes.push(`Budget cap detected at ₱${num.toLocaleString("en-PH")}`);
    }
  }

  // Body types
  const bodies: BodyType[] = [];
  if (/(suv|fortuner|montero|cr-v|crv|territory|flood|high ground|ground clearance)/.test(lower)) {
    bodies.push("SUV");
  }
  if (/(7-seater|7 seater|family|mpv|van|innova|xpander|hiace|8-seater|12-seater)/.test(lower)) {
    if (!bodies.includes("Van")) bodies.push("Van");
    if (/(7-seater|7 seater|family)/.test(lower) && !bodies.includes("SUV")) {
      bodies.push("SUV");
    }
  }
  if (/(sedan|vios|city|civic|mirage|commuter|daily)/.test(lower)) {
    bodies.push("Sedan");
  }
  if (/(hatch|hatchback|brio|swift|compact|easy to park)/.test(lower)) {
    bodies.push("Hatchback");
  }
  if (/(pickup|truck|hilux|ranger|4x4|off-road|hauling)/.test(lower)) {
    bodies.push("Pickup");
  }
  if (bodies.length > 0) {
    filters.bodyTypes = bodies;
    notes.push(`Matched body styles: ${bodies.join(", ")}`);
  }

  // Fuel types & coding exemption
  const fuels: FuelType[] = [];
  if (/(diesel|torque|long drive)/.test(lower)) fuels.push("Diesel");
  if (/(hybrid|coding exempt|coding-exempt|evida|no coding)/.test(lower)) {
    fuels.push("Hybrid");
    notes.push("Prioritized MMDA EVIDA coding-exempt Hybrid units");
  }
  if (/(gas|gasoline|tipid|fuel efficient)/.test(lower) && fuels.length === 0) {
    fuels.push("Gasoline");
  }
  if (fuels.length > 0) filters.fuelTypes = fuels;

  // Locations
  const locationMap: [RegExp, string][] = [
    [/las\s*pi[nñ]as/, "Las Piñas, Metro Manila"],
    [/alabang|muntinlupa/, "Alabang, Muntinlupa"],
    [/makati/, "Makati, Metro Manila"],
    [/bgc|taguig|bonifacio/, "BGC, Taguig"],
    [/bacoor|cavite/, "Bacoor, Cavite"],
    [/cebu|mandaue/, "Cebu City"],
    [/quezon|qc/, "Quezon City"],
    [/pasig|ortigas/, "Pasig, Metro Manila"],
  ];
  for (const [regex, loc] of locationMap) {
    if (regex.test(lower)) {
      filters.location = loc;
      notes.push(`Focused near ${loc}`);
      break;
    }
  }

  // Make
  const makes = ["Toyota", "Honda", "Mitsubishi", "Ford", "Suzuki"];
  for (const m of makes) {
    if (lower.includes(m.toLowerCase())) {
      filters.make = m;
      break;
    }
  }

  return { filters, notes };
}

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const rl = checkRateLimit(`car-match:${ip}`, 15, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many AI match requests. Please wait a moment and try again." },
        {
          status: 429,
          headers: { "Retry-After": String(rl.retryAfterSeconds) },
        }
      );
    }

    const body = (await req.json()) as CarMatchRequest;
    const prompt = (body.prompt || "").trim().slice(0, 300);
    if (!prompt) {
      return NextResponse.json(
        { error: "Please describe what kind of car you are looking for." },
        { status: 400 }
      );
    }

    const pool =
      body.vehicles && body.vehicles.length > 0
        ? body.vehicles.slice(0, 40)
        : VEHICLES.map((v) => ({
            id: v.id,
            year: v.year,
            make: v.make,
            model: v.model,
            trim: v.trim,
            bodyType: v.bodyType,
            price: v.price,
            mileage: v.mileage,
            fuelType: v.fuelType,
            transmission: v.transmission,
            location: v.location,
            fuelEconomy: v.fuelEconomy,
          }));

    const { filters, notes } = parsePhilippineBuyerIntent(prompt);

    // Optional live Gemini API enhancement if GEMINI_API_KEY is configured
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
                      text: `You are an expert Philippine used-car advisor for AutoTrust PH.
Buyer request: "${prompt}"
Available inventory JSON: ${JSON.stringify(pool)}
Return strictly valid JSON with shape:
{
  "recommendedIds": ["id1", "id2", "id3"],
  "summary": "2-sentence helpful Philippine buyer recommendation comparing trade-offs (ground clearance, fuel economy, coding, resale value)."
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
            if (Array.isArray(parsed.recommendedIds) && parsed.recommendedIds.length > 0) {
              return NextResponse.json({
                recommendedIds: parsed.recommendedIds.slice(0, 3),
                summary: parsed.summary,
                filters,
                notes,
                poweredBy: "Gemini 3.5 Flash Lite",
              });
            }
          }
        }
      } catch {
        // Gracefully fall through to deterministic PH ranking engine
      }
    }

    // Score and rank vehicles deterministically for instant reliable results
    const ranked = [...pool]
      .map((car) => {
        let score = 0;
        if (filters.maxPrice) {
          if (car.price <= filters.maxPrice) score += 5;
          else if (car.price <= filters.maxPrice * 1.1) score += 2;
          else score -= 3;
        }
        if (filters.bodyTypes?.includes(car.bodyType)) score += 4;
        if (filters.fuelTypes?.includes(car.fuelType)) score += 4;
        if (filters.location && car.location === filters.location) score += 3;
        if (filters.make && car.make === filters.make) score += 3;
        if (prompt.toLowerCase().includes("tipid") && car.price < 900_000) score += 2;
        if (car.mileage < 25_000) score += 1;
        return { car, score };
      })
      .sort((a, b) => b.score - a.score || a.car.price - b.car.price);

    const top3 = ranked.slice(0, 3).map((r) => r.car);
    const topNames = top3
      .map((c) => `${c.year} ${c.make} ${c.model} (₱${c.price.toLocaleString("en-PH")})`)
      .join(", ");

    const summary = `Based on your criteria, our top verified matches are the ${topNames}. ${
      notes.length > 0 ? notes.join(". ") + "." : "All three units passed 150-point flood-free and LTO OR/CR inspection."
    }`;

    return NextResponse.json({
      recommendedIds: top3.map((c) => c.id),
      summary,
      filters,
      notes,
      poweredBy: "AutoTrust PH Match Engine",
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to analyze car match request." },
      { status: 500 }
    );
  }
}
