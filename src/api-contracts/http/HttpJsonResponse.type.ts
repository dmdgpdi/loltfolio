import type { NextResponse } from "next/server";

/** @description 각 HTTP 상태에 대응하는 JSON 본문을 상태로 좁힐 수 있는 응답 타입이다. */
export type HttpJsonResponse<Bodies> = {
  [Status in keyof Bodies & number]: NextResponse<Bodies[Status]> & {
    readonly status: Status;
  };
}[keyof Bodies & number];
