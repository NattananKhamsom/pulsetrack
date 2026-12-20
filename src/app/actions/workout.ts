'use server';

import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';
import { createSession, addSets } from '@/lib/services/sessionService';
import type { CustomExercisePayload, ExerciseWithMuscles } from '@/lib/types/database';
import { MUSCLE_SEED_UUIDS } from '@/lib/services/customExerciseService';

const customExerciseSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(1, 'กรุณาระบุชื่อท่า').max(120, 'ชื่อท่ายาวเกินไป'),
  equipment: z.string().trim().max(80).optional(),
  description: z.string().trim().max(500).optional(),
  loadType: z.enum(['external', 'bodyweight', 'unclassified']).optional().default('external'),
  instructions: z.array(z.string().trim().min(1).max(300)).optional().default([]),
  primaryMuscleKeys: z
    .array(z.string().min(1))
    .min(1, 'ต้องระบุกล้ามเนื้อหลัก (Primary) อย่างน้อย 1 มัด'),
  secondaryMuscleKeys: z.array(z.string().min(1)).optional().default([]),
});

const workoutSetSchema = z.object({
  exerciseId: z.string().min(1),
  setNumber: z.number().int().positive(),
  reps: z.number().int().positive(),
  weight: z.number().min(0),
});

const saveSessionSchema = z.object({
  sessionDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'รูปแบบวันที่ไม่ถูกต้อง (YYYY-MM-DD)')
    .optional(),
  sets: z.array(workoutSetSchema).min(1, 'ต้องมีเซตที่ทำเสร็จอย่างน้อย 1 เซต'),
});

/**
 * Create or update a user-owned custom exercise in Supabase (source of truth per P2, FR-10/FR-11).
 * Strictly sets user_id = auth.uid() and enforces >= 1 primary muscle.
 */
export async function saveCustomExerciseAction(
  input: CustomExercisePayload
): Promise<{ success: boolean; exercise?: ExerciseWithMuscles; error?: string }> {
  const parsed = customExerciseSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || 'ข้อมูลท่าออกกำลังกายไม่ถูกต้อง',
    };
  }

  const supabase = await createClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session) {
    return { success: false, error: 'กรุณาเข้าสู่ระบบก่อนทำรายการ' };
  }

  const userId = session.user.id;
  const data = parsed.data;
  const isEdit = Boolean(data.id);

  let exerciseId = data.id;

  if (isEdit && exerciseId) {
    // Update existing user-owned exercise (RLS also enforces user_id = auth.uid())
    let { error: updateErr } = await supabase
      .from('exercises')
      .update({
        name: data.name,
        equipment: data.equipment || null,
        description: data.description || null,
        load_type: data.loadType,
        instructions: data.instructions,
      })
      .eq('id', exerciseId)
      .eq('user_id', userId);

    if (updateErr && (updateErr.message.includes('load_type') || updateErr.message.includes('instructions'))) {
      const retry = await supabase
        .from('exercises')
        .update({
          name: data.name,
          equipment: data.equipment || null,
          description: data.description || null,
        })
        .eq('id', exerciseId)
        .eq('user_id', userId);
      updateErr = retry.error;
    }

    if (updateErr) {
      return { success: false, error: `ไม่สามารถแก้ไขท่าได้: ${updateErr.message}` };
    }

    // Replace existing muscle mappings for this custom exercise
    const { error: delMapErr } = await supabase
      .from('exercise_muscles')
      .delete()
      .eq('exercise_id', exerciseId);

    if (delMapErr) {
      return { success: false, error: `ไม่สามารถอัปเดตกล้ามเนื้อของท่าได้: ${delMapErr.message}` };
    }
  } else {
    let { data: inserted, error: insertErr } = await supabase
      .from('exercises')
      .insert({
        user_id: userId,
        name: data.name,
        equipment: data.equipment || null,
        description: data.description || null,
        media_url: null,
        load_type: data.loadType,
        instructions: data.instructions,
      })
      .select('id')
      .single();

    if (insertErr && (insertErr.message.includes('load_type') || insertErr.message.includes('instructions'))) {
      const retry = await supabase
        .from('exercises')
        .insert({
          user_id: userId,
          name: data.name,
          equipment: data.equipment || null,
          description: data.description || null,
          media_url: null,
        })
        .select('id')
        .single();
      inserted = retry.data;
      insertErr = retry.error;
    }

    if (insertErr || !inserted) {
      return {
        success: false,
        error: `ไม่สามารถสร้างท่าได้: ${insertErr?.message || 'กรุณาตรวจสอบว่าได้รัน migration ล่าสุดแล้ว'}`,
      };
    }

    exerciseId = inserted.id;
  }

  // Deduplicate: primary takes precedence over secondary
  const primarySet = new Set(data.primaryMuscleKeys);
  const secondaryKeys = data.secondaryMuscleKeys.filter((k) => !primarySet.has(k));

  const muscleRows = [
    ...Array.from(primarySet)
      .map((key) => MUSCLE_SEED_UUIDS[key])
      .filter(Boolean)
      .map((muscle_id) => ({
        exercise_id: exerciseId!,
        muscle_id,
        role: 'primary' as const,
      })),
    ...Array.from(new Set(secondaryKeys))
      .map((key) => MUSCLE_SEED_UUIDS[key])
      .filter(Boolean)
      .map((muscle_id) => ({
        exercise_id: exerciseId!,
        muscle_id,
        role: 'secondary' as const,
      })),
  ];

  if (muscleRows.length === 0) {
    return { success: false, error: 'ไม่พบรหัสกล้ามเนื้อที่เลือกในระบบ' };
  }

  const { error: mapErr } = await supabase.from('exercise_muscles').insert(muscleRows);
  if (mapErr) {
    return { success: false, error: `ไม่สามารถบันทึกกล้ามเนื้อของท่าได้: ${mapErr.message}` };
  }

  // Fetch the saved row with joined muscles
  let { data: fullExercise, error: fetchErr } = await supabase
    .from('exercises')
    .select(`
      id,
      user_id,
      name,
      description,
      equipment,
      media_url,
      load_type,
      instructions,
      created_at,
      exercise_muscles (
        id,
        exercise_id,
        muscle_id,
        role,
        muscle:muscles (*)
      )
    `)
    .eq('id', exerciseId!)
    .single();

  if (fetchErr && (fetchErr.message.includes('load_type') || fetchErr.message.includes('instructions'))) {
    const fallback = await supabase
      .from('exercises')
      .select(`
        id,
        user_id,
        name,
        description,
        equipment,
        media_url,
        created_at,
        exercise_muscles (
          id,
          exercise_id,
          muscle_id,
          role,
          muscle:muscles (*)
        )
      `)
      .eq('id', exerciseId!)
      .single();
    fullExercise = fallback.data as typeof fullExercise;
  }

  revalidatePath('/dashboard/exercises');
  revalidatePath('/dashboard/log');
  revalidatePath('/dashboard/one-rm');

  return {
    success: true,
    exercise: fullExercise
      ? ({ ...(fullExercise as unknown as ExerciseWithMuscles), is_custom: true })
      : undefined,
  };
}

/**
 * Delete a user-owned custom exercise from Supabase (FR-12 & P2).
 * Handles FK violation (23503) when workout_sets still reference the exercise with a clear Thai message.
 */
export async function deleteCustomExerciseAction(
  id: string
): Promise<{ success: boolean; error?: string }> {
  const supabase = await createClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session) {
    return { success: false, error: 'กรุณาเข้าสู่ระบบก่อนทำรายการ' };
  }

  const { error } = await supabase
    .from('exercises')
    .delete()
    .eq('id', id)
    .eq('user_id', session.user.id);

  if (error) {
    if (
      error.code === '23503' ||
      error.message.toLowerCase().includes('foreign key') ||
      error.message.toLowerCase().includes('workout_sets')
    ) {
      return {
        success: false,
        error:
          'ไม่สามารถลบท่านี้ได้ เนื่องจากมีเซตการฝึกในประวัติที่อ้างอิงท่านี้อยู่ (หากต้องการลบ ต้องลบเซสชันที่อ้างอิงท่านี้ก่อน)',
      };
    }
    return { success: false, error: `ไม่สามารถลบท่าได้: ${error.message}` };
  }

  revalidatePath('/dashboard/exercises');
  revalidatePath('/dashboard/log');
  revalidatePath('/dashboard/one-rm');
  return { success: true };
}

/**
 * Save a completed workout session and its completed sets (FR-17).
 * No RPE/ITL fields; only session_date and completed sets.
 */
export async function saveWorkoutSession(
  sets: { exerciseId: string; setNumber: number; reps: number; weight: number }[],
  sessionDate?: string
) {
  const parsed = saveSessionSchema.safeParse({ sets, sessionDate });
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message || 'ข้อมูลเซตการฝึกไม่ถูกต้อง');
  }

  const supabase = await createClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session) {
    throw new Error('Not authenticated');
  }

  const userId = session.user.id;
  const dateToSave = parsed.data.sessionDate || new Date().toISOString().split('T')[0];

  const newSession = await createSession(userId, dateToSave);
  await addSets(newSession.id, parsed.data.sets);

  revalidatePath('/dashboard');
  revalidatePath('/dashboard/history');
  revalidatePath('/dashboard/log');

  return { success: true, sessionId: newSession.id, sessionDate: dateToSave };
}
