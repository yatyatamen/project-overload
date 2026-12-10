export type AnnouncementSections = {
  situation: string;
  investigationFocus: string;
  departmentCoordination: string;
  objective: string;
};

const headings = {
  en: [
    "SITUATION",
    "INVESTIGATION FOCUS",
    "DEPARTMENT COORDINATION",
    "OBJECTIVE",
  ],
  zh: ["情況", "調查重點", "部門協作", "目標"],
} as const;

const sectionKeys = [
  "situation",
  "investigationFocus",
  "departmentCoordination",
  "objective",
] as const;

export function formatAnnouncement(
  sections: AnnouncementSections,
  language: "en" | "zh",
) {
  return sectionKeys
    .map((key, index) => {
      const separator = language === "en" ? ":" : "：";
      return `${headings[language][index]}${separator}\n${sections[key].trim()}`;
    })
    .join("\n\n");
}

export function parseAnnouncement(
  body: string,
  language: "en" | "zh",
): AnnouncementSections | null {
  const paragraphs = body.trim().split(/\n{2,}/);
  if (paragraphs.length !== sectionKeys.length) return null;

  const values: string[] = [];
  for (const [index, paragraph] of paragraphs.entries()) {
    const separator = language === "en" ? ":" : "：";
    const prefix = `${headings[language][index]}${separator}\n`;
    if (!paragraph.startsWith(prefix)) return null;
    const value = paragraph.slice(prefix.length).trim();
    if (!value) return null;
    values.push(value);
  }

  return Object.fromEntries(
    sectionKeys.map((key, index) => [key, values[index]]),
  ) as AnnouncementSections;
}

export function hasStructuredAnnouncement(body: unknown, language: "en" | "zh") {
  return typeof body === "string" && parseAnnouncement(body, language) !== null;
}

export function containsPrivateClueReference(value: unknown) {
  return (
    typeof value === "string" &&
    /(^|[^A-Z0-9])C[\s-]*31([^A-Z0-9]|$)/i.test(value)
  );
}
