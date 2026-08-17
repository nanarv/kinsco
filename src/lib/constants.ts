// Business is Chicago-based — the audit log and daily cron read/write times in this
// zone rather than the server's UTC, so a timestamp matches what staff actually expect.
export const EVENT_TIMEZONE = 'America/Chicago';
