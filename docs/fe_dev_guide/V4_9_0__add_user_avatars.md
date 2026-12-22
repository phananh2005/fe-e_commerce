# Migration: V4.9.0 - Ảnh đại diện người dùng

## Thông tin
- **Version:** V4.9.0
- **Ngày tạo:** 2026-12-22
- **Loại thay đổi:** Bổ sung field response
- **Breaking Change:** Không

| API | Field mới |
|---|---|
| `GET /users/my-info`, `GET /management/users`, `GET /management/users/info/{uuid}` | `avatarUrl` |
| `GET /management/chat/conversations` | `avatarUrl` (của khách) |
| Đánh giá sản phẩm (danh sách, đánh giá của tôi, sửa đánh giá) | `reviewerAvatarUrl` |

- `null` là chưa có ảnh: FE hiện chữ cái đầu của tên.
- Chưa có API để người dùng tự đổi ảnh. Ảnh demo nằm trong `public/avatars` của FE (Notionists của Zoish, CC0).
