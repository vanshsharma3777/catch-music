export function groupByDay<T extends { playedAt: string }>(items: T[]) {
  const dayStart = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const today = dayStart(new Date());
  const DAY = 86_400_000;
  const groups: { label: string; items: T[] }[] = [];

  for (const it of items) {
    const t = dayStart(new Date(it.playedAt));
    const label = t >= today ? "Today" : t >= today - DAY ? "Yesterday" : t >= today - 6 * DAY ? "This week" : "Earlier";
    const last = groups[groups.length - 1];
    if (last && last.label === label) last.items.push(it);
    else groups.push({ label, items: [it] });
  }
  return groups;
}