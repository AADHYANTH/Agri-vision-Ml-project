"use client";
import React, { useEffect, useMemo, useRef, useState } from "react";
import PredictorShell from "@/components/ui/PredictorShell";
import { ApiError, apiFetch } from "@/lib/apiClient";
import { savePrediction } from "@/lib/predictions";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import CustomDropDown from "@/components/customFormComponents/CustomDropDown";
import Spinner from "@/components/ui/Spinner";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/Modal";
import RecommendationCard from "@/components/cards/RecommendationCard";
import type { FeatureImportanceItem } from "@/components/charts/FeatureImportanceChart";
import {
  priceDefaults,
  priceFieldOptions,
} from "@/constants/priceOptions";
import {
  getCommoditiesForState,
  getDistrictsForState,
  getGradesForSelection,
  getMarketsForStateDistrict,
  getVarietiesForStateCommodity,
} from "@/lib/priceFilters";

const formSchema = z.object({
  State: z.string().min(1, "Please select a state"),
  District: z.string().min(1, "Please select a district"),
  Market: z.string().min(1, "Please select a market"),
  Commodity: z.string().min(1, "Please select a commodity"),
  Variety: z.string().min(1, "Please select a variety"),
  Grade: z.string().min(1, "Please select a grade"),
});

type PriceFormValues = z.infer<typeof formSchema>;

const Page = () => {
  const form = useForm<PriceFormValues>({
    resolver: zodResolver(formSchema),
    mode: "onChange",
    defaultValues: priceDefaults,
  });
  const [isOpen, setIsOpen] = useState(false);
  const { handleSubmit, formState: { isSubmitting, errors }, watch, setValue } =
    form;
  const [data, setData] = useState(0);
  const [featureImportance, setFeatureImportance] = useState<FeatureImportanceItem[]>([]);
  const [submittedInputs, setSubmittedInputs] = useState<Record<string, unknown>>({});
  const [confidence, setConfidence] = useState<number | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const state = watch("State");
  const district = watch("District");
  const commodity = watch("Commodity");
  const variety = watch("Variety");

  const districtOptions = useMemo(
    () => getDistrictsForState(state),
    [state],
  );
  const marketOptions = useMemo(
    () => getMarketsForStateDistrict(state, district),
    [state, district],
  );
  const commodityOptions = useMemo(
    () => getCommoditiesForState(state),
    [state],
  );
  const varietyOptions = useMemo(
    () => getVarietiesForStateCommodity(state, commodity),
    [state, commodity],
  );
  const gradeOptions = useMemo(
    () => getGradesForSelection(state, commodity, variety),
    [state, commodity, variety],
  );

  const prevState = useRef(state);
  const prevDistrict = useRef(district);
  const prevCommodity = useRef(commodity);
  const prevVariety = useRef(variety);

  useEffect(() => {
    if (prevState.current !== state) {
      setValue("District", "");
      setValue("Market", "");
      setValue("Commodity", "");
      setValue("Variety", "");
      setValue("Grade", "");
    }
    prevState.current = state;
  }, [state, setValue]);

  useEffect(() => {
    if (prevDistrict.current !== district) {
      setValue("Market", "");
    }
    prevDistrict.current = district;
  }, [district, setValue]);

  useEffect(() => {
    if (prevCommodity.current !== commodity) {
      setValue("Variety", "");
      setValue("Grade", "");
    }
    prevCommodity.current = commodity;
  }, [commodity, setValue]);

  useEffect(() => {
    if (prevVariety.current !== variety) {
      setValue("Grade", "");
    }
    prevVariety.current = variety;
  }, [variety, setValue]);

  async function onSubmit(values: PriceFormValues) {
    setErrorMessage(null);

    try {
      const responseData = await apiFetch<{
        prediction: number;
        confidence?: number;
        feature_importance?: FeatureImportanceItem[];
      }>("/api/price", {
        method: "POST",
        body: values,
      });

      const num = Number(responseData.prediction);
      if (!Number.isFinite(num)) {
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
            Pick your state first. District, market, commodity, and variety lists
            will show only what matches your choices.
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
              options={priceFieldOptions.State}
              errors={errors}
            />
            <CustomDropDown
              control={form.control}
              name="District"
              label="District"
              description="Filtered by your state"
              placeholder="Search districts…"
              options={districtOptions}
              errors={errors}
              isDisabled={!state}
              emptyMessage="Select a state first"
            />
            <CustomDropDown
              control={form.control}
              name="Market"
              label="Market (mandi)"
              description="Filtered by your district"
              placeholder="Search markets…"
              options={marketOptions}
              errors={errors}
              isDisabled={!state || !district}
              emptyMessage="Select a district first"
            />
            <p className="pt-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Step 2 — Crop
            </p>
            <CustomDropDown
              control={form.control}
              name="Commodity"
              label="Commodity"
              description="Crops traded in your state"
              placeholder="Search commodities…"
              options={commodityOptions}
              errors={errors}
              isDisabled={!state}
              emptyMessage="Select a state first"
            />
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Step 3 — Variety & grade
            </p>
            <CustomDropDown
              control={form.control}
              name="Variety"
              label="Variety"
              description="Only varieties recorded for this crop in your state"
              placeholder="Search varieties…"
              options={varietyOptions}
              errors={errors}
              isDisabled={!state || !commodity}
              emptyMessage={
                !state || !commodity
                  ? "Select state and commodity first"
                  : "No varieties for this crop in the selected state"
              }
            />
            <CustomDropDown
              control={form.control}
              name="Grade"
              label="Grade"
              description="Quality grade for this variety"
              placeholder="Search grades…"
              options={gradeOptions}
              errors={errors}
              isDisabled={!state || !commodity || !variety}
              emptyMessage="Select commodity and variety first"
            />

            {errorMessage && (
              <div
                className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive"
                role="alert"
              >
                {errorMessage}
              </div>
            )}

            <Button type="submit" disabled={isSubmitting} className="w-full">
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
