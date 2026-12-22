# Migration: V4.8.0 - Thương hiệu và danh mục dùng UUID

## Thông tin
- **Version:** V4.8.0
- **Ngày tạo:** 2026-12-22
- **Loại thay đổi:** Đổi field trong request/response
- **Breaking Change:** Có

ID số của thương hiệu và danh mục không còn xuất hiện trong API.

| API | Cũ | Mới |
|---|---|---|
| `GET /brands`, `GET /management/brands/search` | `brandId` | `brandUuid` |
| `GET /categories`, `GET /management/categories/search` | `categoryId` | `categoryUuid` |
| `PATCH /management/brands/update` | `brandId` | `brandUuid` |
| `PATCH /management/categories/update` | `categoryId` | `categoryUuid` |
| `PATCH /management/brands/{…}/{status}` | id | uuid |
| `PATCH /management/categories/{…}/{status}` | id | uuid |
| `GET /search` | `brandId`, `categoryId` | `brandUuid`, `categoryUuid` |
| `GET /management/product/search` | `brandIds`, `categoryIds` | `brandUuids`, `categoryUuids` |
| `GET /product/{uuid}`, `GET /management/product/{uuid}` | `brandId`, `categoryId` | `brandUuid`, `categoryUuid` |
| Tạo / cập nhật sản phẩm | `brandId`, `categoryId` | `brandUuid`, `categoryUuid` |

## API mới
`GET /search/brand-categories` (public): các cặp thương hiệu – danh mục đang có sản phẩm bán, để ẩn lựa chọn lọc không có kết quả.
```json
{ "result": [ { "brandUuid": "…", "categoryUuid": "…" } ] }
```

## Lưu ý
- UUID không tồn tại hoặc sai định dạng: `404 "Brand not found"` / `404 "Category not found"`.
- Trang chủ FE đổi tham số thành `/?brandUuid=…`, `/?categoryUuid=…`. Migration `V22`, `V23` tự đổi các banner đang trỏ theo id cũ.
