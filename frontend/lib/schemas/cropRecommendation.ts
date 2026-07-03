import { z } from "zod";

export const cropRecommendationFormSchema = z.object({
  Nitrogen: z
    .number()
    .gte(0, { message: "Invalid value" })
    .lte(5, { message: "Invalid value" }),
  Potassium: z
    .number()
    .gte(5, { message: "Invalid value" })
    .lte(205, { message: "Invalid value" }),
  phosporous: z
    .number()
    .gte(5, { message: "Invalid value" })
    .lte(145, { message: "Invalid value" }),
  temperature: z
    .number()
    .gte(0, { message: "Invalid value" })
    .lte(100, { message: "Invalid value" }),
  PH: z
    .number()
    .gte(0, { message: "Invalid value" })
    .lte(14, { message: "Invalid value" }),
  Humidity: z
    .number()
    .gte(12, { message: "Invalid value" })
    .lte(100, { message: "Invalid value" }),
  rainfall: z
    .number()
    .gte(20, { message: "Invalid value" })
    .lte(300, { message: "Invalid value" }),
});

export type CropRecommendationFormValues = z.infer<
  typeof cropRecommendationFormSchema
>;
