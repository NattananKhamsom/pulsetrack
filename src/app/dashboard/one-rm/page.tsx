import React from 'react';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getExercisesWithMuscles } from '@/lib/services/exerciseService';
import { getUserOneRms } from '@/lib/services/oneRmService';
import { OneRmManager } from '@/components/OneRmManager';

export default async function OneRmPage() {
  const supabase = await createClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session) {
    redirect('/login');
  }

  const [exercises, oneRms] = await Promise.all([
    getExercisesWithMuscles(session.user.id),
    getUserOneRms(session.user.id),
  ]);

  return (
    <div className="py-4">
      <OneRmManager exercises={exercises} initialOneRms={oneRms} />
    </div>
  );
}
