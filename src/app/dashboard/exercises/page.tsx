import React from 'react';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getExercisesWithMuscles } from '@/lib/services/exerciseService';
import { getMuscleGroupConfig } from '@/lib/services/muscleGroupService';
import { ExerciseLibraryClient } from '@/components/ExerciseLibraryClient';

export default async function ExercisesPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const resolvedSearchParams = await searchParams;
  const supabase = await createClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session) {
    redirect('/login');
  }

  const query = typeof resolvedSearchParams.q === 'string' ? resolvedSearchParams.q : '';
  const group =
    typeof resolvedSearchParams.group === 'string' ? resolvedSearchParams.group : 'all';
  const muscle =
    typeof resolvedSearchParams.muscle === 'string'
      ? resolvedSearchParams.muscle
      : typeof resolvedSearchParams.m === 'string'
      ? resolvedSearchParams.m
      : '';

  const [exercises, groupConfig] = await Promise.all([
    getExercisesWithMuscles(session.user.id),
    getMuscleGroupConfig(),
  ]);

  return (
    <ExerciseLibraryClient
      initialExercises={exercises}
      initialGroup={group}
      initialMuscle={muscle || null}
      initialQuery={query}
      userId={session.user.id}
      muscleToGroup={groupConfig.muscleToGroup}
    />
  );
}
