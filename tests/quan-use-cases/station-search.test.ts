import test from 'node:test';
import assert from 'node:assert/strict';
import apiClient from '../../src/api/client.ts';
import { calcDistance, getStationById, getStations } from '../../src/api/stationService.ts';
import { installStorageMocks, mockApiAdapter } from './test-helpers.ts';

test('calcDistance returns 0 for identical coordinates and symmetric km for Da Nang stations', () => {
  assert.equal(calcDistance(16.0544, 108.2022, 16.0544, 108.2022), 0);

  const d1 = calcDistance(16.0611, 108.2275, 16.0678, 108.2244); // Dragon Bridge <-> Han Market
  const d2 = calcDistance(16.0678, 108.2244, 16.0611, 108.2275);
  assert.ok(Math.abs(d1 - d2) < 1e-9);
  assert.ok(d1 > 0.5 && d1 < 1.5);
});

test('getStations builds search and GPS radius query parameters and unwraps station list', async () => {
  const storage = installStorageMocks();
  const mock = mockApiAdapter(apiClient, (req) => {
    if (req.url.includes('search=Han') && req.url.includes('radiusKm=5')) {
      return {
        data: {
          success: true,
          message: 'OK',
          data: [
            {
              id: 'st-1',
              name: 'Han Market',
              address: '119 Tran Phu',
              latitude: 16.0678,
              longitude: 108.2244,
              status: 'ACTIVE',
              totalS: 4,
              totalM: 4,
              totalL: 2,
            },
          ],
        },
      };
    }
    return { data: { success: false, message: 'None', data: null } };
  });

  try {
    const stations = await getStations({
      search: '  Han  ',
      userLat: 16.0611,
      userLng: 108.2275,
      radiusKm: 5,
    });
    assert.equal(stations.length, 1);
    assert.equal(stations[0].name, 'Han Market');
    assert.equal(mock.calls[0].method, 'GET');
    assert.ok(mock.calls[0].url.includes('/api/Stations?'));
    assert.ok(mock.calls[0].url.includes('userLat=16.0611'));

    const fallback = await getStations('  ');
    assert.deepEqual(fallback, []);
  } finally {
    mock.restore();
    storage.restore();
  }
});

test('getStationById sends time window query params and handles empty error payload', async () => {
  const storage = installStorageMocks();
  const mock = mockApiAdapter(apiClient, (req) => {
    if (req.url.startsWith('/api/Stations/st-42')) {
      return {
        data: {
          success: true,
          message: 'OK',
          data: {
            id: 'st-42',
            name: 'Dragon Bridge',
            address: 'Hai Chau',
            latitude: 16.0611,
            longitude: 108.2275,
            status: 'ACTIVE',
            totalS: 6,
            totalM: 4,
            totalL: 2,
            opensAt: '00:00',
            closesAt: '23:59',
            availableS: 5,
            availableM: 3,
            availableL: 2,
          },
        },
      };
    }
    return { data: { success: false, message: 'Not found', data: null } };
  });

  try {
    const detail = await getStationById('st-42', '2026-12-06T08:00:00Z', '2026-12-06T11:00:00Z');
    assert.ok(detail);
    assert.equal(detail.availableS, 5);
    assert.ok(mock.calls[0].url.includes('startAt=2026-12-06T08%3A00%3A00Z'));
    assert.ok(mock.calls[0].url.includes('endAt=2026-12-06T11%3A00%3A00Z'));

    const missing = await getStationById('missing');
    assert.equal(missing, null);
  } finally {
    mock.restore();
    storage.restore();
  }
});
