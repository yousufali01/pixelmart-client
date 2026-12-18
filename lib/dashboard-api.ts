"use client";

import * as React from "react";

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  meta?: {
    page?: number;
    limit?: number;
    total?: number;
    totalPages?: number;
    statusCounts?: Record<string, number>;
  };
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status = 500) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<ApiResponse<T>> {
  const isFormData = typeof FormData !== "undefined" && options.body instanceof FormData;
  const headers = new Headers(options.headers);
  if (!isFormData && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const res = await fetch(`/api/v1${path}`, {
    ...options,
    headers,
    credentials: "include",
    cache: "no-store",
  });

  let payload: Partial<ApiResponse<T>> | null = null;
  try {
    payload = (await res.json()) as Partial<ApiResponse<T>>;
  } catch {
    payload = null;
  }

  if (!res.ok || payload?.success === false) {
    throw new ApiError(
      payload?.message || `Request failed (${res.status})`,
      res.status
    );
  }

  return {
    success: true,
    data: (payload?.data ?? payload) as T,
    message: payload?.message,
    meta: payload?.meta,
  };
}

/**
 * Fetches the first succeeding endpoint from a list of candidate paths.
 * Useful when a resource can live at e.g. `/orders/my` or `/orders`.
 */
export async function apiGetFirst<T>(paths: string[]): Promise<ApiResponse<T>> {
  let lastError: unknown;
  for (const path of paths) {
    try {
      return await apiRequest<T>(path, { method: "GET" });
    } catch (err) {
      lastError = err;
      if (err instanceof ApiError && err.status !== 404) {
        throw err;
      }
    }
  }
  throw lastError instanceof Error ? lastError : new ApiError("Endpoint unavailable", 404);
}

export function extractArray<T = Record<string, unknown>>(data: unknown): T[] {
  if (Array.isArray(data)) return data as T[];
  if (data && typeof data === "object") {
    const obj = data as Record<string, unknown>;
    for (const key of ["items", "data", "rows", "results", "orders", "products", "users", "reviews", "downloads", "applications", "payments", "transactions"]) {
      if (Array.isArray(obj[key])) return obj[key] as T[];
    }
  }
  return [];
}

export function getId(item: Record<string, unknown>): string {
  return String(item._id ?? item.id ?? "");
}

export function formatMoney(value: unknown): string {
  const num = Number(value ?? 0);
  if (Number.isNaN(num)) return "$0.00";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
}

export function formatDate(value: unknown): string {
  if (!value) return "—";
  const d = new Date(String(value));
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}
