export const ERROR_MAPPINGS: Record<string, string> = {
  "Invalid username or password": "Tên đăng nhập hoặc mật khẩu không đúng.",
  "Token has expired": "Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.",
  "Invalid token": "Phiên đăng nhập không hợp lệ.",
  "Account is disabled": "Tài khoản của bạn đã bị vô hiệu hóa.",
  "User not found": "Không tìm thấy người dùng.",
  "Product not found": "Sản phẩm không tồn tại.",
  "Product variant not found": "Phiên bản sản phẩm không tồn tại.",
  "Category not found": "Danh mục không tồn tại.",
  "Brand not found": "Thương hiệu không tồn tại.",
  "Order not found": "Đơn hàng không tồn tại.",
  "Cart item not found": "Sản phẩm trong giỏ hàng không tồn tại.",
  "User already exists": "Người dùng đã tồn tại.",
  "USERNAME_ALREADY_EXISTS": "Tên đăng nhập đã được sử dụng.",
  "Username already exists": "Tên đăng nhập đã được sử dụng.",
  "EMAIL_ALREADY_EXISTS": "Email đã được sử dụng.",
  "Email already exists": "Email đã được sử dụng.",
  "PHONE_NUMBER_ALREADY_EXISTS": "Số điện thoại này đã được đăng ký, vui lòng sử dụng số khác hoặc đăng nhập.",
  "Phone number already exists": "Số điện thoại này đã được đăng ký, vui lòng sử dụng số khác hoặc đăng nhập.",
  "Old password is incorrect": "Mật khẩu cũ không chính xác.",
  "Insufficient stock": "Sản phẩm đã hết hàng.",
  "Validation failed": "Dữ liệu không hợp lệ.",
  "Internal server error": "Đã có lỗi hệ thống xảy ra.",
  "Failed to update status": "Không thể cập nhật trạng thái.",
  "Failed to load orders": "Không thể tải danh sách đơn hàng.",
  "Failed to load order": "Không thể tải chi tiết đơn hàng.",
  "Unable to save user": "Không thể lưu thông tin người dùng.",
  "Cannot generate token": "Lỗi tạo phiên đăng nhập.",
  "Review not found": "Bạn chưa đánh giá sản phẩm này.",
  "You have already reviewed this product": "Bạn đã đánh giá sản phẩm này rồi.",
  "You can only review products from your delivered orders": "Chỉ khách đã nhận hàng mới được đánh giá sản phẩm.",
  "Order status cannot be changed this way": "Không thể chuyển đơn hàng sang trạng thái này. Vui lòng tải lại trang.",
  "Voucher not found": "Mã giảm giá không tồn tại.",
  "Voucher code already exists": "Mã giảm giá đã tồn tại.",
  "Voucher is not active": "Mã giảm giá chưa có hiệu lực hoặc đã hết hạn.",
  "Voucher has been used up": "Mã giảm giá đã hết lượt sử dụng.",
  "You have used this voucher the maximum number of times": "Bạn đã dùng hết lượt của mã giảm giá này.",
  "Order does not reach the minimum value for this voucher": "Đơn hàng chưa đạt giá trị tối thiểu của mã giảm giá.",
  "Conversation not found": "Cuộc trò chuyện không tồn tại.",
  "Banner not found": "Banner không tồn tại.",
  "Invalid request": "Dữ liệu không hợp lệ.",
  "Concurrent update error": "Dữ liệu vừa được cập nhật ở nơi khác, vui lòng tải lại trang.",
};

export const translateError = (error: unknown): string => {
  const message = error instanceof Error ? error.message : "";
  const mapped = ERROR_MAPPINGS[message];
  if (mapped) {
    return mapped;
  }
  console.warn('Unmapped error message:', message);
  return "Có lỗi xảy ra, vui lòng thử lại sau.";
};

const ORDER_STATUS_MAP: Record<string, string> = {
  PENDING: "Chờ xác nhận",
  CONFIRMED: "Đã xác nhận",
  SHIPPING: "Đang giao",
  DELIVERED: "Giao thành công",
  CANCELLED: "Đã hủy",
  RETURNED: "Trả hàng / Hoàn tiền",
};

const PRODUCT_STATUS_MAP: Record<string, string> = {
  ACTIVE: "Đang bán",
  INACTIVE: "Tạm ẩn",
  DRAFT: "Nháp",
};

export const translateOrderStatus = (status: string): string =>
  ORDER_STATUS_MAP[status] ?? status;

export const translateProductStatus = (status: string): string =>
  PRODUCT_STATUS_MAP[status] ?? status;

const ROLE_MAP: Record<string, string> = {
  ROLE_SUPER_ADMIN: "Super Admin",
  ROLE_STORE_ADMIN: "Quản lý cửa hàng",
  ROLE_DELIVERY_STAFF: "Nhân viên giao hàng",
  ROLE_CUSTOMER: "Khách hàng",
};

export const translateRole = (role: string): string =>
  ROLE_MAP[role] ?? role;
