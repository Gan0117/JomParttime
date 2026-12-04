import "server-only";
import { NextResponse } from "next/server";
import type { ApiErrorResponse, ApiSuccessResponse } from "@/shared/types/api";

export function ok<T>(data: T, status = 200) {
  return NextResponse.json<ApiSuccessResponse<T>>(
    {
      success: true,
      data,
    },
    { status }
  );
}

export function fail(code: string, message: string, status = 400) {
  return NextResponse.json<ApiErrorResponse>(
    {
      success: false,
      error: {
        code,
        message,
      },
    },
    { status }
  );
}
