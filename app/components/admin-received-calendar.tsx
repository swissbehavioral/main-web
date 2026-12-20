import { useState } from "react";
import { DayPicker } from "react-day-picker";
import { dateRangeError, isCalendarDate } from "../lib/calendar";
import { Icon } from "./workspace/icon";
import { Sheet } from "./workspace/ui";
const local = (value: string) => new Date(value + "T12:00:00");
const iso = (value: Date) =>
  [
    value.getFullYear(),
    String(value.getMonth() + 1).padStart(2, "0"),
    String(value.getDate()).padStart(2, "0"),
  ].join("-");
const dayLabel = (day: string) =>
  isCalendarDate(day) ? local(day).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "";
export function rangeLabel(from: string, to: string, today: string) {
  if (dateRangeError(from, to, today)) return "Check dates";
  if (!from && !to) return "Any date";
  if (from === to) return from === today ? "Today" : dayLabel(from);
  if (!to) return "From " + dayLabel(from);
  if (!from) return "Through " + dayLabel(to);
  if (to === today) {
    const difference = Math.round((Date.parse(to) - Date.parse(from)) / 86400000) + 1;
    if (difference === 7 || difference === 30) return "Last " + difference + " days";
  }
  return dayLabel(from) + " – " + dayLabel(to);
}

export function AdminReceivedCalendar({
  from = "",
  to = "",
  today,
  onApply,
}: {
  from?: string;
  to?: string;
  today: string;
  onApply: (from: string, to: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [first, setFirst] = useState(from),
    [last, setLast] = useState(to);
  const [month, setMonth] = useState(() => local(today));
  const error = dateRangeError(first, last, today);
  const label = rangeLabel(from, to, today);
  function dates(a: string, b: string) {
    setFirst(a);
    setLast(b);
    if (isCalendarDate(a) && a <= today) setMonth(local(a));
    else if (isCalendarDate(b) && b <= today) setMonth(local(b));
    else setMonth(local(today));
  }
  const start = isCalendarDate(first) && first <= today ? local(first) : undefined,
    end = isCalendarDate(last) && last <= today ? local(last) : undefined;
  return (
    <div className="desk-field desk-range">
      <span>Received</span>
      <button
        type="button"
        className="desk-input"
        aria-label={"Received dates, " + label}
        title={[from, to].filter(Boolean).join(" – ") || label}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => {
          dates(from, to);
          setOpen(true);
        }}
      >
        <Icon name="CalendarBlank" />
        <span>{label}</span>
        <Icon name="CaretDown" />
      </button>
      {open && (
        <Sheet title="Date received" onClose={() => setOpen(false)}>
          <div className="desk-periods">
            {[1, 7, 30].map((days) => {
              const date = local(today);
              date.setDate(date.getDate() - days + 1);
              const a = iso(date);
              return (
                <button
                  type="button"
                  key={days}
                  aria-pressed={first === a && last === today}
                  onClick={() => dates(a, today)}
                >
                  {days === 1 ? "Today" : "Last " + days + " days"}
                </button>
              );
            })}
          </div>
          <div className="desk-range-fields">
            {[
              ["From date", first],
              ["Through date", last],
            ].map(([title, val], i) => (
              <label className="desk-field" key={i}>
                {title}
                <input
                  value={val}
                  autoComplete="off"
                  placeholder="YYYY-MM-DD"
                  maxLength={10}
                  aria-describedby="desk-range-hint"
                  onChange={(e) => {
                    const value = e.target.value;
                    if (i === 0) setFirst(value);
                    else setLast(value);
                    if (isCalendarDate(value) && value <= today) setMonth(local(value));
                  }}
                />
              </label>
            ))}
          </div>
          <p id="desk-range-hint" aria-live="polite">
            {error || "Includes both dates in Eastern time. Leave either end blank for an open range."}
          </p>
          <DayPicker
            className="desk-month"
            mode="range"
            today={local(today)}
            month={month}
            onMonthChange={setMonth}
            resetOnSelect
            selected={
              start && !error ? { from: start, to: end } : end && !error ? { from: end } : undefined
            }
            disabled={{ after: local(today) }}
            endMonth={local(today)}
            onSelect={(_, date, modifiers) => {
              if (modifiers.disabled || iso(date) > today) return;
              const day = iso(date);
              if (!start || end) {
                setFirst(day);
                setLast("");
              } else if (day < first) {
                setLast(first);
                setFirst(day);
              } else setLast(day);
            }}
          />
          <div className="desk-pair">
            <button
              type="button"
              className="desk-link"
              onClick={() => {
                onApply("", "");
                setOpen(false);
              }}
            >
              Clear dates
            </button>
            <button
              type="button"
              className="desk-btn"
              disabled={!!error}
              onClick={() => {
                onApply(first, last);
                setOpen(false);
              }}
            >
              Apply dates
            </button>
          </div>
        </Sheet>
      )}
    </div>
  );
}
