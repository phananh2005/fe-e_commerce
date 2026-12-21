# Migration: V4.3.0 - Thêm API Gợi ý sản phẩm tương tự

## Thông tin
- **Version:** V4.3.0
- **Ngày tạo:** 2026-12-21
- **Loại thay đổi:** Thêm API mới
- **Breaking Change:** Không

## API mới

### `GET /product/{productUuid}/similar` (Public)

| Param  | Kiểu | Mô tả                                   |
|--------|------|-----------------------------------------|
| `size` | int  | Số sản phẩm trả về, 1–20, mặc định 8 (giá trị ngoài khoảng bị kẹp lại) |

Response: mảng `ProductSummaryResponse` (giống item của `GET /search`, **không phân trang**).

```json
{
  "message": "Get similar products successfully",
  "result": [
    {
      "productUuid": "…",
      "productName": "…",
      "minPrice": 1990000,
      "avatarUrl": "…",
      "averageRating": 4.5,
      "reviewCount": 12
    }
  ]
}
```

## Cách gợi ý hoạt động
- Dùng truy vấn `more_like_this` của Elasticsearch trên `name` + `description` của sản phẩm gốc.
- Sản phẩm **cùng danh mục** cũng được đưa vào ứng viên (dự phòng khi mô tả quá ngắn), xếp hạng thấp hơn sản phẩm giống về nội dung.
- Sản phẩm **cùng thương hiệu** chỉ được cộng điểm ưu tiên, không tự đủ điều kiện.
- Chỉ trả sản phẩm `ACTIVE`, không bao gồm chính sản phẩm gốc.

## Mã lỗi
| HTTP | Khi nào                                                      |
|------|--------------------------------------------------------------|
| 404  | `productUuid` sai định dạng hoặc sản phẩm chưa có trên Elasticsearch |

## Hướng dẫn cập nhật FE
- Hiển thị khối "Sản phẩm tương tự" ở trang chi tiết sản phẩm; ẩn khối khi mảng rỗng.
