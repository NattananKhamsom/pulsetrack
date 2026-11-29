'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { LogOut } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

export const MobileLogoutButton: React.FC = () => {
  const router = useRouter();

  const handleSignOut = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push('/login');
    router.refresh();
  };

  return (
    <button
      onClick={handleSignOut}
      className="md:hidden mt-8 w-full flex items-center justify-center gap-2 bg-[#EF4444]/10 hover:bg-[#EF4444]/20 text-[#EF4444] font-bold py-4 px-4 rounded-xl border border-[#EF4444]/30 transition-colors"
    >
      <LogOut className="w-5 h-5" />
      Sign Out
    </button>
  );
};
