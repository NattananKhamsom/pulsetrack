import type { WorkoutSessionWithSets } from '@/lib/types/database';

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * FR-32: Export workout history as CSV (UTF-8 with BOM).
 * Includes ONLY actually recorded raw fields: date, exercise, set number, reps, weight.
 * Excludes all computed values (zones, sets/week, 1RM, etc.).
 */
export function buildWorkoutHistoryCsv(sessions: readonly WorkoutSessionWithSets[]): string {
  const header = ['session_date', 'exercise_name', 'set_number', 'reps', 'weight_kg'];
  const rows: string[] = [header.join(',')];

  const sorted = [...sessions].sort((a, b) =>
    a.session_date < b.session_date ? 1 : a.session_date > b.session_date ? -1 : 0
  );

  for (const session of sorted) {
    // Group by exercise first (preserving appearance order), then sort by set_number within each exercise
    const grouped = new Map<string, WorkoutSessionWithSets['workout_sets']>();
    for (const set of session.workout_sets ?? []) {
      const list = grouped.get(set.exercise_id) ?? [];
      list.push(set);
      grouped.set(set.exercise_id, list);
    }

    for (const exerciseSets of grouped.values()) {
      const orderedSets = [...exerciseSets].sort((a, b) => a.set_number - b.set_number);
      for (const set of orderedSets) {
        rows.push(
          [
            escapeCsvCell(session.session_date),
            escapeCsvCell(set.exercise?.name ?? set.exercise_id),
            escapeCsvCell(set.set_number),
            escapeCsvCell(set.reps),
            escapeCsvCell(Number(set.weight)),
          ].join(',')
        );
      }
    }
  }

  // UTF-8 BOM (\uFEFF) for Excel Thai compatibility
  return '\uFEFF' + rows.join('\r\n');
}

export function downloadWorkoutHistoryCsv(sessions: readonly WorkoutSessionWithSets[]): void {
  const csv = buildWorkoutHistoryCsv(sessions);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const today = new Date().toISOString().split('T')[0];
  link.href = url;
  link.download = `tvdl_workout_history_${today}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
