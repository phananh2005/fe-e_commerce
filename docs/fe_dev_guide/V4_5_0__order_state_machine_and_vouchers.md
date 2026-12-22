# Migration: V4.5.0 - State machine đơn hàng và mã giảm giá (voucher)

## Thông tin
- **Version:** V4.5.0
- **Ngày tạo:** 2026-12-22
- **Loại thay đổi:** Thêm API mới + bổ sung field + siết luồng trạng thái đơn
- **Breaking Change:** Có (chuyển trạng thái đơn sai luồng nay bị từ chối)

## 1. Trạng thái đơn hàng (BREAKING)
`PATCH /management/order/{orderUuid}` chỉ nhận các bước sau:

| Từ | Sang |
|---|---|
| `PENDING` | `CONFIRMED`, `CANCELLED` |
| `CONFIRMED` | `SHIPPING`, `CANCELLED` |
| `SHIPPING` | `DELIVERED`, `RETURNED` |
| `DELIVERED` | `RETURNED` |
| `CANCELLED`, `RETURNED` | (trạng thái cuối) |

Bước khác, kể cả gửi lại đúng trạng thái hiện tại: `409 "Order status cannot be changed this way"`.

## 2. API voucher cho khách (CUSTOMER)
### `GET /vouchers?orderAmount=200000`
Voucher còn hiệu lực và còn lượt với khách hiện tại. `orderAmount` là tiền hàng, chưa gồm phí vận chuyển.
```json
{ "result": [ { "code": "SALE10", "description": "…", "type": "PERCENT", "value": 10, "maxDiscount": 50000,
  "minOrderValue": 100000, "endAt": "2027-01-01T00:00:00", "eligible": true, "discountAmount": 20000 } ] }
```

### Dùng voucher
- `POST /orders/preview?voucherCode=SALE10`: body giữ nguyên; mã không hợp lệ thì trả lỗi.
- `POST /orders/checkout`: thêm `"voucherCode": "SALE10"` (không bắt buộc). Server tự tính số tiền giảm.

## 3. API quản trị voucher
- `GET /management/vouchers/search?code=&enabled=&page=&size=&sortBy=&sortType=`
- `POST /management/vouchers` (cần header `Idempotency-Key`)
- `PUT /management/vouchers/{uuid}` (không đổi được `code`)
- `PATCH /management/vouchers/{uuid}/{ACTIVE|INACTIVE}`

```json
{ "code": "SALE10", "description": "…", "type": "PERCENT", "value": 10, "maxDiscount": 50000,
  "minOrderValue": 100000, "usageLimit": 100, "perUserLimit": 1,
  "startAt": "2026-12-22T00:00:00", "endAt": "2027-01-01T00:00:00" }
```

## 4. Field mới trong response đơn hàng
Preview, danh sách đơn, chi tiết đơn (khách và quản trị) thêm: `discountAmount`, `voucherCode`, `payableAmount`.

`totalPrice` **không đổi nghĩa** (tiền hàng). `payableAmount = totalPrice + shippingFee - discountAmount`.

## 5. Quy tắc
- Chỉ giảm trên tiền hàng, làm tròn xuống đồng, không vượt quá tiền hàng. Mỗi đơn một mã.
- Đơn `CANCELLED` được trả lại lượt dùng; đơn `RETURNED` thì không.
- Đơn chưa thanh toán (COD) tự chuyển `isPaid = true` khi sang `DELIVERED`.
- Doanh thu và số đơn đã thanh toán trên dashboard đã trừ tiền giảm giá, không tính đơn `CANCELLED`/`RETURNED`. Đơn trả trước bị hủy vẫn giữ `isPaid = true` để biết cần hoàn tiền.
- `shippingFee` trong preview luôn là 0; FE lấy phí theo phương thức vận chuyển khách chọn.

## 6. Xác thực SMS
`POST /auth/verify-sms`: `phoneNumber` phải trùng số đã gửi ở `/auth/register` (cùng định dạng `+84...`), nếu không trả `400 "Phone number does not match Firebase token"`.

## 7. Lỗi mới
| HTTP | message |
|---|---|
| 404 | `Voucher not found` |
| 409 | `Voucher code already exists` |
| 400 | `Voucher is not active` |
| 400 | `Voucher has been used up` |
| 400 | `You have used this voucher the maximum number of times` |
| 400 | `Order does not reach the minimum value for this voucher` |
