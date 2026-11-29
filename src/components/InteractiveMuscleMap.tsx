'use client';

import React from 'react';
import { DetailedMuscleMap } from './DetailedMuscleMap';

export interface InteractiveMuscleMapProps {
  selectedMuscle: string | null;
  onSelectMuscle: (muscle: string | null) => void;
  className?: string;
  compact?: boolean;
  showCard?: boolean;
}

export const InteractiveMuscleMap: React.FC<InteractiveMuscleMapProps> = ({
  selectedMuscle,
  onSelectMuscle,
  className = '',
  compact = false,
  showCard = true,
}) => {
  return (
    <DetailedMuscleMap
      selectedMuscle={selectedMuscle}
      onSelectMuscle={onSelectMuscle}
      className={className}
      compact={compact}
      showCard={showCard}
    />
  );
};
