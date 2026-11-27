export function catalogSubjects(config, legacySubject) {
  return config.subjects || [legacySubject];
}

export function catalogAttachmentMatches(name, config) {
  if (typeof name !== "string") return false;
  if (name === config.filename) return true;
  const prefix = config.datedAttachmentPrefix;
  if (!prefix || !name.startsWith(prefix)) return false;
  const suffix = name.slice(prefix.length);
  if (!/^\d{4}-\d{2}-\d{2}\.xlsx$/.test(suffix)) return false;
  const date = suffix.slice(0, 10), parsed = new Date(`${date}T00:00:00Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date;
}
