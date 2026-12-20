export function formatTime12hIST(value: string | number): string {
  if (typeof value === "string") {
    const trimmed = value.trim();
    const hhmmMatch = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(trimmed);
    if (hhmmMatch) {
      const hours24 = Number(hhmmMatch[1]);
      const minutes = hhmmMatch[2];
      if (!Number.isNaN(hours24) && hours24 >= 0 && hours24 <= 23) {
        const period = hours24 >= 12 ? "PM" : "AM";
        const hours12 = hours24 % 12 || 12;
        return `${hours12}:${minutes} ${period}`;
      }
    }
  }

  const date = typeof value === "number" ? new Date(value * 1000) : new Date(value);
  if (Number.isNaN(date.getTime())) {
    return String(value);
  }

  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  })
    .format(date)
    .toUpperCase();
}
