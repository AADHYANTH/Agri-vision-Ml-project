import { cn } from "@/lib/utils";
import { bodyFont, displayFont } from "@/lib/fontsCustom";
import Image from "next/image";
import HomePageMainHeader from "@/components/HomePageMainHeader";
import HomeToolsSection from "@/components/HomeToolsSection";
import Footer from "@/components/Footer";

export default async function Home() {
  return (
    <main className={cn("min-h-dvh bg-background", bodyFont.className)}>
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-background via-background to-secondary/10" />
        <div className="container relative mx-auto grid min-h-[85dvh] items-center gap-10 px-4 py-12 lg:grid-cols-2 lg:py-20">
          <HomePageMainHeader />
          <div className="relative mx-auto w-full max-w-xl">
            <div className="overflow-hidden rounded-2xl border border-border shadow-lg">
              <Image
                width={808}
                height={556}
                priority
                unoptimized
                src="/images/homepage-hero.jpg"
                alt="Digital farming icons over a green crop field"
                className="h-auto w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      <HomeToolsSection />

      <section className="border-t border-border bg-card py-16">
        <div className="container mx-auto max-w-3xl px-4 text-center">
          <h2 className={cn("text-2xl font-semibold text-foreground sm:text-3xl", displayFont.className)}>
            How it works
          </h2>
          <ol className="mt-10 space-y-6 text-left sm:mx-auto sm:max-w-lg">
            {[
              "Click Get started to explore the tools.",
              "Open the tool you need — crop, yield, price, or disease.",
              "Enter your details or upload a photo, then read your result.",
            ].map((step, i) => (
              <li key={step} className="flex gap-4">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary font-data text-sm font-medium text-primary-foreground">
                  {i + 1}
                </span>
                <p className="pt-1 text-muted-foreground">{step}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <Footer />
    </main>
  );
}
