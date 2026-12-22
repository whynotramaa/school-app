import { useCallback, useState } from "react";
import { useFocusEffect } from "expo-router";
import { addDays, BS_MONTHS, adToBs, daysBetween, todayIso, weekday } from "@campus/core/bs";

export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MINUTE = 60_000;

const nowMinute = () => Math.floor((Date.now() + 5.75 * 60 * MINUTE) / MINUTE);

export function useMinute() {
  const [minute, setMinute] = useState(nowMinute);
  useFocusEffect(
    useCallback(() => {
      setMinute(nowMinute());
      let timer: ReturnType<typeof setTimeout>;
      const wait = () => {
        timer = setTimeout(() => {
          setMinute(nowMinute());
          wait();
        }, MINUTE - (Date.now() % MINUTE) + 50);
      };
      wait();
      return () => clearTimeout(timer);
    }, []),
  );
  return minute % 1440;
}

export const minutesOf = (time: string) => {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
};

export const shortTime = (time: string) => {
  const [h, m] = time.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")}`;
};

export function longDate(iso: string) {
  const d = adToBs(iso);
  return `${d.day} ${BS_MONTHS[d.month - 1]} ${d.year}`;
}

export function shortDate(iso: string) {
  const d = adToBs(iso);
  return `${d.day} ${BS_MONTHS[d.month - 1]}`;
}

export function dayName(iso: string) {
  const today = todayIso();
  if (iso === today) return "Today";
  if (iso === addDays(today, 1)) return "Tomorrow";
  if (iso === addDays(today, -1)) return "Yesterday";
  const away = daysBetween(today, iso);
  return away > 0 && away < 7 ? WEEKDAYS[weekday(iso)] : shortDate(iso);
}

export function span(minutes: number) {
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  return minutes % 60 ? `${h} h ${minutes % 60} min` : `${h} h`;
}
