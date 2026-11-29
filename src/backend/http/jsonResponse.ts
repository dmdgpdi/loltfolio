import { NextResponse } from "next/server";

/** @description JSON을 직렬화하면서 실제 응답에 사용한 HTTP 상태 리터럴을 타입에도 유지한다. */
export function jsonResponse<const Status extends number, Body>(
  status: Status,
  body: Body,
  headers?: HeadersInit,
): NextResponse<Body> & { readonly status: Status } {
  const responseHeaders = new Headers(headers);
  responseHeaders.set("Cache-Control", "no-store");
  return NextResponse.json(body, {
    status,
    headers: responseHeaders,
  }) as NextResponse<Body> & { readonly status: Status };
}
