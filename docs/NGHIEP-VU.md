# Nghiệp vụ SmartLocker (tóm tắt cho người mới)

SmartLocker là mạng **tủ gửi hành lý tự phục vụ**: khách đặt và trả tiền trên web, đến trạm mở đúng ngăn tủ bằng **QR hoặc PIN 8 số** tại kiosk, không cần nhân viên.

Tài liệu này chỉ tóm tắt những gì thấy trong mã nguồn FE và `PRODUCT.md`. Đặc tả đầy đủ 50 use case nằm ở bộ SRS / Master Specification của nhóm (ngoài repo).

## 1. Ba nhóm người dùng

| Vai trò | Làm gì | Nơi dùng |
|---|---|---|
| **Khách (traveler)** | Tìm trạm, đặt tủ, thanh toán, mở tủ, gia hạn, hủy/hoàn tiền, ủy quyền lấy hộ, đánh giá | Web (chủ yếu điện thoại) |
| **Staff** | Xử lý sự cố, xác nhận thủ công khi cảm biến lỗi, đồ thất lạc, theo dõi lưới tủ | Cổng quản trị `/admin` |
| **Admin** | Mọi việc của Staff + doanh thu, đối soát, hoàn tiền thủ công, khuyến mại, tài khoản nội bộ/phân quyền, nhật ký, thiết bị | Cổng quản trị `/admin` |
| **Khách tại chỗ** | Đặt tại kiosk/tablet không cần tài khoản | Màn hình kiosk (5 ngôn ngữ) |

## 2. Luồng chính của khách

1. **Tìm trạm** (`/find-station`): xem bản đồ, vị trí của mình và tủ, lọc theo khoảng cách. Trạm hiển thị số ngăn trống theo cỡ S/M/L.
2. **Chọn trạm + cỡ tủ + thời gian** (`/station-booking`): giá tính theo giờ, có thể áp voucher. Có thể "gửi ngay" hoặc "đặt trước".
3. **Thanh toán PayOS** (VietQR). Đơn chuyển `PENDING_PAYMENT → CONFIRMED` khi cổng thanh toán xác nhận.
4. **Nhận vé QR/PIN**. Chỉ chủ đơn đã thanh toán mới thấy mã.
5. **Gửi đồ tại kiosk**: quét QR hoặc nhập PIN, tủ mở, bỏ đồ, đóng cửa → `CHECKED_IN` / `STORED`. Hệ thống chỉ tin **sự kiện cửa thật (mở rồi đóng)** từ phần cứng ESP32 qua MQTT, không tin nút bấm trên web.
6. **Lấy đồ**: quét lại, mở tủ, lấy đồ, đóng cửa → `CHECKED_OUT` / `COMPLETED`.
7. **Gia hạn** khi sắp hết giờ (có cảnh báo theo khoảng cách và thời gian còn lại).
8. **Quá hạn** (`OVERDUE`): tính phụ phí theo giờ, thanh toán phụ phí rồi mới lấy đồ. Nợ chưa trả bị đưa vào danh sách nợ xấu của admin.
9. **Hủy / hoàn tiền**: hủy sớm hoàn tỷ lệ cao, hủy muộn hoàn tỷ lệ thấp (theo `refundCutoffHours`, `refundRateEarly/Late` của trạm). Admin có thể hoàn tiền thủ công.
10. **Ủy quyền lấy hộ**: mã dùng một lần gửi qua email cho người nhận. Không có SMS, chủ đơn tự chuyển PIN nếu dùng số điện thoại.
11. **Đồ thất lạc**: báo đồ bỏ quên, quy trình xử lý 72 giờ và duyệt hai bước (4 mắt) do Staff/Admin thực hiện.
12. **Đánh giá trạm** sau khi dùng.

## 3. Cổng quản trị (mã UC trong code)

| Menu | UC | Nội dung |
|---|---|---|
| Dashboard | UC-A02 | KPI, biểu đồ doanh thu 7/14/30 ngày, cảnh báo sự cố, thiết bị offline |
| Trạm & chính sách giá | UC-A03, A04 | Thêm/sửa/xóa trạm, tọa độ GPS (xem trên bản đồ thật), giá theo cỡ, phạt quá hạn, chính sách hoàn tiền |
| Tài khoản nội bộ, phân quyền | UC-A05 | Tạo/khóa Staff, Admin, RBAC |
| Khách hàng & nợ xấu | UC-A06 | Quản lý khách, chặn khi nợ |
| Tài sản bỏ quên | UC-A07 | Duyệt và bàn giao |
| Nhật ký truy vết | UC-A08 | Audit log toàn hệ thống |
| Khuyến mại / voucher | UC-A09 | Tạo và quản lý voucher |
| **Báo cáo doanh thu** | **UC-A10** | Doanh thu gộp/thuần, hoàn tiền, trợ giá voucher, lưu lượng PayOS, giờ cao điểm, xếp hạng trạm; **chọn kỳ theo Năm/Quý/Tháng hoặc khoảng ngày**; xuất Excel/CSV/JSON/PDF (ghi vào audit log) |
| Cấu hình bảo mật | UC-A11 | Ngưỡng cửa mở bất thường |
| **Đối soát tài chính** | **UC-A12** | Đối chiếu giao dịch PayOS với CSDL |
| Lưới tủ, thiết bị IoT | UC-S01…S05 | Trạng thái ngăn tủ thời gian thực (SignalR), mở khóa khẩn cấp, cảm biến |

## 4. Cách tính báo cáo doanh thu (UC-A10)

- **Doanh thu gộp** = tiền thu được từ thuê cơ bản + gia hạn + phụ phí quá hạn (giao dịch `PAID`).
- **Doanh thu thuần** = doanh thu gộp − tiền đã hoàn.
- **So kỳ liền trước**: so với kỳ có cùng số ngày ngay trước kỳ đang chọn.
- Ngày tính theo giờ Việt Nam (UTC+7), từ 00:00 ngày đầu đến 23:59 ngày cuối.
- Kỳ báo cáo tối đa 366 ngày, năm trong khoảng 2020 đến năm sau, "Từ ngày" ≤ "Đến ngày" (FE chặn và báo lỗi nếu nhập sai).

## 5. Ràng buộc quan trọng

- Chỉ chủ đơn đã thanh toán mới thấy QR/PIN; PIN lưu dạng băm; QR đổi định kỳ.
- Mở tủ chỉ xác nhận bằng sự kiện cửa thật từ phần cứng.
- Ảnh đại diện lưu trên đĩa máy chủ (có thể mất khi triển khai lại).

## 6. Chưa xác nhận (đừng trình bày như sự thật khi bảo vệ)

- Mức bảo hiểm/bồi thường cụ thể (nội dung cũ có 10/20/50 triệu, không thống nhất).
- "Mở tủ offline chuẩn JWS".
- Hotline và email hỗ trợ trên giao diện chỉ là nội dung minh họa.
- Thanh toán đang dùng PayOS **thử nghiệm**.

## 7. Công nghệ

FE React + TypeScript + Vite · BE .NET + SQL Server · MQTT tới ESP32 · SignalR · PayOS · SMTP (email ủy quyền).
