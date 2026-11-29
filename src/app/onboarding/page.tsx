'use client';

import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Target, Loader2, ArrowRight, Info } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { createProfile } from '@/app/actions/profile';
import type { TrainingGoal } from '@/lib/types/database';
import { GOAL_REFERENCES } from '@/lib/constants/distributionConfig';

const onboardingSchema = z.object({
  trainingGoal: z.enum(['strength', 'hypertrophy', 'general_health'] as const, {
    errorMap: () => ({ message: 'กรุณาเลือกเป้าหมายการฝึก' }),
  }),
});

type OnboardingFormData = z.infer<typeof onboardingSchema>;

const GOAL_LIST: TrainingGoal[] = ['strength', 'hypertrophy', 'general_health'];

export default function OnboardingPage() {
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const router = useRouter();

  const { handleSubmit, setValue, watch } = useForm<OnboardingFormData>({
    resolver: zodResolver(onboardingSchema),
    defaultValues: {
      trainingGoal: 'hypertrophy',
    },
  });

  const selectedGoal = watch('trainingGoal');

  useEffect(() => {
    async function checkAuth() {
      const supabase = createClient();
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        router.push('/login');
        return;
      }

      setUserId(session.user.id);

      const { data: profile } = await supabase
        .from('profiles')
        .select('id')
        .eq('id', session.user.id)
        .single();

      if (profile) {
        router.push('/dashboard');
      } else {
        setCheckingAuth(false);
      }
    }

    checkAuth();
  }, [router]);

  const onSubmit = async (data: OnboardingFormData) => {
    if (!userId) return;

    setError(null);
    setLoading(true);

    try {
      await createProfile({ trainingGoal: data.trainingGoal });
      router.push('/dashboard');
      router.refresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'เกิดข้อผิดพลาดในการสร้างโปรไฟล์';
      setError(msg);
      setLoading(false);
    }
  };

  if (checkingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0F0F0F]">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-400" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0F0F0F] flex items-center justify-center p-4">
      <div className="w-full max-w-xl rounded-2xl bg-[#141414] border border-[#2A2A2A] p-6 sm:p-8 space-y-6">
        <div className="space-y-2 text-center">
          <div className="w-12 h-12 rounded-2xl bg-indigo-500/15 border border-indigo-400/30 flex items-center justify-center mx-auto text-indigo-300">
            <Target className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            เลือกเป้าหมายการฝึกของคุณ
          </h1>
          <p className="text-sm text-[#A1A1AA]">
            เป้าหมายใช้สำหรับแสดงแผงค่าอ้างอิงข้างตัวเลขการฝึกของคุณ สามารถเปลี่ยนได้ภายหลังทุกเมื่อ
          </p>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-400/30 text-amber-200 text-xs">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <div className="space-y-3">
            {GOAL_LIST.map((goalKey) => {
              const g = GOAL_REFERENCES[goalKey];
              const isSelected = selectedGoal === goalKey;
              return (
                <button
                  key={goalKey}
                  type="button"
                  onClick={() => setValue('trainingGoal', goalKey, { shouldValidate: true })}
                  className={`w-full p-4 rounded-xl border text-left transition-all ${
                    isSelected
                      ? 'bg-indigo-500/15 border-indigo-400/50 text-white'
                      : 'bg-[#111113] border-[#2A2A2A] text-[#D4D4D8] hover:border-[#3F3F46]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm text-white">{g.labelTh}</span>
                    <span
                      className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                        isSelected ? 'border-indigo-400 bg-indigo-400' : 'border-[#52525B]'
                      }`}
                    >
                      {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-[#0A0A0A]" />}
                    </span>
                  </div>
                  <p className="text-xs text-[#A1A1AA] mt-1">{g.shortDescTh}</p>
                  <p className="text-[11px] font-mono text-indigo-300 mt-2">
                    ค่าอ้างอิง: {g.referenceSummaryTh}
                  </p>
                </button>
              );
            })}
          </div>

          <div className="p-3 rounded-xl bg-[#111113] border border-[#242428] flex items-start gap-2.5 text-xs text-[#A1A1AA]">
            <Info className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
            <p>
              ระบบไม่เก็บอายุ เพศ น้ำหนักตัว ระดับประสบการณ์ หรือข้อมูลการบาดเจ็บ และไม่ตัดสินว่าโปรแกรมของคุณดีหรือไม่ดี
            </p>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 px-4 rounded-xl bg-indigo-500 hover:bg-indigo-400 disabled:opacity-50 text-white font-semibold text-sm transition-colors flex items-center justify-center gap-2"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <>
                <span>เริ่มต้นใช้งาน</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
