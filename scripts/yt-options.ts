/** Gizlilik ve zamanlama bayraklarının tek doğrulama yeri. */
const PRIVACY = ["private", "unlisted", "public"] as const;

export const resolvePublishing = (privacyFlag?: string, schedule?: string) => {
  const wanted = privacyFlag ?? (process.env.YT_DEFAULT_PRIVACY?.trim() || "private");
  const privacy = PRIVACY.find((p) => p === wanted);
  if (!privacy) throw new Error(`Geçersiz gizlilik "${wanted}". private | unlisted | public`);
  if (!schedule) return { privacy, publishAt: undefined };

  const at = new Date(schedule);
  if (!/(Z|[+-]\d{2}:\d{2})$/.test(schedule) || Number.isNaN(at.getTime())) {
    throw new Error(`--schedule saat dilimli ISO tarih olmalı, örn. 2026-12-10T18:00:00+03:00 (gelen: ${schedule})`);
  }
  if (at.getTime() <= Date.now()) throw new Error("--schedule geçmiş bir tarih olamaz.");
  // zamanlanmış yayın YouTube'da yalnızca gizli videoyla çalışır
  return { privacy: "private" as const, publishAt: at.toISOString() };
};
