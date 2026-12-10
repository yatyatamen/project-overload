export type ScheduledEvent = {
  event_code: string | null;
  release_minute: number | null;
  released_at: string | null;
};

export function getReleasedEvents<T extends ScheduledEvent>(
  events: T[],
  gameStartedAt: string | null,
) {
  if (!gameStartedAt) return [];

  return events
    .filter(
      (event) =>
        event.event_code !== null &&
        event.released_at !== null,
    )
    .sort(
      (left, right) =>
        Date.parse(left.released_at ?? "") - Date.parse(right.released_at ?? ""),
    );
}
