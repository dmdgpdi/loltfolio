import type { HttpJsonResponse } from "@/api-contracts/http/HttpJsonResponse.type";
import type { AnalysisDto } from "@/backend/analysis/application/types/AnalysisDto.type";

/** @description 분석 조회의 상태별 성공 DTO와 공개 오류 본문이다. */
export type AnalysisResponse = HttpJsonResponse<{
  200: AnalysisDto;
  400: { error: { code: "INVALID_ANALYSIS_QUERY"; message: string } };
  404: { error: { code: "ANALYSIS_NOT_FOUND"; message: string } };
  503: { error: { code: "ANALYSIS_READ_FAILED"; message: string } };
  500: {
    error: {
      code: "INTERNAL_ERROR" | "ANALYSIS_CALCULATION_FAILED";
      message: string;
    };
  };
}>;
