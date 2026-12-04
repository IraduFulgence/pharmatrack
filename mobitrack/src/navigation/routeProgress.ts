import type { RoutePoint, RouteStep } from '@/src/api/directions/directionsService';

// The maths behind in-app navigation: where is the patient on the route, how far to the
// next turn, how much is left, and are they off the route.

const EARTH_RADIUS_M = 6_371_000;
const toRad = (deg: number) => (deg * Math.PI) / 180;

/** Distance between two points in metres. */
export function metersBetween(a: RoutePoint, b: RoutePoint): number {
  const dLat = toRad(b.latitude - a.latitude);
  const dLng = toRad(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Distance from the start of the route to each point, in metres. Compute once per route. */
export function cumulativeDistances(path: RoutePoint[]): number[] {
  const cum = [0];
  for (let i = 1; i < path.length; i++) cum.push(cum[i - 1] + metersBetween(path[i - 1], path[i]));
  return cum;
}

/**
 * Nearest point to `p` on the segment a→b. Over a few hundred metres the earth is flat
 * enough to work in local x/y metres around `p`.
 */
function nearestOnSegment(p: RoutePoint, a: RoutePoint, b: RoutePoint): { distance: number; t: number } {
  const kx = EARTH_RADIUS_M * toRad(1) * Math.cos(toRad(p.latitude));
  const ky = EARTH_RADIUS_M * toRad(1);
  const ax = (a.longitude - p.longitude) * kx;
  const ay = (a.latitude - p.latitude) * ky;
  const dx = (b.longitude - a.longitude) * kx;
  const dy = (b.latitude - a.latitude) * ky;
  const len2 = dx * dx + dy * dy;
  const t = len2 === 0 ? 0 : Math.min(1, Math.max(0, -(ax * dx + ay * dy) / len2));
  return { distance: Math.hypot(ax + t * dx, ay + t * dy), t };
}

export interface RouteProgress {
  /** How far the patient is from the route line, in metres. */
  offRouteM: number;
  /** Index of the route point just behind the patient (start of the segment they're on). */
  segmentIndex: number;
  /** Where the patient is, snapped onto the route. */
  snapped: RoutePoint;
  /** The next instruction to show (the maneuver at the end of the current step). */
  nextStep: RouteStep | null;
  /** Metres until that maneuver. */
  distanceToNextM: number;
  remainingM: number;
  remainingS: number;
}

/**
 * Where `position` is along the route.
 * `hintIndex` is the last known segment: we look near it first, so a route that passes the
 * same street twice doesn't make the patient jump to the wrong part of the trip.
 */
export function routeProgress(
  path: RoutePoint[],
  cum: number[],
  steps: RouteStep[],
  position: RoutePoint,
  hintIndex = 0,
): RouteProgress {
  const lastSeg = Math.max(0, path.length - 2);

  const search = (from: number, to: number) => {
    let best = { index: from, distance: Infinity, t: 0 };
    for (let i = Math.max(0, from); i <= Math.min(lastSeg, to); i++) {
      const b = path.length > 1 ? path[i + 1] : path[i];
      const hit = nearestOnSegment(position, path[i], b);
      if (hit.distance < best.distance) best = { index: i, distance: hit.distance, t: hit.t };
    }
    return best;
  };

  let best = search(hintIndex - 3, hintIndex + 60);
  if (best.distance > 30) {
    const anywhere = search(0, lastSeg);
    if (anywhere.distance < best.distance) best = anywhere;
  }

  const i = best.index;
  const a = path[i];
  const b = path[Math.min(i + 1, path.length - 1)];
  const segLen = (cum[Math.min(i + 1, cum.length - 1)] ?? 0) - (cum[i] ?? 0);
  const along = (cum[i] ?? 0) + best.t * segLen;
  const total = cum[cum.length - 1] ?? 0;
  const snapped = {
    latitude: a.latitude + (b.latitude - a.latitude) * best.t,
    longitude: a.longitude + (b.longitude - a.longitude) * best.t,
  };

  // The step being travelled: starts at or before this segment and ends after it.
  let current = steps.findIndex((s) => s.start_index <= i && i < s.end_index);
  if (current === -1) current = Math.max(0, steps.length - 1);
  const step = steps[current];
  const nextStep = steps[current + 1] ?? (step?.type === 10 ? step : null);

  const stepEndAlong = step ? cum[step.end_index] ?? total : total;
  const distanceToNextM = Math.max(0, stepEndAlong - along);

  // Time left: what's left of this step (by distance), plus every later step.
  let remainingS = 0;
  if (step) {
    const stepLen = stepEndAlong - (cum[step.start_index] ?? 0);
    const leftInStep = stepLen > 0 ? distanceToNextM / stepLen : 0;
    remainingS = step.duration_s * leftInStep;
    for (let j = current + 1; j < steps.length; j++) remainingS += steps[j].duration_s;
  }

  return {
    offRouteM: best.distance,
    segmentIndex: i,
    snapped,
    nextStep,
    distanceToNextM,
    remainingM: Math.max(0, total - along),
    remainingS: Math.round(remainingS),
  };
}

/** "80 m", "450 m", "1.2 km". Short distances rounded to 10 m (GPS isn't more precise). */
export function formatDistance(m: number): string {
  if (m < 1000) return `${Math.max(0, Math.round(m / 10) * 10)} m`;
  return `${(m / 1000).toFixed(1)} km`;
}

type Translate = (key: string, fallback: string, options?: Record<string, unknown>) => string;

/** Maneuver wording per OpenRouteService step type. */
const MANEUVERS: Record<number, [key: string, english: string]> = {
  0: ['nav.turnLeft', 'Turn left'],
  1: ['nav.turnRight', 'Turn right'],
  2: ['nav.sharpLeft', 'Turn sharp left'],
  3: ['nav.sharpRight', 'Turn sharp right'],
  4: ['nav.slightLeft', 'Bear left'],
  5: ['nav.slightRight', 'Bear right'],
  6: ['nav.straight', 'Continue straight'],
  7: ['nav.roundabout', 'Enter the roundabout'],
  8: ['nav.exitRoundabout', 'Exit the roundabout'],
  9: ['nav.uTurn', 'Make a U-turn'],
  10: ['nav.arrive', 'Arrive at the pharmacy'],
  11: ['nav.depart', 'Head off'],
  12: ['nav.keepLeft', 'Keep left'],
  13: ['nav.keepRight', 'Keep right'],
};

/**
 * Instruction text in the app's language, built from the step type and street name
 * (OpenRouteService has no Kinyarwanda, so we don't use its English sentence).
 */
export function describeStep(step: RouteStep, t: Translate): string {
  if (step.type === 7 && step.exit_number) {
    return t('nav.roundaboutExit', 'At the roundabout, take exit {{exit}}', { exit: step.exit_number });
  }
  const [key, english] = MANEUVERS[step.type] ?? [null, step.instruction];
  const action = key ? t(key, english) : english;
  if (!step.name || step.type === 10) return action;
  return t('nav.onto', '{{action}} onto {{street}}', { action, street: step.name });
}

/** Icon names (MaterialCommunityIcons) per step type. */
export const MANEUVER_ICONS = {
  0: 'arrow-left-top',
  1: 'arrow-right-top',
  2: 'arrow-left',
  3: 'arrow-right',
  4: 'arrow-top-left',
  5: 'arrow-top-right',
  6: 'arrow-up',
  7: 'rotate-right',
  8: 'rotate-right',
  9: 'arrow-u-left-top',
  10: 'flag-checkered',
  11: 'navigation',
  12: 'arrow-top-left',
  13: 'arrow-top-right',
} as const;
