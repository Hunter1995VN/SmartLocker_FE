import * as signalR from '@microsoft/signalr';
import { resolveApiBaseUrl } from '../api/client';
import type { DiagnosticsResultDto } from '../api/adminStationService';

export interface SelfTestListener {
  /** Resolves with the real result sent by the ESP32, or null if nothing arrived in time. */
  result: Promise<DiagnosticsResultDto | null>;
  /** Always call this (e.g. in finally) so the SignalR connection is released. */
  dispose: () => Promise<void>;
}

/**
 * Listen for the backend's `DeviceSelfTestResult` push (ESP32 -> MQTT diagnostics -> SignalR group station_{id}).
 * Start listening BEFORE sending the SELF_TEST command, otherwise a fast result can be missed.
 */
export async function listenForSelfTestResult(stationId: string, timeoutMs = 20000): Promise<SelfTestListener> {
  const baseUrl = await resolveApiBaseUrl();
  const connection = new signalR.HubConnectionBuilder()
    .withUrl(`${baseUrl}/hubs/locker`)
    .withAutomaticReconnect([0, 2000, 5000])
    .configureLogging(signalR.LogLevel.Warning)
    .build();

  let settle: (value: DiagnosticsResultDto | null) => void = () => {};
  const result = new Promise<DiagnosticsResultDto | null>((resolve) => { settle = resolve; });
  const timer = window.setTimeout(() => settle(null), timeoutMs);

  connection.on('DeviceSelfTestResult', (payload: { stationId?: string; data?: DiagnosticsResultDto }) => {
    if (payload?.data) settle(payload.data);
  });
  connection.onreconnected(async () => {
    try { await connection.invoke('JoinStation', stationId); } catch { /* timeout will report it */ }
  });

  try {
    await connection.start();
    await connection.invoke('JoinStation', stationId);
  } catch (err) {
    console.warn('SignalR: cannot listen for self-test result.', err);
    settle(null);
  }

  return {
    result,
    dispose: async () => {
      window.clearTimeout(timer);
      try { await connection.stop(); } catch { /* already stopped */ }
    },
  };
}
