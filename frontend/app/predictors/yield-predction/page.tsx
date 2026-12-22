"use client";
import React, { useRef, useState } from "react";
import PredictorShell from "@/components/ui/PredictorShell";
import { ApiError, apiFetch } from "@/lib/apiClient";
import { savePrediction } from "@/lib/predictions";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import Spinner from "@/components/ui/Spinner";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import CustomFormField from "@/components/customFormComponents/CustomFormField";
import CustomDropDown from "@/components/customFormComponents/CustomDropDown";
import { crop_labels, state_labels, season_labels } from "@/constants/predictorConstants";
import { Modal } from "@/components/Modal";
import YieldResultCard from "@/components/cards/YieldResultCard";
import type { FeatureImportanceItem } from "@/components/charts/FeatureImportanceChart";
import { applyQuickYieldDefaults } from "@/lib/yieldDefaults";

const baseSchema = z.object({
  Crop: z.string().min(1, "Please select a crop"),
  Season: z.string().min(1, "Please select a season"),
  State: z.string().min(1, "Please select a state"),
  Area: z.number().positive("Enter your farm area in hectares"),
});

const farmDataSchema = z.object({
  Production: z.number({ error: "Enter your total production in tonnes." })
    .positive("Production must be greater than zero."),
  Fertilizer: z.number({ error: "Enter the fertilizer amount used on your farm." })
    .min(0, "Fertilizer cannot be negative."),
  Pesticide: z.number({ error: "Enter the pesticide amount used on your farm." })
    .min(0, "Pesticide cannot be negative."),
});

const formSchema = baseSchema.extend({
  Production: z.number().optional(),
  Fertilizer: z.number().optional(),
  Pesticide: z.number().optional(),
});

type YieldFormInput = z.infer<typeof formSchema>;

const Page = () => {
  const [advancedMode, setAdvancedMode] = useState(false);
  const form = useForm<YieldFormInput>({
    resolver: zodResolver(formSchema),
    mode: "onChange",
    defaultValues: {
      Crop: "",
      Season: "",
      State: "",
      Area: 1,
    },
  });
  const [data, setData] = useState<number[]>([]);
  const [featureImportance, setFeatureImportance] = useState<FeatureImportanceItem[]>([]);
  const [submittedInputs, setSubmittedInputs] = useState<Record<string, unknown>>({});
  const [confidence, setConfidence] = useState<number | null>(null);
  const [unavailableMessage, setUnavailableMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const { handleSubmit, formState: { isSubmitting }, clearErrors } = form;
  const [isOpen, setIsOpen] = useState(false);
  const submitRef = useRef<HTMLButtonElement>(null);

  function toggleAdvancedMode() {
    const next = !advancedMode;
    setAdvancedMode(next);
    clearErrors(["Production", "Fertilizer", "Pesticide"]);
    setErrorMessage(null);
  }

  async function onSubmit(values: YieldFormInput) {
    setErrorMessage(null);
    setUnavailableMessage(null);

    const { Crop, Season, State, Area } = values;
    const base = { Crop, Season, State, Area };
    const farm = advancedMode ? farmDataSchema.safeParse(values) : undefined;
    if (farm && !farm.success) {
      const { Production, Fertilizer, Pesticide } = z.flattenError(farm.error).fieldErrors;
      const fields = { Production, Fertilizer, Pesticide };
      let focus = true;
      for (const field of ["Production", "Fertilizer", "Pesticide"] as const) {
        const message = fields[field]?.[0];
        if (message) {
          form.setError(field, { type: "validate", message }, { shouldFocus: focus });
          focus = false;
        }
      }
      setErrorMessage("Check the highlighted farm data fields.");
      return;
    }

    const payload = farm ? { ...base, ...farm.data } : applyQuickYieldDefaults(base);

    try {
      const response = await apiFetch<{
        prediction: number[];
        confidence?: number | null;
        feature_importance?: FeatureImportanceItem[];
      }>("/api/yield", {
        method: "POST",
        body: payload,
      });

      const prediction = response?.prediction;
      if (!Array.isArray(prediction) || !Number.isFinite(prediction[0])) {
        setErrorMessage("Could not read a yield estimate from the server response.");
        return;
      }
      const primaryYield = prediction[0];

      if (primaryYield <= 0) {
        setData([]);
        setFeatureImportance([]);
        setConfidence(null);
        setUnavailableMessage(
          "No reliable yield estimate is available for this crop, season, and state combination. Try a different season or use advanced mode with your own farm figures.",
        );
        setSubmittedInputs({ ...payload });
        setIsOpen(true);
        return;
      }

      setData(prediction);
      setFeatureImportance(response.feature_importance ?? []);
      setSubmittedInputs({ ...payload });
      setConfidence(response.confidence ?? null);
      savePrediction({
        type: "YIELD",
        values: { ...payload },
        result: {
          prediction,
          feature_importance: response.feature_importance ?? [],
        },
        confidence: response.confidence ?? null,
      });
      setIsOpen(true);
    } catch (error) {
      const message =
        error instanceof ApiError
          ? error.message
          : "Something went wrong while predicting yield. Please try again.";
      setErrorMessage(message);
    }
  }

  function onInvalid() {
    setErrorMessage(
      advancedMode
        ? "Please fill in all fields with valid values before submitting."
        : "Choose a crop, season, state, and farm area to get a quick estimate.",
    );
  }

  return (
    <>
      <Modal
        isOpen={isOpen}
        returnFocusRef={submitRef}
        onClose={() => setIsOpen(false)}
        component={
          <YieldResultCard
            data={data}
            featureImportance={featureImportance}
            inputs={submittedInputs}
            confidence={confidence}
            unavailableMessage={unavailableMessage}
            onClose={() => setIsOpen(false)}
          />
        }
      />

      <PredictorShell
        title="Yield estimate"
        subtitle="Choose your crop, season, state, and farm size. We will estimate how much you might harvest per hectare."
        bannerTitle="Quick estimate"
        bannerContent={
          <>
            Select your crop, season, state, and farm size. We use typical
            production, fertilizer, and pesticide values unless you switch to
            your own farm data.
          </>
        }
      >
        <Form {...form}>
          <form
            onSubmit={handleSubmit(onSubmit, onInvalid)}
            className="space-y-5"
          >
            <div className="flex flex-wrap gap-2 rounded-xl bg-muted p-1">
              <Button
                type="button"
                variant={!advancedMode ? "default" : "ghost"}
                size="sm"
                className="flex-1"
                onClick={() => advancedMode && toggleAdvancedMode()}
              >
                Quick estimate
              </Button>
              <Button
                type="button"
                variant={advancedMode ? "default" : "ghost"}
                size="sm"
                className="flex-1"
                onClick={() => !advancedMode && toggleAdvancedMode()}
              >
                My farm data
              </Button>
            </div>

            <CustomDropDown
              control={form.control}
              name="Crop"
              label="Crop"
              description="What you are growing"
              placeholder="Search crops…"
              options={crop_labels}
            />
            <CustomDropDown
              control={form.control}
              name="Season"
              label="Season"
              description="Growing season (Kharif, Rabi, etc.)"
              placeholder="Search seasons…"
              options={season_labels}
            />
            <CustomDropDown
              control={form.control}
              name="State"
              label="State"
              description="Where the crop is grown"
              placeholder="Search states…"
              options={state_labels}
            />
            <CustomFormField
              control={form.control}
              name="Area"
              label="Farm area (hectares)"
              description="Total cultivated area for this crop"
              placeholder="e.g. 5"
              type="number"
            />

            <div className="flex flex-wrap items-center gap-3">
              {!advancedMode && (
                <p className="text-xs text-muted-foreground">
                  Production, fertilizer, and pesticide use typical values based on your area.
                </p>
              )}
            </div>

            {advancedMode && (
              <div className="grid grid-cols-1 gap-4">
                <CustomFormField
                  control={form.control}
                  name="Production"
                  label="Total production (tonnes)"
                  description="Expected harvest across the whole farm"
                  placeholder="e.g. 12000"
                  type="number"
                />
                <CustomFormField
                  control={form.control}
                  name="Fertilizer"
                  label="Fertilizer used (kg)"
                  description="Total fertilizer applied this season"
                  placeholder="e.g. 250000"
                  type="number"
                />
                <CustomFormField
                  control={form.control}
                  name="Pesticide"
                  label="Pesticide used (litres or kg)"
                  description="Total pesticide applied this season"
                  placeholder="e.g. 10000"
                  type="number"
                />
              </div>
            )}

            {errorMessage && (
              <div
                className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive"
                role="alert"
              >
                {errorMessage}
              </div>
            )}

            <Button ref={submitRef} type="submit" disabled={isSubmitting} className="w-full">
              {isSubmitting ? (
                <>
                  <Spinner className="mr-2" />
                  Working…
                </>
              ) : (
                "Get yield estimate"
              )}
            </Button>
          </form>
        </Form>
      </PredictorShell>
    </>
  );
};

export default Page;
