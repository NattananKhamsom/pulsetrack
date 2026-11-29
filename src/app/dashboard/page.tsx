import React from 'react';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { DashboardView } from '@/components/DashboardView';
import { getSessions } from '@/lib/services/sessionService';
import { getExercisesWithMuscles } from '@/lib/services/exerciseService';
import { getProfile } from '@/lib/services/profileService';
import { getUserOneRms } from '@/lib/services/oneRmService';
import { getMuscleGroupConfig } from '@/lib/services/muscleGroupService';

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session) {
    redirect('/login');
  }

  const userId = session.user.id;
  const [sessions, exercises, profile, oneRms, groupConfig] = await Promise.all([
    getSessions(userId),
    getExercisesWithMuscles(userId),
    getProfile(userId),
    getUserOneRms(userId),
    getMuscleGroupConfig(),
  ]);

  if (!profile) {
    redirect('/onboarding');
  }

  return (
    <div className="py-2">
      <DashboardView
        sessions={sessions}
        exercises={exercises}
        oneRms={oneRms}
        trainingGoal={profile.training_goal}
        muscleToGroup={groupConfig.muscleToGroup}
        groupDefinitions={groupConfig.groups}
      />
    </div>
  );
}
