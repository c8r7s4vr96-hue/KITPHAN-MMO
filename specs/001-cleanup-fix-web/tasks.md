# Tasks: Gỡ dịch vụ ngoài danh mục và sửa lỗi web

**Input**: `specs/001-cleanup-fix-web/` (spec.md, plan.md)

## Phase 1: User Story 1 — Danh mục chỉ còn Locket và Kho Premium (P1)

- [X] T001 [US1] Xóa khóa `tiktok`, `facebook`, `instagram` khỏi `SMM_SERVICES_DATA` trong index.html
- [X] T002 [US1] Xóa 3 liên kết sidebar "Dịch vụ Facebook/TikTok/Instagram" trong index.html
- [X] T003 [US1] Xóa 3 thẻ nền tảng trên bảng điều khiển trong index.html
- [X] T004 [US1] Xóa 3 nút `platform-btn-*` trong tab Đặt đơn trong index.html
- [X] T005 [US1] Đặt mặc định Locket: `currentPlatform`, `loginUserSession`, fallback điều hướng; `selectPlatform` rơi về Locket khi khóa không tồn tại
- [X] T006 [US1] Kiểm tra: không còn tên dịch vụ đã gỡ trong index.html (trừ liên hệ hỗ trợ và nhãn lịch sử)

## Phase 2: User Story 2 — Không còn tài nguyên 404 (P2)

- [X] T007 [P] [US2] Xóa tham chiếu `kp-3d-styles.css`, `kp-3d-scene.js`, `kp-3d-motion.js`, `three.min.js` trong index.html

## Phase 3: User Story 3 — `npm test` chạy xanh (P2)

- [X] T008 [P] [US3] Thêm `npm run build &&` vào đầu script `test` trong package.json
- [X] T009 [US3] Gỡ `test-locket-demo.js`, `test-locket-preview-ui.js` khỏi script `test` và xóa 2 file
- [X] T010 [US3] Cập nhật `tests/test-locket-catalog.js` nếu còn phụ thuộc nền tảng đã gỡ
- [X] T011 [P] [US3] Xóa bản sao `test-v826-new-username-*.{js,py}` ở thư mục gốc

## Phase 4: Polish & kiểm chứng

- [X] T012 Chạy `npm test` từ trạng thái chưa có `public/`
- [X] T013 Chạy `python tests/test-syntax.py` và kiểm `node --check` mọi script inline
- [X] T014 Mở `public/index.html` trong Chrome headless: 0 phản hồi 404 nội bộ, 0 lỗi JS do mã của trang

## Dependencies

T001–T005 trước T006. T007, T008, T011 độc lập. T009–T010 trước T012. T012–T014 sau cùng.
