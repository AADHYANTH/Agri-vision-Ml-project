"use client";
import { useRef, useState } from "react";
import PredictorShell from "@/components/ui/PredictorShell";
import { ApiError, apiFetch } from "@/lib/apiClient";
import { savePrediction } from "@/lib/predictions";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form } from "@/components/ui/form";
import { useForm, useWatch } from "react-hook-form";
import CustomDropDown from "@/components/customFormComponents/CustomDropDown";
import Spinner from "@/components/ui/Spinner";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/Modal";
import RecommendationCard from "@/components/cards/RecommendationCard";
import type { FeatureImportanceItem } from "@/components/charts/FeatureImportanceChart";
import { priceDefaults, type PriceOptionField } from "@/constants/priceOptions";
import { getPriceOptions } from "@/lib/priceFilters";

const fieldOrder = ["State", "District", "Market", "Commodity", "Variety", "Grade"] as const;

const formSchema = z.object({
  State: z.string().min(1, "Please select a state"),
  District: z.string().min(1, "Please select a district"),
  Market: z.string().min(1, "Please select a market"),
  Commodity: z.string().min(1, "Please select a commodity"),
  Variety: z.string().min(1, "Please select a variety"),
  Grade: z.string().min(1, "Please select a grade"),
}).superRefine((values, ctx) => {
  const options = getPriceOptions(values);
  for (const field of fieldOrder) {
    if (!values[field] || !options[field].includes(values[field])) {
      if (values[field]) {
        ctx.addIssue({
          code: "custom",
          path: [field],
          message: "Choose an option that matches the preceding selections.",
        });
      }
      break;
    }
  }
});

type PriceFormValues = z.infer<typeof formSchema>;

const Page = () => {
  const form = useForm<PriceFormValues>({
    resolver: zodResolver(formSchema),
    reValidateMode: "onSubmit",
    defaultValues: priceDefaults,
  });
  const [isOpen, setIsOpen] = useState(false);
  const { handleSubmit, formState: { isSubmitting }, setValue, clearErrors } =
    form;
  const [data, setData] = useState(0);
  const [featureImportance, setFeatureImportance] = useState<FeatureImportanceItem[]>([]);
  const [submittedInputs, setSubmittedInputs] = useState<Record<string, unknown>>({});
  const [confidence, setConfidence] = useState<number | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const submitRef = useRef<HTMLButtonElement>(null);

  const selections = useWatch({ control: form.control });
  const options = getPriceOptions(selections);

  function onSelectionChange(field: PriceOptionField) {
    const index = fieldOrder.indexOf(field);
    for (const dependent of fieldOrder.slice(index + 1)) {
      setValue(dependent, "", { shouldDirty: true });
    }
    clearErrors(fieldOrder.slice(index));
    setErrorMessage(null);
  }

  async function onSubmit(values: PriceFormValues) {
    setErrorMessage(null);

    try {
      const responseData = await apiFetch<{
        prediction: number;
        confidence?: number | null;
        feature_importance?: FeatureImportanceItem[];
      }>("/api/price", {
        method: "POST",
        body: values,
      });

      const num = responseData?.prediction;
      if (!Number.isFinite(num) || num <= 0) {
        setErrorMessage("Could not read a price from the server response.");
        return;
      }

      setData(num);
      setFeatureImportance(responseData.feature_importance ?? []);
      setSubmittedInputs(values);
      setConfidence(responseData.confidence ?? null);
      savePrediction({
        type: "PRICE",
        values,
        result: {
          prediction: num,
          feature_importance: responseData.feature_importance ?? [],
        },
        confidence: responseData.confidence ?? null,
      });
      setIsOpen(true);
    } catch (error) {
      const message =
        error instanceof ApiError
          ? error.message
          : "Something went wrong while predicting price. Please try again.";
      setErrorMessage(message);
    }
  }

  function onInvalid() {
    setErrorMessage(
      "Choose values from each dropdown in order: state → district → market → commodity → variety → grade.",
    );
  }

  return (
    <>
      <Modal
        isOpen={isOpen}
        returnFocusRef={submitRef}
        onClose={() => setIsOpen(false)}
        component={
          <RecommendationCard
            data={`₹ ${data.toLocaleString()} / quintal`}
            reportType="PRICE"
            featureImportance={featureImportance}
            inputs={submittedInputs}
            confidence={confidence}
            onClose={() => setIsOpen(false)}
          />
        }
      />
      <PredictorShell
        title="Market price estimate"
        subtitle="Pick your state, district, market, crop, variety, and grade. Options narrow as you go."
        bannerTitle="Guided lookup"
        bannerContent={
          <>
            Submit the prefilled example or choose a location and crop. Each list
            shows options recorded for the selections above it.
          </>
        }
      >
        <Form {...form}>
          <form
            onSubmit={handleSubmit(onSubmit, onInvalid)}
            className="space-y-5"
          >
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Step 1 — Location
            </p>
            <CustomDropDown
              control={form.control}
              name="State"
              label="State"
              description="Where the crop is sold"
              placeholder="Search states…"
              options={options.State}
              onValueChange={() => onSelectionChange("State")}
            />
            <CustomDropDown
              control={form.control}
              name="District"
              label="District"
              description="Filtered by your state"
              placeholder="Search districts…"
              options={options.District}
              onValueChange={() => onSelectionChange("District")}
              emptyMessage="Select a state first"
            />
            <CustomDropDown
              control={form.control}
              name="Market"
              label="Market (mandi)"
              description="Filtered by your district"
              placeholder="Search markets…"
              options={options.Market}
              onValueChange={() => onSelectionChange("Market")}
              emptyMessage="Select a district first"
            />
            <p className="pt-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Step 2 — Crop
            </p>
            <CustomDropDown
              control={form.control}
              name="Commodity"
              label="Commodity"
              description="Crops traded at the selected market"
              placeholder="Search commodities…"
              options={options.Commodity}
              onValueChange={() => onSelectionChange("Commodity")}
              emptyMessage="Select a market first"
            />
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Step 3 — Variety & grade
            </p>
            <CustomDropDown
              control={form.control}
              name="Variety"
              label="Variety"
              description="Varieties recorded for this crop at the selected market"
              placeholder="Search varieties…"
              options={options.Variety}
              onValueChange={() => onSelectionChange("Variety")}
              emptyMessage="Select a commodity first"
            />
            <CustomDropDown
              control={form.control}
              name="Grade"
              label="Grade"
              description="Quality grade for this variety"
              placeholder="Search grades…"
              options={options.Grade}
              onValueChange={() => onSelectionChange("Grade")}
              emptyMessage="Select a variety first"
            />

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
                "Get price estimate"
              )}
            </Button>
          </form>
        </Form>
      </PredictorShell>
    </>
  );
};

export default Page;
