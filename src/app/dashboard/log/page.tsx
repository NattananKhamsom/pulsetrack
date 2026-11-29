import React from 'react';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getSessions } from '@/lib/services/sessionService';
import { getExercisesWithMuscles } from '@/lib/services/exerciseService';
import { getUserOneRms } from '@/lib/services/oneRmService';
import { getMuscleGroupConfig } from '@/lib/services/muscleGroupService';
import { WorkoutLogger } from '@/components/WorkoutLogger';

export default async function LoggerPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const resolvedParams = await searchParams;
  const initialExerciseId =
    typeof resolvedParams.exerciseId === 'string' ? resolvedParams.exerciseId : undefined;

  const supabase = await createClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session) {
    redirect('/login');
  }

  const userId = session.user.id;
  const [pastSessions, exercises, oneRms, groupConfig] = await Promise.all([
    getSessions(userId),
    getExercisesWithMuscles(userId),
    getUserOneRms(userId),
    getMuscleGroupConfig(),
  ]);

  return (
    <div className="py-4">
      <WorkoutLogger
        pastSessions={pastSessions}
        exercises={exercises}
        initialOneRms={oneRms}
        initialExerciseId={initialExerciseId}
        userId={userId}
        muscleToGroup={groupConfig.muscleToGroup}
        groupDefinitions={groupConfig.groups}
      />
    </div>
  );
}
