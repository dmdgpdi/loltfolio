import { playerLookupController } from "@/backend/player/composition/playerLookupController";
import { toPlayerLookupHttpResponse } from "@/backend/player/presentation/toPlayerLookupHttpResponse";

/** @description Riot ID 조회 결과의 성공·실패 계약을 HTTP 응답으로 전달한다. */
export async function GET(request: Request) {
  return toPlayerLookupHttpResponse(await playerLookupController.get(request));
}
