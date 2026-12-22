const hasDatabase = Boolean(
  process.env.DATABASE_URL && !process.env.DATABASE_URL.includes("USER:PASSWORD@HOST")
);
if (process.env.VERCEL_ENV === "production") {
  if (!hasDatabase) throw new Error("Set DATABASE_URL to the Neon pooled URL.");
  const db = new URL(process.env.DATABASE_URL);
  if (!["postgres:", "postgresql:"].includes(db.protocol) || !db.hostname) {
    throw new Error("DATABASE_URL must be a PostgreSQL connection string.");
  }
  const url = new URL(process.env.NEXT_PUBLIC_API_URL || "http://localhost");
  if (url.protocol !== "https:" || url.pathname !== "/" || url.search || url.hash || url.username) {
    throw new Error("Set NEXT_PUBLIC_API_URL to the HTTPS origin of the FastAPI service.");
  }
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  env: { NEXT_PUBLIC_HISTORY_MODE: hasDatabase ? "database" : "browser" },
  async rewrites() {
    if (process.env.NODE_ENV !== "development") return [];

    const apiOrigin =
      process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";
    return [{
      source: "/api/:predictor(recommend|price|yield|disease)",
      destination: `${apiOrigin.replace(/\/+$/, "")}/api/:predictor`,
    }];
  },
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Content-Security-Policy", value: "frame-ancestors 'none'; object-src 'none'; base-uri 'self'" },
      ],
    }];
  },
};

export default nextConfig;
