import type { KioskLanguage } from './kioskI18n';

const messages = {
  language: ['Ngôn ngữ', 'Language', '言語', '언어', '语言'],
  glare: ['Chống chói', 'Day mode', '昼間モード', '주간 모드', '日间模式'],
  selfService: ['Tủ tự phục vụ', 'Self-service lockers', 'セルフサービスロッカー', '셀프 보관함', '自助储物柜'],
  stationUnavailable: ['Chưa tải được thông tin trạm', 'Station information unavailable', 'ステーション情報を取得できません', '보관소 정보를 불러올 수 없습니다', '暂无站点信息'],
  yourLocker: ['Ngăn tủ được cấp', 'Your assigned compartment', '割り当てられたロッカー', '배정된 보관함', '分配给您的柜位'],
  startCamera: ['Bật camera quét QR', 'Start QR camera', 'QRカメラを開始', 'QR 카메라 시작', '开启扫码摄像头'],
  stopCamera: ['Tắt camera', 'Stop camera', 'カメラを停止', '카메라 중지', '关闭摄像头'],
  startingCamera: ['Đang bật camera…', 'Starting camera…', 'カメラ起動中…', '카메라 시작 중…', '正在开启摄像头…'],
  qrCamera: ['Camera quét vé', 'Ticket scanner camera', 'チケット読み取りカメラ', '티켓 스캔 카메라', '票据扫描摄像头'],
  sizeLabel: ['Kích cỡ', 'Size', 'サイズ', '크기', '尺寸'],
  quoteLabel: ['Tiền thuê dự kiến', 'Estimated rental price', '利用料金の見積もり', '예상 이용 요금', '预计租金'],
  sizeUnavailable: ['Size đã chọn chưa có ngăn đủ điều kiện sử dụng.', 'No eligible compartment for the selected size.', '選択したサイズは利用できません。', '선택한 크기의 이용 가능한 칸이 없습니다.', '所选尺寸暂无可用柜位。'],
  capturePhoto: ['Chụp ảnh', 'Take photo', '撮影', '사진 촬영', '拍照'],
  retakePhoto: ['Chụp lại', 'Retake', '撮り直す', '다시 촬영', '重拍'],
  photoPreview: ['Ảnh ngăn tủ để staff xác minh', 'Locker photo for staff verification', '確認用ロッカー写真', '직원 확인용 보관함 사진', '供工作人员核实的柜位照片'],
  "help": [
    "Trợ giúp",
    "Help",
    "ヘルプ",
    "도움말",
    "帮助"
  ],
  "book": [
    "Đặt tủ ngay",
    "Book a locker",
    "ロッカーを予約",
    "보관함 예약",
    "预订储物柜"
  ],
  "walkInDesc": [
    "Chưa có đơn đặt trước? Thuê tủ & thanh toán QR ngay tại đây",
    "No booking yet? Rent a locker & pay via QR right here",
    "予約なしですか？ここで直接予約・QR決済できます",
    "사전 예약이 없으신가요? 여기서 바로 대여 및 QR 결제",
    "还没有预订？可在此直接租用并扫码支付"
  ],
  "checkingPayment": [
    "Đang tự động kiểm tra thanh toán PayOS...",
    "Auto-checking PayOS payment status...",
    "PayOS決済を自動確認中...",
    "PayOS 결제 상태 자동 확인 중...",
    "正在自动确认 PayOS 支付状态..."
  ],
  "backToLanguage": [
    "Đổi ngôn ngữ",
    "Language",
    "言語変更",
    "언어 변경",
    "切换语言"
  ],
  "autoResetIn": [
    "Tự về màn hình chính sau {s}s",
    "Returning home in {s}s",
    "{s}秒後にホームへ戻ります",
    "{s}초 후 초기화면으로 이동",
    "{s}秒后返回首页"
  ],
  "prohibitedNoticeTitle": [
    "Lưu ý an toàn & Hàng cấm gửi tủ",
    "Safety Notice & Prohibited Items",
    "安全上の注意・預け入れ禁止品",
    "안전 안내 및 보관 금지 물품",
    "安全须知与违禁物品提醒"
  ],
  "prohibitedConsentLabel": [
    "Tôi cam kết hành lý không chứa vũ khí, chất cháy nổ, ma túy, hàng cấm theo quy định pháp luật Việt Nam",
    "I confirm my luggage contains no weapons, explosives, narcotics, or prohibited items under Vietnamese law",
    "荷物に武器・爆発物・麻薬・ベトナム法で禁止されている物品が含まれていないことを誓約します",
    "수하물에 무기, 폭발물, 마약 및 베트남 법률상 금지 물품이 포함되어 있지 않음을 확약합니다",
    "本人承诺行李中不含武器、易燃易爆品、毒品及越南法律禁止的违禁物品"
  ],
  "prohibitedViewList": [
    "Xem danh mục",
    "View list",
    "一覧を見る",
    "목록 보기",
    "查看清单"
  ],
  "prohibitedConsentRequired": [
    "Vui lòng tick vào ô cam kết không chứa hàng cấm trước khi mở tủ gửi đồ.",
    "Please check the prohibited items commitment box before opening the locker.",
    "ロッカーを開ける前に禁止品に関する誓約にチェックを入れてください。",
    "보관함을 열기 전에 금지 물품 미포함 확약 체크박스를 선택해 주세요.",
    "开柜寄存前，请先勾选不含违禁物品承诺框。"
  ],
  "prohibitedFire": [
    "Chất cháy nổ / Gas / Pin lớn",
    "Flammables / Gas / Large batteries",
    "可燃物・ガス・大容量電池",
    "인화성 물질 / 가스 / 대용량 배터리",
    "易燃易爆物 / 燃气 / 大容量电池"
  ],
  "prohibitedWeapon": [
    "Vũ khí, dao kéo, vật sắc nhọn",
    "Weapons, knives, sharp objects",
    "武器・刃物・鋭利物",
    "무기, 칼, 날카로운 물건",
    "武器、刀具及尖锐物品"
  ],
  "prohibitedIllegal": [
    "Ma túy & Hàng cấm (Luật VN)",
    "Narcotics & Illegal goods (VN Law)",
    "麻薬・違法物品（ベトナム法）",
    "마약 및 불법 물품 (베트남 법)",
    "毒品及违法物品（越南法律）"
  ],
  "prohibitedPerishable": [
    "Đồ tươi sống, rò rỉ, mùi nặng",
    "Perishables, leaks, strong odors",
    "生鮮食品・液体漏れ・強い臭気",
    "신선식품, 누수, 악취 물품",
    "生鲜食品、易漏液体及重气味物品"
  ],
  "prohibitedModalDesc": [
    "Theo quy định an toàn trạm SmartLocker và pháp luật Việt Nam, Ban quản lý có quyền phối hợp cơ quan chức năng kiểm tra hoặc niêm phong ngăn tủ nếu phát hiện dấu hiệu bất thường, mùi lạ, rò rỉ hoặc quá hạn quy định.",
    "Under SmartLocker safety rules and Vietnamese law, management reserves the right to inspect or seal compartments with authorities if abnormal signs, odors, leaks, or severe overdue occur.",
    "SmartLockerの安全規定およびベトナム法に基づき、異常・異臭・液漏れ・長期超過が検知された場合、管理者は関係機関と連携して確認・封印する権利を有します。",
    "SmartLocker 안전 규정 및 베트남 법률에 따라 이상 징후, 악취, 누수 또는 장기 연체 시 관리자는 관계 기관과 협력하여 보관함을 점검하거나 봉인할 수 있습니다.",
    "根据 SmartLocker 安全规定及越南法律，如发现异常迹象、异味、泄漏或严重逾期，管理方有权配合主管部门检查或封存柜位。"
  ],
  "safetyConsentSubtitle": [
    "Vui lòng đọc kỹ quy định an toàn và xác nhận trước khi mở tủ gửi hành lý",
    "Please review the safety rules and confirm before opening a locker",
    "ロッカーを開ける前に安全規定をご確認の上、同意してください",
    "보관함을 열기 전에 안전 규정을 확인하고 동의해 주세요",
    "开柜寄存前请仔细阅读安全须知并勾选确认"
  ],
  "consentPrefix": [
    "Tôi cam kết hành lý không chứa hàng cấm/nguy hiểm theo quy định pháp luật Việt Nam và đồng ý với ",
    "I confirm my luggage contains no prohibited/dangerous items under Vietnamese law and agree to SmartLocker's ",
    "荷物にベトナム法で禁止された危険物等が含まれないことを誓約し、SmartLockerの",
    "수하물에 베트남 법률상 금지·위험 물품이 포함되지 않음을 확약하며 SmartLocker의 ",
    "本人承诺行李中不含越南法律规定的违禁/危险物品，并同意 SmartLocker 的"
  ],
  "termsLink": [
    "Điều khoản dịch vụ",
    "Terms of Service",
    "利用規約",
    "서비스 이용약관",
    "服务条款"
  ],
  "consentAnd": [
    " và ",
    " and ",
    "および",
    " 및 ",
    "及"
  ],
  "privacyLink": [
    "Chính sách bảo mật",
    "Privacy Policy",
    "プライバシーポリシー",
    "개인정보 처리방침",
    "隐私政策"
  ],
  "consentSuffix": [
    " của SmartLocker.",
    ".",
    "に同意します。",
    "에 동의합니다.",
    "。"
  ],
  "back": [
    "Quay lại",
    "Back",
    "戻る",
    "뒤로",
    "返回"
  ],
  "continue": [
    "Tiếp tục",
    "Continue",
    "次へ進む",
    "계속하기",
    "继续"
  ],
  "closeModal": [
    "Đóng",
    "Close",
    "閉じる",
    "닫기",
    "关闭"
  ],
  "termsContent": [
    "1. Khách hàng chịu hoàn toàn trách nhiệm pháp lý đối với toàn bộ vật phẩm gửi trong tủ SmartLocker.\n2. Tuyệt đối không gửi vũ khí, chất cháy nổ, ma túy, hàng cấm theo pháp luật Việt Nam, thực phẩm tươi sống hoặc vật phẩm dễ rò rỉ/mùi nặng.\n3. Ban quản lý có quyền kiểm tra, mở khẩn cấp hoặc phối hợp cơ quan chức năng xử lý nếu phát hiện dấu hiệu mất an toàn hoặc quá hạn lưu trữ theo quy định (72 giờ).\n4. Thanh toán đầy đủ phí thuê và phụ phí quá hạn (nếu có) trước khi nhận lại hành lý.",
    "1. Users bear full legal responsibility for all items stored inside SmartLocker compartments.\n2. Weapons, explosives, narcotics, illegal goods under Vietnamese law, perishables, and leaking/odorous items are strictly prohibited.\n3. Management reserves the right to inspect, perform emergency unlock, or coordinate with authorities in case of safety anomalies or severe overdue (72 hours).\n4. All rental and applicable overdue fees must be settled prior to retrieval.",
    "1. 利用者はロッカー内のすべての預け入れ品について法的責任を負います。\n2. 武器、爆発物、麻薬、ベトナム法上の違法物品、生鮮品、液漏れ・悪臭の恐れがある物品の保管は厳禁です。\n3. 安全上の異常や規定超過（72時間）が確認された場合、管理者は緊急解錠・確認・関係機関との連携を行う権利を有します。\n4. 取り出し前に利用料金および超過料金（該当する場合）の精算が必要です。",
    "1. 이용자는 보관함에 보관된 모든 물품에 대해 전적인 법적 책임을 집니다.\n2. 무기, 폭발물, 마약, 베트남 법률상 금지 물품, 신선식품 및 누수·악취 우려 물품 보관은 엄격히 금지됩니다.\n3. 안전 이상 징후 또는 규정 초과(72시간) 발생 시 관리자는 긴급 개방 및 관계 기관 협조 조치를 취할 수 있습니다.\n4. 물품 회수 전 대여 요금 및 연체료(해당 시)를 정산해야 합니다.",
    "1. 用户须对存入 SmartLocker 柜内的所有物品承担全部法律责任。\n2. 严禁存放武器、易燃易爆品、毒品、越南法律禁止物品以及生鲜、易漏液或有强烈异味的物品。\n3. 如发现安全异常或逾期超过规定时间（72小时），管理方有权开柜检查并配合有关部门处理。\n4. 取件前须结清全部租用费用及逾期费用（如有）。"
  ],
  "privacyContent": [
    "1. SmartLocker thu thập dữ liệu phiên giao dịch (mã đặt tủ, thời gian đóng/mở cửa, nhật ký xác thực cam kết an toàn) nhằm bảo vệ tài sản và đảm bảo vận hành trạm.\n2. Camera an ninh khu vực Kiosk chỉ phục vụ mục đích an ninh, xử lý sự cố và xác minh bàn giao đồ.\n3. Dữ liệu cá nhân (số điện thoại, email) được mã hóa, bảo mật và không chia sẻ cho bên thứ ba ngoại trừ trường hợp có yêu cầu hợp pháp từ cơ quan chức năng.",
    "1. SmartLocker records session data (booking code, door open/close timestamps, safety consent audit logs) to protect belongings and ensure station security.\n2. Kiosk area security cameras are used solely for safety, incident resolution, and handover verification.\n3. Personal data (phone, email) is encrypted and never shared with third parties except when legally required by authorities.",
    "1. SmartLockerは資産保護および安全運用のため、取引セッション情報（予約番号、開閉履歴、安全誓約ログ）を記録します。\n2. キオスク周辺の防犯カメラは安全確保・障害対応・引き渡し確認のみに使用されます。\n3. 個人情報（電話番号・メール等）は暗号化して保護され、法令に基づく要請がある場合を除き第三者に提供されません。",
    "1. SmartLocker는 자산 보호와 안전한 운영을 위해 거래 기록(예약 번호, 문 개폐 시각, 안전 확약 로그)을 저장합니다.\n2. 키오스크 주변 보안 카메라는 안전 유지, 장애 처리 및 물품 인계 확인 목적으로만 사용됩니다.\n3. 개인정보(전화번호, 이메일)는 암호화되어 보호되며, 법적 요구가 있는 경우를 제외하고 제3자에게 제공되지 않습니다.",
    "1. SmartLocker 记录交易会话信息（订单号、开关门时间、安全承诺审计日志）以保障财物及站点安全。\n2. 自助终端区域监控仅用于安全防护、故障处理及取件核验。\n3. 个人资料（手机号、邮箱）经加密保护，除依法配合主管部门外绝不向第三方共享。"
  ],
  "chooseAction": [
    "Chọn thao tác để bắt đầu",
    "Select an action to begin",
    "操作を選択してください",
    "작업을 선택하세요",
    "请选择操作"
  ],
  "chooseHint": [
    "Chạm Gửi đồ hoặc Lấy đồ để bắt đầu",
    "Tap Deposit or Retrieve to begin",
    "預け入れまたは取り出しを選択",
    "맡기기 또는 찾기를 선택하세요",
    "选择存放或取件"
  ],
  "depositTap": [
    "Chạm để gửi đồ",
    "Tap to deposit",
    "タップして預ける",
    "눌러서 맡기기",
    "点击存放"
  ],
  "retrieveTap": [
    "Chạm để lấy đồ",
    "Tap to retrieve",
    "タップして取り出す",
    "눌러서 찾기",
    "点击取件"
  ],
  "day": [
    "Chống chói",
    "Day mode",
    "昼間モード",
    "주간 모드",
    "日间模式"
  ],
  "night": [
    "Ban đêm",
    "Night mode",
    "夜間モード",
    "야간 모드",
    "夜间模式"
  ],
  "sound": [
    "Bật/tắt âm thanh",
    "Toggle sound",
    "音声切替",
    "소리 전환",
    "切换声音"
  ],
  "station": [
    "Trạm",
    "Station",
    "ステーション",
    "보관소",
    "站点"
  ],
  "order": [
    "Đơn",
    "Booking",
    "予約",
    "예약",
    "订单"
  ],
  "size": [
    "Kích cỡ",
    "Size",
    "サイズ",
    "크기",
    "尺寸"
  ],
  "elapsed": [
    "Thời gian chờ",
    "Time elapsed",
    "経過時間",
    "대기 시간",
    "等待时间"
  ],
  "staff": [
    "Cần nhân viên hỗ trợ",
    "Contact station staff",
    "スタッフに連絡",
    "직원에게 문의",
    "联系工作人员"
  ],
  "fee": [
    "Phụ phí phát sinh",
    "Overdue fee",
    "超過料金",
    "초과 요금",
    "超时费用"
  ],
  "pending": [
    "Đang chờ nhân viên duyệt",
    "Waiting for staff approval",
    "スタッフの承認待ち",
    "직원 승인 대기",
    "等待工作人员审核"
  ],
  "pendingHint": [
    "Ảnh đã gửi. Đơn chỉ hoàn tất sau khi nhân viên xác nhận.",
    "Photo submitted. Your booking completes after staff approval.",
    "写真を送信しました。承認後に予約が完了します。",
    "사진을 보냈습니다. 직원 승인 후 완료됩니다.",
    "照片已提交，工作人员确认后订单才会完成。"
  ],
  "home": [
    "Về màn hình chào",
    "Return to welcome",
    "最初の画面へ",
    "처음 화면으로",
    "返回欢迎页面"
  ],
  "sensorTitle": [
    "Gửi ảnh báo lỗi cảm biến",
    "Report a sensor fault",
    "センサー故障を報告",
    "센서 오류 신고",
    "报告传感器故障"
  ],
  "sensorHint": [
    "Chụp ảnh tủ đã lấy hết đồ và đóng cửa để nhân viên kiểm tra.",
    "Photograph the emptied locker and closed door for staff review.",
    "空のロッカーと閉じた扉を撮影してください。",
    "빈 보관함과 닫힌 문을 촬영하세요.",
    "请拍摄已清空的柜子和关闭的柜门供工作人员审核。"
  ],
  "sendPhoto": [
    "Gửi ảnh",
    "Submit photo",
    "写真を送信",
    "사진 전송",
    "提交照片"
  ],
  "sending": [
    "Đang gửi…",
    "Submitting…",
    "送信中…",
    "전송 중…",
    "提交中…"
  ],
  "support": [
    "Hỗ trợ trạm 24/7",
    "Station support 24/7",
    "24時間サポート",
    "24시간 지원",
    "全天候站点支持"
  ],
  "hotline": [
    "Đường dây hỗ trợ",
    "Support hotline",
    "サポート電話",
    "지원 전화",
    "客服热线"
  ],
  "supportHint": [
    "Liên hệ nhân viên tại trạm để được hỗ trợ.",
    "Contact the station attendant for assistance.",
    "現地スタッフにお問い合わせください。",
    "보관소 직원에게 문의하세요.",
    "请联系站点工作人员获取帮助。"
  ],
  "cameraError": [
    "Không truy cập được camera. Vui lòng liên hệ nhân viên.",
    "Camera unavailable. Contact staff.",
    "カメラを利用できません。スタッフに連絡してください。",
    "카메라를 사용할 수 없습니다. 직원에게 문의하세요.",
    "无法访问摄像头，请联系工作人员。"
  ],
  "networkError": [
    "Không kết nối được trạm. Vui lòng thử lại hoặc liên hệ nhân viên.",
    "Cannot connect. Retry or contact staff.",
    "接続できません。再試行するかスタッフに連絡してください。",
    "연결할 수 없습니다. 다시 시도하거나 직원에게 문의하세요.",
    "无法连接，请重试或联系工作人员。"
  ],
  "authError": [
    "Mã không hợp lệ hoặc đơn chưa sẵn sàng.",
    "Invalid credential or booking not ready.",
    "認証情報が無効か予約の準備ができていません。",
    "인증 코드가 잘못되었거나 예약이 준비되지 않았습니다.",
    "凭证无效或订单尚未就绪。"
  ],
  "submitError": [
    "Không gửi được yêu cầu. Vui lòng thử lại.",
    "Unable to submit. Please retry.",
    "送信できません。再試行してください。",
    "전송하지 못했습니다. 다시 시도하세요.",
    "提交失败，请重试。"
  ],
  "walkTitle": [
    "Đặt tủ tại trạm",
    "Book at this station",
    "この場所で予約",
    "이 보관소에서 예약",
    "在本站预订"
  ],
  "hours": [
    "Số giờ",
    "Hours",
    "時間",
    "시간",
    "小时"
  ],
  "phone": [
    "Số điện thoại liên hệ",
    "Contact phone",
    "連絡先電話番号",
    "연락처",
    "联系电话"
  ],
  "email": [
    "Email nhận mã PIN & thông báo tủ",
    "Email for PIN & locker alerts",
    "PIN・通知受信用メール",
    "PIN 및 알림 수신 이메일",
    "接收PIN与柜门通知的邮箱"
  ],
  "emailHint": [
    "Mã PIN 8 số mở tủ và trạng thái gửi/trả tủ sẽ được gửi về Gmail này.",
    "Your 8-digit pickup PIN and locker status updates will be sent to this email.",
    "8桁のPINとロッカー状態通知がこのメールに送信されます。",
    "8자리 PIN과 보관함 상태 알림이 이 이메일로 발송됩니다.",
    "8位取件PIN和柜门状态通知将发送至此邮箱。"
  ],
  "invalidEmail": [
    "Vui lòng nhập địa chỉ email hợp lệ (VD: tenban@gmail.com).",
    "Please enter a valid email address (e.g. name@gmail.com).",
    "有効なメールアドレスを入力してください。",
    "유효한 이메일 주소를 입력해 주세요.",
    "请输入有效的电子邮箱地址。"
  ],
  "create": [
    "Tạo đơn và xem tiền thuê",
    "Create booking and see price",
    "予約して料金を確認",
    "예약 및 요금 확인",
    "创建订单并查看费用"
  ],
  "paid": [
    "Đã thanh toán",
    "Payment confirmed",
    "支払い確認済み",
    "결제 확인됨",
    "付款已确认"
  ],
  "savePin": [
    "Lưu mã PIN để lấy đồ (hệ thống cũng đã gửi mã về email của bạn).",
    "Save your PIN for pickup (also sent to your email).",
    "受取用PINを保存してください（メールにも送信済み）。",
    "찾을 때 쓸 PIN을 저장하세요 (이메일로도 발송되었습니다).",
    "请保存取件PIN（已同步发送至您的邮箱）。"
  ],
  "ready": [
    "Đã lưu mã · Mở tủ gửi đồ",
    "PIN saved · Open locker",
    "PIN保存済み・扉を開く",
    "PIN 저장 완료 · 열기",
    "已保存PIN · 开柜存放"
  ],
  "scanPay": [
    "Quét bằng ứng dụng ngân hàng. Chỉ mở tủ sau khi xác nhận thanh toán.",
    "Scan with your banking app. The locker opens after payment confirmation.",
    "銀行アプリで読み取ってください。支払い確認後に開きます。",
    "은행 앱으로 스캔하세요. 결제 확인 후 열립니다.",
    "请用银行应用扫码，确认付款后才能开柜。"
  ],
  "noQr": [
    "Chưa có QR thanh toán. Vui lòng liên hệ nhân viên.",
    "Payment QR unavailable. Contact staff.",
    "決済QRがありません。スタッフに連絡してください。",
    "결제 QR이 없습니다. 직원에게 문의하세요.",
    "暂无付款二维码，请联系工作人员。"
  ],
  "status": [
    "Trạng thái",
    "Status",
    "状態",
    "상태",
    "状态"
  ],
  "return": [
    "Trở về (đơn chưa thanh toán tự hết hạn)",
    "Back (unpaid bookings expire automatically)",
    "戻る（未払い予約は自動失効）",
    "뒤로 (미결제 예약은 자동 만료)",
    "返回（未付款订单自动过期）"
  ],
  "checking": [
    "Chưa kiểm tra được thanh toán. Sẽ thử lại.",
    "Unable to check payment. Retrying.",
    "支払い確認を再試行します。",
    "결제를 확인할 수 없습니다. 재시도 중입니다.",
    "暂时无法查询付款，将重试。"
  ],
  "open": [
    "Mở",
    "Open",
    "開",
    "열림",
    "打开"
  ],
  "secure": [
    "Chốt điện an toàn",
    "Secure lock",
    "安全ロック",
    "안전 잠금",
    "安全锁"
  ],
  "clear": [
    "Xóa",
    "Clear",
    "消去",
    "지우기",
    "清除"
  ],
  "selectStation": [
    "Chọn trạm phục vụ",
    "Select a station",
    "ステーションを選択",
    "보관소 선택",
    "选择站点"
  ]
  , dimensions: ['Kích thước', 'Dimensions', '寸法', '크기', '尺寸'],
  capacity: ['Dung tích / Tải', 'Capacity / Load', '容量・耐荷重', '용량 / 하중', '容量 / 承重'],
  price: ['Đơn giá', 'Price', '料金', '요금', '价格'],
  padding: ['Đệm chống trầy xước', 'Protective padding', '保護パッド', '보호 패딩', '防刮衬垫'],
  damping: ['Trợ lực giảm chấn', 'Soft-close support', 'ソフトクローズ', '완충 장치', '缓冲装置'],
  previewHint: ['Chạm cánh tủ để xem mô phỏng', 'Tap a door to preview', '扉をタップしてプレビュー', '문을 눌러 미리 보기', '点击柜门查看演示'],
  previewOpen: ['Mô phỏng cửa mở', 'Door preview: open', '扉の開放プレビュー', '문 열림 미리 보기', '柜门打开演示']
  , voiceUnavailable: ['Thiết bị chưa có giọng đọc ngôn ngữ này. Vui lòng làm theo hướng dẫn trên màn hình.', 'This device has no voice for this language. Please follow the on-screen instructions.', 'この言語の音声は利用できません。画面の案内に従ってください。', '이 언어의 음성이 없습니다. 화면 안내를 따라주세요.', '设备暂无此语言语音，请按照屏幕说明操作。'],
  waitingDoor: ['Đang chờ cảm biến xác nhận cửa mở', 'Waiting for the door-open sensor', 'ドア開放センサーの確認待ち', '문 열림 센서 확인 대기', '等待传感器确认柜门打开']
  , sessionExpired: ['Phiên đã hết hạn. Liên hệ nhân viên nếu bạn đã thanh toán; không thanh toán lại.', 'Session expired. Contact staff if you have paid; do not pay again.', 'セッションの有効期限が切れました。支払い済みの場合はスタッフに連絡し、再度支払わないでください。', '세션이 만료되었습니다. 결제했다면 직원에게 문의하고 다시 결제하지 마세요.', '会话已过期。如果已付款，请联系工作人员，不要重复付款。'],
  paidMissingPin: ['Đã thanh toán nhưng chưa đọc được PIN. Liên hệ nhân viên, không thanh toán lại.', 'Payment confirmed, but PIN is unavailable. Contact staff; do not pay again.', '支払い確認済みですがPINを取得できません。再度支払わずスタッフに連絡してください。', '결제는 확인되었지만 PIN이 없습니다. 다시 결제하지 말고 직원에게 문의하세요.', '付款已确认，但暂时无法获取PIN。请联系工作人员，不要重复付款。']
  , cancelUnpaid: ['Hủy đơn chưa thanh toán', 'Cancel unpaid booking', '未払い予約をキャンセル', '미결제 예약 취소', '取消未付款订单'],
  cancelled: ['Đã hủy đơn và kết thúc phiên.', 'Booking cancelled and session ended.', '予約をキャンセルし、セッションを終了しました。', '예약이 취소되고 세션이 종료되었습니다.', '订单已取消，会话已结束。']
  , qrWrongStation: ['Vé này thuộc trạm {station}, không phải trạm của Kiosk này. Hãy dùng Kiosk đúng trạm (hoặc chọn lại trạm ở màn hình đầu).', 'This ticket belongs to {station}, not this kiosk\'s station. Use the kiosk at that station (or reselect the station on the start screen).', 'このチケットは{station}用です。このキオスクのステーションではありません。正しいステーションのキオスクをご利用ください。', '이 티켓은 {station}용이며 이 키오스크의 보관소가 아닙니다. 해당 보관소의 키오스크를 이용하세요.', '此票券属于{station}，不是本自助机所在站点。请在对应站点的自助机使用。'],
  qrExpired: ['Mã QR đã hết hạn hoặc đã được làm mới. Mở lại vé trên điện thoại để lấy mã mới rồi quét lại.', 'This QR code has expired or was refreshed. Reopen the ticket on your phone for a new code and scan again.', 'QRコードの有効期限が切れたか更新されました。スマホでチケットを開き直し、新しいコードで再スキャンしてください。', 'QR 코드가 만료되었거나 갱신되었습니다. 휴대폰에서 티켓을 다시 열어 새 코드로 스캔하세요.', '二维码已过期或已刷新。请在手机上重新打开票券获取新码后再扫描。'],
  authHint: ['Quét QR hoặc nhập PIN', 'Scan QR or enter PIN', 'QRスキャンまたはPIN入力', 'QR 스캔 또는 PIN 입력', '扫码或输入PIN'],
  manualEntry: ['Nhập mã thủ công', 'Enter code manually', 'コードを手入力', '코드 직접 입력', '手动输入代码'],
  chooseLanguage: ['Chọn ngôn ngữ', 'Choose language', '言語を選択', '언어 선택', '选择语言'],
  otherStation: ['trạm khác', 'another station', '別のステーション', '다른 보관소', '其他站点']
  , payFee: ['Thanh toán phụ phí', 'Pay overdue fee', '超過料金を支払う', '초과 요금 결제', '支付超时费用'],
  paymentPageQr: ['Quét mã để mở trang thanh toán. Chờ hệ thống xác minh trước khi lấy đồ.', 'Scan to open the payment page. Wait for server confirmation before pickup.', '読み取って支払いページを開き、確認が完了するまでお待ちください。', '스캔하여 결제 페이지를 여세요. 서버 확인 후 찾을 수 있습니다.', '扫码打开付款页面，等待系统确认后再取件。'],
  confirmPickupOffline: ['Xác nhận đã lấy hành lý (Ngoại tuyến)', 'Confirm luggage collected (offline)', '荷物の受け取りを確認（オフライン）', '짐 수령 확인 (오프라인)', '确认已取行李（离线）'],
  tabletTitle: ['Máy tính bảng đặt tủ tại trạm', 'Station booking tablet', 'ステーション予約タブレット', '보관소 예약 태블릿', '站点预订平板'],
  onlineMode: ['Trực tuyến', 'Online', 'オンライン', '온라인', '在线'],
  offlineMode: ['Ngoại tuyến', 'Offline', 'オフライン', '오프라인', '离线'],
  previous: ['Trước', 'Previous', '前へ', '이전', '上一个'],
  next: ['Sau', 'Next', '次へ', '다음', '下一个'],
  offlineToggle: ['Bật/tắt chế độ ngoại tuyến (lấy hành lý khi mất Internet)', 'Toggle offline mode (collect luggage without Internet)', 'オフラインモード切替（ネット不要で荷物を受け取り）', '오프라인 모드 전환(인터넷 없이 짐 찾기)', '切换离线模式（无网络取行李）'],
  compartmentSize: ['KHOANG CỠ', 'COMPARTMENT SIZE', 'ロッカーサイズ', '보관함 크기', '格口尺寸'],
  openShort: ['Mở', 'Open', '開', '열림', '开'],
  tapDoorToOpen: ['Chạm cánh tủ 3D để mở', 'Tap the 3D door to open', '3Dの扉をタップして開く', '3D 문을 눌러 열기', '点击3D柜门开启'],
  doorOpenReady: ['Cửa 3D đang mở • Khoang sẵn sàng', '3D door open • Compartment ready', '3Dドア開放 • 利用可能', '3D 문 열림 • 사용 가능', '3D柜门已开 • 格口就绪'],
  closeDoor: ['✕ Đóng cửa', '✕ Close door', '✕ 閉じる', '✕ 문 닫기', '✕ 关门'],
  volumeLoad: ['Dung tích / Tải', 'Volume / Load', '容量 / 荷重', '용량 / 하중', '容量 / 载重'],
  unitPrice: ['Đơn giá', 'Rate', '料金', '요금', '单价'],
  suitableFor: ['✓ Phù hợp:', '✓ Suitable for:', '✓ 対応:', '✓ 적합:', '✓ 适合:'],
  tapDoorTip: ['💡 Chạm vào cánh tủ S, M hoặc L để mở cửa 3D và xem thông tin khoang', '💡 Tap door S, M or L to open the 3D door and see compartment info', '💡 S・M・Lの扉をタップして3Dドアを開き詳細を表示', '💡 S, M, L 문을 눌러 3D 문을 열고 정보를 확인하세요', '💡 点击S、M或L柜门开启3D门并查看格口信息'],
  literUnit: ['Lít', 'L', 'L', 'L', '升'],
  perHour: ['/giờ', '/hr', '/時間', '/시간', '/小时'],
  perDay: ['/ngày', '/day', '/日', '/일', '/天'],
  latchSafe: ['Chốt điện an toàn', 'Safe electric latch', '安全な電気ロック', '안전 전기 걸쇠', '安全电控锁'],
  scratchCushion: ['Đệm chống trầy xước', 'Scratch-proof cushion', '傷防止クッション', '스크래치 방지 쿠션', '防刮垫'],
  shockAssist: ['Trợ lực giảm chấn', 'Shock-absorbing assist', '衝撃吸収アシスト', '충격 흡수 보조', '缓冲助力'],
  stationAddressLabel: ['Địa chỉ trạm', 'Station address', 'ステーション住所', '보관소 주소', '站点地址'],
  stationHotline: ['Hotline nhân viên trạm', 'Station staff hotline', '店舗スタッフ直通電話', '보관소 직원 연락처', '站点工作人员热线'],
  supportCenter: ['Tổng đài hỗ trợ hệ thống', 'System support center', 'システムサポート窓口', '시스템 고객센터', '系统客服热线'],
  supportHoursLabel: ['Giờ trực hỗ trợ', 'Support hours', 'サポート時間', '지원 시간', '服务时间'],
  supportHoursValue: ['24/7 (kể cả ngày lễ)', '24/7 (including holidays)', '24時間年中無休', '연중무휴 24시간', '24小时全天候（含节假日）'],
  supportEmailLabel: ['Email hỗ trợ', 'Support email', 'サポートメール', '지원 이메일', '客服邮箱'],
  activeBookingLabel: ['Mã đơn đang thao tác', 'Active booking code', '操作中の予約番号', '진행 중인 예약 번호', '当前订单编号'],
  activeLockerLabel: ['Ngăn tủ đang thao tác', 'Active compartment', '操作中のロッカー', '진행 중인 보관함', '当前柜号'],
  supportCasesTitle: ['Khi gọi nhân viên, vui lòng cung cấp:', 'When contacting staff, please provide:', 'スタッフへ連絡する際にお伝えください：', '직원 문의 시 다음 정보를 알려주세요:', '联系工作人员时请提供：'],
  supportCase1: ['Tên trạm và mã đơn (dạng BK…) hoặc số điện thoại đặt tủ.', 'Station name, booking code (BK…), or phone number used.', 'ステーション名、予約番号（BK…）、または登録電話番号。', '보관소 이름、예약 번호(BK…) 또는 등록된 전화번호.', '站点名称、订单编号（BK…）或下单手机号。'],
  supportCase2: ['Trường hợp cửa không mở / kẹt chốt: nhân viên có thể mở khóa khẩn cấp từ xa.', 'Door jammed / won’t open: staff can trigger remote emergency unlock.', '扉が開かない場合：スタッフが遠隔で緊急解錠できます。', '문이 열리지 않는 경우: 직원이 원격으로 긴급 잠금 해제를 진행합니다.', '若柜门卡住无法打开：工作人员可远程紧急开锁。'],
  supportCase3: ['Trường hợp quên mã PIN / mất vé: giữ màn hình và gọi hotline để xác minh.', 'Forgot PIN / lost ticket: stay at the kiosk and call the hotline.', 'PIN忘れ・チケット紛失時：キオスク前で窓口へお電話ください。', 'PIN 분실 시: 키오스크 앞에서 고객센터로 연락해 주세요.', '忘记PIN或遗失票据：请在自助机前拨打热线核实。'],
  doorOpenBlocked: ['Cửa ngăn cỡ {size} đang mở — vui lòng đóng chặt cửa tủ để đặt.', 'Compartment size {size} door is open — please close it firmly to book.', 'サイズ{size}の扉が開いています。しっかり閉めてからご予約ください。', '{size} 크기 보관함 문이 열려 있습니다. 문을 닫고 예약해 주세요.', '{size}号柜门处于打开状态，请关紧柜门后再预订。'],
  deviceOfflineBlocked: ['Thiết bị điều khiển ngăn cỡ {size} đang ngoại tuyến.', 'Controller for size {size} is currently offline.', 'サイズ{size}の制御装置がオフラインです。', '{size} 크기 제어 장치가 오프라인 상태입니다.', '{size}号柜控制设备当前离线。'],
  sizeBookedOut: ['Ngăn cỡ {size} đã kín chỗ trong khung giờ này (có thể đang được giữ chỗ hoặc đặt trước).', 'Size {size} is currently full or reserved for this time window.', 'サイズ{size}はこの時間帯の空きがありません（予約済みまたは確保中）。', '{size} 크기는 현재 시간대에 모두 예약되었거나 사용 중입니다.', '{size}号柜当前时段已被预订或占用。'],
  paymentCountdown: ['Giữ chỗ thanh toán còn: {time}', 'Payment hold expires in: {time}', 'お支払い保持期限：{time}', '결제 유지 남은 시간: {time}', '付款保留剩余时间：{time}'],
  checkPaymentNow: ['Tôi đã thanh toán · Kiểm tra ngay', 'I have paid · Check now', '支払い済み・今すぐ確認', '결제 완료 · 지금 확인', '我已付款 · 立即查询'],
  walkInPinReminder: ['Hãy chụp ảnh hoặc ghi lại mã PIN trước khi bấm mở tủ.', 'Take a photo or save your PIN before opening the locker.', 'ロッカーを開ける前にPINの写真を撮影または控えてください。', '보관함을 열기 전에 PIN을 사진으로 찍거나 메모해 주세요.', '打开柜门前请先拍照或记下您的取件PIN。'],
} as const;

export const kioskLocales: Record<KioskLanguage, string> = { VI: 'vi-VN', EN: 'en-US', JA: 'ja-JP', KO: 'ko-KR', ZH: 'zh-CN' };
export function kioskText(language: KioskLanguage) {
  const index = ['VI', 'EN', 'JA', 'KO', 'ZH'].indexOf(language);
  return (key: keyof typeof messages): string => messages[key][index] ?? messages[key][0];
}
