import {
  CalendarDays,
  Clock3,
  FileText,
  FlaskConical,
  NotebookPen,
  Pill,
  Wallet,
} from "lucide-react";

export type TimelineEventType =
  | "appointment"
  | "test_scan"
  | "prescription"
  | "document"
  | "note"
  | "expense";

export type TimelineItem = {
  id: string;
  title: string;
  subtitle: string;
  date: string;
  type: TimelineEventType;
  statusLabel?: string;
  statusClassName?: string;
};

const eventIconClass = "h-4 w-4";
const iconByType = {
  appointment: CalendarDays,
  test_scan: FlaskConical,
  prescription: Pill,
  document: FileText,
  note: NotebookPen,
  expense: Wallet,
} as const;

function getGroupLabel(date: string) {
  return new Date(date).toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  });
}

function getDayGroupLabel(date: string) {
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return date;
  return parsed.toLocaleDateString(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getDateLabel(date: string) {
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return date;
  return parsed.toLocaleString();
}

export function TimelineView({ items }: { items: TimelineItem[] }) {
  if (items.length === 0) {
    return (
      <article className="rounded-lg border p-4">
        <h3 className="mb-3 text-lg font-semibold">Timeline</h3>
        <p className="text-sm text-slate-500">No timeline events yet.</p>
      </article>
    );
  }

  const grouped = items.reduce<Record<string, Record<string, TimelineItem[]>>>((accumulator, item) => {
    const monthKey = getGroupLabel(item.date);
    const dayKey = getDayGroupLabel(item.date);
    accumulator[monthKey] = accumulator[monthKey] ?? {};
    accumulator[monthKey][dayKey] = accumulator[monthKey][dayKey] ?? [];
    accumulator[monthKey][dayKey].push(item);
    return accumulator;
  }, {});

  return (
    <article className="rounded-lg border p-4">
      <h3 className="mb-3 text-lg font-semibold">Timeline</h3>
      <div className="space-y-5">
        {Object.entries(grouped).map(([month, dayGroups]) => (
          <section key={month}>
            <h4 className="mb-2 text-sm font-semibold text-slate-600">{month}</h4>
            <div className="space-y-4">
              {Object.entries(dayGroups).map(([day, dayItems]) => (
                <section key={day} className="relative pl-8">
                  <span className="absolute left-3 top-0 bottom-0 w-px bg-slate-300" />
                  <div className="relative mb-2 rounded-md border bg-slate-50 px-3 py-2">
                    <span className="absolute left-[-22px] top-1/2 h-4 w-4 -translate-y-1/2 rounded-full border border-slate-300 bg-white" />
                    <span className="absolute left-[-10px] top-1/2 h-px w-3 -translate-y-1/2 bg-slate-300" />
                    <h5 className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                      {day} ({dayItems.length})
                    </h5>
                  </div>
                  <ul className="space-y-2">
                    {dayItems.map((item) => {
                      const Icon = iconByType[item.type] ?? Clock3;
                      return (
                        <li key={item.id} className="relative flex items-start gap-3 rounded-md border bg-white p-3">
                          <span className="absolute left-[-22px] top-5 h-px w-3 bg-slate-300" />
                          <span className="rounded-full border bg-slate-50 p-2 text-slate-700">
                            <Icon className={eventIconClass} />
                          </span>
                          <div className="min-w-0">
                            <p className="font-medium">{item.title}</p>
                            {item.statusLabel && (
                              <p className="mt-1">
                                <span
                                  className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${item.statusClassName ?? "border-slate-200 bg-slate-50 text-slate-700"}`}
                                >
                                  {item.statusLabel}
                                </span>
                              </p>
                            )}
                            <p className="text-sm text-slate-600">
                              {getDateLabel(item.date)} • {item.subtitle}
                            </p>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))}
            </div>
          </section>
        ))}
      </div>
    </article>
  );
}
