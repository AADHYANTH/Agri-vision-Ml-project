import { ApiError, apiFetch } from "@/lib/apiClient";

describe("apiFetch", () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    jest.useFakeTimers();
    jest.replaceProperty(process, "env", {
      ...process.env,
      NODE_ENV: "production",
      NEXT_PUBLIC_API_URL: "http://api.test/",
    });
  });

  afterEach(() => {
    jest.useRealTimers();
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it("returns parsed JSON on success", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ prediction: 1 }),
    });

    const result = await apiFetch<{ prediction: number }>("/api/recommend", {
      method: "POST",
      body: { Nitrogen: 2 },
    });

    expect(result).toEqual({ prediction: 1 });
    expect(global.fetch).toHaveBeenCalledWith(
      "http://api.test/api/recommend",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ Nitrogen: 2 }),
      }),
    );
  });

  it("uses the same-origin proxy in development even with an API origin configured", async () => {
    jest.replaceProperty(process, "env", { ...process.env, NODE_ENV: "development" });
    global.fetch = jest.fn().mockResolvedValue(
      Response.json({ prediction: 1250 }),
    );

    await expect(apiFetch("/api/price", { method: "POST" })).resolves.toEqual({
      prediction: 1250,
    });
    expect(global.fetch).toHaveBeenCalledWith(
      "/api/price",
      expect.objectContaining({ method: "POST" }),
    );
  });

  it("explains how to recover from a local proxy failure", async () => {
    jest.replaceProperty(process, "env", { ...process.env, NODE_ENV: "development" });
    global.fetch = jest.fn().mockResolvedValue(
      new Response("Internal Server Error", { status: 500 }),
    );

    await expect(apiFetch("/api/recommend")).rejects.toEqual(
      new ApiError(
        500,
        "Could not reach the prediction service. Check that the FastAPI backend is running.",
      ),
    );
  });

  it("reports a network failure as an API error", async () => {
    global.fetch = jest.fn().mockRejectedValue(new TypeError("Failed to fetch"));

    await expect(apiFetch("/api/recommend")).rejects.toEqual(
      new ApiError(0, "Could not reach the prediction service. Please try again."),
    );
  });

  it("throws ApiError with server detail on non-ok responses", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 422,
      statusText: "Unprocessable Entity",
      json: async () => ({ detail: "Invalid value" }),
    });

    await expect(apiFetch("/api/recommend")).rejects.toEqual(
      new ApiError(422, "Invalid value"),
    );
  });

  it("throws ApiError when the request times out", async () => {
    global.fetch = jest.fn().mockImplementation((_url, init) => {
      return new Promise((_, reject) => {
        init?.signal?.addEventListener("abort", () => {
          reject(new DOMException("The operation was aborted.", "AbortError"));
        });
      });
    });

    const assertion = expect(
      apiFetch("/api/recommend", { timeout: 100 }),
    ).rejects.toEqual(new ApiError(0, "Request timed out"));

    await jest.advanceTimersByTimeAsync(100);
    await assertion;
  });

  it("sends FormData without forcing a JSON content type", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ prediction: "healthy" }),
    });

    const formData = new FormData();
    formData.append("file", new Blob(["test"], { type: "image/png" }), "leaf.png");

    await apiFetch("/api/disease", { method: "POST", body: formData });

    const [, init] = (global.fetch as jest.Mock).mock.calls[0];
    expect(init.body).toBe(formData);
    expect(new Headers(init.headers).get("Content-Type")).toBeNull();
  });
});
