'use client';

import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { TrendingUp } from 'lucide-react';
import {
  MUSCLE_GROUPS_ORDER,
  type MuscleGroupDefinition,
  type MuscleGroupKey,
} from '@/lib/constants/distributionConfig';
import type { WeeklyTrendPoint } from '@/lib/services/volumeEngine';

interface WeeklyTrendChartProps {
  trend: WeeklyTrendPoint[];
  groupDefinitions?: MuscleGroupDefinition[];
}

export const WeeklyTrendChart: React.FC<WeeklyTrendChartProps> = ({
  trend,
  groupDefinitions = [...MUSCLE_GROUPS_ORDER],
}) => {
  const [selectedGroup, setSelectedGroup] = useState<MuscleGroupKey>('chest');

  const selectedDef = useMemo(
    () => groupDefinitions.find((g) => g.group_key === selectedGroup) ?? groupDefinitions[0],
    [groupDefinitions, selectedGroup]
  );

  const chartData = useMemo(
    () =>
      trend.map((pt) => ({
        label: pt.label,
        weekRange: `${pt.weekStart} – ${pt.weekEnd}`,
        sets: pt.groupSets ? pt.groupSets[selectedGroup] : null,
      })),
    [trend, selectedGroup]
  );

  return (
    <section className="rounded-2xl bg-[#141414] border border-[#2A2A2A] p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#242428] pb-3.5">
        <div>
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-indigo-400" />
            แนวโน้มเซตรายสัปดาห์ (12 สัปดาห์ปฏิทิน)
          </h2>
          <p className="text-[11px] text-[#8E8E93] mt-0.5">
            แสดงเฉพาะหน่วยเซต (Primary 1.0 / Secondary 0.5) · สัปดาห์ก่อนวันเซสชันแรกเว้นว่างไว้
          </p>
        </div>

        <select
          value={selectedGroup}
          onChange={(e) => setSelectedGroup(e.target.value as MuscleGroupKey)}
          className="px-3 py-2 rounded-xl bg-[#0F0F0F] border border-[#2A2A2A] text-xs font-medium text-white focus:outline-none focus:border-indigo-400 self-start sm:self-center"
        >
          {groupDefinitions.map((g) => (
            <option key={g.group_key} value={g.group_key}>
              {g.sort_order}. {g.label_th} ({g.label_en})
            </option>
          ))}
        </select>
      </div>

      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#222226" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fill: '#8E8E93', fontSize: 11 }}
              axisLine={{ stroke: '#2A2A2E' }}
              tickLine={false}
            />
            <YAxis
              allowDecimals={true}
              tick={{ fill: '#8E8E93', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              cursor={{ fill: 'rgba(99, 102, 241, 0.08)' }}
              contentStyle={{
                backgroundColor: '#111114',
                border: '1px solid #2A2A32',
                borderRadius: '12px',
                fontSize: '12px',
                color: '#FFFFFF',
              }}
              formatter={(value: unknown) => {
                if (value === null || value === undefined) return ['ยังไม่มีข้อมูล', selectedDef?.label_th ?? ''];
                return [`${Number(value).toFixed(1)} เซต`, selectedDef?.label_th ?? ''];
              }}
              labelFormatter={(_, payload) => payload?.[0]?.payload?.weekRange ?? ''}
            />
            <Bar
              dataKey="sets"
              fill="#6366F1"
              radius={[6, 6, 0, 0]}
              maxBarSize={36}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
};
