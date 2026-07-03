import { StaticImageData } from "next/image";
import iam from "@/public/crop_price_prediction.jpeg";

export interface PredictorToolCard {
  title: string;
  description: string;
  imageUrl: string | StaticImageData;
  predictorUrl: string;
}

export const PREDICTOR_TOOLS: PredictorToolCard[] = [
  {
    title: "Crop recommendation",
    description: "Find which crop fits your soil and weather.",
    imageUrl: "https://miro.medium.com/v2/resize:fit:1400/0*k-lYNf3gZ1M2u6AN",
    predictorUrl: "crop-recommendation",
  },
  {
    title: "Yield estimate",
    description: "See how much you might harvest per hectare.",
    imageUrl:
      "https://www.shutterstock.com/image-photo/money-bag-hand-farmer-on-600nw-1906248070.jpg",
    predictorUrl: "yield-predction",
  },
  {
    title: "Market price",
    description: "Get a price estimate for your crop at the mandi.",
    imageUrl: iam,
    predictorUrl: "price-prediction",
  },
  {
    title: "Plant disease check",
    description: "Upload a leaf photo to check for disease.",
    imageUrl:
      "https://www.planetnatural.com/wp-content/uploads/2012/12/anthracnose-1.jpg",
    predictorUrl: "crop-disease-predction",
  },
];

export function predictorPath(slug: string): string {
  return `/predictors/${slug}`;
}
