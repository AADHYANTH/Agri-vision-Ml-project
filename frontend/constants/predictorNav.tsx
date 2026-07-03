"use client";

import { PiPlantFill } from "react-icons/pi";
import { FaDisease } from "react-icons/fa6";
import { AiOutlineRise } from "react-icons/ai";
import { TbBrandCashapp } from "react-icons/tb";
import { PREDICTOR_TOOLS, predictorPath } from "@/constants/predictorTools";

const ICONS: Record<string, React.ReactNode> = {
  "crop-recommendation": <PiPlantFill className="text-md" />,
  "crop-disease-predction": <FaDisease className="text-md" />,
  "yield-predction": <AiOutlineRise className="text-md" />,
  "price-prediction": <TbBrandCashapp className="text-md" />,
};

export interface PredictorNavItem {
  url: string;
  name: string;
  icon: React.ReactNode;
}

export const PredictorNavList: PredictorNavItem[] = PREDICTOR_TOOLS.map((tool) => ({
  name: tool.title,
  url: predictorPath(tool.predictorUrl),
  icon: ICONS[tool.predictorUrl],
}));
