import { useQuery } from "@tanstack/react-query";

import { api } from "../api/client";
import type { Location } from "../types";

export const LOCATIONS_KEY = ["locations"] as const;

/** Live map data. Polls every 4s (meets the 5-second freshness requirement). */
export function useLocations() {
  return useQuery({
    queryKey: LOCATIONS_KEY,
    queryFn: api.locations,
    refetchInterval: 4000,
  });
}

/** Currently-free storage locations (excludes the A1 transfer point). */
export function freeStorageLocations(locations: Location[] | undefined): Location[] {
  return (locations ?? []).filter((l) => !l.is_occupied && !l.is_transfer_point);
}
