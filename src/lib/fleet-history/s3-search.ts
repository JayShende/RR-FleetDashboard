export const MIN_FLEET_HISTORY_SEARCH_QUERY_LENGTH = 2;
export const MAX_FLEET_HISTORY_SEARCH_RESULTS = 500;

/** Collapses spaces and underscores so partial vehicle numbers still match filenames. */
export function normalizeFleetHistorySearchQuery(query: string): string {
  return query.trim().toLowerCase().replace(/[\s_]+/g, "");
}

/** Matches a captured vehicle filename, ignoring extension, case, spaces, and underscores. */
export function fleetHistoryFileNameMatchesQuery(
  fileName: string,
  query: string,
): boolean {
  const normalizedQuery = normalizeFleetHistorySearchQuery(query);

  if (normalizedQuery.length < MIN_FLEET_HISTORY_SEARCH_QUERY_LENGTH) {
    return false;
  }

  const normalizedName = fileName
    .toLowerCase()
    .replace(/\.json$/i, "")
    .replace(/[\s_]+/g, "");

  return normalizedName.includes(normalizedQuery);
}
