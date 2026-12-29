import { Pipe, PipeTransform } from '@angular/core';
import { formatDate } from '@angular/common';

function startOfDay(d: Date): number {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

/**
 * "Today, 3:30 PM", "Tomorrow, 9:00 AM", otherwise "08 Sep 2026, 10:00 AM".
 * Pure: the result only changes when the input changes, which is fine for a short-lived session.
 */
export function formatWhen(iso: string, now = new Date()): string {
  const date = new Date(iso);
  const time = formatDate(date, 'h:mm a', 'en-US');
  const dayDiff = Math.round((startOfDay(date) - startOfDay(now)) / 86_400_000);
  if (dayDiff === 0) return `Today, ${time}`;
  if (dayDiff === 1) return `Tomorrow, ${time}`;
  return `${formatDate(date, 'dd MMM y', 'en-US')}, ${time}`;
}

@Pipe({ name: 'formatWhen' })
export class FormatWhen implements PipeTransform {
  transform(iso: string): string {
    return formatWhen(iso);
  }
}
