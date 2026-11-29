'use client';

import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Flame, Mail, Lock, Eye, EyeOff, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

const loginSchema = z.object({
  email: z.string().email('กรุณาใส่ email ที่ถูกต้อง'),
  password: z.string().min(6, 'รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร'),
});

const registerSchema = loginSchema.extend({
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: 'รหัสผ่านไม่ตรงกัน',
  path: ['confirmPassword'],
});

type LoginFormData = z.infer<typeof loginSchema>;
type RegisterFormData = z.infer<typeof registerSchema>;

interface AuthFormProps {
  mode: 'login' | 'register';
}

export function AuthForm({ mode }: AuthFormProps) {
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const schema = mode === 'login' ? loginSchema : registerSchema;

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<any>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (formData: any) => {
    setError(null);
    setLoading(true);

    try {
      const supabase = createClient();

      if (mode === 'login') {
        const { error: authError } = await supabase.auth.signInWithPassword({
          email: formData.email,
          password: formData.password,
        });
        if (authError) throw authError;
        router.push('/dashboard');
        router.refresh();
      } else {
        const { error: authError } = await supabase.auth.signUp({
          email: formData.email,
          password: formData.password,
        });
        if (authError) throw authError;
        router.push('/onboarding');
        router.refresh();
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'เกิดข้อผิดพลาด';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0A0A0A] flex items-center justify-center px-4">
      <div className="w-full max-w-md space-y-8">
        {/* Logo */}
        <div className="text-center space-y-3">
          <div className="inline-flex p-4 rounded-2xl bg-gradient-to-tr from-[#A3E635] to-[#BEF264] shadow-[0_0_30px_rgba(163,230,53,0.3)]">
            <Flame className="w-10 h-10 text-[#0A0A0A]" />
          </div>
          <div className="flex items-center justify-center gap-2">
            <h1 className="text-3xl font-bold text-white uppercase tracking-wider">
              TVDL
            </h1>
            <span className="text-[11px] font-mono font-semibold px-2.5 py-1 rounded-full bg-[#1F2A12] text-[#A3E635] border border-[#A3E635]/30">
              PROTOTYPE
            </span>
          </div>
          <p className="text-sm text-[#A1A1A1]">
            Training Volume Distribution Logger
          </p>
        </div>

        {/* Form Card */}
        <div className="p-8 rounded-2xl bg-[#141414] border border-[#2A2A2A] space-y-6">
          <div>
            <h2 className="text-xl font-bold text-white">
              {mode === 'login' ? 'เข้าสู่ระบบ' : 'สมัครสมาชิก'}
            </h2>
            <p className="text-xs text-[#A1A1A1] mt-1">
              {mode === 'login'
                ? 'เข้าสู่ระบบเพื่อเริ่มบันทึกและติดตามการกระจายปริมาณการฝึก'
                : 'สร้างบัญชีใหม่เพื่อเริ่มบันทึกและติดตามปริมาณการฝึกของคุณ'}
            </p>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-[#EF4444]/10 border border-[#EF4444]/30 text-xs text-[#EF4444]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {/* Email */}
            <div className="space-y-1.5">
              <label className="text-xs font-mono font-bold text-[#A1A1A1] uppercase tracking-wider">
                Email
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#666666]" />
                <input
                  type="email"
                  {...register('email')}
                  placeholder="you@example.com"
                  className="w-full bg-[#1F1F1F] border border-[#2A2A2A] rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder-[#666666] focus:outline-none focus:border-[#A3E635] transition-colors"
                />
              </div>
              {errors.email && (
                <p className="text-xs text-[#EF4444]">{String(errors.email.message)}</p>
              )}
            </div>

            {/* Password */}
            <div className="space-y-1.5">
              <label className="text-xs font-mono font-bold text-[#A1A1A1] uppercase tracking-wider">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#666666]" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  {...register('password')}
                  placeholder="••••••"
                  className="w-full bg-[#1F1F1F] border border-[#2A2A2A] rounded-xl pl-10 pr-10 py-3 text-sm text-white placeholder-[#666666] focus:outline-none focus:border-[#A3E635] transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#666666] hover:text-white"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.password && (
                <p className="text-xs text-[#EF4444]">{String(errors.password.message)}</p>
              )}
            </div>

            {/* Confirm Password (register only) */}
            {mode === 'register' && (
              <div className="space-y-1.5">
                <label className="text-xs font-mono font-bold text-[#A1A1A1] uppercase tracking-wider">
                  Confirm Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#666666]" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    {...register('confirmPassword')}
                    placeholder="••••••"
                    className="w-full bg-[#1F1F1F] border border-[#2A2A2A] rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder-[#666666] focus:outline-none focus:border-[#A3E635] transition-colors"
                  />
                </div>
                {errors.confirmPassword && (
                  <p className="text-xs text-[#EF4444]">{String(errors.confirmPassword.message)}</p>
                )}
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-xl bg-[#A3E635] hover:bg-[#BEF264] text-[#0A0A0A] font-mono font-bold text-sm uppercase tracking-wider transition-all flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(163,230,53,0.3)] disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              {mode === 'login' ? 'เข้าสู่ระบบ' : 'สมัครสมาชิก'}
            </button>

            {/* Quick Demo Sign In Button */}
            {mode === 'login' && (
              <button
                type="button"
                disabled={loading}
                onClick={async () => {
                  setLoading(true);
                  setError(null);
                  try {
                    const supabase = createClient();
                    const { error: authError } = await supabase.auth.signInWithPassword({
                      email: 'demo@workout.com',
                      password: 'password123',
                    });
                    if (authError) throw authError;
                    router.push('/dashboard');
                    router.refresh();
                  } catch (err: any) {
                    setError(err.message || 'Demo login failed');
                  } finally {
                    setLoading(false);
                  }
                }}
                className="w-full py-2.5 rounded-xl bg-[#1F1F1F] hover:bg-[#2A2A2A] text-[#A1A1A1] hover:text-white font-mono text-xs font-bold transition-all border border-[#333] flex items-center justify-center gap-2"
              >
                <span>ทดลองใช้งาน (Demo Account)</span>
              </button>
            )}
          </form>

          {/* Switch link */}
          <div className="text-center text-sm text-[#A1A1A1]">
            {mode === 'login' ? (
              <>
                ยังไม่มีบัญชี?{' '}
                <Link href="/register" className="text-[#A3E635] hover:text-[#BEF264] font-semibold">
                  สมัครสมาชิก
                </Link>
              </>
            ) : (
              <>
                มีบัญชีอยู่แล้ว?{' '}
                <Link href="/login" className="text-[#A3E635] hover:text-[#BEF264] font-semibold">
                  เข้าสู่ระบบ
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
