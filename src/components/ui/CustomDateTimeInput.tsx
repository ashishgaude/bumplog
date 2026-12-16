import type { InputHTMLAttributes } from "react";
import { Calendar, Clock3 } from "lucide-react";

type CustomDateTimeInputProps = InputHTMLAttributes<HTMLInputElement>;

export function CustomDateTimeInput({
  className = "",
  type = "datetime-local",
  ...props
}: CustomDateTimeInputProps) {
  const isDateOnly = type === "date";
  const Icon = isDateOnly ? Calendar : Clock3;

  return (
    <div className="relative">
      <input
        {...props}
        type={type}
        className={`w-full rounded-xl border border-slate-300 bg-white px-3 py-2 pr-9 text-sm shadow-sm focus:border-rose-400 focus:outline-none focus:ring-2 focus:ring-rose-100 ${className}`}
      />
      <Icon className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
    </div>
  );
}
