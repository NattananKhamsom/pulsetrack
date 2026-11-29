'use client';

import React, { useMemo, useState } from 'react';
import { Activity, Info, ArrowRight } from 'lucide-react';
import Link from 'next/link';
import type { DistributionResult } from '@/lib/services/volumeEngine';
import {
  DEFAULT_MUSCLE_TO_GROUP,
  UI_DISCLAIMERS,
  ZONE_DISPLAY,
  type MuscleGroupKey,
} from '@/lib/constants/distributionConfig';
import { DetailedMuscleMap, MUSCLE_REGISTRY } from './DetailedMuscleMap';

interface MuscleMapSvgProps {
  distribution: DistributionResult;
  muscleToGroup?: Record<string, MuscleGroupKey | null>;
  selectedMuscle?: string | null;
  onSelectMuscle?: (muscle: string | null) => void;
}

export const MuscleMapSvg: React.FC<MuscleMapSvgProps> = ({
  distribution,
  muscleToGroup = DEFAULT_MUSCLE_TO_GROUP,
  selectedMuscle: externalSelectedMuscle,
  onSelectMuscle: externalOnSelectMuscle,
}) => {
  const [internalSelectedMuscle, setInternalSelectedMuscle] = useState<string | null>(null);

  const selectedMuscle =
    externalSelectedMuscle !== undefined ? externalSelectedMuscle : internalSelectedMuscle;
  const handleSelectMuscle = (muscle: string | null) => {
    if (externalOnSelectMuscle) {
      externalOnSelectMuscle(muscle);
    } else {
      setInternalSelectedMuscle(muscle);
    }
  };

  // Map each of the 17 muscles to its parent group's setsPerWeek (FR-27)
  const { muscleVolumeMap, groupByKey } = useMemo(() => {
    const byKey = Object.fromEntries(distribution.groups.map((g) => [g.groupKey, g]));
    const vol: Record<string, number> = {};
    for (const [muscleKey, groupKey] of Object.entries(muscleToGroup)) {
      if (groupKey && byKey[groupKey]) {
        vol[muscleKey] = byKey[groupKey].setsPerWeek;
      } else {
        vol[muscleKey] = 0;
      }
    }
    return { muscleVolumeMap: vol, groupByKey: byKey };
  }, [distribution, muscleToGroup]);

  const activeMeta = selectedMuscle ? MUSCLE_REGISTRY[selectedMuscle] : null;
  const activeGroupKey = selectedMuscle ? muscleToGroup[selectedMuscle] : null;
  const activeGroupMetric = activeGroupKey ? groupByKey[activeGroupKey] : null;

  return (
    <div className="space-y-4">
      <div className="p-5 rounded-2xl bg-[#141414] border border-[#2A2A2A] space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#242428] pb-4">
          <div>
            <h2 className="text-base font-bold text-white tracking-tight flex items-center gap-2">
              <Activity className="w-5 h-5 text-indigo-400" />
              แผนที่กล้ามเนื้อ (SVG Volume Map)
            </h2>
            <p className="text-xs text-[#A1A1AA] mt-0.5">
              ระบายสีตามจำนวนเซตต่อสัปดาห์ของแต่ละกลุ่ม เทียบกับกลุ่มที่สูงสุดของคุณเอง (
              {distribution.groupMaxSetsPerWeek.toFixed(1)} เซต/สัปดาห์)
            </p>
          </div>

          {/* Relative scale legend (FR-27) */}
          <div className="flex items-center gap-2 text-[11px] font-mono text-[#A1A1AA] shrink-0">
            <span>0</span>
            <div className="flex items-center gap-1">
              <span className="w-4 h-3 rounded-sm bg-[#18181B] border border-[#2D2D32]" title="0 เซต/สัปดาห์" />
              <span className="w-4 h-3 rounded-sm bg-[#312E81]" title="≤ 25% ของกลุ่มสูงสุด" />
              <span className="w-4 h-3 rounded-sm bg-[#4338CA]" title="26–50% ของกลุ่มสูงสุด" />
              <span className="w-4 h-3 rounded-sm bg-[#6366F1]" title="51–75% ของกลุ่มสูงสุด" />
              <span className="w-4 h-3 rounded-sm bg-[#818CF8]" title="76–100% ของกลุ่มสูงสุด" />
            </div>
            <span>สูงสุด ({distribution.groupMaxSetsPerWeek.toFixed(1)})</span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* SVG Canvas */}
          <div className="lg:col-span-7 flex items-center justify-center p-4 rounded-xl bg-[#0F0F11] border border-[#222226] min-h-[380px]">
            <div className="w-full max-w-sm">
              <DetailedMuscleMap
                selectedMuscle={selectedMuscle}
                onSelectMuscle={handleSelectMuscle}
                volumeData={muscleVolumeMap}
                maxVolume={distribution.groupMaxSetsPerWeek}
                heatmapMode={true}
                showCard={false}
              />
            </div>
          </div>

          {/* Selected Muscle / Group Details */}
          <div className="lg:col-span-5 space-y-4">
            <div className="p-4 rounded-xl bg-[#101012] border border-[#242428] space-y-3">
              <h3 className="text-xs font-mono font-semibold text-[#A1A1AA] uppercase tracking-wider flex items-center gap-1.5">
                <Info className="w-3.5 h-3.5 text-sky-400" />
                รายละเอียดมัดกล้ามเนื้อที่เลือก
              </h3>

              {activeMeta ? (
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-base font-bold text-white">{activeMeta.nameEn}</p>
                      <p className="text-xs text-[#A1A1AA]">{activeMeta.nameTh}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSelectMuscle(null)}
                      className="text-xs text-[#71717A] hover:text-white underline"
                    >
                      ล้าง
                    </button>
                  </div>

                  {activeGroupMetric ? (
                    <div className="space-y-2.5 pt-2 border-t border-[#222226]">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-[#A1A1AA]">อยู่ในกลุ่มกล้ามเนื้อ</span>
                        <span className="font-semibold text-indigo-300">
                          {activeGroupMetric.labelTh} ({activeGroupMetric.labelEn})
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div className="p-2.5 rounded-lg bg-[#18181B] border border-[#27272A]">
                          <p className="text-[11px] text-[#8E8E93]">เซต / สัปดาห์</p>
                          <p className="text-lg font-mono font-bold text-white">
                            {activeGroupMetric.setsPerWeek.toFixed(1)}
                          </p>
                        </div>
                        <div className="p-2.5 rounded-lg bg-[#18181B] border border-[#27272A]">
                          <p className="text-[11px] text-[#8E8E93]">วัน / สัปดาห์</p>
                          <p className="text-lg font-mono font-bold text-white">
                            {activeGroupMetric.daysPerWeek.toFixed(1)}
                          </p>
                        </div>
                      </div>

                      {activeGroupMetric.zoneShare && (
                        <div className="space-y-1.5 pt-1">
                          <p className="text-[11px] text-[#8E8E93]">สัดส่วนโซนความหนัก</p>
                          <div className="flex flex-wrap gap-1.5">
                            {(['heavy', 'moderate', 'light', 'unclassified'] as const).map((z) => {
                              const pct = activeGroupMetric.zoneShare![z];
                              if (pct === 0) return null;
                              return (
                                <span
                                  key={z}
                                  className={`text-[11px] font-mono px-2 py-0.5 rounded-md border ${ZONE_DISPLAY[z].bgClass} ${ZONE_DISPLAY[z].textClass}`}
                                >
                                  {ZONE_DISPLAY[z].labelTh} {pct}%
                                </span>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      <Link
                        href={`/dashboard/exercises?group=${activeGroupMetric.groupKey}`}
                        className="inline-flex items-center gap-1.5 text-xs text-indigo-300 hover:text-indigo-200 pt-1"
                      >
                        <span>ดูท่าฝึกกลุ่ม{activeGroupMetric.labelTh}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  ) : (
                    <div className="p-3 rounded-lg bg-[#18181B] border border-[#27272A] text-xs text-[#A1A1AA]">
                      มัดนี้ ({selectedMuscle}) ไม่ได้จัดเข้ากลุ่มใดใน 10 กลุ่มหลักตามเอกสารนักกายภาพ (OI-1)
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-xs text-[#71717A] leading-relaxed">
                  คลิกที่มัดกล้ามเนื้อบนแผนที่ (สลับดูด้านหน้า/ด้านหลังได้) เพื่อดูตัวเลขปริมาณการฝึกของกลุ่มกล้ามเนื้อนั้น
                </p>
              )}
            </div>

            <div className="p-3.5 rounded-xl bg-[#101012] border border-[#242428] text-[11px] text-[#8E8E93] leading-relaxed">
              {UI_DISCLAIMERS.muscleMapScaleNote}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
