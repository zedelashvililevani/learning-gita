export function notificationEntryId(data: Record<string, unknown>) {
  const id = data.entryId ?? data.entry_id ?? data.glossary_id ?? data.glossaryId;
  if (typeof id === 'number' && Number.isSafeInteger(id)) return String(id);
  return typeof id === 'string' && /^[\w-]+$/.test(id) ? id : undefined;
}
