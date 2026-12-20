import { HeroSection } from "@/components/hero-section";
import { ProductShowcase } from "@/components/product-showcase";
import { ServiceHighlights } from "@/components/service-highlights";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col px-6 sm:px-10 lg:px-16">
      <HeroSection />
      <ServiceHighlights />
      <ProductShowcase />
    </main>
  );
}
