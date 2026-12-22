import { z } from "zod";

function inRange(field: string, min: number, max: number) {
  const message = `${field} must be between ${min} and ${max}.`;
  return z.number({ error: `Enter ${field.toLowerCase()}.` }).min(min, message).max(max, message);
}

export const cropRecommendationFormSchema = z.object({
  Nitrogen: inRange("Nitrogen", 0, 140),
  Potassium: inRange("Potassium", 5, 205),
  phosporous: inRange("Phosphorus", 5, 145),
  temperature: inRange("Temperature", 0, 100),
  PH: inRange("pH", 0, 14),
  Humidity: inRange("Humidity", 12, 100),
  rainfall: inRange("Rainfall", 20, 300),
});

export type CropRecommendationFormValues = z.infer<
  typeof cropRecommendationFormSchema
>;
