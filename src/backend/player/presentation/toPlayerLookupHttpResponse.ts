import { NextResponse } from "next/server";
import type { PlayerLookupResponse } from "@/api-contracts/player/PlayerLookupResponse.type";

/** @description 상태와 본문 계약을 타입에 유지한 채 실제 HTTP 응답으로 직렬화한다. */
export function toPlayerLookupHttpResponse<
  const Reply extends PlayerLookupResponse,
>(
  reply: Reply,
): Reply extends PlayerLookupResponse
  ? NextResponse<Reply["body"]> & { readonly status: Reply["status"] }
  : never {
  const headers = new Headers({ "Cache-Control": "no-store" });
  if ("retryAfter" in reply && reply.retryAfter !== null) {
    const value = reply.retryAfter;
    if (
      /^\d+$/.test(value) ||
      (Number.isFinite(Date.parse(value)) &&
        new Date(value).toUTCString() === value)
    )
      headers.set("Retry-After", value);
  }

  // NextResponse.json은 숫자 리터럴 상태를 반환 타입에 보존하지 않는다.
  return NextResponse.json(reply.body, {
    status: reply.status,
    headers,
  }) as ReturnType<typeof toPlayerLookupHttpResponse<Reply>>;
}
