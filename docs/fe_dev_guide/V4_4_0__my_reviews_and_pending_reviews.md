# Migration: V4.4.0 - Trang "Đánh giá của tôi" và sản phẩm chờ đánh giá

## Thông tin
- **Version:** V4.4.0
- **Ngày tạo:** 2026-12-21
- **Loại thay đổi:** Thêm API mới + bổ sung field vào response
- **Breaking Change:** Không

## API mới (CUSTOMER)

### 1. `GET /reviews/pending?page=&size=`
Sản phẩm khách đã nhận (đơn `DELIVERED`) nhưng **chưa đánh giá**; mỗi sản phẩm một dòng, giao gần nhất trước.

```json
{
  "result": {
    "content": [
      {
        "productUuid": "…",
        "productName": "Đầm dạ hội đen",
        "avatarUrl": "https://…",
        "orderUuid": "064d5dfb-…",
        "deliveredAt": "2026-12-04T06:37:44"
      }
    ],
    "page": { "size": 10, "number": 0, "totalElements": 6, "totalPages": 1 }
  }
}
```

### 2. `GET /reviews/me?page=&size=`
Các đánh giá khách đã viết, kèm thông tin sản phẩm, sửa gần nhất trước.

```json
{
  "result": {
    "content": [
      {
        "reviewUuid": "…",
        "rating": 5,
        "comment": "Rất hài lòng",
        "createdAt": "…",
        "modifiedAt": "…",
        "productUuid": "…",
        "productName": "Realme XT",
        "avatarUrl": "https://…"
      }
    ],
    "page": { "size": 10, "number": 0, "totalElements": 8, "totalPages": 1 }
  }
}
```

`page` mặc định 0; `size` 1–100, mặc định 50.

## Field mới trong response sẵn có
- `GET /orders/my-orders` → mỗi `items[]` thêm `productUuid` (để mở form đánh giá ngay từ danh sách đơn).

## Hướng dẫn cập nhật FE
- Trang `/reviews` "Đánh giá của tôi": tab "Chờ đánh giá" (API 1) và "Đã đánh giá" (API 2).
- Danh sách đơn và chi tiết đơn `DELIVERED`: sản phẩm có trong API 1 hiện nút "Đánh giá" (mở popup), còn lại hiện "Đã đánh giá".
- Tạo/sửa đánh giá vẫn dùng `POST`/`PUT /reviews/product/{productUuid}` (V4.2.0).
