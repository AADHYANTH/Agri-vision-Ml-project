import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import prisma from "@/lib/prisma";
import type { PredictionType } from "@/lib/predictions";
import { PredictorType, Prisma } from "@prisma/client";

const predictionTypeSchema = z.enum([
  "RECOMMENDATION",
  "YIELD",
  "PRICE",
  "DISEASE",
]);

const createPredictionSchema = z.object({
  type: predictionTypeSchema,
  values: z.record(z.string(), z.unknown()).optional().default({}),
  result: z.record(z.string(), z.unknown()),
  confidence: z.number().min(0).max(1).nullable().optional(),
  name: z.string().optional(),
});

const predictorTypeMap: Record<PredictionType, PredictorType> = {
  RECOMMENDATION: PredictorType.RECOMMENDATION,
  YIELD: PredictorType.YIELD,
  PRICE: PredictorType.PRICE,
  DISEASE: PredictorType.DISEASE,
};

async function getDemoUserId() {
  const demoEmail = "demo@agrivision.local";
  const existing = await prisma.user.findUnique({
    where: { email: demoEmail },
  });
  if (existing) {
    return existing.id;
  }
  const created = await prisma.user.create({
    data: {
      email: demoEmail,
      password: "demo",
    },
  });
  return created.id;
}

export async function POST(request: NextRequest) {
  const userId = await getDemoUserId();

  try {
    const body = await request.json();
    const payload = createPredictionSchema.parse(body);

    const prediction = await prisma.predictor.create({
      data: {
        userId,
        type: predictorTypeMap[payload.type],
        name: payload.name ?? payload.type,
        values: payload.values as Prisma.InputJsonValue,
        result: payload.result as Prisma.InputJsonValue,
        confidence: payload.confidence ?? null,
      },
    });

    return NextResponse.json(
      {
        id: prediction.id,
        type: prediction.type,
        createdAt: prediction.createdAt,
      },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ detail: error.errors }, { status: 422 });
    }

    console.error("POST /api/predictions failed:", error);
    return NextResponse.json(
      { detail: "Failed to save prediction" },
      { status: 500 },
    );
  }
}

export async function GET(request: NextRequest) {
  const userId = await getDemoUserId();

  const { searchParams } = request.nextUrl;
  const page = Math.max(1, Number(searchParams.get("page") ?? "1"));
  const limit = Math.min(
    50,
    Math.max(1, Number(searchParams.get("limit") ?? "10")),
  );
  const typeParam = searchParams.get("type");

  const where = {
    userId,
    ...(typeParam && typeParam !== "ALL"
      ? { type: typeParam as PredictorType }
      : {}),
  };

  try {
    const [total, predictions] = await Promise.all([
      prisma.predictor.count({ where }),
      prisma.predictor.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    return NextResponse.json({
      predictions: predictions.map((item) => ({
        id: item.id,
        type: item.type,
        name: item.name,
        values: item.values,
        result: item.result,
        confidence: item.confidence,
        createdAt: item.createdAt.toISOString(),
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (error) {
    console.error("GET /api/predictions failed:", error);
    return NextResponse.json(
      { detail: "Failed to load predictions" },
      { status: 500 },
    );
  }
}
