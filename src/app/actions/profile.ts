'use server';

import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';
import type { TrainingGoal } from '@/lib/types/database';

const goalSchema = z.object({
  trainingGoal: z.enum(['strength', 'hypertrophy', 'general_health']),
});

export async function createProfile(data: { trainingGoal: TrainingGoal }) {
  const parsed = goalSchema.safeParse(data);
  if (!parsed.success) {
    throw new Error('กรุณาเลือกเป้าหมายการฝึกที่ถูกต้อง');
  }

  const supabase = await createClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session) {
    throw new Error('Not authenticated');
  }

  // NFR-07 Data minimization: store only id + training_goal
  const { error } = await supabase.from('profiles').upsert({
    id: session.user.id,
    training_goal: parsed.data.trainingGoal,
    updated_at: new Date().toISOString(),
  });

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath('/dashboard');
  revalidatePath('/dashboard/profile');
  return { success: true };
}

export async function updateProfile(data: { trainingGoal: TrainingGoal }) {
  const parsed = goalSchema.safeParse(data);
  if (!parsed.success) {
    throw new Error('กรุณาเลือกเป้าหมายการฝึกที่ถูกต้อง');
  }

  const supabase = await createClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session) {
    throw new Error('Not authenticated');
  }

  const { error } = await supabase
    .from('profiles')
    .update({
      training_goal: parsed.data.trainingGoal,
      updated_at: new Date().toISOString(),
    })
    .eq('id', session.user.id);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath('/dashboard');
  revalidatePath('/dashboard/profile');
  return { success: true };
}
