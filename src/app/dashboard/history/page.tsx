import React from 'react';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getSessions } from '@/lib/services/sessionService';
import { getExercisesWithMuscles } from '@/lib/services/exerciseService';
import { getUserOneRms } from '@/lib/services/oneRmService';
import { getMuscleGroupConfig } from '@/lib/services/muscleGroupService';
import { HistoryView } from '@/components/HistoryView';

export default async function HistoryPage() {
  const supabase = await createClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session) {
    redirect('/login');
  }

  const userId = session.user.id;
  const [sessions, exercises, oneRms, groupConfig] = await Promise.all([
    getSessions(userId),
    getExercisesWithMuscles(userId),
    getUserOneRms(userId),
    getMuscleGroupConfig(),
  ]);

  return (
    <div className="py-4">
      <HistoryView
        sessions={sessions}
        exercises={exercises}
        oneRms={oneRms}
        muscleToGroup={groupConfig.muscleToGroup}
        groupDefinitions={groupConfig.groups}
      />
    </div>
  );
}
