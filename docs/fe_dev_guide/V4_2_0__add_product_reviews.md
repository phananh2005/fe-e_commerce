# Migration: V4.2.0 - Thêm tính năng Đánh giá sản phẩm (số sao + bình luận)

## Thông tin
- **Version:** V4.2.0
- **Ngày tạo:** 2026-12-21
- **Loại thay đổi:** Thêm API mới + bổ sung field vào response
- **Breaking Change:** Không

## Quy tắc nghiệp vụ
- Mỗi khách hàng chỉ có **1 đánh giá / 1 sản phẩm** (có thể sửa lại).
- Chỉ được đánh giá khi đã có **ít nhất 1 đơn hàng ở trạng thái `DELIVERED`** chứa một biến thể của sản phẩm.
- `rating`: số nguyên 1–5 (bắt buộc). `comment`: tối đa 2000 ký tự (không bắt buộc).
- Điểm trung bình được đồng bộ sang Elasticsearch qua luồng CDC hiện có → danh sách `/search` cập nhật **gần thời gian thực** (độ trễ vài trăm ms – vài giây), trang chi tiết `/product/{uuid}` cập nhật ngay.

## API mới

### 1. `GET /product/{productUuid}/reviews` (Public)
Danh sách đánh giá của sản phẩm.

| Param      | Kiểu   | Mô tả                                   |
|------------|--------|-----------------------------------------|
| `rating`   | int    | Lọc theo số sao (1–5), không bắt buộc   |
| `page`     | int    | Mặc định 0                              |
| `size`     | int    | 1–100, mặc định 50                      |
| `sortBy`   | string | `createdAt` (mặc định) \| `rating`      |
| `sortType` | string | `asc` \| `desc` (mặc định)              |

```json
{
  "message": "Get product reviews successfully",
  "result": {
    "content": [
      {
        "reviewUuid": "1b4e28ba-2fa1-11d2-883f-0016d3cca427",
        "rating": 5,
        "comment": "Hàng đẹp, giao nhanh",
        "reviewerName": "customer1",
        "createdAt": "2026-12-21T10:15:30",
        "modifiedAt": "2026-12-21T10:15:30"
      }
    ],
    "page": { "size": 50, "number": 0, "totalElements": 1, "totalPages": 1 }
  }
}
```

### 2. `GET /reviews/product/{productUuid}/me` (CUSTOMER)
Dùng để quyết định hiển thị form "Viết đánh giá" / "Sửa đánh giá".

```json
{
  "result": {
    "hasDeliveredOrder": true,
    "canReview": false,
    "review": { "reviewUuid": "...", "rating": 4, "comment": "...", "reviewerName": "customer1", "createdAt": "...", "modifiedAt": "..." }
  }
}
```
- `canReview = true` → hiển thị form tạo mới.
- `review != null` → hiển thị đánh giá của tôi + nút Sửa.
- `hasDeliveredOrder = false` → hiển thị "Chỉ khách đã nhận hàng mới được đánh giá".

### 3. `POST /reviews/product/{productUuid}` (CUSTOMER)
- **Bắt buộc header `Idempotency-Key`** (UUID v4), giống các API tạo khác.
- Body: `{ "rating": 5, "comment": "..." }`
- Thành công: `204 No Content` → gọi lại API (1) và (2) để làm mới.

### 4. `PUT /reviews/product/{productUuid}` (CUSTOMER)
- Body: `{ "rating": 4, "comment": "..." }`
- Thành công: `200` + `ProductReviewResponse`.

## Mã lỗi mới
| HTTP | code | message                                                  | Khi nào                                  |
|------|------|----------------------------------------------------------|------------------------------------------|
| 403  | 403  | You can only review products from your delivered orders  | Chưa có đơn `DELIVERED` chứa sản phẩm    |
| 409  | 409  | You have already reviewed this product                   | Gọi POST khi đã đánh giá → dùng PUT      |
| 404  | 404  | Review not found                                         | Gọi PUT khi chưa đánh giá                |
| 409  | 409  | Concurrent update error                                  | 2 lần sửa đồng thời                      |

## Field mới trong response sẵn có
- `GET /search` → mỗi item thêm `averageRating` (double, 0–5, 2 chữ số thập phân) và `reviewCount` (int).
- `GET /product/{uuid}` → thêm `averageRating`, `reviewCount`.
- Tham số `minRating` của `GET /search` **đã có hiệu lực** (trước đây bị bỏ qua): lọc `averageRating >= minRating`. `minRating = 0` hoặc bỏ trống = không lọc.
- `GET /search` hỗ trợ `sortBy=averageRating`.

## Hướng dẫn cập nhật FE
- Tab "Đánh giá (0)" → dùng `reviewCount` từ API chi tiết sản phẩm.
- Hiển thị sao trung bình bằng `averageRating` ở card sản phẩm và trang chi tiết.
