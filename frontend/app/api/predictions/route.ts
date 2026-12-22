import { createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import prisma from "@/lib/prisma";

const predictionType = z.enum(["RECOMMENDATION", "YIELD", "PRICE", "DISEASE"]);
const predictionSchema = z.object({
  type: predictionType,
  values: z.record(z.string(), z.union([z.number(), z.string().max(512)])).default({}),
  result: z.object({
    prediction: z.union([z.number(), z.string().max(200), z.array(z.number()).length(1)]),
    crop: z.string().max(200).optional(),
    heatmap_image: z.base64().max(64000).nullable().optional(),
    feature_importance: z.array(z.object({
      feature: z.string().max(512),
      importance: z.number().min(0).max(1),
    })).max(250).nullable().optional(),
  }),
  confidence: z.number().min(0).max(1).nullable().optional(),
  name: z.string().max(200).optional(),
});
const querySchema = z.object({
  page: z.coerce.number().int().min(1).max(100000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  type: predictionType.or(z.literal("ALL")).default("ALL"),
});

function historyOwner(request: NextRequest) {
  // Only a digest of the browser's random access token is kept in Postgres.
  const key = request.headers.get("x-history-key");
  if (!key || !z.uuidv4().safeParse(key).success) return null;
  return createHash("sha256").update(key).digest("hex");
}

function errorResponse(detail: string, status: number) {
  return NextResponse.json({ detail }, { status });
}

export async function POST(request: NextRequest) {
  const userId = historyOwner(request);
  if (!userId) return errorResponse("Missing or invalid history key", 401);
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json") {
    return errorResponse("Expected JSON", 415);
  }

  const raw = await request.text();
  if (Buffer.byteLength(raw) > 128 * 1024) return errorResponse("Result too large", 413);
  try {
    const payload = predictionSchema.parse(JSON.parse(raw));
    const [, prediction] = await prisma.$transaction([
      prisma.user.upsert({ where: { id: userId }, create: { id: userId }, update: { id: userId } }),
      prisma.predictor.create({
        data: {
          userId,
          type: payload.type,
          name: payload.name ?? payload.type,
          values: payload.values,
          result: payload.result,
          confidence: payload.confidence,
        },
        select: { id: true, type: true, createdAt: true },
      }),
    ]);
    return NextResponse.json(prediction, { status: 201 });
  } catch (error) {
    if (error instanceof SyntaxError || error instanceof z.ZodError) {
      return errorResponse("Invalid prediction data", 422);
    }
    return errorResponse("History storage is unavailable", 503);
  }
}

export async function GET(request: NextRequest) {
  const userId = historyOwner(request);
  if (!userId) return errorResponse("Missing or invalid history key", 401);
  const query = querySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
  if (!query.success) return errorResponse("Invalid history filters", 422);
  const { page, limit, type } = query.data;
  const where = { userId, type: type === "ALL" ? undefined : type };

  try {
    const [total, predictions] = await prisma.$transaction([
      prisma.predictor.count({ where }),
      prisma.predictor.findMany({
        where,
        omit: { userId: true, updatedAt: true },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);
    return NextResponse.json({
      predictions,
      pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    }, { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return errorResponse("History storage is unavailable", 503);
  }
}
