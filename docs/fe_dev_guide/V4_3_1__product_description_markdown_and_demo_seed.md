# Migration: V4.3.1 - Mô tả sản phẩm dạng Markdown rút gọn + dữ liệu demo mới

## Thông tin
- **Version:** V4.3.1
- **Ngày tạo:** 2026-12-21
- **Loại thay đổi:** Định dạng dữ liệu (`productDescription`) + seed dữ liệu
- **Breaking Change:** Không (mô tả dạng chữ thường vẫn hiển thị như cũ)

## Định dạng `productDescription`
Trường `productDescription` (API `GET /product/{uuid}`) có thể chứa một tập con Markdown, mỗi khối nằm trên một dòng:

| Cú pháp              | Ý nghĩa                         |
|----------------------|---------------------------------|
| `## Tiêu đề`         | Tiêu đề mục                     |
| `- nội dung`         | Gạch đầu dòng (liền nhau = 1 danh sách) |
| `![mô tả](https://…)`| Ảnh minh họa (chỉ nhận `https`) |
| dòng chữ thường      | Đoạn văn; dòng trống tách đoạn  |

FE hiển thị bằng component `ProductDescription` (không dùng `dangerouslySetInnerHTML`).
Elasticsearch chỉ index phần chữ (đã bỏ ảnh và ký hiệu), nên tìm kiếm và "sản phẩm tương tự" không bị ảnh hưởng bởi URL ảnh.

## Dữ liệu demo
- 552 sản phẩm (184 sản phẩm gốc + 2 phiên bản mỗi sản phẩm) / 20 danh mục / 56 thương hiệu, mô tả dài (~1.200 ký tự, có 1–3 ảnh).
- Mặc định 300 khách hàng, 5.000 đơn hàng trong 180 ngày, ~65% lượt mua đã giao có đánh giá.
- Tài khoản: `storeadmin`, `shipper`, `customer001`…`customer300`, mật khẩu `123456`. Admin: `admin` / `admin`.
