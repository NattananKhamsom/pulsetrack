'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import {
  Activity,
  BarChart3,
  BookOpen,
  Calendar,
  Dumbbell,
  Info,
  PlusCircle,
  SlidersHorizontal,
  Weight,
} from 'lucide-react';
import type {
  ExerciseOneRm,
  ExerciseWithMuscles,
  TrainingGoal,
  WorkoutSessionWithSets,
} from '@/lib/types/database';
import {
  DEFAULT_MUSCLE_TO_GROUP,
  MUSCLE_GROUPS_ORDER,
  UI_DISCLAIMERS,
  ZONE_DISPLAY,
  type IntensityZone,
  type MuscleGroupDefinition,
  type MuscleGroupKey,
} from '@/lib/constants/distributionConfig';
import {
  computeGoalPanel,
  computeGroupMetrics,
  formatLocalIsoDate,
} from '@/lib/services/volumeEngine';
import {
  toEngineExercises,
  toEngineOneRms,
  toEngineSessions,
} from '@/lib/services/volumeAdapter';
import { MuscleMapSvg } from './MuscleMapSvg';

interface DashboardViewProps {
  sessions: WorkoutSessionWithSets[];
  exercises: ExerciseWithMuscles[];
  oneRms: ExerciseOneRm[];
  trainingGoal: TrainingGoal;
  muscleToGroup?: Record<string, MuscleGroupKey | null>;
  groupDefinitions?: MuscleGroupDefinition[];
}

const ZONES: IntensityZone[] = ['heavy', 'moderate', 'light', 'unclassified'];

export const DashboardView: React.FC<DashboardViewProps> = ({
  sessions,
  exercises,
  oneRms,
  trainingGoal,
  muscleToGroup = DEFAULT_MUSCLE_TO_GROUP,
  groupDefinitions = [...MUSCLE_GROUPS_ORDER],
}) => {
  const viewDate = useMemo(() => formatLocalIsoDate(), []);

  const distribution = useMemo(
    () =>
      computeGroupMetrics({
        sessions: toEngineSessions(sessions),
        exercises: toEngineExercises(exercises),
        oneRmRecords: toEngineOneRms(oneRms),
        viewDate,
        muscleToGroup,
        groupDefinitions,
      }),
    [sessions, exercises, oneRms, viewDate, muscleToGroup, groupDefinitions]
  );

  const goalPanel = useMemo(
    () => computeGoalPanel(trainingGoal, distribution),
    [trainingGoal, distribution]
  );

  // Bar scale ceiling: at least 10 so hypertrophy reference is visually legible
  const barMax = Math.max(10, distribution.groupMaxSetsPerWeek);

  return (
    <div className="space-y-6 pb-8">
      {/* Header + Action Buttons */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2.5">
            <Activity className="w-6 h-6 text-indigo-400" />
            การกระจายปริมาณการฝึก (10 กลุ่มกล้ามเนื้อ)
          </h1>
          <p className="text-xs text-[#A1A1AA] mt-1">
            {UI_DISCLAIMERS.measurementScope} · {UI_DISCLAIMERS.bodyweightZoneNote}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/dashboard/one-rm"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#18181B] border border-[#2A2A2E] text-xs font-medium text-[#D4D4D8] hover:text-white hover:border-[#3F3F46] transition-colors"
          >
            <Weight className="w-4 h-4 text-sky-400" />
            จัดการ 1RM
          </Link>
          <Link
            href="/dashboard/log"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-xs font-semibold text-white transition-colors"
          >
            <PlusCircle className="w-4 h-4" />
            บันทึกการฝึก
          </Link>
        </div>
      </div>

      {/* Mandatory Data Size Badge (CALCULATION_LOGIC.md Section 6 & NFR-09) */}
      <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#141416] border border-[#2A2A2E] text-[#E4E4E7]">
          <Calendar className="w-3.5 h-3.5 text-indigo-400" />
          ข้อมูล {distribution.window.windowDays} วัน · {distribution.sessionCount} เซสชัน ·{' '}
          {distribution.totalSets} เซต
        </span>
        {distribution.unclassifiedSets > 0 && (
          <span className="px-3 py-1.5 rounded-xl bg-[#141416] border border-[#2A2A2E] text-[#A1A1AA]">
            ไม่จัดโซน (น้ำหนักตัว): {distribution.unclassifiedSets} เซต
          </span>
        )}
        {distribution.unmappedSets > 0 && (
          <span className="px-3 py-1.5 rounded-xl bg-[#141416] border border-[#2A2A2E] text-[#A1A1AA]">
            เซตที่ไม่เข้ากลุ่มใด: {distribution.unmappedSets} เซต
          </span>
        )}
        <span className="text-[11px] text-[#71717A] ml-auto">
          ช่วงเวลา: {distribution.window.currentStart} ถึง {distribution.window.currentEnd}
        </span>
      </div>

      {/* Empty State when no sets in current window (CALCULATION_LOGIC.md Section 6) */}
      {distribution.totalSets === 0 ? (
        <div className="p-8 rounded-2xl bg-[#141414] border border-[#2A2A2A] text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-[#1E1E24] border border-[#2D2D35] flex items-center justify-center mx-auto text-indigo-300">
            <Dumbbell className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-white">
              ยังไม่มีข้อมูลใน {distribution.window.windowDays} วันล่าสุด
            </h2>
            <p className="text-xs text-[#A1A1AA] max-w-md mx-auto">
              เริ่มบันทึกเซสชันการฝึกเพื่อดูการกระจายปริมาณเซตต่อสัปดาห์ วันต่อสัปดาห์ และสัดส่วนโซนความหนักของทั้ง 10 กลุ่มกล้ามเนื้อ
            </p>
          </div>
          <Link
            href="/dashboard/log"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-sm font-semibold text-white transition-colors"
          >
            <PlusCircle className="w-4 h-4" />
            เริ่มบันทึกเซสชันแรก
          </Link>
        </div>
      ) : (
        <>
          {/* Goal Reference Panel (FR-31 — Strictly Non-Judgmental, No Red/Green) */}
          <section className="rounded-2xl bg-[#141414] border border-[#2A2A2A] p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#242428] pb-3.5">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-indigo-500/15 text-indigo-300 border border-indigo-400/30">
                  <BookOpen className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-white">
                    แผงค่าอ้างอิงของเป้าหมาย: {goalPanel.reference.labelTh}
                  </h2>
                  <p className="text-[11px] text-[#8E8E93]">
                    แสดงตัวเลขของคุณข้างค่าอ้างอิงจากแนวทางทั่วไป (ไม่มีการตัดสินผ่าน/ไม่ผ่าน)
                  </p>
                </div>
              </div>
              <Link
                href="/dashboard/profile"
                className="inline-flex items-center gap-1.5 text-xs text-indigo-300 hover:text-indigo-200 self-start sm:self-center"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                เปลี่ยนเป้าหมาย
              </Link>
            </div>

            {/* Goal-specific numbers side-by-side with reference */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-[#101012] border border-[#242428] space-y-2">
                <p className="text-[11px] font-mono uppercase tracking-wider text-[#8E8E93]">
                  ตัวเลขของคุณ ({distribution.window.windowDays} วันล่าสุด)
                </p>

                {goalPanel.goal === 'strength' && (
                  <div className="space-y-1.5">
                    <p className="text-base font-bold text-white">
                      เซตโซนหนัก:{' '}
                      <span className="font-mono text-indigo-300">
                        {goalPanel.heavySets} ใน {goalPanel.classifiedSets} เซตที่จัดโซนได้
                        {goalPanel.heavySharePct !== null ? ` (${goalPanel.heavySharePct}%)` : ''}
                      </span>
                    </p>
                    <p className="text-sm text-[#D4D4D8]">
                      จำนวนวันที่มีเซตโซนหนัก:{' '}
                      <span className="font-mono font-semibold text-white">
                        {goalPanel.heavyDaysPerWeek.toFixed(1)} วัน/สัปดาห์
                      </span>
                    </p>
                  </div>
                )}

                {goalPanel.goal === 'hypertrophy' && (
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-1">
                    {goalPanel.groupSetsPerWeek.map((g) => (
                      <div
                        key={g.groupKey}
                        className="px-2.5 py-1.5 rounded-lg bg-[#17171B] border border-[#242428]"
                      >
                        <p className="text-[11px] text-[#A1A1AA] truncate">{g.labelTh}</p>
                        <p className="text-sm font-mono font-bold text-white">
                          {g.setsPerWeek.toFixed(1)}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                {goalPanel.goal === 'general_health' && (
                  <div className="space-y-1.5">
                    <p className="text-base font-bold text-white">
                      ความถี่การฝึก:{' '}
                      <span className="font-mono text-indigo-300">
                        {goalPanel.activeDaysPerWeek.toFixed(1)} วัน/สัปดาห์
                      </span>
                    </p>
                    <p className="text-sm text-[#D4D4D8]">
                      กลุ่มกล้ามเนื้อที่ฝึกอย่างน้อย 1 วัน:{' '}
                      <span className="font-mono font-semibold text-white">
                        {goalPanel.activeGroupCount} จาก {goalPanel.totalGroupCount} กลุ่ม
                      </span>
                    </p>
                  </div>
                )}
              </div>

              <div className="p-4 rounded-xl bg-[#101012] border border-[#242428] space-y-2">
                <p className="text-[11px] font-mono uppercase tracking-wider text-[#8E8E93]">
                  ค่าอ้างอิงจากแนวทางทั่วไป
                </p>
                <p className="text-base font-bold text-white">
                  {goalPanel.reference.referenceSummaryTh}
                </p>
                <p className="text-xs text-[#A1A1AA]">
                  ที่มา: {goalPanel.reference.source}
                </p>
              </div>
            </div>

            {/* Required Disclaimer Bullets (CALCULATION_LOGIC.md Section 5) */}
            <div className="p-3.5 rounded-xl bg-[#101012] border border-[#222226] space-y-1">
              <p className="text-[11px] font-semibold text-[#A1A1AA] flex items-center gap-1.5">
                <Info className="w-3.5 h-3.5 text-sky-400" />
                หมายเหตุการตีความค่าอ้างอิง
              </p>
              <ul className="text-[11px] text-[#8E8E93] list-disc pl-5 space-y-0.5 leading-relaxed">
                {UI_DISCLAIMERS.goalReferenceNotes.map((note, idx) => (
                  <li key={idx}>{note}</li>
                ))}
              </ul>
            </div>
          </section>

          {/* 10 Muscle Groups Fixed-Order Distribution Table & Stacked Zone Bars (FR-28) */}
          <section className="rounded-2xl bg-[#141414] border border-[#2A2A2A] p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#242428] pb-3.5">
              <div>
                <h2 className="text-base font-bold text-white flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-indigo-400" />
                  ปริมาณการฝึกแยกตาม 10 กลุ่มกล้ามเนื้อ (ลำดับคงที่)
                </h2>
                <p className="text-[11px] text-[#8E8E93] mt-0.5">
                  Primary = 1.0, Secondary = 0.5 (นับครั้งเดียวต่อกลุ่มต่อเซต · ผลรวมทุกกลุ่มไม่เท่ากับจำนวนเซตจริง)
                </p>
              </div>

              {/* Neutral Zone Legend */}
              <div className="flex flex-wrap items-center gap-2 text-[11px]">
                {ZONES.map((z) => (
                  <span key={z} className="inline-flex items-center gap-1.5 text-[#C4C4CC]">
                    <span
                      className="w-2.5 h-2.5 rounded-sm"
                      style={{ backgroundColor: ZONE_DISPLAY[z].color }}
                    />
                    {ZONE_DISPLAY[z].labelTh}
                  </span>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              {distribution.groups.map((g) => {
                const totalWidthPct =
                  g.setsPerWeek > 0 ? Math.min(100, (g.setsPerWeek / barMax) * 100) : 0;

                const deltaLabel =
                  g.delta === null
                    ? '—'
                    : g.delta > 0
                    ? `+${g.delta.toFixed(1)}`
                    : g.delta.toFixed(1);

                return (
                  <div
                    key={g.groupKey}
                    className="p-3.5 rounded-xl bg-[#101012] border border-[#222226] space-y-2"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-[140px]">
                        <span className="text-xs font-mono text-[#71717A] w-5">
                          {g.sortOrder}.
                        </span>
                        <span className="text-sm font-semibold text-white">{g.labelTh}</span>
                        <span className="text-xs text-[#71717A]">({g.labelEn})</span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono">
                        <span className="text-white font-semibold">
                          {g.setsPerWeek.toFixed(1)}{' '}
                          <span className="text-[#8E8E93] font-normal">เซต/สัปดาห์</span>
                        </span>
                        <span className="text-[#D4D4D8]">
                          {g.daysPerWeek.toFixed(1)}{' '}
                          <span className="text-[#8E8E93]">วัน/สัปดาห์</span>
                        </span>
                        <span
                          className="text-[#A1A1AA]"
                          title="การเปลี่ยนแปลงเทียบหน้าต่างก่อนหน้า"
                        >
                          Δ {deltaLabel}
                        </span>
                      </div>
                    </div>

                    {/* Stacked Horizontal Bar by Zone */}
                    <div className="w-full h-3 rounded-full bg-[#1C1C21] overflow-hidden flex">
                      {g.zoneShare && totalWidthPct > 0 && (
                        <div
                          className="h-full flex overflow-hidden rounded-full transition-all duration-300"
                          style={{ width: `${totalWidthPct}%` }}
                        >
                          {ZONES.map((z) => {
                            const pct = g.zoneShare![z];
                            if (pct === 0) return null;
                            return (
                              <div
                                key={z}
                                style={{
                                  width: `${pct}%`,
                                  backgroundColor: ZONE_DISPLAY[z].color,
                                }}
                                title={`${ZONE_DISPLAY[z].labelTh}: ${pct}%`}
                              />
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Zone Share Row (hidden when totalSets = 0 per Section 6) */}
                    {g.zoneShare && (
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-[#A1A1AA]">
                        <span>สัดส่วนโซน:</span>
                        {ZONES.map((z) => {
                          const pct = g.zoneShare![z];
                          if (pct === 0 && z === 'unclassified') return null;
                          return (
                            <span
                              key={z}
                              className="inline-flex items-center gap-1 text-[#C4C4CC]"
                            >
                              <span
                                className="w-2 h-2 rounded-full"
                                style={{ backgroundColor: ZONE_DISPLAY[z].color }}
                              />
                              {ZONE_DISPLAY[z].labelTh} {pct}%
                            </span>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </>
      )}

      {/* SVG Muscle Map (FR-27) */}
      <MuscleMapSvg distribution={distribution} muscleToGroup={muscleToGroup} />
    </div>
  );
};
