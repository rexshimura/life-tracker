import type { DayEntry, MoodDefinition } from '../types';

export function getEntryMoodIds(entry?: DayEntry): string[] {
  if (!entry) return [];
  if (Array.isArray(entry.moodIds) && entry.moodIds.length > 0) {
    return entry.moodIds;
  }
  return entry.moodId ? [entry.moodId] : [];
}

/**
 * Generates a rich, motion-ready liquid background for 1 or multiple selected moods.
 * - Single mood: tonal depth tailored to each emotion's signature flow animation (`flow-<id>`).
 * - Multiple moods: seamless looped multi-color liquid blend (`.liquid-mix`).
 */
export function getMixedMoodBackground(moods: MoodDefinition[]): string | undefined {
  if (moods.length === 0) return undefined;

  if (moods.length === 1) {
    const m = moods[0];
    const c = m.color;
    switch (m.id) {
      case 'angry':
        // Raging swirling core radiating outward
        return `repeating-radial-gradient(circle at 50% 50%, #ff7961 0px, ${c} 7px, #9a0007 14px, ${c} 21px)`;
      case 'stressed':
        // Waterfall flowing downward
        return `repeating-linear-gradient(180deg, ${c} 0%, #ffb74d 25%, #e65100 50%, ${c} 100%)`;
      case 'okay':
        // Calm warm sunlight flow
        return `linear-gradient(120deg, ${c} 0%, #fff176 45%, #f9a825 75%, ${c} 100%)`;
      case 'great':
        // Flowing upward
        return `repeating-linear-gradient(0deg, ${c} 0%, #80e27e 28%, #1b9e4b 56%, ${c} 100%)`;
      case 'good':
        // Calm serene aqua
        return `linear-gradient(135deg, ${c} 0%, #80deea 48%, #008ba3 82%, ${c} 100%)`;
      case 'sad':
        // Chaotic stormy currents
        return [
          `radial-gradient(circle at 25% 25%, #64b5f6 0%, transparent 52%)`,
          `radial-gradient(circle at 75% 75%, #0d47a1 0%, transparent 52%)`,
          `linear-gradient(135deg, ${c} 0%, #1565c0 45%, #42a5f5 75%, ${c} 100%)`,
        ].join(', ');
      case 'reflective':
        // Diagonal flow
        return `repeating-linear-gradient(135deg, ${c} 0%, #7986cb 28%, #283593 56%, ${c} 100%)`;
      case 'tired':
        // All flow going into the center
        return `repeating-radial-gradient(circle at 50% 50%, #4a148c 0px, ${c} 7px, #ce93d8 14px, ${c} 21px)`;
      case 'numb':
        // Subtle misty stillness
        return `linear-gradient(145deg, ${c} 0%, #90a4ae 50%, #607d8b 100%)`;
      default:
        return `linear-gradient(180deg, ${c} 0%, ${c}dd 100%)`;
    }
  }

  const colors = moods.map((m) => m.color);
  const looped = [...colors, colors[0]];
  const stops = looped
    .map((c, idx) => `${c} ${Math.round((idx / (looped.length - 1)) * 100)}%`)
    .join(', ');

  if (colors.length === 2) {
    return [
      `radial-gradient(circle at 28% 30%, ${colors[0]}cc 0%, transparent 62%)`,
      `radial-gradient(circle at 75% 72%, ${colors[1]}cc 0%, transparent 62%)`,
      `linear-gradient(135deg, ${stops})`,
    ].join(', ');
  }

  return [
    `radial-gradient(circle at 22% 24%, ${colors[0]}aa 0%, transparent 55%)`,
    `radial-gradient(circle at 78% 76%, ${colors[colors.length - 1]}aa 0%, transparent 55%)`,
    `linear-gradient(135deg, ${stops})`,
  ].join(', ');
}
