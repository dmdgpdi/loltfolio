import { PlayerLookupService } from "@/backend/player/application/PlayerLookupService";
import { RiotAccountAdapter } from "@/backend/player/infrastructure/riot/RiotAccountAdapter";
import { PlayerLookupController } from "@/backend/player/presentation/PlayerLookupController";

/** @description Riot 계정 조회 어댑터와 서비스를 검색 API에 연결한다. */
export const playerLookupController = new PlayerLookupController(
  new PlayerLookupService(new RiotAccountAdapter()),
);
