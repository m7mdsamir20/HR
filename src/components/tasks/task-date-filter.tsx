"use client";

import { Calendar, ChevronLeft, ChevronRight, X } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useLocale } from "next-intl";
import { useState, useTransition } from "react";
import { usePathname, useRouter } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { formatMonth } from "@/lib/format";
import { shiftMonth } from "@/lib/month";
import { cn } from "@/lib/utils";

interface TaskDateFilterProps {
  latestMonth: string;
  labels: {
    all: string;
    prevMonths: string;
    nextMonths: string;
    pickMonth: string;
    clear: string;
  };
  className?: string;
}

/** Keeps at most 3 months visible in a horizontal wheel/carousel with prev/next arrows, avoiding filter bar bloat over time. */
function initialEndMonth(currentMonth: string, latestMonth: string): string {
  if (!currentMonth || !/^\d{4}-\d{2}$/.test(currentMonth)) return latestMonth;
  const earliestInDefault = shiftMonth(latestMonth, -2);
  if (currentMonth < earliestInDefault) return shiftMonth(currentMonth, 2);
  if (currentMonth > latestMonth) return currentMonth;
  return latestMonth;
}

export function TaskDateFilter({
  latestMonth,
  labels,
  className,
}: TaskDateFilterProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const locale = useLocale() as Locale;
  const [, startTransition] = useTransition();

  const currentMonth = searchParams.get("month") ?? "";
  const currentDate = searchParams.get("date") ?? "";

  const [endMonth, setEndMonth] = useState<string>(() => initialEndMonth(currentMonth, latestMonth));
  const [syncedUrlMonth, setSyncedUrlMonth] = useState<string>(currentMonth);

  // Sync the visible 3-month window whenever the URL month changes externally (e.g. picker or browser back/forward).
  if (currentMonth !== syncedUrlMonth) {
    setSyncedUrlMonth(currentMonth);
    if (currentMonth && /^\d{4}-\d{2}$/.test(currentMonth)) {
      const windowStart = shiftMonth(endMonth, -2);
      if (currentMonth < windowStart) {
        setEndMonth(shiftMonth(currentMonth, 2));
      } else if (currentMonth > endMonth) {
        setEndMonth(currentMonth);
      }
    }
  }

  const visibleMonths = [shiftMonth(endMonth, -2), shiftMonth(endMonth, -1), endMonth];

  const setMonth = (monthVal: string | null) => {
    const sp = new URLSearchParams(searchParams.toString());
    sp.delete("date");
    if (monthVal) {
      sp.set("month", monthVal);
    } else {
      sp.delete("month");
    }
    startTransition(() => {
      router.replace(`${pathname}?${sp.toString()}`, { scroll: false });
    });
  };

  const clearAllDates = () => {
    const sp = new URLSearchParams(searchParams.toString());
    sp.delete("month");
    sp.delete("date");
    setEndMonth(latestMonth);
    startTransition(() => {
      router.replace(`${pathname}?${sp.toString()}`, { scroll: false });
    });
  };

  const rtl = locale === "ar";
  const PrevIcon = rtl ? ChevronRight : ChevronLeft;
  const NextIcon = rtl ? ChevronLeft : ChevronRight;
  const isAll = !currentMonth && !currentDate;

  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      {/* All Months reset button */}
      <button
        type="button"
        onClick={clearAllDates}
        className={cn(
          "flex min-h-10 items-center rounded-control border px-3.5 text-label transition-colors cursor-pointer",
          isAll
            ? "border-indigo bg-indigo/10 font-semibold text-indigo"
            : "border-line bg-surface text-ink-soft hover:text-ink"
        )}
      >
        {labels.all}
      </button>

      {/* Fixed 3-month wheel/carousel with prev & next step arrows */}
      <div
        role="group"
        aria-label={labels.pickMonth}
        className="inline-flex items-center gap-1 rounded-control border border-line bg-surface p-1"
      >
        <button
          type="button"
          onClick={() => setEndMonth((m) => shiftMonth(m, -1))}
          aria-label={labels.prevMonths}
          title={labels.prevMonths}
          className="grid size-8 shrink-0 place-items-center rounded-[6px] text-ink-soft transition-colors hover:bg-paper hover:text-ink focus-visible:outline-2 focus-visible:outline-indigo cursor-pointer"
        >
          <PrevIcon className="size-4" aria-hidden />
        </button>

        {visibleMonths.map((ym) => {
          const active = currentMonth === ym;
          return (
            <button
              key={ym}
              type="button"
              onClick={() => setMonth(ym)}
              aria-pressed={active}
              className={cn(
                "flex min-h-8 items-center justify-center rounded-[6px] px-2.5 text-label whitespace-nowrap transition-colors cursor-pointer",
                active
                  ? "bg-indigo/10 font-semibold text-indigo"
                  : "text-ink-soft hover:bg-paper hover:text-ink"
              )}
            >
              {formatMonth(locale, ym)}
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setEndMonth((m) => shiftMonth(m, 1))}
          aria-label={labels.nextMonths}
          title={labels.nextMonths}
          className="grid size-8 shrink-0 place-items-center rounded-[6px] text-ink-soft transition-colors hover:bg-paper hover:text-ink focus-visible:outline-2 focus-visible:outline-indigo cursor-pointer"
        >
          <NextIcon className="size-4" aria-hidden />
        </button>
      </div>

      {/* Month Picker Input for jumping directly to any distant month */}
      <div
        className={cn(
          "relative flex min-h-10 items-center rounded-control border bg-surface px-2.5 text-label transition-colors",
          currentMonth
            ? "border-indigo bg-indigo/5 text-indigo font-semibold"
            : "border-line text-ink-soft hover:text-ink"
        )}
      >
        <Calendar className="size-4 shrink-0 me-1.5" aria-hidden />
        <span className="text-caption me-1.5 hidden sm:inline">{labels.pickMonth}:</span>
        <input
          type="month"
          value={currentMonth}
          onChange={(e) => setMonth(e.target.value || null)}
          className="bg-transparent text-label font-sans outline-none cursor-pointer"
        />
        {currentMonth && (
          <button
            type="button"
            onClick={clearAllDates}
            title={labels.clear}
            className="ms-1.5 rounded-full p-0.5 text-ink-soft hover:bg-paper hover:text-ink transition-colors cursor-pointer"
          >
            <X className="size-3.5" aria-hidden />
          </button>
        )}
      </div>
    </div>
  );
}
