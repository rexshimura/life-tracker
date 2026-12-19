import React from 'react';
import type { MoodDefinition } from '../types';

const KNOWN_ICON_IDS = new Set([
  'angry',
  'stressed',
  'okay',
  'great',
  'good',
  'sad',
  'reflective',
  'tired',
  'numb',
]);

interface MoodIconProps {
  mood?: MoodDefinition;
  size?: number;
}

export const MoodIcon: React.FC<MoodIconProps> = ({ mood, size = 18 }) => {
  if (mood && KNOWN_ICON_IDS.has(mood.id)) {
    return (
      <span
        className="mood-sprite-icon"
        role="img"
        aria-label={mood.label}
        style={{
          width: size,
          height: size,
          backgroundImage: `url(./mood-icons/sprites/${mood.id}.png)`,
        }}
      />
    );
  }

  return (
    <span
      className="mood-orb"
      style={{
        width: Math.max(10, size - 4),
        height: Math.max(10, size - 4),
        backgroundColor: mood ? mood.color : '#cfd8dc',
      }}
    />
  );
};
