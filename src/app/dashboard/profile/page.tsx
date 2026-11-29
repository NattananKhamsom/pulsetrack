import React from 'react';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getProfile } from '@/lib/services/profileService';
import { ProfileForm } from '@/components/ProfileForm';
import { MobileLogoutButton } from '@/components/MobileLogoutButton';

export default async function ProfilePage() {
  const supabase = await createClient();
  const { data: { session } } = await supabase.auth.getSession();

  if (!session) {
    redirect('/login');
  }

  const profile = await getProfile(session.user.id);

  if (!profile) {
    redirect('/onboarding');
  }

  const initialData = {
    trainingGoal: profile.training_goal,
  };

  return (
    <div className="py-6 max-w-2xl mx-auto px-4 sm:px-0">
      <ProfileForm initialData={initialData} />
      <MobileLogoutButton />
    </div>
  );
}
