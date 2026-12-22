"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import PredictionHistoryCard from "@/components/cards/PredictionHistoryCard";
import PageHeader from "@/components/ui/PageHeader";
import { Button } from "@/components/ui/button";
import { bodyFont } from "@/lib/fontsCustom";
import { browserHistoryOnly, loadHistory, type PredictionType, type PredictionsPage } from "@/lib/predictions";
import { cn } from "@/lib/utils";

const FILTERS: Array<{ label: string; value: "ALL" | PredictionType }> = [
  { label: "All", value: "ALL" },
  { label: "Crop", value: "RECOMMENDATION" },
  { label: "Yield", value: "YIELD" },
  { label: "Price", value: "PRICE" },
  { label: "Disease", value: "DISEASE" },
];

export default function DashboardClient() {
  const [filter, setFilter] = useState<"ALL" | PredictionType>("ALL");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<PredictionsPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    loadHistory(page, filter)
      .then((results) => {
        if (active) setData(results);
      })
      .catch(() => {
        if (active) setError("Could not load your past results. Please try again.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [filter, page, retry]);

  function refresh() {
    setLoading(true);
    setError(null);
    setRetry(current => current + 1);
  }

  return (
    <section className={cn("mx-auto max-w-3xl space-y-6", bodyFont.className)}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <PageHeader
          title="Your past results"
          subtitle={browserHistoryOnly
            ? "Your last 50 results are stored in this browser."
            : "This history is linked to this browser. Clearing site data removes access."}
          className="mb-0"
        />
        <Button asChild variant="outline" className="shrink-0">
          <Link href="/predictors">Open a tool</Link>
        </Button>
      </div>

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter by type">
        {FILTERS.map((item) => (
          <Button
            key={item.value}
            type="button"
            size="sm"
            variant={filter === item.value ? "default" : "outline"}
            onClick={() => {
              refresh();
              setFilter(item.value);
              setPage(1);
            }}
          >
            {item.label}
          </Button>
        ))}
      </div>

      {loading && (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, index) => (
            <div
              key={index}
              className="h-36 animate-pulse rounded-2xl bg-muted"
            />
          ))}
        </div>
      )}

      {!loading && error && (
        <div className="rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-destructive">
          <p>{error}</p>
          <Button
            type="button"
            variant="outline"
            className="mt-3"
            onClick={() => refresh()}
          >
            Try again
          </Button>
        </div>
      )}

      {!loading && !error && data?.predictions.length === 0 && (
        <div className="rounded-2xl border border-dashed border-border bg-card p-10 text-center">
          <h2 className="font-display text-xl font-semibold text-foreground">
            No results yet
          </h2>
          <p className="mt-2 text-muted-foreground">
            Run any tool to save your first result here.
          </p>
          <Button asChild className="mt-6">
            <Link href="/predictors">Choose a tool</Link>
          </Button>
        </div>
      )}

      {!loading && !error && data && data.predictions.length > 0 && (
        <>
          <div className="grid gap-4">
            {data.predictions.map((record) => (
              <PredictionHistoryCard key={record.id} record={record} />
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="font-data text-sm text-muted-foreground">
              Page {data.pagination.page} of {data.pagination.totalPages} ·{" "}
              {data.pagination.total} saved
            </p>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => { refresh(); setPage(page - 1); }}
              >
                Previous
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={page >= data.pagination.totalPages}
                onClick={() => { refresh(); setPage(page + 1); }}
              >
                Next
              </Button>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
