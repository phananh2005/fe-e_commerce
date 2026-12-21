# Migration: V4.3.2 - Xếp hạng tìm kiếm theo độ liên quan

## Thông tin
- **Version:** V4.3.2
- **Ngày tạo:** 2026-12-21
- **Loại thay đổi:** Thay đổi hành vi `GET /search`
- **Breaking Change:** Không (tham số giữ nguyên)

## Thay đổi
1. **Sắp xếp mặc định**
   - Có `keyword` và **không** truyền `sortBy` → xếp theo độ liên quan (`_score`); điểm bằng nhau thì sản phẩm mới hơn đứng trước.
   - Không có `keyword` và không truyền `sortBy` → giữ như cũ: `createdAt desc`.
   - Có truyền `sortBy` (`createdAt`, `minPrice`, `averageRating`) → sắp xếp theo lựa chọn đó.
2. **Phạm vi khớp từ khóa**
   - Tên sản phẩm: cho phép gõ sai chính tả và gõ dở tiền tố (như trước).
   - Mô tả: khớp chính xác, **không** cho gõ sai (trước đây cho gõ sai khiến gần như mọi sản phẩm đều khớp).
   - Từ khóa 1–2 từ phải khớp đủ; từ 3 từ trở lên phải khớp ít nhất 75%. Ví dụ `tai nghe` không còn khớp `Bông tai`.

## Hướng dẫn cập nhật FE
- Thêm lựa chọn **"Phù hợp nhất"** (không gửi `sortBy`), làm mặc định khi có từ khóa.
- Lựa chọn **"Mới nhất"** phải gửi rõ `sortBy=createdAt&sortType=desc`, nếu không kết quả có từ khóa sẽ xếp theo độ liên quan.
