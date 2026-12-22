import type { KioskLanguage } from './kioskI18n';

/**
 * Nhắc khách đóng cửa tủ ở kiosk.
 * - Cả lấy đồ (CHECK_OUT), gửi đồ (CHECK_IN) và mở tạm (TEMP_OPEN): sau 30 giây cửa vẫn mở thì
 *   kêu còi dồn dập mỗi giây và đồng bộ báo nhân viên + email khách hàng ở backend (DoorAlert:OpenSeconds = 30).
 * - Kêu liên tục đến khi nhân viên hoặc khách hàng đóng cửa tủ hẳn.
 */
export const DOOR_ALERT_STAFF_AFTER_SEC = 30;
export const DOOR_ALERT_REMIND_AFTER_SEC = { CHECK_OUT: 30, CHECK_IN: 30 } as const;
export const DOOR_ALERT_BEEP_EVERY_SEC = 1;

export type DoorAlertMode = keyof typeof DOOR_ALERT_REMIND_AFTER_SEC;

export interface DoorAlertState {
  /** none: chưa cần nhắc · alarm: đang báo động · staff: đã quá ngưỡng, nhân viên đã được báo. */
  level: 'none' | 'alarm' | 'staff';
  /** Số giây còn lại trước khi báo nhân viên. */
  secondsToStaff: number;
  /** Có phát tiếng tít ở giây này không. */
  beep: boolean;
}

export function doorAlertState(mode: string, doorState: string, secondsOpen: number): DoorAlertState {
  const remindAfter = mode === 'CHECK_IN' ? DOOR_ALERT_REMIND_AFTER_SEC.CHECK_IN : DOOR_ALERT_REMIND_AFTER_SEC.CHECK_OUT;
  const seconds = Number.isFinite(secondsOpen) ? Math.max(0, Math.floor(secondsOpen)) : 0;
  if (doorState !== 'OPEN' || seconds < remindAfter) {
    return { level: 'none', secondsToStaff: Math.max(0, DOOR_ALERT_STAFF_AFTER_SEC - seconds), beep: false };
  }
  const secondsToStaff = Math.max(0, DOOR_ALERT_STAFF_AFTER_SEC - seconds);
  return {
    level: secondsToStaff > 0 ? 'alarm' : 'staff',
    secondsToStaff,
    beep: (seconds - remindAfter) % DOOR_ALERT_BEEP_EVERY_SEC === 0,
  };
}

/** "m:ss" cho đồng hồ đếm ngược. */
export function formatCountdown(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** Thứ tự VI, EN, JA, KO, ZH (giống kioskMessages). */
const messages = {
  doorAlertTitle: [
    'Vui lòng đóng cửa tủ!',
    'Please close the locker door!',
    'ロッカーの扉を閉めてください！',
    '보관함 문을 닫아 주세요!',
    '请关好柜门！',
  ],
  doorAlertCountdown: [
    'Cửa đang mở quá lâu. Nếu không đóng, nhân viên sẽ được báo sau {time}.',
    'The door has been open too long. Staff will be alerted in {time} if it stays open.',
    '扉が長時間開いています。閉めない場合、{time}後にスタッフへ通知されます。',
    '문이 너무 오래 열려 있습니다. 닫지 않으면 {time} 후 직원에게 알림이 갑니다.',
    '柜门打开时间过长。若不关闭，将在{time}后通知工作人员。',
  ],
  doorAlertStaffNotified: [
    'Cửa vẫn mở. Nhân viên đã được thông báo và sẽ đến kiểm tra.',
    'The door is still open. Staff have been notified and will check it.',
    '扉が開いたままです。スタッフに通知しました。確認に向かいます。',
    '문이 아직 열려 있습니다. 직원에게 알렸으며 곧 확인합니다.',
    '柜门仍未关闭。已通知工作人员前来检查。',
  ],
  doorAlertUnclosedLocker: [
    'Ngăn tủ {code} chưa được đóng hẳn! Vui lòng đóng chặt cửa tủ.',
    'Locker {code} is not closed yet! Please close the door firmly.',
    'ロッカー{code}の扉が完全に閉まっていません！しっかり閉めてください。',
    '보관함 {code} 문이 아직 닫히지 않았습니다! 문을 꼭 닫아 주세요.',
    '柜门 {code} 尚未关紧！请关好柜门。',
  ],
} as const;

export type DoorAlertMessageKey = keyof typeof messages;

const LANGUAGE_ORDER: KioskLanguage[] = ['VI', 'EN', 'JA', 'KO', 'ZH'];

export function doorAlertText(language: KioskLanguage) {
  const index = Math.max(0, LANGUAGE_ORDER.indexOf(language));
  return (key: DoorAlertMessageKey, params: Record<string, string | number> = {}): string => {
    const template: string = messages[key][index] ?? messages[key][0];
    return template.replace(/\{(\w+)\}/g, (match, name: string) => (name in params ? String(params[name]) : match));
  };
}

export const DOOR_ALERT_MESSAGE_KEYS = Object.keys(messages) as DoorAlertMessageKey[];
export const DOOR_ALERT_LANGUAGE_COUNT = LANGUAGE_ORDER.length;
export function doorAlertRawMessages(key: DoorAlertMessageKey): readonly string[] {
  return messages[key];
}
