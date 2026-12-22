# Migration: V4.6.0 - Chat giữa khách hàng và shop

## Thông tin
- **Version:** V4.6.0
- **Ngày tạo:** 2026-12-22
- **Loại thay đổi:** Thêm API mới
- **Breaking Change:** Không

Mỗi khách có một cuộc trò chuyện với shop. Mọi admin (`SUPER_ADMIN`, `STORE_ADMIN`) dùng chung hộp thư và trạng thái đã đọc.

## 1. API cho khách (CUSTOMER)
| API | Mô tả |
|---|---|
| `GET /chat/messages?before=&size=` | Tin mới nhất (mặc định 30, tối đa 100). `before` = uuid tin nhắn: lấy tin cũ hơn |
| `GET /chat/unread` | `{ "unreadCount": 1 }`: số tin chưa đọc |
| `POST /chat/messages` | `{ "content": "…", "productUuid": "…" }`, cần header `Idempotency-Key`, trả `204` |
| `POST /chat/read` | `{ "messageUuid": "…" }`: đã đọc đến hết tin này |

```json
{ "result": {
  "messages": [ { "uuid": "…", "sender": "CUSTOMER", "senderName": "customer001", "content": "Còn hàng không?",
    "product": { "productUuid": "…", "productName": "…", "avatarUrl": "…" }, "createdAt": "2026-12-22T13:21:00" } ],
  "hasMore": false, "unreadCount": 0, "currentProductUuid": "…" } }
```
`messages` xếp từ cũ đến mới. `content` tối đa 2000 ký tự. `senderName` là `null` với tin của shop.

### Tư vấn sản phẩm
- Khách đang ở trang chi tiết sản phẩm: gửi kèm `productUuid`. `product` khác `null` thì hiện thẻ sản phẩm **ngay trước** tin nhắn đó.
- Gửi lại đúng sản phẩm đang tư vấn (`currentProductUuid`) thì server không gắn thẻ lần nữa. Đổi sang sản phẩm khác thì có thẻ mới.

## 2. API quản trị
| API | Mô tả |
|---|---|
| `GET /management/chat/conversations?keyword=&unreadOnly=&page=&size=` | Tìm theo username/họ tên, tin mới nhất lên đầu |
| `GET /management/chat/unread` | Số **cuộc trò chuyện** có tin chưa đọc |
| `GET /management/chat/conversations/{uuid}/messages` | Như phía khách |
| `POST /management/chat/conversations/{uuid}/messages` | `{ "content": "…" }`, cần `Idempotency-Key` |
| `POST /management/chat/conversations/{uuid}/read` | `{ "messageUuid": "…" }` |

## 3. Realtime: `ws://<host>/e-commerce/ws/chat`
```js
new WebSocket(url, ["bearer", accessToken]);
// server gửi: { "side": "CUSTOMER" | "STAFF", "conversationUuid": "…" }
```
- Server chỉ báo có thay đổi (tin mới hoặc đã đọc), không gửi nội dung. FE nhận được thì gọi lại REST.
- Token sai hoặc hết hạn thì không kết nối được. Khi mất kết nối: refresh token, nối lại, rồi tải lại tin nhắn.
- Danh sách kết nối nằm trong bộ nhớ của backend: chạy nhiều instance cần thêm kênh chung (ví dụ Redis pub/sub).

## 4. Lỗi mới
| HTTP | message |
|---|---|
| 404 | `Conversation not found` |
| 404 | `Chat message not found` |
