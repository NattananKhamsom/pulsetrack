'use client';

import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Target, Loader2, Save, CheckCircle2, Info } from 'lucide-react';
import { updateProfile } from '@/app/actions/profile';
import type { TrainingGoal } from '@/lib/types/database';
import { GOAL_REFERENCES } from '@/lib/constants/distributionConfig';

const profileSchema = z.object({
  trainingGoal: z.enum(['strength', 'hypertrophy', 'general_health'] as const),
});

type ProfileFormData = z.infer<typeof profileSchema>;

interface ProfileFormProps {
  initialData: {
    trainingGoal: TrainingGoal;
  };
}

const GOAL_LIST: TrainingGoal[] = ['strength', 'hypertrophy', 'general_health'];

export const ProfileForm: React.FC<ProfileFormProps> = ({ initialData }) => {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const { handleSubmit, setValue, watch } = useForm<ProfileFormData>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      trainingGoal: initialData.trainingGoal || 'hypertrophy',
    },
  });

  const selectedGoal = watch('trainingGoal');

  const onSubmit = async (data: ProfileFormData) => {
    setLoading(true);
    setMessage(null);

    try {
      await updateProfile(data);
      setMessage({
        type: 'success',
        text: 'บันทึกเป้าหมายการฝึกเรียบร้อยแล้ว แผงค่าอ้างอิงถูกอัปเดตทันที (ข้อมูลปริมาณการฝึกที่บันทึกไว้ไม่เปลี่ยนแปลง)',
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'เกิดข้อผิดพลาดในการบันทึกข้อมูล';
      setMessage({ type: 'error', text: msg });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto p-6 rounded-2xl bg-[#141414] border border-[#2A2A2A] space-y-6">
      <div className="flex items-center gap-3 border-b border-[#2A2A2A] pb-4">
        <div className="p-2.5 rounded-xl bg-indigo-500/15 text-indigo-300 border border-indigo-400/30">
          <Target className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight">
            เป้าหมายการฝึก (Training Goal)
          </h2>
          <p className="text-xs text-[#A1A1AA] mt-0.5">
            เป้าหมายเปลี่ยนเฉพาะแผงค่าอ้างอิงที่แสดงข้างตัวเลขของคุณ ข้อมูลที่นับไม่เปลี่ยน
          </p>
        </div>
      </div>

      {message && (
        <div
          className={`p-3.5 rounded-xl border text-xs flex items-center gap-2 ${
            message.type === 'success'
              ? 'bg-sky-500/10 border-sky-400/30 text-sky-200'
              : 'bg-amber-500/10 border-amber-400/30 text-amber-200'
          }`}
        >
          {message.type === 'success' && <CheckCircle2 className="w-4 h-4 shrink-0" />}
          <span>{message.text}</span>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <div className="space-y-3">
          <label className="text-xs font-mono font-semibold text-[#A1A1AA] uppercase tracking-wider">
            เลือกเป้าหมาย 1 ใน 3 รูปแบบ
          </label>
          <div className="grid grid-cols-1 gap-3">
            {GOAL_LIST.map((goalKey) => {
              const g = GOAL_REFERENCES[goalKey];
              const isSelected = selectedGoal === goalKey;
              return (
                <button
                  type="button"
                  key={goalKey}
                  onClick={() => setValue('trainingGoal', goalKey, { shouldValidate: true })}
                  className={`p-4 rounded-xl border text-left transition-all ${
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
                  <p className="text-xs text-[#A1A1AA] mt-1 leading-relaxed">{g.shortDescTh}</p>
                  <div className="mt-2.5 pt-2 border-t border-[#242428] flex flex-col gap-0.5">
                    <p className="text-[11px] font-mono text-indigo-300">
                      ค่าอ้างอิง: {g.referenceSummaryTh}
                    </p>
                    <p className="text-[11px] text-[#71717A]">ที่มา: {g.source}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-[#111113] border border-[#242428] flex items-start gap-2.5 text-xs text-[#A1A1AA]">
          <Info className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            ระบบเก็บเฉพาะอีเมล เป้าหมายการฝึก ค่า 1RM ที่คุณกรอก และข้อมูลเซสชันการฝึก ไม่เก็บอายุ เพศ น้ำหนักตัว ระดับประสบการณ์ หรือข้อมูลการบาดเจ็บ
          </p>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 px-4 rounded-xl bg-indigo-500 hover:bg-indigo-400 disabled:opacity-50 text-white font-semibold text-sm transition-colors flex items-center justify-center gap-2"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          บันทึกเป้าหมายการฝึก
        </button>
      </form>
    </div>
  );
};
