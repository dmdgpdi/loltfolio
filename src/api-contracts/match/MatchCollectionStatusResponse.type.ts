import type { HttpJsonResponse } from "@/api-contracts/http/HttpJsonResponse.type";
import type { MatchCollectionJobDto } from "@/backend/match/application/types/MatchCollectionJobDto.type";

/** @description 수집 작업 상태 조회의 상태별 공개 응답이다. */
export type MatchCollectionStatusResponse = HttpJsonResponse<{
  200: MatchCollectionJobDto;
  400: { error: { code: "INVALID_COLLECTION_QUERY" } };
  404: { error: { code: "COLLECTION_JOB_NOT_FOUND" } };
  503: { error: { code: "COLLECTION_READ_FAILED" } };
  500: { error: { code: "INTERNAL_ERROR" } };
}>;
