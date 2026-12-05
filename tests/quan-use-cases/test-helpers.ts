import type { AxiosAdapter, AxiosInstance, InternalAxiosRequestConfig } from 'axios';

export interface RecordedRequest {
  method: string;
  url: string;
  params?: unknown;
  data?: unknown;
  headers?: unknown;
}

class MemoryStorage implements Storage {
  private store = new Map<string, string>();

  get length(): number {
    return this.store.size;
  }

  clear(): void {
    this.store.clear();
  }

  getItem(key: string): string | null {
    return this.store.has(key) ? this.store.get(key)! : null;
  }

  key(index: number): string | null {
    return Array.from(this.store.keys())[index] ?? null;
  }

  removeItem(key: string): void {
    this.store.delete(key);
  }

  setItem(key: string, value: string): void {
    this.store.set(key, String(value));
  }
}

export function installStorageMocks(): {
  localStorage: Storage;
  sessionStorage: Storage;
  restore: () => void;
} {
  const prevLocal = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const prevSession = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage');

  const local = new MemoryStorage();
  const session = new MemoryStorage();

  Object.defineProperty(globalThis, 'localStorage', { value: local, configurable: true, writable: true });
  Object.defineProperty(globalThis, 'sessionStorage', { value: session, configurable: true, writable: true });

  return {
    localStorage: local,
    sessionStorage: session,
    restore: () => {
      if (prevLocal) Object.defineProperty(globalThis, 'localStorage', prevLocal);
      else Reflect.deleteProperty(globalThis, 'localStorage');

      if (prevSession) Object.defineProperty(globalThis, 'sessionStorage', prevSession);
      else Reflect.deleteProperty(globalThis, 'sessionStorage');
    },
  };
}

export function installBrowserEventMocks(origin = 'https://smartlocker.test'): {
  windowTarget: EventTarget & {
    location: { origin: string };
    setTimeout: typeof globalThis.setTimeout;
    clearTimeout: typeof globalThis.clearTimeout;
  };
  documentTarget: EventTarget & { visibilityState: string };
  restore: () => void;
} {
  const prevWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
  const prevDocument = Object.getOwnPropertyDescriptor(globalThis, 'document');
  const prevCustomEvent = Object.getOwnPropertyDescriptor(globalThis, 'CustomEvent');

  const windowTarget = Object.assign(new EventTarget(), {
    location: { origin },
    setTimeout: globalThis.setTimeout.bind(globalThis),
    clearTimeout: globalThis.clearTimeout.bind(globalThis),
  });
  const documentTarget = Object.assign(new EventTarget(), {
    visibilityState: 'visible',
  });

  Object.defineProperty(globalThis, 'window', { value: windowTarget, configurable: true, writable: true });
  Object.defineProperty(globalThis, 'document', { value: documentTarget, configurable: true, writable: true });

  if (typeof globalThis.CustomEvent === 'undefined') {
    class PolyfillCustomEvent<T = unknown> extends Event {
      readonly detail: T;
      constructor(type: string, init?: { detail?: T }) {
        super(type);
        this.detail = init?.detail as T;
      }
    }
    Object.defineProperty(globalThis, 'CustomEvent', {
      value: PolyfillCustomEvent,
      configurable: true,
      writable: true,
    });
  }

  return {
    windowTarget,
    documentTarget,
    restore: () => {
      if (prevWindow) Object.defineProperty(globalThis, 'window', prevWindow);
      else Reflect.deleteProperty(globalThis, 'window');

      if (prevDocument) Object.defineProperty(globalThis, 'document', prevDocument);
      else Reflect.deleteProperty(globalThis, 'document');

      if (prevCustomEvent) Object.defineProperty(globalThis, 'CustomEvent', prevCustomEvent);
    },
  };
}

export function mockApiAdapter(
  apiClient: AxiosInstance,
  handler: (req: RecordedRequest) => { status?: number; data: unknown } | Promise<{ status?: number; data: unknown }>,
): { calls: RecordedRequest[]; restore: () => void } {
  const prevAdapter = apiClient.defaults.adapter;
  const calls: RecordedRequest[] = [];

  const adapter: AxiosAdapter = async (config: InternalAxiosRequestConfig) => {
    let parsedData: unknown = config.data;
    if (typeof config.data === 'string') {
      try {
        parsedData = JSON.parse(config.data);
      } catch {
        parsedData = config.data;
      }
    }

    const req: RecordedRequest = {
      method: (config.method ?? 'GET').toUpperCase(),
      url: config.url ?? '',
      params: config.params,
      data: parsedData,
      headers: config.headers,
    };
    calls.push(req);

    const res = await handler(req);
    return {
      data: res.data,
      status: res.status ?? 200,
      statusText: 'OK',
      headers: {},
      config,
    };
  };

  apiClient.defaults.adapter = adapter;

  return {
    calls,
    restore: () => {
      apiClient.defaults.adapter = prevAdapter;
    },
  };
}
