const ERSATZ: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Text sicher in HTML einsetzen. */
export const esc = (s: string): string => s.replace(/[&<>"']/g, (c) => ERSATZ[c]);
