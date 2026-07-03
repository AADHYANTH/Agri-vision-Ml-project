"use client";

import { useEffect, useRef } from "react";
import * as d3 from "d3";

export interface FeatureImportanceItem {
  feature: string;
  importance: number;
}

interface FeatureImportanceChartProps {
  data: FeatureImportanceItem[];
}

const FeatureImportanceChart = ({ data }: FeatureImportanceChartProps) => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || data.length === 0) {
      return;
    }

    container.innerHTML = "";

    const margin = { top: 8, right: 16, bottom: 8, left: 120 };
    const barHeight = 28;
    const height = data.length * barHeight + margin.top + margin.bottom;
    const width = container.clientWidth || 360;

    const svg = d3
      .select(container)
      .append("svg")
      .attr("width", width)
      .attr("height", height);

    const x = d3
      .scaleLinear()
      .domain([0, d3.max(data, (item: FeatureImportanceItem) => item.importance) ?? 1])
      .range([0, width - margin.left - margin.right]);

    const y = d3
      .scaleBand()
      .domain(data.map((item: FeatureImportanceItem) => item.feature))
      .range([margin.top, height - margin.bottom])
      .padding(0.25);

    const chart = svg
      .append("g")
      .attr("transform", `translate(${margin.left},0)`);

    chart
      .selectAll("rect")
      .data(data)
      .join("rect")
      .attr("x", 0)
      .attr("y", (item: FeatureImportanceItem) => y(item.feature) ?? 0)
      .attr("height", y.bandwidth())
      .attr("width", (item: FeatureImportanceItem) => x(item.importance))
      .attr("fill", "#2D5A42")
      .attr("rx", 4);

    chart
      .selectAll("text.label")
      .data(data)
      .join("text")
      .attr("class", "label")
      .attr("x", -8)
      .attr("y", (item: FeatureImportanceItem) => (y(item.feature) ?? 0) + y.bandwidth() / 2)
      .attr("dy", "0.35em")
      .attr("text-anchor", "end")
      .attr("fill", "#2C2419")
      .attr("font-size", 12)
      .text((item: FeatureImportanceItem) => item.feature);

    chart
      .selectAll("text.value")
      .data(data)
      .join("text")
      .attr("class", "value")
      .attr("x", (item: FeatureImportanceItem) => x(item.importance) + 6)
      .attr("y", (item: FeatureImportanceItem) => (y(item.feature) ?? 0) + y.bandwidth() / 2)
      .attr("dy", "0.35em")
      .attr("fill", "#B8860B")
      .attr("font-size", 11)
      .text((item: FeatureImportanceItem) => `${Math.round(item.importance * 100)}%`);
  }, [data]);

  if (data.length === 0) {
    return null;
  }

  return (
    <div className="mt-4">
      <h3 className="mb-2 text-sm font-semibold text-foreground">
        What mattered most in training
      </h3>
      <p className="mb-3 text-xs text-muted-foreground">
        These factors were important across all training examples, not only for your input.
      </p>
      <div ref={containerRef} className="w-full" />
    </div>
  );
};

export default FeatureImportanceChart;
