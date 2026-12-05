import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyGeoError, GEO_OS_BLOCKED_HINT, watchGeoAvailability } from '../../src/utils/geolocation.ts';
import { installBrowserEventMocks } from './test-helpers.ts';

function withMockNavigator(mockNav: unknown, fn: () => Promise<void> | void): Promise<void> | void {
  const prevNav = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  Object.defineProperty(globalThis, 'navigator', { value: mockNav, configurable: true });
  const restore = () => {
    if (prevNav) Object.defineProperty(globalThis, 'navigator', prevNav);
    else Reflect.deleteProperty(globalThis, 'navigator');
  };

  try {
    const res = fn();
    if (res && typeof (res as Promise<void>).finally === 'function') {
      return (res as Promise<void>).finally(restore);
    }
    restore();
  } catch (err) {
    restore();
    throw err;
  }
}

test('classifyGeoError distinguishes OS-level location block from browser denial and timeouts', async () => {
  const err = (code: number) => ({ code, message: 'geo error' } as GeolocationPositionError);

  await withMockNavigator(
    { permissions: { query: async () => ({ state: 'granted' }) } },
    async () => {
      assert.equal(await classifyGeoError(err(1)), 'os-blocked');
      assert.equal(await classifyGeoError(err(2)), 'unavailable');
      assert.equal(await classifyGeoError(err(3)), 'timeout');
    },
  );

  await withMockNavigator(
    { permissions: { query: async () => ({ state: 'denied' }) } },
    async () => {
      assert.equal(await classifyGeoError(err(1)), 'denied');
    },
  );

  await withMockNavigator({}, async () => {
    assert.equal(await classifyGeoError(err(1)), 'denied');
  });

  assert.ok(GEO_OS_BLOCKED_HINT.includes('Location'));
});

test('watchGeoAvailability retries on permission grant or visible window focus and cleans up listeners', async () => {
  const browser = installBrowserEventMocks();
  const statusTarget = Object.assign(new EventTarget(), { state: 'prompt' as PermissionState });

  let calls = 0;
  try {
    await withMockNavigator(
      { permissions: { query: async () => statusTarget } },
      async () => {
        const cleanup = watchGeoAvailability(() => {
          calls += 1;
        });

        await new Promise((r) => setTimeout(r, 0));

        statusTarget.state = 'granted';
        statusTarget.dispatchEvent(new Event('change'));
        assert.equal(calls, 1);

        browser.documentTarget.visibilityState = 'hidden';
        browser.windowTarget.dispatchEvent(new Event('focus'));
        assert.equal(calls, 1);

        browser.documentTarget.visibilityState = 'visible';
        browser.windowTarget.dispatchEvent(new Event('focus'));
        assert.equal(calls, 2);

        cleanup();
        browser.windowTarget.dispatchEvent(new Event('focus'));
        statusTarget.dispatchEvent(new Event('change'));
        assert.equal(calls, 2);
      },
    );
  } finally {
    browser.restore();
  }
});
