import {
  cumulativeDistances,
  describeStep,
  formatDistance,
  metersBetween,
  routeProgress,
} from '../routeProgress';
import type { RouteStep } from '@/src/api/directions/directionsService';

// An L-shaped route in Kigali: ~555 m south, then ~550 m east.
const path = [
  { latitude: -1.95, longitude: 30.06 },
  { latitude: -1.955, longitude: 30.06 },
  { latitude: -1.955, longitude: 30.065 },
];
const steps: RouteStep[] = [
  { type: 11, instruction: 'Head south', name: 'KN 3 Rd', distance_m: 556, duration_s: 100, start_index: 0, end_index: 1 },
  { type: 0, instruction: 'Turn left onto KN 5 Rd', name: 'KN 5 Rd', distance_m: 556, duration_s: 100, start_index: 1, end_index: 2 },
  { type: 10, instruction: 'Arrive', name: '', distance_m: 0, duration_s: 0, start_index: 2, end_index: 2 },
];
const cum = cumulativeDistances(path);

// Same wording as i18next with English defaults.
const t = (_key: string, fallback: string, options: Record<string, unknown> = {}) =>
  fallback.replace(/{{(\w+)}}/g, (_, name) => String(options[name]));

describe('metersBetween', () => {
  it('measures ~111 m per 0.001 degrees of latitude', () => {
    expect(metersBetween(path[0], { latitude: -1.951, longitude: 30.06 })).toBeCloseTo(111.2, 0);
  });
});

describe('routeProgress', () => {
  it('shows the next turn and what is left, halfway down the first street', () => {
    const p = routeProgress(path, cum, steps, { latitude: -1.9525, longitude: 30.06 });
    expect(p.offRouteM).toBeLessThan(1);
    expect(p.segmentIndex).toBe(0);
    expect(p.nextStep?.type).toBe(0); // the left turn
    expect(p.distanceToNextM).toBeCloseTo(278, -1);
    expect(p.remainingM).toBeCloseTo(834, -1);
    expect(p.remainingS).toBe(150); // half of step 1 + all of step 2
  });

  it('measures how far the patient has strayed from the route', () => {
    // ~100 m west of the first street
    const p = routeProgress(path, cum, steps, { latitude: -1.9525, longitude: 30.0591 });
    expect(p.offRouteM).toBeGreaterThan(90);
    expect(p.offRouteM).toBeLessThan(110);
    expect(p.snapped.longitude).toBeCloseTo(30.06, 6);
  });

  it('moves to the next step after the turn, ending at the pharmacy', () => {
    const p = routeProgress(path, cum, steps, { latitude: -1.955, longitude: 30.064 }, 1);
    expect(p.segmentIndex).toBe(1);
    expect(p.nextStep?.type).toBe(10);
    expect(p.remainingM).toBeCloseTo(111, -1);
    expect(p.distanceToNextM).toBeCloseTo(p.remainingM, 5);
  });

  it('copes with a route without steps', () => {
    const p = routeProgress(path, cum, [], { latitude: -1.955, longitude: 30.0625 });
    expect(p.nextStep).toBeNull();
    expect(p.remainingS).toBe(0);
    expect(p.remainingM).toBeGreaterThan(200);
  });
});

describe('formatDistance', () => {
  it('rounds short distances to 10 m and shows km after that', () => {
    expect(formatDistance(84)).toBe('80 m');
    expect(formatDistance(996)).toBe('1000 m');
    expect(formatDistance(1234)).toBe('1.2 km');
  });
});

describe('describeStep', () => {
  it('builds the instruction from the turn and street', () => {
    expect(describeStep(steps[1], t)).toBe('Turn left onto KN 5 Rd');
    expect(describeStep({ ...steps[1], name: '' }, t)).toBe('Turn left');
    expect(describeStep(steps[2], t)).toBe('Arrive at the pharmacy');
    expect(describeStep({ ...steps[1], type: 7, exit_number: 2 }, t)).toBe('At the roundabout, take exit 2');
  });

  it('falls back to the server text for unknown step types', () => {
    expect(describeStep({ ...steps[1], type: 99, name: '' }, t)).toBe('Turn left onto KN 5 Rd');
  });
});
