/** Report sections in order; used by the report body and the "On this page" index. */
export const reportSections = [
  { id: "summary", title: "Summary" },
  { id: "next-steps", title: "Next steps" },
  { id: "buying-signals", title: "Buying signals" },
  { id: "objections", title: "Objections" },
  { id: "pain-points", title: "Pain points & needs" },
  { id: "missed-opportunities", title: "Missed opportunities" },
  { id: "competitors", title: "Competitor mentions" },
  { id: "rep-performance", title: "Rep performance" },
  { id: "follow-up", title: "Follow-up email" },
  { id: "transcript", title: "Transcript" },
] as const;

export type SectionId = (typeof reportSections)[number]["id"];
