import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildGoogleMapsDirectionsUrl,
  calcDistanceKm,
  estimateTravelTime,
  evaluateSmartExtensionAlert,
  formatDistance,
} from '../../src/utils/kioskNavigation.ts';

test('calcDistanceKm and formatDistance compute Haversine distance and user-friendly units', () => {
  assert.equal(calcDistanceKm(16.0544, 108.2022, 16.0544, 108.2022), 0);
  const km = calcDistanceKm(16.0611, 108.2275, 16.0678, 108.2244);
  assert.ok(km > 0.5 && km < 1.5);

  assert.equal(formatDistance(0.456), '456 m');
  assert.equal(formatDistance(2.34), '2.3 km');
  assert.equal(formatDistance(-1), '—');
  assert.equal(formatDistance(Number.NaN), '—');
});

test('estimateTravelTime recommends walking for short distances and driving for longer routes', () => {
  const shortTrip = estimateTravelTime(0.5);
  assert.equal(shortTrip.recommendedMode, 'walking');
  assert.ok(shortTrip.walkingMinutes >= 2);

  const longTrip = estimateTravelTime(5.0);
  assert.equal(longTrip.recommendedMode, 'driving');
  assert.ok(longTrip.drivingMinutes >= 3);
});

test('buildGoogleMapsDirectionsUrl formats coordinates and falls back to station name query', () => {
  const coordUrl = buildGoogleMapsDirectionsUrl({
    userLat: 16.05,
    userLng: 108.2,
    stationLat: 16.0678,
    stationLng: 108.2244,
    travelMode: 'walking',
  });
  const parsed = new URL(coordUrl);
  assert.equal(parsed.searchParams.get('api'), '1');
  assert.equal(parsed.searchParams.get('travelmode'), 'walking');
  assert.equal(parsed.searchParams.get('origin'), '16.05,108.2');
  assert.equal(parsed.searchParams.get('destination'), '16.0678,108.2244');

  const fallbackUrl = buildGoogleMapsDirectionsUrl({
    stationLat: 0,
    stationLng: 0,
    stationName: 'Han Market',
    stationAddress: 'Da Nang',
  });
  assert.equal(new URL(fallbackUrl).searchParams.get('destination'), 'Han Market Da Nang');
});

test('evaluateSmartExtensionAlert triggers warning, urgent, or none based on ETA vs remaining minutes', () => {
  const safe = evaluateSmartExtensionAlert({
    remainingMinutes: 120,
    distanceKm: 0.4,
    status: 'STORED',
    hourlyRate: 15000,
  });
  assert.equal(safe.shouldAlert, false);
  assert.equal(safe.severity, 'none');

  const urgent = evaluateSmartExtensionAlert({
    remainingMinutes: 10,
    distanceKm: 6,
    status: 'STORED',
    hourlyRate: 20000,
  });
  assert.equal(urgent.shouldAlert, true);
  assert.equal(urgent.severity, 'urgent');
  assert.ok(urgent.recommendedHours >= 1);
  assert.equal(urgent.extensionFee, urgent.recommendedHours * 20000);

  const nonStored = evaluateSmartExtensionAlert({
    remainingMinutes: 5,
    distanceKm: 10,
    status: 'CONFIRMED',
  });
  assert.equal(nonStored.shouldAlert, false);
});
