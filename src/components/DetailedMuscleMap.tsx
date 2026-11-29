'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Info, ArrowRight, Check } from 'lucide-react';

export interface DetailedMuscleMapProps {
  selectedMuscle?: string | null;
  onSelectMuscle?: (muscle: string | null) => void;
  onNavigateToExercises?: boolean; // If true, clicking or clicking action button navigates to /dashboard/exercises?muscle=...
  volumeData?: Record<string, number>; // Group setsPerWeek mapped onto each muscle for heatmap mode
  maxVolume?: number; // User's highest group setsPerWeek (relative scale, FR-27)
  heatmapMode?: boolean;
  className?: string;
  showCard?: boolean;
  compact?: boolean;
}

export interface MuscleMeta {
  key: string;
  nameEn: string;
  nameTh: string;
  category: 'push' | 'pull' | 'quad' | 'hamstring' | 'hip_flexor' | 'glute' | 'core' | 'lower';
  color: string;
  views: ('front' | 'back')[];
}

export const MUSCLE_REGISTRY: Record<string, MuscleMeta> = {
  chest: { key: 'chest', nameEn: 'Chest', nameTh: 'หน้าอก (Pectorals)', category: 'push', color: '#A3E635', views: ['front'] },
  shoulder_front: { key: 'shoulder_front', nameEn: 'Front Deltoids', nameTh: 'ไหล่หน้า (Anterior Deltoids)', category: 'push', color: '#A3E635', views: ['front'] },
  tricep: { key: 'tricep', nameEn: 'Triceps', nameTh: 'หลังแขน (Triceps Brachii)', category: 'push', color: '#A3E635', views: ['back'] },
  bicep: { key: 'bicep', nameEn: 'Biceps', nameTh: 'หน้าแขน (Biceps Brachii)', category: 'pull', color: '#3B82F6', views: ['front'] },
  lat: { key: 'lat', nameEn: 'Lats', nameTh: 'ปีก / หลังกว้าง (Latissimus Dorsi)', category: 'pull', color: '#3B82F6', views: ['back'] },
  trap_upper: { key: 'trap_upper', nameEn: 'Upper Traps', nameTh: 'บ่าส่วนบน (Upper Trapezius)', category: 'pull', color: '#3B82F6', views: ['front', 'back'] },
  trap_mid: { key: 'trap_mid', nameEn: 'Mid Back / Traps', nameTh: 'หลังกลาง / สะบัก (Mid & Lower Traps)', category: 'pull', color: '#3B82F6', views: ['back'] },
  rear_delt: { key: 'rear_delt', nameEn: 'Rear Deltoids', nameTh: 'ไหล่หลัง (Posterior Deltoids)', category: 'pull', color: '#3B82F6', views: ['back'] },
  rhomboid: { key: 'rhomboid', nameEn: 'Rhomboids', nameTh: 'สะบักด้านใน (Rhomboids)', category: 'pull', color: '#3B82F6', views: ['back'] },
  quad: { key: 'quad', nameEn: 'Quadriceps', nameTh: 'ต้นขาด้านหน้า (Quads)', category: 'quad', color: '#F59E0B', views: ['front'] },
  hamstring: { key: 'hamstring', nameEn: 'Hamstrings', nameTh: 'ต้นขาด้านหลัง (Hamstrings)', category: 'hamstring', color: '#8B5CF6', views: ['back'] },
  glute: { key: 'glute', nameEn: 'Glutes', nameTh: 'สะโพก / ก้น (Gluteus Maximus)', category: 'glute', color: '#10B981', views: ['back'] },
  hip_flexor: { key: 'hip_flexor', nameEn: 'Hip Flexors', nameTh: 'ข้อพับสะโพก (Iliopsoas)', category: 'hip_flexor', color: '#EF4444', views: ['front'] },
  calf: { key: 'calf', nameEn: 'Calves', nameTh: 'น่อง (Gastrocnemius & Soleus)', category: 'lower', color: '#06B6D4', views: ['front', 'back'] },
  abs: { key: 'abs', nameEn: 'Abdominals', nameTh: 'กล้ามเนื้อหน้าท้อง 6-Pack', category: 'core', color: '#FB923C', views: ['front'] },
  obliques: { key: 'obliques', nameEn: 'Obliques', nameTh: 'เอวด้านข้าง (External Obliques)', category: 'core', color: '#FB923C', views: ['front'] },
  lower_back: { key: 'lower_back', nameEn: 'Lower Back', nameTh: 'หลังส่วนล่าง (Erector Spinae)', category: 'pull', color: '#6366F1', views: ['back'] },
};

export const DetailedMuscleMap: React.FC<DetailedMuscleMapProps> = ({
  selectedMuscle = null,
  onSelectMuscle,
  onNavigateToExercises = false,
  volumeData = {},
  maxVolume,
  heatmapMode = false,
  className = '',
  showCard = true,
  compact = false,
}) => {
  const router = useRouter();
  const [viewMode, setViewMode] = useState<'front' | 'back'>('front');
  const [hoveredMuscle, setHoveredMuscle] = useState<string | null>(null);
  const hoverTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Debounced hover handlers to completely eliminate mouse-flicker between adjacent muscle borders
  const handleMouseEnter = (muscleKey: string) => {
    if (hoverTimeoutRef.current) {
      clearTimeout(hoverTimeoutRef.current);
      hoverTimeoutRef.current = null;
    }
    setHoveredMuscle(muscleKey);
  };

  const handleMouseLeave = () => {
    if (hoverTimeoutRef.current) {
      clearTimeout(hoverTimeoutRef.current);
    }
    hoverTimeoutRef.current = setTimeout(() => {
      setHoveredMuscle(null);
    }, 70);
  };

  // Clean up timeout on unmount
  useEffect(() => {
    return () => {
      if (hoverTimeoutRef.current) {
        clearTimeout(hoverTimeoutRef.current);
      }
    };
  }, []);

  // Automatically switch view if a selected muscle belongs strictly to the other view
  useEffect(() => {
    if (selectedMuscle && MUSCLE_REGISTRY[selectedMuscle]) {
      const meta = MUSCLE_REGISTRY[selectedMuscle];
      if (!meta.views.includes(viewMode)) {
        setViewMode(meta.views[0]);
      }
    }
  }, [selectedMuscle]);

  const activeMuscleKey = hoveredMuscle || selectedMuscle;
  const activeMeta = activeMuscleKey ? MUSCLE_REGISTRY[activeMuscleKey] : null;
  const activeVolume = activeMuscleKey && volumeData[activeMuscleKey] ? volumeData[activeMuscleKey] : 0;

  const computedMax =
    maxVolume && maxVolume > 0
      ? maxVolume
      : Math.max(0, ...Object.values(volumeData).filter((v) => Number.isFinite(v)));

  // Determine SVG fill color based on selection, hover, or relative monochromatic heatmap (FR-27)
  const getFill = (muscleKey: string) => {
    const isSelected = selectedMuscle === muscleKey;
    const isHovered = hoveredMuscle === muscleKey;
    const volume = volumeData[muscleKey] || 0;

    if (isSelected) {
      return '#38BDF8'; // Neutral sky highlight when selected
    }

    if (isHovered) {
      return '#6366F1'; // Neutral indigo highlight on hover
    }

    if (heatmapMode) {
      if (volume <= 0 || computedMax <= 0) return '#18181B'; // Idle surface
      const ratio = volume / computedMax;
      if (ratio > 0.75) return '#818CF8'; // Highest quartile (relative to user's own max)
      if (ratio > 0.5) return '#6366F1';
      if (ratio > 0.25) return '#4338CA';
      return '#312E81';
    }

    return '#1F1F23'; // Sleek dark surface default
  };

  const getStroke = (muscleKey: string) => {
    if (selectedMuscle === muscleKey) return '#7DD3FC';
    if (hoveredMuscle === muscleKey) return '#E0E7FF';
    return '#2D2D32';
  };

  const handleMuscleClick = (muscleKey: string) => {
    if (onSelectMuscle) {
      if (selectedMuscle === muscleKey) {
        onSelectMuscle(null); // Toggle deselect
      } else {
        onSelectMuscle(muscleKey);
      }
    }

    if (onNavigateToExercises) {
      router.push(`/dashboard/exercises?muscle=${muscleKey}`);
    }
  };

  const renderMuscleGroupProps = (muscleKey: string) => ({
    fill: getFill(muscleKey),
    stroke: getStroke(muscleKey),
    strokeWidth: selectedMuscle === muscleKey ? '2' : '1.2',
    className: 'cursor-pointer transition-colors duration-150',
    onMouseEnter: () => handleMouseEnter(muscleKey),
    onMouseLeave: handleMouseLeave,
    onClick: () => handleMuscleClick(muscleKey),
  });

  return (
    <div className={`relative flex flex-col items-center w-full select-none ${className}`}>
      {/* View Switcher Header - Fixed Height to prevent layout jitter */}
      <div className="w-full flex items-center justify-between h-10 px-2 border-b border-[#262626]">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="text-[11px] font-mono uppercase tracking-wider text-[#A1A1A1] font-semibold truncate">
            {viewMode === 'front' ? 'Anterior (ด้านหน้า)' : 'Posterior (ด้านหลัง)'}
          </span>
        </div>

        {/* View Toggle Buttons */}
        <div className="flex items-center p-0.5 bg-[#141414] rounded-xl border border-[#2A2A2A]">
          <button
            type="button"
            onClick={() => setViewMode('front')}
            className={`px-3 py-1 rounded-lg text-xs font-mono font-bold transition-all ${
              viewMode === 'front'
                ? 'bg-[#A3E635] text-[#0A0A0A] shadow-[0_0_10px_rgba(163,230,53,0.3)]'
                : 'text-[#A1A1A1] hover:text-white'
            }`}
          >
            ด้านหน้า
          </button>
          <button
            type="button"
            onClick={() => setViewMode('back')}
            className={`px-3 py-1 rounded-lg text-xs font-mono font-bold transition-all ${
              viewMode === 'back'
                ? 'bg-[#3B82F6] text-white shadow-[0_0_10px_rgba(59,130,246,0.3)]'
                : 'text-[#A1A1A1] hover:text-white'
            }`}
          >
            ด้านหลัง
          </button>
        </div>
      </div>

      {/* Fixed-Height Info Pill Bar (Never causes height shift) */}
      <div className="w-full h-8 flex items-center justify-center px-2 my-1">
        {activeMeta ? (
          <div className="flex items-center gap-2 px-3 py-0.5 rounded-full bg-[#1A1A1A] border border-[#333] text-xs font-mono animate-fadeIn">
            <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: activeMeta.color }} />
            <span className="font-bold text-white tracking-wide truncate max-w-[140px]">{activeMeta.nameEn}</span>
            <span className="text-[#888] text-[10px] hidden sm:inline truncate max-w-[120px]">({activeMeta.nameTh})</span>
            {selectedMuscle === activeMeta.key && (
              <span className="text-[10px] font-bold text-[#A3E635] ml-1 bg-[#A3E635]/20 px-1.5 py-0.2 rounded">✓ Active</span>
            )}
          </div>
        ) : (
          <span className="text-[11px] font-mono text-[#555] tracking-wide">
            ชี้หรือคลิกที่มัดกล้ามเนื้อ (Front / Back)
          </span>
        )}
      </div>

      {/* SVG Container - Locked Aspect Ratio to completely prevent jumping or resizing */}
      <div className={`w-full max-w-[280px] aspect-[240/420] mx-auto relative flex items-center justify-center ${compact ? 'max-w-[220px]' : ''}`}>
        <svg
          viewBox="0 0 240 420"
          preserveAspectRatio="xMidYMid meet"
          className="w-full h-full drop-shadow-[0_10px_25px_rgba(0,0,0,0.8)]"
          style={{ touchAction: 'manipulation' }}
        >
          {viewMode === 'front' ? (
            /* ==============================================================
               ANTERIOR / FRONT ANATOMICAL SVG
               ============================================================== */
            <g id="anterior-view">
              {/* Head Silhouette */}
              <ellipse cx="120" cy="32" rx="16" ry="22" fill="#171717" stroke="#2A2A2A" strokeWidth="1.2" />
              <path d="M 112 50 L 110 66 L 130 66 L 128 50 Z" fill="#171717" stroke="#2A2A2A" strokeWidth="1" />

              {/* Clavicle Guide Lines */}
              <path d="M 86 72 Q 120 78 154 72" fill="none" stroke="#2E2E2E" strokeWidth="1" strokeDasharray="2,2" />

              {/* Upper Trapezius Front (Left & Right) */}
              <g id="front-trap-upper" {...renderMuscleGroupProps('trap_upper')}>
                {/* Left Collar */}
                <path d="M 110 54 L 84 72 L 98 74 L 111 66 Z" />
                {/* Right Collar */}
                <path d="M 130 54 L 156 72 L 142 74 L 129 66 Z" />
              </g>

              {/* Anterior Deltoids (Shoulders Front) */}
              <g id="front-shoulder" {...renderMuscleGroupProps('shoulder_front')}>
                {/* Left Front Shoulder */}
                <path d="M 84 72 C 72 74 62 84 62 96 C 62 104 68 112 74 114 C 78 114 84 102 86 92 C 86 82 86 76 84 72 Z" />
                {/* Right Front Shoulder */}
                <path d="M 156 72 C 168 74 178 84 178 96 C 178 104 172 112 166 114 C 162 114 156 102 154 92 C 154 82 154 76 156 72 Z" />
              </g>

              {/* Chest (Pectoralis Major Left & Right) */}
              <g id="front-chest" {...renderMuscleGroupProps('chest')}>
                {/* Left Pec */}
                <path d="M 118 74 L 88 77 C 82 84 80 96 82 108 C 84 118 94 124 106 124 C 114 124 118 121 118 120 Z" />
                {/* Right Pec */}
                <path d="M 122 74 L 152 77 C 158 84 160 96 158 108 C 156 118 146 124 134 124 C 126 124 122 121 122 120 Z" />
              </g>

              {/* Biceps Brachii (Left & Right) */}
              <g id="front-bicep" {...renderMuscleGroupProps('bicep')}>
                {/* Left Bicep */}
                <path d="M 72 115 C 64 120 62 134 64 148 C 66 154 72 156 76 154 C 80 148 82 136 82 124 C 80 118 76 114 72 115 Z" />
                {/* Right Bicep */}
                <path d="M 168 115 C 176 120 178 134 176 148 C 174 154 168 156 164 154 C 160 148 158 136 158 124 C 160 118 164 114 168 115 Z" />
              </g>

              {/* Forearms Silhouette */}
              <g fill="#171717" stroke="#2A2A2A" strokeWidth="1">
                {/* Left Forearm */}
                <path d="M 64 156 C 54 168 50 186 54 212 L 64 212 C 68 198 74 180 76 158 Z" />
                {/* Right Forearm */}
                <path d="M 176 156 C 186 168 190 186 186 212 L 176 212 C 172 198 166 180 164 158 Z" />
              </g>

              {/* Abdominals (Rectus Abdominis / Six Pack) */}
              <g id="front-abs" {...renderMuscleGroupProps('abs')}>
                {/* Upper Left */}
                <rect x="106" y="128" width="12" height="12" rx="3" />
                {/* Upper Right */}
                <rect x="122" y="128" width="12" height="12" rx="3" />
                {/* Middle Left */}
                <rect x="106" y="143" width="12" height="13" rx="3" />
                {/* Middle Right */}
                <rect x="122" y="143" width="12" height="13" rx="3" />
                {/* Lower Left */}
                <rect x="107" y="159" width="11" height="15" rx="3" />
                {/* Lower Right */}
                <rect x="122" y="159" width="11" height="15" rx="3" />
              </g>

              {/* External Obliques (Waist Flanks) */}
              <g id="front-obliques" {...renderMuscleGroupProps('obliques')}>
                {/* Left Oblique */}
                <path d="M 88 126 C 90 144 92 162 96 178 L 104 176 C 102 160 102 142 104 126 Z" />
                {/* Right Oblique */}
                <path d="M 152 126 C 150 144 148 162 144 178 L 136 176 C 138 160 138 142 136 126 Z" />
              </g>

              {/* Hip Flexors / Inguinal V-Taper */}
              <g id="front-hip-flexor" {...renderMuscleGroupProps('hip_flexor')}>
                {/* Left Hip Flexor */}
                <path d="M 98 179 C 104 186 112 198 116 206 L 118 190 C 114 184 108 180 98 179 Z" />
                {/* Right Hip Flexor */}
                <path d="M 142 179 C 136 186 128 198 124 206 L 122 190 C 126 184 132 180 142 179 Z" />
              </g>

              {/* Quadriceps (Front Thighs with Tear-Drop Contours) */}
              <g id="front-quad" {...renderMuscleGroupProps('quad')}>
                {/* Left Quad */}
                <path d="M 96 190 C 86 206 78 238 80 264 C 82 282 86 296 92 302 L 102 302 C 112 302 116 294 116 280 C 116 260 114 226 114 208 C 108 200 100 192 96 190 Z" />
                {/* Right Quad */}
                <path d="M 144 190 C 154 206 162 238 160 264 C 158 282 154 296 148 302 L 138 302 C 128 302 124 294 124 280 C 124 260 126 226 126 208 C 132 200 140 192 144 190 Z" />
              </g>

              {/* Knees / Patella */}
              <g fill="#171717" stroke="#2A2A2A" strokeWidth="1">
                <circle cx="97" cy="309" r="6" />
                <circle cx="143" cy="309" r="6" />
              </g>

              {/* Calves / Tibialis Anterior (Front Lower Legs) */}
              <g id="front-calf" {...renderMuscleGroupProps('calf')}>
                {/* Left Calf / Shin */}
                <path d="M 91 316 C 83 330 81 350 86 376 C 88 388 92 396 94 398 L 102 398 C 106 392 108 376 107 354 C 106 338 104 324 103 316 Z" />
                {/* Right Calf / Shin */}
                <path d="M 149 316 C 157 330 159 350 154 376 C 152 388 148 396 146 398 L 138 398 C 134 392 132 376 133 354 C 134 338 136 324 137 316 Z" />
              </g>
            </g>
          ) : (
            /* ==============================================================
               POSTERIOR / BACK ANATOMICAL SVG
               ============================================================== */
            <g id="posterior-view">
              {/* Head Silhouette */}
              <ellipse cx="120" cy="32" rx="16" ry="22" fill="#171717" stroke="#2A2A2A" strokeWidth="1.2" />
              <path d="M 112 50 L 110 66 L 130 66 L 128 50 Z" fill="#171717" stroke="#2A2A2A" strokeWidth="1" />

              {/* Upper Trapezius (Back of Neck & Diamond Base) */}
              <g id="back-trap-upper" {...renderMuscleGroupProps('trap_upper')}>
                <path d="M 120 54 L 90 70 L 110 78 L 120 78 L 130 78 L 150 70 Z" />
              </g>

              {/* Mid & Lower Trapezius (Thoracic Diamond) */}
              <g id="back-trap-mid" {...renderMuscleGroupProps('trap_mid')}>
                <path d="M 120 78 L 102 88 L 108 116 L 120 138 L 132 116 L 138 88 Z" />
              </g>

              {/* Rhomboids (Medial Scapular Edge) */}
              <g id="back-rhomboid" {...renderMuscleGroupProps('rhomboid')}>
                {/* Left Rhomboid */}
                <path d="M 94 88 L 88 112 L 102 116 L 100 90 Z" />
                {/* Right Rhomboid */}
                <path d="M 146 88 L 152 112 L 138 116 L 140 90 Z" />
              </g>

              {/* Rear Deltoids (Posterior Shoulder Caps) */}
              <g id="back-rear-delt" {...renderMuscleGroupProps('rear_delt')}>
                {/* Left Rear Delt */}
                <path d="M 88 70 C 76 72 64 82 64 96 C 64 104 70 110 76 112 C 80 112 84 100 86 90 C 88 80 88 74 88 70 Z" />
                {/* Right Rear Delt */}
                <path d="M 152 70 C 164 72 176 82 176 96 C 176 104 170 110 164 112 C 160 112 156 100 154 90 C 152 80 152 74 152 70 Z" />
              </g>

              {/* Triceps (Triceps Brachii - Lateral & Long Heads) */}
              <g id="back-tricep" {...renderMuscleGroupProps('tricep')}>
                {/* Left Tricep */}
                <path d="M 74 112 C 64 118 60 132 62 148 C 64 154 70 156 76 154 C 80 148 82 136 82 122 C 80 116 78 112 74 112 Z" />
                {/* Right Tricep */}
                <path d="M 166 112 C 176 118 180 132 178 148 C 176 154 170 156 164 154 C 160 148 158 136 158 122 C 160 116 162 112 166 112 Z" />
              </g>

              {/* Forearms Posterior Silhouette */}
              <g fill="#171717" stroke="#2A2A2A" strokeWidth="1">
                <path d="M 64 156 C 54 168 50 186 54 212 L 64 212 C 68 198 74 180 76 158 Z" />
                <path d="M 176 156 C 186 168 190 186 186 212 L 176 212 C 172 198 166 180 164 158 Z" />
              </g>

              {/* Latissimus Dorsi (Lats - Wide V Wings) */}
              <g id="back-lat" {...renderMuscleGroupProps('lat')}>
                {/* Left Lat */}
                <path d="M 88 106 C 80 120 78 140 86 166 L 108 164 C 114 156 114 146 114 138 L 106 118 C 98 116 92 112 88 106 Z" />
                {/* Right Lat */}
                <path d="M 152 106 C 160 120 162 140 154 166 L 132 164 C 126 156 126 146 126 138 L 134 118 C 142 116 148 112 152 106 Z" />
              </g>

              {/* Lower Back / Erector Spinae */}
              <g id="back-lower-back" {...renderMuscleGroupProps('lower_back')}>
                <path d="M 108 164 L 106 186 L 134 186 L 132 164 C 126 166 114 166 108 164 Z" />
              </g>

              {/* Gluteus Maximus (Glutes Left & Right) */}
              <g id="back-glute" {...renderMuscleGroupProps('glute')}>
                {/* Left Glute */}
                <path d="M 94 186 C 84 194 78 210 80 228 C 82 238 90 244 102 244 C 112 244 118 238 118 226 L 118 186 Z" />
                {/* Right Glute */}
                <path d="M 146 186 C 156 194 162 210 160 228 C 158 238 150 244 138 244 C 128 244 122 238 122 226 L 122 186 Z" />
              </g>

              {/* Hamstrings (Posterior Thighs) */}
              <g id="back-hamstring" {...renderMuscleGroupProps('hamstring')}>
                {/* Left Hamstring */}
                <path d="M 88 244 C 84 256 82 280 86 304 L 102 304 C 110 304 114 294 116 280 C 118 264 118 252 116 244 Z" />
                {/* Right Hamstring */}
                <path d="M 152 244 C 156 256 158 280 154 304 L 138 304 C 130 304 126 294 124 280 C 122 264 122 252 124 244 Z" />
              </g>

              {/* Popliteal Fossa behind knees */}
              <g fill="#171717" stroke="#2A2A2A" strokeWidth="1">
                <ellipse cx="97" cy="309" rx="6" ry="3" />
                <ellipse cx="143" cy="309" rx="6" ry="3" />
              </g>

              {/* Calves (Gastrocnemius Diamond Bell - Posterior) */}
              <g id="back-calf" {...renderMuscleGroupProps('calf')}>
                {/* Left Calf Bell */}
                <path d="M 90 314 C 80 328 78 350 84 374 C 88 386 92 396 94 398 L 102 398 C 108 392 112 376 110 354 C 108 338 104 324 102 314 Z" />
                {/* Right Calf Bell */}
                <path d="M 150 314 C 160 328 162 350 156 374 C 152 386 148 396 146 398 L 138 398 C 132 392 128 376 130 354 C 132 338 136 324 138 314 Z" />
              </g>
            </g>
          )}
        </svg>
      </div>

      {/* Interactive Muscle Detail Card - Fixed Height Container to prevent layout shift */}
      {showCard && (
        <div className="w-full mt-3 p-3.5 rounded-2xl bg-[#141414] border border-[#2A2A2A] shadow-xl min-h-[140px] flex flex-col justify-center">
          {activeMeta ? (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: activeMeta.color }} />
                    <span className="text-sm font-bold text-white tracking-wide">
                      {activeMeta.nameEn}
                    </span>
                  </div>
                  <p className="text-xs text-[#A1A1A1] mt-0.5">
                    {activeMeta.nameTh}
                  </p>
                </div>

                <span
                  className="text-[10px] font-mono font-bold px-2 py-0.5 rounded uppercase tracking-wider"
                  style={{ backgroundColor: `${activeMeta.color}15`, color: activeMeta.color, border: `1px solid ${activeMeta.color}40` }}
                >
                  {activeMeta.category}
                </span>
              </div>

              {/* Volume status if available */}
              {heatmapMode && (
                <div className="flex items-center justify-between p-2 rounded-xl bg-[#1A1A1A] border border-[#262626] text-xs font-mono">
                  <span className="text-[#888]">30-Day Volume:</span>
                  <span className="font-bold text-white">{activeVolume.toFixed(1)} Sets</span>
                </div>
              )}

              {/* Primary Call-to-Action */}
              <div className="pt-1 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleMuscleClick(activeMeta.key)}
                  className={`flex-1 py-2 px-3 rounded-xl font-mono text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                    selectedMuscle === activeMeta.key
                      ? 'bg-[#A3E635] text-[#0A0A0A] hover:bg-[#BEF264]'
                      : 'bg-[#1F1F1F] hover:bg-[#2A2A2A] text-white border border-[#333]'
                  }`}
                >
                  {selectedMuscle === activeMeta.key ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      Active Filter (คลิกเพื่อยกเลิก)
                    </>
                  ) : (
                    <>
                      Filter by {activeMeta.nameEn}
                    </>
                  )}
                </button>

                {/* Direct link to Exercise Page */}
                <button
                  type="button"
                  onClick={() => router.push(`/dashboard/exercises?muscle=${activeMeta.key}`)}
                  className="p-2 rounded-xl bg-[#1F1F1F] hover:bg-[#A3E635]/20 hover:text-[#A3E635] text-[#A1A1A1] border border-[#333] transition-colors"
                  title="Go to Exercise Library for this muscle"
                >
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : (
            <div className="py-3 text-center text-xs text-[#666] font-mono flex flex-col items-center justify-center gap-1.5">
              <Info className="w-4 h-4 text-[#555]" />
              <span className="text-[#888]">คลิกมัดกล้ามเนื้อบนหุ่น (Front / Back)</span>
              <span className="text-[10px] text-[#555]">เพื่อกรองท่าฝึกเฉพาะมัดนั้นในระบบ</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
