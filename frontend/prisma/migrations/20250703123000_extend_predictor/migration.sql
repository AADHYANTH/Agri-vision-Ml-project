-- CreateEnum
CREATE TYPE "PredictorType" AS ENUM ('RECOMMENDATION', 'YIELD', 'PRICE', 'DISEASE');

-- AlterTable
ALTER TABLE "Predictors" ADD COLUMN     "type" "PredictorType" NOT NULL DEFAULT 'RECOMMENDATION',
ADD COLUMN     "result" JSONB,
ADD COLUMN     "confidence" DOUBLE PRECISION;

-- AlterTable: tighten createdAt default if needed
ALTER TABLE "Predictors" ALTER COLUMN "created_at" SET NOT NULL,
ALTER COLUMN "created_at" SET DEFAULT CURRENT_TIMESTAMP;

-- CreateIndex
CREATE INDEX "Predictors_userId_created_at_idx" ON "Predictors"("userId", "created_at");

-- Remove default after backfill so new rows must set type explicitly
ALTER TABLE "Predictors" ALTER COLUMN "type" DROP DEFAULT;
