# Feature Specification: Gỡ dịch vụ ngoài danh mục và sửa lỗi web

**Feature Branch**: `001-cleanup-fix-web`

**Created**: 2026-12-03

**Status**: Draft

**Input**: User description: "Xem web có lỗi gì cần sửa và sửa lỗi web. Gỡ hết dịch vụ TikTok/Facebook/Instagram, chỉ để lại Locket và Kho Premium."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Danh mục chỉ còn Locket và Kho Premium (Priority: P1)

Khách đăng nhập chỉ thấy hai nhóm sản phẩm: Locket và Kho tài khoản Premium. Không còn menu, thẻ trên bảng điều khiển, nút nền tảng, dòng trong bảng giá hay form đặt đơn nào của các dịch vụ TikTok, Facebook, Instagram.

**Why this priority**: Chủ web yêu cầu gỡ; đây là thay đổi bắt buộc trước khi sửa lỗi khác.

**Independent Test**: Mở trang chủ sau khi đăng nhập, duyệt menu, bảng điều khiển, tab Đặt đơn và Bảng giá: không xuất hiện dịch vụ đã gỡ; tab Đặt đơn mở thẳng Locket.

**Acceptance Scenarios**:

1. **Given** khách vừa đăng nhập, **When** trang tải xong, **Then** tab đặt đơn mặc định là Locket, không có lỗi JavaScript.
2. **Given** khách mở Bảng giá, **When** bảng hiển thị, **Then** chỉ có liên kết tới danh mục Locket, không có mã TT*/FB*/IG*.
3. **Given** khách có đơn cũ của dịch vụ đã gỡ, **When** mở Lịch sử đơn, **Then** đơn cũ vẫn hiển thị tên nền tảng bình thường (không mất dữ liệu lịch sử).

---

### User Story 2 - Trang tải không lỗi tài nguyên (Priority: P2)

Trang chủ không còn yêu cầu các file không tồn tại (`kp-3d-styles.css`, `kp-3d-scene.js`, `kp-3d-motion.js`) và không tải thư viện Three.js (~600 KB) chỉ dành cho các file đó.

**Why this priority**: Ba lỗi 404 hiện trên mọi lần tải trang, làm chậm trang và đầy console.

**Independent Test**: Build rồi mở `public/index.html`; không có phản hồi 404 cho tài nguyên nội bộ.

**Acceptance Scenarios**:

1. **Given** bản build `public/`, **When** mở trang chủ, **Then** không có yêu cầu nội bộ nào trả 404.

---

### User Story 3 - `npm test` chạy xanh (Priority: P2)

Chủ web chạy `npm test` trên máy mới clone và nhận kết quả đạt, để mỗi lần cập nhật có thể kiểm chứng.

**Why this priority**: Hiện `npm test` dừng ở `test-locket-catalog.js` (cần thư mục `public/` chưa build) và `test-locket-demo.js` / `test-locket-preview-ui.js` (kiểm tra giao diện demo đã bị gỡ từ V7.1), nên mọi test phía sau không bao giờ chạy.

**Independent Test**: Clone sạch, `npm test` trả mã thoát 0.

**Acceptance Scenarios**:

1. **Given** repo chưa có `public/`, **When** chạy `npm test`, **Then** test tự build trước và toàn bộ đạt.

### Edge Cases

- Dữ liệu đơn cũ có `service` = facebook/tiktok/instagram vẫn phải hiển thị được trong lịch sử và trang admin.
- Đường dẫn cũ `#facebook`, `#tiktok`, `#instagram` hoặc `switchTab('order','facebook')` còn trong bookmark: không được gây lỗi JavaScript.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Trang chủ MUST không còn bất kỳ dịch vụ TikTok, Facebook, Instagram nào trong dữ liệu sản phẩm, menu, bảng điều khiển, nút nền tảng và bảng giá.
- **FR-002**: Tab đặt đơn MUST mặc định chọn Locket; yêu cầu chọn nền tảng không tồn tại MUST rơi về Locket thay vì lỗi.
- **FR-003**: Hiển thị đơn cũ MUST giữ nhãn nền tảng cũ để không mất lịch sử.
- **FR-004**: Liên hệ hỗ trợ qua trang Facebook của shop MUST được giữ (không phải dịch vụ bán).
- **FR-005**: Trang chủ MUST không tham chiếu tài nguyên nội bộ không tồn tại.
- **FR-006**: `npm test` MUST build trước khi chạy test cần `public/`, và không chứa test cho giao diện đã gỡ.
- **FR-007**: Không thay đổi logic ví, nạp tiền, giữ/hoàn tiền, webhook SePay hay mã Locket.

### Key Entities

- **Danh mục dịch vụ (SMM_SERVICES_DATA)**: chỉ còn khóa `locket`.
- **Kho Premium**: không đổi.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 0 lần xuất hiện các dịch vụ đã gỡ trong giao diện khách.
- **SC-002**: 0 yêu cầu tài nguyên nội bộ trả 404 khi tải trang chủ.
- **SC-003**: `npm test` trên clone sạch trả mã 0.
- **SC-004**: 0 lỗi cú pháp JavaScript trong mọi trang HTML (kiểm bằng `node --check`).

## Assumptions

- Ba file `kp-3d-*` chưa từng được tải lên repo và chủ web không có bản gốc; gỡ tham chiếu thay vì dựng lại hiệu ứng 3D.
- Test giao diện demo Locket cũ (V5) không còn giá trị vì giao diện đó đã bị gỡ ở V7.1; các test legacy ngoài `npm test` (v53, v54, v55, wallet-integration) không được chạy trong CI và được giữ nguyên.
- Phần Locket chỉ được giữ nguyên, không chỉnh sửa hay mở rộng.
