import {
  CalendarDays,
  Clock3,
  FileText,
  FlaskConical,
  NotebookPen,
  Pill,
  Wallet,
} from "lucide-react";
import { useMemo, useState } from "react";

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
const typeLabels: Record<TimelineEventType, string> = {
  appointment: "Appointments",
  test_scan: "Tests/scans",
  prescription: "Prescriptions",
  document: "Documents",
  note: "Notes",
  expense: "Expenses",
};
const tiltByType: Record<TimelineEventType, string> = {
  appointment: "rotate-[-0.4deg]",
  test_scan: "rotate-[0.3deg]",
  prescription: "rotate-[-0.3deg]",
  document: "rotate-[0.2deg]",
  note: "rotate-[-0.2deg]",
  expense: "rotate-[0.4deg]",
};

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
  const [activeType, setActiveType] = useState<"all" | TimelineEventType>("all");
  const filteredItems = useMemo(
    () => (activeType === "all" ? items : items.filter((item) => item.type === activeType)),
    [items, activeType],
  );

  const grouped = useMemo(
    () =>
      filteredItems.reduce<Record<string, Record<string, TimelineItem[]>>>((accumulator, item) => {
        const monthKey = getGroupLabel(item.date);
        const dayKey = getDayGroupLabel(item.date);
        accumulator[monthKey] = accumulator[monthKey] ?? {};
        accumulator[monthKey][dayKey] = accumulator[monthKey][dayKey] ?? [];
        accumulator[monthKey][dayKey].push(item);
        return accumulator;
      }, {}),
    [filteredItems],
  );

  if (items.length === 0) {
    return (
      <article className="rounded-lg border p-4">
        <h3 className="mb-3 text-lg font-semibold">Timeline</h3>
        <p className="text-sm text-slate-500">No timeline events yet.</p>
      </article>
    );
  }

  return (
    <article className="rounded-lg border p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-lg font-semibold">Timeline</h3>
        <span className="text-xs text-slate-500">{filteredItems.length} item(s)</span>
      </div>
      <div className="mb-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setActiveType("all")}
          className={`rounded-full border px-3 py-1 text-xs ${
            activeType === "all" ? "border-slate-700 bg-slate-700 text-white" : "border-slate-300 bg-white text-slate-700"
          }`}
        >
          All
        </button>
        {(Object.keys(typeLabels) as TimelineEventType[]).map((type) => (
          <button
            key={type}
            type="button"
            onClick={() => setActiveType(type)}
            className={`rounded-full border px-3 py-1 text-xs ${
              activeType === type
                ? "border-slate-700 bg-slate-700 text-white"
                : "border-slate-300 bg-white text-slate-700"
            }`}
          >
            {typeLabels[type]}
          </button>
        ))}
      </div>
      {filteredItems.length === 0 && (
        <p className="mb-2 text-sm text-slate-500">No timeline events for this filter.</p>
      )}
      <div className="space-y-5">
        {Object.entries(grouped).map(([month, dayGroups]) => (
          <section key={month}>
            <h4 className="mb-2 text-sm font-semibold text-slate-600">{month}</h4>
            <div className="space-y-4">
              {Object.entries(dayGroups).map(([day, dayItems]) => (
                <section key={day} className="relative pl-8">
                  <span className="absolute bottom-0 left-3 top-0 w-0.5 border-l-2 border-slate-300/80" />
                  <div className="relative mb-2 rounded-lg border border-slate-300 bg-[#fbf8f2] px-3 py-2">
                    <span className="absolute left-[-22px] top-1/2 h-4 w-4 -translate-y-1/2 rounded-full border border-dotted border-slate-300 bg-white" />
                    <span className="absolute left-[-10px] top-1/2 h-3 w-3 -translate-y-1/2 rounded-bl-md border-b-2 border-l-2 border-dotted border-slate-300" />
                    <h5 className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                      {day} ({dayItems.length})
                    </h5>
                  </div>
                  <ul className="space-y-2">
                    {dayItems.map((item) => {
                      const Icon = iconByType[item.type] ?? Clock3;
                      return (
                        <li
                          key={item.id}
                          className={`relative flex items-start gap-3 rounded-xl border-2 border-dashed border-slate-300 bg-white/95 p-3 shadow-sm ${tiltByType[item.type]}`}
                        >
                          <span className="absolute left-[-10px] top-5 h-3 w-3 rounded-bl-md border-b-2 border-l-2 border-dotted border-slate-300" />
                          <span className="rounded-full border border-slate-300 bg-[#fbf8f2] p-2 text-slate-700">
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
