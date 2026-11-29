/**
 * Muscle Group Service — Loads 10 muscle groups and 17->10 muscle mapping from Supabase,
 * falling back to distributionConfig.ts defaults before migration.
 */

import { createClient } from '../supabase/server';
import {
  DEFAULT_MUSCLE_TO_GROUP,
  MUSCLE_GROUPS_ORDER,
  type MuscleGroupDefinition,
  type MuscleGroupKey,
} from '../constants/distributionConfig';

export interface MuscleGroupConfig {
  groups: MuscleGroupDefinition[];
  muscleToGroup: Record<string, MuscleGroupKey | null>;
}

export async function getMuscleGroupConfig(): Promise<MuscleGroupConfig> {
  try {
    const supabase = await createClient();
    const [{ data: groupsData, error: gErr }, { data: membersData, error: mErr }] =
      await Promise.all([
        supabase
          .from('muscle_groups')
          .select('id, group_key, label_th, label_en, sort_order')
          .order('sort_order', { ascending: true }),
        supabase
          .from('muscle_group_members')
          .select('group:muscle_groups(group_key), muscle:muscles(name)'),
      ]);

    if (!gErr && !mErr && groupsData && groupsData.length > 0 && membersData && membersData.length > 0) {
      const groups: MuscleGroupDefinition[] = groupsData.map((g) => ({
        group_key: g.group_key as MuscleGroupKey,
        label_th: g.label_th,
        label_en: g.label_en,
        sort_order: g.sort_order,
      }));

      const muscleToGroup: Record<string, MuscleGroupKey | null> = {
        ...DEFAULT_MUSCLE_TO_GROUP,
      };
      // Reset all keys to null first so DB mapping is authoritative
      for (const key of Object.keys(muscleToGroup)) {
        muscleToGroup[key] = null;
      }

      for (const row of membersData as unknown as {
        group: { group_key: MuscleGroupKey } | null;
        muscle: { name: string } | null;
      }[]) {
        if (row.muscle?.name && row.group?.group_key) {
          muscleToGroup[row.muscle.name] = row.group.group_key;
        }
      }

      return { groups, muscleToGroup };
    }
  } catch (err) {
    console.warn('getMuscleGroupConfig fallback to default mapping:', err);
  }

  return {
    groups: [...MUSCLE_GROUPS_ORDER],
    muscleToGroup: { ...DEFAULT_MUSCLE_TO_GROUP },
  };
}
