import Navbar from "@/components/NavBar";

export default async function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <Navbar />
      <main className="flex-1 p-4 sm:p-8">{children}</main>
    </div>
  );
}
