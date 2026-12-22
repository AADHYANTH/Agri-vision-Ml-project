export interface PredictorToolCard {
  title: string;
  description: string;
  imageUrl: string;
  predictorUrl: string;
}

export const PREDICTOR_TOOLS: PredictorToolCard[] = [
  {
    title: "Crop recommendation",
    description: "Find which crop fits your soil and weather.",
    imageUrl: "/images/crop-recommendation.jpg",
    predictorUrl: "crop-recommendation",
  },
  {
    title: "Yield estimate",
    description: "See how much you might harvest per hectare.",
    imageUrl: "/images/yield-estimate.jpg",
    predictorUrl: "yield-predction",
  },
  {
    title: "Market price",
    description: "Get a price estimate for your crop at the mandi.",
    imageUrl: "/images/market-price.jpeg",
    predictorUrl: "price-prediction",
  },
  {
    title: "Plant disease check",
    description: "Upload a leaf photo to check for disease.",
    imageUrl: "/images/plant-disease.jpg",
    predictorUrl: "crop-disease-predction",
  },
];

export function predictorPath(slug: string): string {
  return `/predictors/${slug}`;
}
