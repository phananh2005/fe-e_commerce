# Migration: V4.7.0 - Quản lý banner trang chủ

## Thông tin
- **Version:** V4.7.0
- **Ngày tạo:** 2026-12-22
- **Loại thay đổi:** Thêm API mới
- **Breaking Change:** Không

## 1. API public
`GET /banners`: banner đang bật và trong thời gian đăng, theo thứ tự hiển thị.
```json
{ "result": [ { "uuid": "…", "title": "Sale Tết", "imageUrl": "https://…", "linkUrl": "/products/…" } ] }
```
Không có banner nào thì trả mảng rỗng, FE ẩn khung banner. `title` dùng làm `alt`, không hiện chữ đè lên ảnh.

## 2. API quản trị
- `GET /management/banners/search?title=&enabled=&page=&size=`
- `POST /management/banners` (cần header `Idempotency-Key`)
- `PUT /management/banners/{uuid}`
- `PATCH /management/banners/{uuid}/{ACTIVE|INACTIVE}`
- `DELETE /management/banners/{uuid}`

```json
{ "title": "Sale Tết", "imageUrl": "https://…", "linkUrl": "/products/…", "displayOrder": 0,
  "startAt": "2026-12-22T00:00:00", "endAt": null }
```
- Ảnh: tải lên Cloudinary với `folder=banner`, tỉ lệ 3:1 (nên dùng 1536 × 512 px).
- `linkUrl` không bắt buộc; phải là đường dẫn trong shop (`/…`) hoặc `http(s)://…`.
- `displayOrder` nhỏ hiện trước. `endAt = null` là không hết hạn.
- Sửa hoặc xóa banner không xóa ảnh cũ trên Cloudinary.

## 3. Dữ liệu có sẵn
Migration `V21` thêm sẵn 3 banner trước đây viết cứng ở FE. Từ migration `V25`, ảnh banner và logo thương hiệu demo nằm trên Cloudinary.

## 4. Lỗi mới
| HTTP | message |
|---|---|
| 404 | `Banner not found` |
