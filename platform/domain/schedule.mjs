// Enumerating UTC minutes avoids inventing a local time during DST gaps.
export function localParts(instant, zone) {
  return Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: zone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(new Date(instant))
      .filter((x) => x.type !== "literal")
      .map((x) => [x.type, x.value]),
  );
}
export function localLabel(instant, zone) {
  return new Intl.DateTimeFormat("zh-CN", {
    timeZone: zone,
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(instant));
}
export function validTime(t) {
  return /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(t);
}
export function within(time, start, end) {
  return start < end
    ? time >= start && time < end
    : time >= start || time < end;
}
export function nextWindow(zone, start, end, after = new Date()) {
  if (!validTime(start) || !validTime(end) || start === end)
    throw Error("请设置有效且不相同的窗口起止时间");
  new Intl.DateTimeFormat("en", { timeZone: zone });
  let cursor = Math.ceil(new Date(after).getTime() / 60000) * 60000;
  for (let i = 0; i < 8 * 24 * 60; i++, cursor += 60000) {
    const p = localParts(cursor, zone);
    if (within(`${p.hour}:${p.minute}`, start, end))
      return new Date(cursor).toISOString();
  }
  throw Error("未来八天没有有效维护窗口");
}
