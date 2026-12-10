import "server-only";

export type PublicWorkflowAnnouncement = {
  event_code: "E16-UPDATE";
  title_en: string;
  title_zh: string;
  body_en: string;
  body_zh: string;
  released_at: string;
  conditional: true;
};

export function toPublicWorkflowAnnouncement(row: {
  event_code: "E16-UPDATE";
  title_en: string;
  title_zh: string;
  message_en: string;
  message_zh: string;
  published_at: string;
}): PublicWorkflowAnnouncement {
  return {
    event_code: row.event_code,
    title_en: row.title_en,
    title_zh: row.title_zh,
    body_en: row.message_en,
    body_zh: row.message_zh,
    released_at: row.published_at,
    conditional: true,
  };
}
