import type { KioskLanguage } from './kioskI18n';

/** Văn bản cho chức năng "Mở tạm" ở kiosk, theo thứ tự VI, EN, JA, KO, ZH (giống kioskMessages). */
const messages = {
  tempOpenTitle: ['Mở tạm', 'Open temporarily', '一時的に開ける', '임시 열기', '临时开柜'],
  tempOpenButton: [
    'Mở tạm — lấy / bỏ thêm đồ, vẫn giữ tủ',
    'Open temporarily — take or add items, keep your locker',
    '一時的に開ける — 荷物の出し入れ、ロッカーはそのまま',
    '임시 열기 — 짐을 꺼내거나 넣고 보관함 유지',
    '临时开柜 — 取放物品，继续保留柜位',
  ],
  tempOpenDesc: [
    'Không kết thúc đơn, không tính thêm tiền. Tối đa {max} lần mỗi đơn.',
    'Your booking continues at no extra cost. Up to {max} times per booking.',
    '予約は継続し、追加料金はかかりません。1件につき最大{max}回。',
    '예약은 계속되며 추가 요금이 없습니다. 예약당 최대 {max}회.',
    '订单继续有效，不额外收费。每笔订单最多{max}次。',
  ],
  tempOpenOpened: [
    'Ô {code} đã mở',
    'Compartment {code} is open',
    'ロッカー{code}が開きました',
    '{code} 보관함이 열렸습니다',
    '{code}号柜已打开',
  ],
  tempOpenInstruction: [
    'Lấy hoặc bỏ thêm đồ rồi đóng chặt cửa. Đơn của bạn vẫn tiếp tục.',
    'Take or add items, then close the door firmly. Your booking continues.',
    '荷物を出し入れしたら扉をしっかり閉めてください。予約は継続します。',
    '짐을 꺼내거나 넣은 뒤 문을 꼭 닫아 주세요. 예약은 계속됩니다.',
    '取放物品后请关紧柜门，订单将继续有效。',
  ],
  tempOpenWaiting: [
    'Đang chờ cửa mở…',
    'Waiting for the door to open…',
    '扉が開くのを待っています…',
    '문이 열리기를 기다리는 중…',
    '正在等待柜门打开…',
  ],
  tempOpenDoorOpen: [
    'Cửa đang mở — nhớ đóng chặt sau khi xong.',
    'Door is open — close it firmly when you are done.',
    '扉が開いています。終わったらしっかり閉めてください。',
    '문이 열려 있습니다. 완료 후 꼭 닫아 주세요.',
    '柜门已打开，完成后请关紧。',
  ],
  tempOpenClosed: [
    'Đã đóng tủ. Đồ của bạn vẫn được giữ an toàn.',
    'Locker closed. Your items remain safely stored.',
    'ロッカーを閉めました。荷物は引き続き安全に保管されます。',
    '보관함이 닫혔습니다. 짐은 계속 안전하게 보관됩니다.',
    '柜门已关闭，物品将继续安全保管。',
  ],
  tempOpenKeptUntil: [
    'Đơn {code} vẫn giữ tủ đến {time}.',
    'Booking {code} keeps this locker until {time}.',
    '予約{code}は{time}までロッカーを保持します。',
    '예약 {code}은(는) {time}까지 보관함을 유지합니다.',
    '订单{code}将保留柜位至{time}。',
  ],
  tempOpenRemaining: [
    'Còn {left}/{max} lần mở tạm.',
    '{left} of {max} temporary opens left.',
    '一時オープンは残り{left}/{max}回です。',
    '임시 열기 {left}/{max}회 남음.',
    '剩余临时开柜次数：{left}/{max}。',
  ],
  tempOpenDone: ['Xong', 'Done', '完了', '완료', '完成'],
  tempOpenReturning: [
    'Tự quay về màn hình chính sau {seconds} giây',
    'Returning to the start screen in {seconds}s',
    '{seconds}秒後にスタート画面へ戻ります',
    '{seconds}초 후 시작 화면으로 돌아갑니다',
    '{seconds}秒后返回首页',
  ],
  tempOpenHelp: [
    'Cửa không mở? Bấm Trợ giúp để gọi nhân viên.',
    'Door did not open? Tap Help to call staff.',
    '扉が開かない場合は「ヘルプ」でスタッフを呼んでください。',
    '문이 열리지 않나요? 도움말을 눌러 직원을 호출하세요.',
    '柜门没有打开？请点击“帮助”联系工作人员。',
  ],
} as const;

export type TempOpenMessageKey = keyof typeof messages;

const LANGUAGE_ORDER: KioskLanguage[] = ['VI', 'EN', 'JA', 'KO', 'ZH'];

export function tempOpenText(language: KioskLanguage) {
  const index = Math.max(0, LANGUAGE_ORDER.indexOf(language));
  return (key: TempOpenMessageKey, params: Record<string, string | number> = {}): string => {
    const template: string = messages[key][index] ?? messages[key][0];
    return template.replace(/\{(\w+)\}/g, (match, name: string) => (name in params ? String(params[name]) : match));
  };
}

export const TEMP_OPEN_MESSAGE_KEYS = Object.keys(messages) as TempOpenMessageKey[];
export const TEMP_OPEN_LANGUAGE_COUNT = LANGUAGE_ORDER.length;
export function tempOpenRawMessages(key: TempOpenMessageKey): readonly string[] {
  return messages[key];
}

/** Giờ hiển thị trên kiosk theo ngôn ngữ đang chọn (giờ địa phương của trạm). */
export function formatKioskTime(value: string | null | undefined, locale: string): string {
  if (!value) return '';
  const date = new Date(/Z|[+-]\d\d:\d\d$/.test(value) ? value : value + 'Z');
  return Number.isNaN(date.getTime())
    ? ''
    : date.toLocaleString(locale, { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' });
}
