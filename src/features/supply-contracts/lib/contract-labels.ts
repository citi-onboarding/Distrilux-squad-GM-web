import { formatCalendarDay, recifeDayAndTime } from "@/shared/lib/datetime";
import type { BadgeTone } from "@/shared/ui/badge";

import type { Contract } from "../api/supply-contracts-schemas";

/** "DD/MM/AAAA" of a calendar day `YYYY-MM-DD`, or "—". */
export function formatDay(day: string | null): string {
  return day ? formatCalendarDay(day) : "—";
}

export function alertsTitle(count: number): string {
  return count === 1
    ? "1 aviso pede ação"
    : `${String(count)} avisos pedem ação`;
}

/** "por <name> em DD/MM/AAAA às HH:MM" in America/Recife, or "—". */
export function handledLine(handled: Contract["noticeHandled"]): string {
  if (!handled) return "—";
  const { day, time } = recifeDayAndTime(handled.at);
  return `por ${handled.by.nome} em ${day} às ${time}`;
}

export const MARK_FAILED = "Não foi possível marcar o aviso. Tente novamente.";

export const SITUATION_TONES: Record<Contract["situation"]["kind"], BadgeTone> =
  {
    on_time: "success",
    notify_by: "warning",
    notice_overdue: "danger",
    expired: "neutral",
  };
