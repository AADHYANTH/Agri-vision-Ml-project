const DEFAULT_TIMEOUT_MS = 120_000;

function unavailableMessage(): string {
  return process.env.NODE_ENV === "development"
    ? "Could not reach the prediction service. Check that the FastAPI backend is running."
    : "Could not reach the prediction service. Please try again.";
}

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

type ApiFetchOptions = Omit<RequestInit, "body"> & {
  body?: unknown;
  timeout?: number;
};

function getBaseUrl(): string {
  if (process.env.NODE_ENV === "development") return "";

  const baseURL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";
  return baseURL.replace(/\/$/, "");
}

async function parseErrorMessage(response: Response): Promise<string> {
  try {
    const errorBody = await response.json();
    if (typeof errorBody.detail === "string") {
      return errorBody.detail;
    }
    if (typeof errorBody.message === "string") {
      return errorBody.message;
    }
    if (errorBody.detail !== undefined) {
      return JSON.stringify(errorBody.detail);
    }
  } catch {
    // The local proxy may return a non-JSON response if the backend is offline.
  }
  if (process.env.NODE_ENV === "development" && response.status >= 500) {
    return unavailableMessage();
  }
  return response.statusText || "Request failed";
}

export async function apiFetch<T>(
  path: string,
  options: ApiFetchOptions = {},
): Promise<T> {
  const { body, timeout = DEFAULT_TIMEOUT_MS, headers, ...rest } = options;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);

  const url = `${getBaseUrl()}${path.startsWith("/") ? path : `/${path}`}`;
  const requestHeaders = new Headers(headers);

  let fetchBody: BodyInit | undefined;
  if (body instanceof FormData) {
    fetchBody = body;
  } else if (body !== undefined) {
    requestHeaders.set("Content-Type", "application/json");
    fetchBody = JSON.stringify(body);
  }

  try {
    const response = await fetch(url, {
      ...rest,
      headers: requestHeaders,
      body: fetchBody,
      signal: controller.signal,
    });

    if (!response.ok) {
      const message = await parseErrorMessage(response);
      throw new ApiError(response.status, message);
    }

    if (response.status === 204) {
      return undefined as T;
    }

    return (await response.json()) as T;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new ApiError(0, "Request timed out");
    }
    if (error instanceof TypeError) {
      throw new ApiError(0, unavailableMessage());
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}
