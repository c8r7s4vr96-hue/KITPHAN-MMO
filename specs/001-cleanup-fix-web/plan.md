# Implementation Plan: Gỡ dịch vụ ngoài danh mục và sửa lỗi web

**Branch**: `001-cleanup-fix-web` | **Date**: 2026-12-03 | **Spec**: [spec.md](spec.md)

## Summary

Sửa tĩnh trên `index.html` và `package.json`; không đụng `api/`, `lib/` hay luồng Locket.

## Technical Context

**Language/Version**: HTML + JavaScript trình duyệt; Node.js 22.x cho build/test
**Primary Dependencies**: firebase-admin (server), Firebase compat SDK, Tailwind CDN (client)
**Storage**: Firebase RTDB (không đổi)
**Testing**: script Node trong `tests/`, `tests/test-syntax.py`
**Target Platform**: Vercel (static `public/` + 12 serverless functions)
**Constraints**: Vercel Hobby tối đa 12 functions; không thêm function hay biến môi trường

## Constitution Check

`.specify/memory/constitution.md` chưa được điền (vẫn là template) → không có cổng ràng buộc. Ràng buộc từ README dự án được áp dụng: không đổi logic tiền, không đổi rules Firebase.

## Design

1. **Danh mục**: xóa khóa `tiktok`, `facebook`, `instagram` khỏi `SMM_SERVICES_DATA`; xóa 3 liên kết sidebar, 3 thẻ bảng điều khiển, 3 nút nền tảng.
2. **Mặc định Locket**: `currentPlatform = 'locket'`, `selectPlatform('locket')` khi đăng nhập, fallback trong `kpSync…` dùng `'locket'`; `selectPlatform` gặp khóa không tồn tại → chuyển sang `'locket'`.
3. **Lịch sử**: giữ bản đồ nhãn/icon (`pMap`, icon map) cho đơn cũ.
4. **Tài nguyên**: xóa `<link kp-3d-styles.css>`, `<script three.min.js>`, `<script kp-3d-scene.js>`, `<script kp-3d-motion.js>`.
5. **Test**: thêm `npm run build` vào đầu `npm test`; bỏ `test-locket-demo.js`, `test-locket-preview-ui.js` khỏi chuỗi và xóa 2 file đó; cập nhật `test-locket-catalog.js` nếu phụ thuộc nền tảng đã gỡ.
6. **Dọn bản sao**: file `test-v826-*` ở thư mục gốc trùng y hệt `tests/` → xóa bản ở gốc.

## Project Structure

```text
index.html          # sửa
package.json        # sửa script test
tests/              # xóa 2 test cũ, chỉnh test-locket-catalog nếu cần
```
