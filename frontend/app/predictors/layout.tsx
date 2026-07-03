import Navbar from "@/components/NavBar";
import PredictorSideNavigationBar from "@/components/ui/PredictorSideNavigationBar";

export default async function Layout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-background">
      <Navbar />
      <div className="flex min-h-0 flex-1">
        <PredictorSideNavigationBar />
        <main className="min-w-0 flex-1 overflow-x-hidden overflow-y-auto pb-20 md:pb-4">
          {children}
        </main>
      </div>
    </div>
  );
}
