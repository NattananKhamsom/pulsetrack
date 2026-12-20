'use server';

import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';
import type { ExerciseOneRm } from '@/lib/types/database';

const saveOneRmSchema = z.object({
  exerciseId: z.string().min(1, 'กรุณาเลือกท่าออกกำลังกาย'),
  oneRmKg: z
    .number()
    .positive('ค่า 1RM ต้องมากกว่า 0 กก.')
    .max(9999.99, 'ค่า 1RM สูงเกินขีดจำกัด'),
  effectiveDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'รูปแบบวันที่มีผลไม่ถูกต้อง (YYYY-MM-DD)'),
  source: z.enum(['entered', 'estimated']),
});

/**
 * Save a 1RM entry for an exercise on a specific effective_date (FR-19, FR-20, P1-3).
 * Preserves history across different dates (upserts only when same user + exercise + effective_date).
 */
export async function saveOneRmAction(input: {
  exerciseId: string;
  oneRmKg: number;
  effectiveDate: string;
  source: 'entered' | 'estimated';
}): Promise<{ success: boolean; record?: ExerciseOneRm; error?: string }> {
  const parsed = saveOneRmSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || 'ข้อมูล 1RM ไม่ถูกต้อง',
    };
  }

  const supabase = await createClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session) {
    return { success: false, error: 'กรุณาเข้าสู่ระบบก่อนบันทึกค่า 1RM' };
  }

  const userId = session.user.id;
  const { exerciseId, oneRmKg, effectiveDate, source } = parsed.data;

  // Verify the exercise exists, is accessible, and uses external load (CHANGE_SPEC Section 2.8)
  let { data: ex, error: exErr } = await supabase
    .from('exercises')
    .select('id, user_id, load_type')
    .eq('id', exerciseId)
    .single();

  if (exErr && exErr.message.includes('load_type')) {
    const fallback = await supabase
      .from('exercises')
      .select('id, user_id')
      .eq('id', exerciseId)
      .single();
    ex = fallback.data ? { ...fallback.data, load_type: 'external' } : null;
    exErr = fallback.error;
  }

  if (exErr || !ex || (ex.user_id !== null && ex.user_id !== userId)) {
    return { success: false, error: 'ไม่พบท่าออกกำลังกายที่ระบุ หรือไม่มีสิทธิ์เข้าถึง' };
  }

  if (ex.load_type && ex.load_type !== 'external') {
    return {
      success: false,
      error: 'ท่าประเภทน้ำหนักตัวหรือไม่จัดโซนไม่ได้ใช้ค่า 1RM ในการจัดโซนความหนัก',
    };
  }

  const roundedKg = Math.round(oneRmKg * 100) / 100;

  const { data: saved, error: upsertErr } = await supabase
    .from('exercise_one_rms')
    .upsert(
      {
        user_id: userId,
        exercise_id: exerciseId,
        one_rm_kg: roundedKg,
        effective_date: effectiveDate,
        source,
      },
      { onConflict: 'user_id,exercise_id,effective_date' }
    )
    .select('*')
    .single();

  if (upsertErr) {
    return {
      success: false,
      error: `ไม่สามารถบันทึกค่า 1RM ได้: ${upsertErr.message}`,
    };
  }

  revalidatePath('/dashboard');
  revalidatePath('/dashboard/one-rm');
  revalidatePath('/dashboard/log');
  revalidatePath(`/dashboard/exercises/${exerciseId}`);

  return {
    success: true,
    record: {
      ...(saved as unknown as ExerciseOneRm),
      one_rm_kg: Number((saved as unknown as ExerciseOneRm).one_rm_kg),
    },
  };
}

/**
 * Delete a user-owned 1RM record by id.
 */
export async function deleteOneRmAction(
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
    .from('exercise_one_rms')
    .delete()
    .eq('id', id)
    .eq('user_id', session.user.id);

  if (error) {
    return { success: false, error: `ไม่สามารถลบประวัติ 1RM ได้: ${error.message}` };
  }

  revalidatePath('/dashboard');
  revalidatePath('/dashboard/one-rm');
  revalidatePath('/dashboard/log');
  return { success: true };
}
