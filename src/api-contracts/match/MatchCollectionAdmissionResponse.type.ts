import type { HttpJsonResponse } from "@/api-contracts/http/HttpJsonResponse.type";
import type { MatchCollectionAdmissionResult } from "@/backend/match/application/types/MatchCollectionAdmissionResult.type";

/** @description 수집 접수 성공과 거절·저장 실패의 상태별 공개 응답이다. */
export type MatchCollectionAdmissionResponse = HttpJsonResponse<{
  202: MatchCollectionAdmissionResult;
  400: { error: { code: "INVALID_COLLECTION_COMMAND" } };
  409: {
    error: {
      code: "COLLECTION_COOLDOWN" | "RIOT_RETRY_RESTRICTED";
      retryAvailableAt: string;
    };
  };
  503: { error: { code: "COLLECTION_ADMISSION_FAILED" } };
  500: { error: { code: "INTERNAL_ERROR" } };
}>;
