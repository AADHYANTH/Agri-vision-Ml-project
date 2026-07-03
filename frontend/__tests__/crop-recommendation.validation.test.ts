import { cropRecommendationFormSchema } from "@/lib/schemas/cropRecommendation";

const validPayload = {
  Nitrogen: 2,
  Potassium: 10,
  phosporous: 10,
  temperature: 20,
  PH: 7,
  Humidity: 50,
  rainfall: 100,
};

describe("crop recommendation form validation", () => {
  it("accepts valid soil and weather inputs", () => {
    const result = cropRecommendationFormSchema.safeParse(validPayload);
    expect(result.success).toBe(true);
  });

  it("rejects nitrogen below the allowed minimum", () => {
    const result = cropRecommendationFormSchema.safeParse({
      ...validPayload,
      Nitrogen: -1,
    });
    expect(result.success).toBe(false);
  });

  it("rejects humidity above the allowed maximum", () => {
    const result = cropRecommendationFormSchema.safeParse({
      ...validPayload,
      Humidity: 101,
    });
    expect(result.success).toBe(false);
  });

  it("rejects rainfall below the allowed minimum", () => {
    const result = cropRecommendationFormSchema.safeParse({
      ...validPayload,
      rainfall: 10,
    });
    expect(result.success).toBe(false);
  });
});
