---
title: "Quản lý dự án & Lịch sử"
description: "Hướng dẫn xem lại, tiếp tục chỉnh sửa, đổi tên, sao lưu dàn ý và xóa các dự án bài thuyết trình trong Banana Slides."
---

# Quản lý dự án & Lịch sử

Mỗi bài thuyết trình bạn tạo trên Banana Slides được lưu thành một dự án độc lập bao gồm: câu lệnh khởi tạo (prompt), dàn ý có cấu trúc, mô tả chi tiết từng trang, tài liệu tham khảo đã tải lên, lịch sử các phiên bản ảnh slide và danh sách tệp đã xuất bản. Nhấn **Lịch sử** trên thanh điều hướng phía trên để xem toàn bộ danh sách dự án của bạn.

## Vòng đời dự án & Tách biệt tài khoản

Khi sử dụng bản web trực tuyến ([bananaslides.app](https://bananaslides.app/)) hoặc hệ thống tự triển khai có bật đăng nhập Google SSO, toàn bộ dự án được tách biệt theo từng tài khoản người dùng. Khi đổi máy tính và đăng nhập lại cùng tài khoản Google, danh sách dự án, ảnh slide và tệp xuất bản của bạn sẽ được đồng bộ tự động.

Mỗi thẻ dự án trong mục **Lịch sử** hiển thị:

- **Tên dự án & mốc thời gian tạo** giúp phân biệt nhanh các báo cáo tuần, báo cáo quý hoặc nhiều phiên bản Pitch Deck.
- **Trạng thái công đoạn hiện tại** (Dàn ý, Mô tả trang hoặc Xem trước Slide) để quay lại đúng bước đang làm dở.
- **Số lượng trang & ảnh thu nhỏ trang bìa** ngay khi bộ slide đã được sinh đồ họa.

## Tiếp tục chỉnh sửa dự án

Nhấn vào thẻ dự án bất kỳ để mở lại không gian làm việc tại bước gần nhất:

- Dự án đang ở bước **Biên tập Dàn ý** hoặc **Viết Mô tả** sẽ mở thẳng trình soạn thảo tương ứng để bạn bổ sung số liệu và sắp xếp lại trang.
- Dự án đã sinh ảnh sẽ mở màn hình **Xem trước Slide**, nơi bạn có thể sửa riêng từng trang bằng câu lệnh tự nhiên, khoanh vùng vẽ lại (**Region Inpainting**), khôi phục phiên bản ảnh cũ hoặc xuất thêm định dạng PPTX/PDF mới.

## Đổi tên dự án

Bạn nên đặt tên dự án rõ ràng ngay từ đầu vì các tệp tải về ở chế độ **PPTX chuẩn** và **Editable PPTX (Beta)** sẽ lấy trực tiếp tên dự án làm tên tệp thân thiện khi tải xuống.

1. Di chuột lên tiêu đề dự án ở thẻ trong mục **Lịch sử** (hoặc trên thanh đầu trang làm việc).
2. Khi biểu tượng bút chỉnh sửa xuất hiện, nhấn vào đó.
3. Nhập tên mới (ví dụ: `Bao-cao-Q1-2027`) rồi nhấn **Ctrl+Enter** để lưu hoặc **Esc** để hủy.

## Sao lưu trước khi xóa dự án

Vì hành động xóa dự án không thể hoàn tác, nếu bạn muốn giữ lại khung nội dung để tái sử dụng cho phong cách khác trong tương lai, hãy sao lưu nhanh trước khi dọn dẹp:

- Xuất **Dàn ý Markdown** (xem thêm [Định dạng Nhập & Xuất Markdown](/vi/features/import-export)) để sau này nhập lại toàn bộ cấu trúc chỉ trong vài giây.
- Tải về bản **PPTX** hoặc **PDF** hoàn chỉnh từ bảng **Tác vụ Xuất bản (Export Tasks)** trên trang Xem trước Slide.

## Quản lý tệp đã xuất & Giải phóng dung lượng

Mỗi dự án có bảng **Tác vụ Xuất bản** quản lý riêng các tệp PPTX, Editable PPTX, PDF, bộ ảnh ZIP và video MP4 đã tạo trên máy chủ:

- Bạn có thể xóa riêng từng tệp xuất bản cũ không còn dùng tới để tiết kiệm dung lượng ổ đĩa hoặc R2 mà vẫn giữ nguyên dự án và các trang slide.
- Nút **Xóa sạch (Clear)** trong bảng tác vụ chỉ dọn các bản ghi xuất đã hoàn thành hoặc lỗi thuộc đúng dự án đang mở, không ảnh hưởng tới các dự án khác.

## Xóa dự án

- **Xóa một dự án:** Nhấn biểu tượng thùng rác trên thẻ dự án và xác nhận xóa.
- **Xóa hàng loạt:** Tích chọn nhiều thẻ dự án cùng lúc rồi nhấn **Xóa hàng loạt** để dọn các bản nháp cũ nhanh chóng.

::: warning Cảnh báo không thể hoàn tác
Hành động xóa dự án là vĩnh viễn và không thể khôi phục — toàn bộ dàn ý, mô tả từng trang, tài liệu đính kèm trong dự án, các phiên bản ảnh slide và tệp xuất bản thuộc dự án đó sẽ bị xóa khỏi hệ thống.
:::

## Khắc phục sự cố thường gặp

- **Không thấy dự án cũ khi mở trên trình duyệt khác:** Kiểm tra lại bạn đã đăng nhập đúng tài khoản Google trước đó chưa. Với bản tự chạy Docker/Desktop, đảm bảo backend đang gắn đúng thư mục dữ liệu (`DATA_DIR` / volume cơ sở dữ liệu).
- **Tác vụ xuất cũ báo `TASK_INTERRUPTED`:** Tác vụ chạy nền dừng lại nếu máy chủ khởi động lại giữa chừng; nhấn nút `×` để đóng bản ghi gián đoạn và bấm xuất lại (các kết quả Editable PPTX đã cache sẽ được tái sử dụng tự động).
