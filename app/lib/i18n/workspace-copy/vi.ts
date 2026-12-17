export const viAttention = {
  notStarted: "Chưa bắt đầu",
  analysesInProgress: "Đang xử lý: {tools}",
  dateReviewTitle: "Xác nhận ngày lâm sàng",
  dateReviewExplanation:
    "Polaris không thể liên kết một số kết quả xét nghiệm hoặc sự kiện với ngày được ghi nhận trong hồ sơ này.",
  dateReviewHelp:
    "Chỉ xác nhận ngày nếu ngày đó áp dụng cho các kết quả và sự kiện chưa có ngày trong hồ sơ này. Polaris sẽ xử lý lại hồ sơ và giữ các ngày có căn cứ. Nếu chưa chắc chắn, hãy lưu để xem sau.",
  dateScope:
    "Tôi xác nhận ngày này áp dụng cho tất cả kết quả và sự kiện chưa có ngày trong hồ sơ này.",
  recordReviewExplanation:
    "So sánh thông tin đã trích xuất với bản gốc và sửa hoặc bổ sung thông tin lâm sàng trước khi lưu.",
  emptyReviewExplanation:
    "Không trích xuất được thông tin lâm sàng có thể sử dụng. Xem bản gốc và nhập thông tin còn thiếu.",
  extractionReviewExplanation:
    "Không thể hoàn tất trích xuất. Xem bản gốc và bổ sung thông tin thủ công.",
  saveReview: "Lưu hồ sơ đã xem xét",

  operations:
    "Cài đặt dịch vụ cần được bộ phận kỹ thuật xử lý. Hồ sơ của bạn không cần sửa để giải quyết vấn đề này.",
  title: "Cần chú ý",
  input: "Cần thông tin của bạn",
  service: "Sự cố dịch vụ",
  resolved: "Đã giải quyết",
  condition: "Xác nhận chẩn đoán",
  document: "Xem lại hồ sơ",
  automaticGuideline:
    "Polaris tự động chọn hướng dẫn khi có sự phù hợp rõ ràng. Bạn chỉ cần chọn khi chưa chắc chắn về sự phù hợp.",
  guideline: "Chọn hướng dẫn",
  dependency: "Xem điều kiện tiên quyết",
  failure: "Phân tích thất bại",
  historical: "Báo cáo lịch sử",
  review: "Xem lại",
  retry: "Thử lại miễn phí",
  previousDraft: "Bản nháp trước",
  manualEntry: "Nhập thủ công",
  saveLater: "Lưu để làm sau",
  skip: "Bỏ qua phân tích này",
  reason: "Lý do",
  record: "Từ hồ sơ",
  knowledge: "Hiểu biết cá nhân",
  diagnoses: "Chẩn đoán",
  treatments: "Điều trị",
  medications: "Thuốc",
  source: "Nguồn",
  evidence: "Văn bản trích xuất",
  free: "Không cần tín dụng",
  changed:
    "Hồ sơ nguồn đã thay đổi. Nội dung đã nhập được giữ lại. Xem bằng chứng hiện tại trước khi lưu.",
  confirmCurrent: "Tôi đã xem bằng chứng hiện tại",
  savedOnly: "Đã lưu",
  saved: "Đã lưu—đang tiếp tục phân tích",
  pending: "Đã lưu. Đang chuẩn bị phân tích.",
  interrupted:
    "Kết nối bị gián đoạn. Nội dung bạn nhập vẫn được giữ lại. Hãy xác nhận lại để kiểm tra xem đã lưu hay chưa.",
  error: "Không thể lưu. Kiểm tra các trường hoặc tải lại bằng chứng hiện tại.",
  affected: "Phân tích bị ảnh hưởng",
  empty: "Không có mục cần chú ý.",
  help: "Giải thích",
  uncertain:
    "Gợi ý AI có thể không chắc chắn. Tự xác nhận bằng chứng trước khi lưu.",
  retain: "Chỉ giữ làm lịch sử",
  regenerate: "Tạo lại từ hồ sơ hiện tại",
  required: "Điền các trường bắt buộc.",
  confirmSkip: "Xác nhận loại trừ",
  upload: "Tải bằng chứng lên",
  viewOnly: "Bạn chỉ có quyền đọc.",
  outcome:
    "Lưu sẽ áp dụng quyết định và tiếp tục các phân tích bị ảnh hưởng đã được cho phép.",
  fill: "Giúp tôi điền",
  excluded: "Đã loại trừ",
  date: "Ngày",
  excludeDocument: "Loại trừ hồ sơ này",
  name: "Tên",
  value: "Giá trị",
  unit: "Đơn vị",
};

export const viUserNav = {
  homePage: "Trang chủ",
  accountSettings: "Cài đặt tài khoản",
  adminPanel: "Trang quản trị",
  logout: "Đăng xuất",
  avatarAlt: "Ảnh đại diện người dùng",
};

export const viAccountErrors = {
  invalidFormData: "Dữ liệu biểu mẫu không hợp lệ.",
  deletionRequiresReview:
    "Việc xóa tài khoản cần bộ phận hỗ trợ xem xét do có hồ sơ được lưu giữ hoặc bệnh nhân đang được quản lý. Tài khoản và tệp của bạn vẫn được giữ lại.",
  adminAccountCannotDelete: "Không thể xóa tài khoản quản trị viên.",
  accountDeleted: "Đã xóa tài khoản.",
  noAvatarToDelete: "Không có ảnh đại diện để xóa.",
  avatarDeleted: "Đã xóa ảnh đại diện.",
  avatarUpdated: "Đã cập nhật ảnh đại diện.",
  invalidIntent: "Yêu cầu không hợp lệ.",
  unexpectedError: "Đã xảy ra lỗi không mong muốn.",
};
