"use client";

import FileDropUpload from "@/components/customFormComponents/FileDropUpload";
import PredictorShell from "@/components/ui/PredictorShell";

const Page = () => {
  return (
    <PredictorShell
      title="Plant disease check"
      subtitle="Upload a clear photo of one affected leaf. Good light and a plain background work best."
      bannerTitle="Photo tips"
      bannerContent={
        <>
          Use daylight if you can. Fill the frame with a single leaf. Only JPEG
          or PNG files under 5 MB are accepted.
        </>
      }
    >
      <FileDropUpload embedded />
    </PredictorShell>
  );
};

export default Page;
