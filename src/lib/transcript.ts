/** Transcript input limits shared by the client form and (from Milestone 2) the server action. */
export const TRANSCRIPT_MIN_CHARS = 200;
export const TRANSCRIPT_MAX_CHARS = 60_000;
export const TITLE_MAX_CHARS = 120;
export const COMPANY_MAX_CHARS = 120;
export const DEAL_CONTEXT_MAX_CHARS = 1_000;

export function countWords(text: string): number {
  const t = text.trim();
  return t ? t.split(/\s+/).length : 0;
}

export function validateTranscript(text: string): string | undefined {
  const len = text.trim().length;
  if (len === 0) return "Paste a conversation transcript to analyze.";
  if (len < TRANSCRIPT_MIN_CHARS)
    return `This transcript is too short to analyze reliably. Add at least ${TRANSCRIPT_MIN_CHARS} characters.`;
  if (len > TRANSCRIPT_MAX_CHARS)
    return `This transcript is too long. The limit is ${TRANSCRIPT_MAX_CHARS.toLocaleString("en-US")} characters per analysis.`;
}

export function validateTitle(text: string): string | undefined {
  if (text.trim().length > TITLE_MAX_CHARS) return `Use ${TITLE_MAX_CHARS} characters or fewer.`;
}

export function validateCompany(text: string): string | undefined {
  if (text.trim().length > COMPANY_MAX_CHARS) return `Use ${COMPANY_MAX_CHARS} characters or fewer.`;
}

export function validateDealContext(text: string): string | undefined {
  if (text.trim().length > DEAL_CONTEXT_MAX_CHARS)
    return `Use ${DEAL_CONTEXT_MAX_CHARS.toLocaleString("en-US")} characters or fewer.`;
}
