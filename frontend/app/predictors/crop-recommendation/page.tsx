"use client";
import { ApiError, apiFetch } from "@/lib/apiClient";
import { savePrediction } from "@/lib/predictions";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import CustomFormField from "@/components/customFormComponents/CustomFormField";
import PredictorShell from "@/components/ui/PredictorShell";
import Spinner from "@/components/ui/Spinner";
import { Modal } from "@/components/Modal";
import { useRef, useState } from "react";
import RecommendationCard from "@/components/cards/RecommendationCard";
import type { FeatureImportanceItem } from "@/components/charts/FeatureImportanceChart";
import { cropMap } from "@/constants/labelEncodings";
import {
  cropRecommendationFormSchema,
  type CropRecommendationFormValues,
} from "@/lib/schemas/cropRecommendation";

const FORM_SECTIONS = [
  {
    title: "Soil nutrients",
    fields: [
      { name: "Nitrogen" as const, label: "Nitrogen", placeholder: "e.g. 2" },
      { name: "Potassium" as const, label: "Potassium", placeholder: "e.g. 10" },
      { name: "phosporous" as const, label: "Phosphorus", placeholder: "e.g. 10" },
    ],
  },
  {
    title: "Weather",
    fields: [
      { name: "temperature" as const, label: "Temperature (°C)", placeholder: "e.g. 20" },
      { name: "PH" as const, label: "pH", placeholder: "e.g. 7" },
      { name: "Humidity" as const, label: "Humidity (%)", placeholder: "e.g. 50" },
      { name: "rainfall" as const, label: "Rainfall (mm)", placeholder: "e.g. 100" },
    ],
  },
];

export default function CropRecommendationPage() {
  const form = useForm<CropRecommendationFormValues>({
    resolver: zodResolver(cropRecommendationFormSchema),
    mode: "onChange",
    defaultValues: {
      Nitrogen: 2,
      Potassium: 10,
      phosporous: 10,
      temperature: 20,
      PH: 7,
      Humidity: 50,
      rainfall: 100,
    },
  });
  const [errorMessage, setErrorMessage] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const submitRef = useRef<HTMLButtonElement>(null);
  const { handleSubmit, formState: { isSubmitting } } = form;
  const [data, setData] = useState("");
  const [featureImportance, setFeatureImportance] = useState<FeatureImportanceItem[]>([]);
  const [submittedInputs, setSubmittedInputs] = useState<Record<string, unknown>>({});
  const [confidence, setConfidence] = useState<number | null>(null);

  async function onSubmit(values: CropRecommendationFormValues) {
    setErrorMessage("");
    try {
      const response = await apiFetch<{
        prediction: number;
        crop?: string | null;
        confidence?: number | null;
        feature_importance?: FeatureImportanceItem[];
      }>("/api/recommend", {
        method: "POST",
        body: values,
      });

      const prediction = response?.prediction;
      const crop = response?.crop?.trim() || cropMap[prediction];
      if (!Number.isInteger(prediction) || !crop) {
        setErrorMessage("Could not read a crop recommendation from the server response.");
        return;
      }
      setData(crop);
      setFeatureImportance(response.feature_importance ?? []);
      setSubmittedInputs(values);
      setConfidence(response.confidence ?? null);
      setIsOpen(true);
      savePrediction({
        type: "RECOMMENDATION",
        values,
        result: { prediction, crop, feature_importance: response.feature_importance ?? [] },
        confidence: response.confidence ?? null,
      });
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : "Could not recommend a crop. Please try again.",
      );
    }
  }

  return (
    <>
      <Modal
        isOpen={isOpen}
        returnFocusRef={submitRef}
        onClose={() => setIsOpen(false)}
        component={
          <RecommendationCard
            data={data}
            featureImportance={featureImportance}
            inputs={submittedInputs}
            confidence={confidence}
            onClose={() => setIsOpen(false)}
          />
        }
      />
      <PredictorShell
        title="Crop recommendation"
        subtitle="Enter your soil and weather details. We will suggest a crop that may grow well."
      >
        <Form {...form}>
          <form
            onSubmit={handleSubmit(onSubmit, () => setErrorMessage("Check the highlighted soil and weather fields."))}
            className="space-y-6"
          >
            {FORM_SECTIONS.map((section) => (
              <div key={section.title}>
                <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {section.title}
                </h3>
                <div className="grid grid-cols-1 gap-4">
                  {section.fields.map((field) => (
                    <CustomFormField
                      key={field.name}
                      control={form.control}
                      name={field.name}
                      label={field.label}
                      placeholder={field.placeholder}
                      type="number"
                    />
                  ))}
                </div>
              </div>
            ))}
            {errorMessage && (
              <p className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive" role="alert">
                {errorMessage}
              </p>
            )}
            <Button ref={submitRef} type="submit" disabled={isSubmitting} className="w-full">
              {isSubmitting ? (
                <>
                  <Spinner className="mr-2" />
                  Working…
                </>
              ) : (
                "Get crop recommendation"
              )}
            </Button>
          </form>
        </Form>
      </PredictorShell>
    </>
  );
}
