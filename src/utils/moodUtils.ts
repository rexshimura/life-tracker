import type { DayEntry, MoodDefinition } from '../types';
import { getIridescentMixBackground } from './iridescentTileRenderer';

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
export function getMixedMoodBackground(
  moods: MoodDefinition[],
  variationKey?: string
): string | undefined {
  if (moods.length === 0) return undefined;

  if (moods.length === 1) {
    const m = moods[0];
    const monoIridescent = getIridescentMixBackground([m.color], variationKey);
    if (monoIridescent) return monoIridescent;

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
  const iridescent = getIridescentMixBackground(colors, variationKey);
  if (iridescent) return iridescent;

  const seed = moods.reduce((acc, m, idx) => acc + m.id.charCodeAt(0) * (idx + 3), 7) % 97;

  // Build organic liquid-marble swirl SVG for 2+ mixed moods
  const stops = colors
    .map((c, idx) => {
      const pct = Math.round((idx / Math.max(1, colors.length - 1)) * 100);
      return `<stop offset="${pct}%" stop-color="${c}"/>`;
    })
    .join('');

  const blobs = colors
    .map((c, idx) => {
      const angle = (idx / colors.length) * Math.PI * 2;
      const cx = Math.round(60 + Math.cos(angle) * 34);
      const cy = Math.round(60 + Math.sin(angle) * 34);
      const rx = 46 + (idx % 2) * 10;
      const ry = 36 + ((idx + 1) % 2) * 12;
      return `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${c}" opacity="0.88"/>`;
    })
    .join('');

  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" preserveAspectRatio="none">`,
    `<defs>`,
    `<linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">${stops}</linearGradient>`,
    `<filter id="swirl" x="-30%" y="-30%" width="160%" height="160%">`,
    `<feTurbulence type="fractalNoise" baseFrequency="0.024" numOctaves="3" seed="${seed}" result="noise"/>`,
    `<feDisplacementMap in="SourceGraphic" in2="noise" scale="58" xChannelSelector="R" yChannelSelector="G"/>`,
    `</filter>`,
    `</defs>`,
    `<rect width="120" height="120" fill="url(#g)"/>`,
    `<g filter="url(#swirl)">`,
    `<rect x="-20" y="-20" width="160" height="160" fill="url(#g)"/>`,
    blobs,
    `</g>`,
    `</svg>`,
  ].join('');

  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") center / cover no-repeat`;
}
