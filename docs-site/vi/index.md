---
title: "Tài liệu Banana Slides"
description: "Tài liệu kỹ thuật chính thức của Banana Slides — Nền tảng tạo bài thuyết trình 16:9 bằng AI mã nguồn mở với kiểm soát dàn ý 2 bước, khoanh vùng vẽ lại, PPTX chuẩn, Editable PPTX (Beta) và tự triển khai."
---

# Banana Slides

**Banana Slides** là nền tảng tạo bài thuyết trình 16:9 bằng AI mã nguồn mở, được thiết kế cho cá nhân, giảng viên, chuyên viên tư vấn và đội ngũ kỹ thuật cần kiểm soát chặt chẽ cấu trúc nội dung trước khi sinh đồ họa. Bạn chỉ cần nhập một ý tưởng ngắn, dán dàn ý Markdown hoặc tải lên tài liệu PDF, Word (`.docx`) hay PowerPoint (`.pptx`) cũ — hệ thống sẽ dẫn dắt qua từng bước biên tập minh bạch để xuất bản tệp trình chiếu chuyên nghiệp.

![Mẫu slide 16:9 Apple Liquid Glass trên Banana Slides](/templates/template_liquid_glass-preview.webp)

## Quy trình 5 bước minh bạch

Khác với các công cụ sinh slide một lần buộc bạn phải chạy lại toàn bộ bộ deck khi một trang bị lệch số liệu, Banana Slides tách rõ nội dung và hình ảnh thành 5 công đoạn có thể kiểm duyệt độc lập:

```text
Tạo dự án → Biên tập Dàn ý → Viết Mô tả từng trang → Sinh & Tinh chỉnh Slide → Xuất bản
```

1. **Tạo dự án:** Chọn 1 trong 4 luồng khởi tạo — từ ý tưởng ngắn, từ dàn ý sẵn có, từ mô tả chi tiết hoặc làm mới tệp PDF/PPTX/HTML cũ.
2. **Biên tập Dàn ý (Outline Editor):** Kéo thả đổi thứ tự, thêm bớt chương mục và cân đối số trang trước khi tiêu tốn hạn mức sinh ảnh AI.
3. **Viết Mô tả từng trang (Description Editor):** Kiểm tra chính xác câu chữ, số liệu KPI và chỉ dẫn bố cục cho từng slide, chọn 1 trong 4 phong cách studio hoặc áp dụng mẫu riêng cho từng trang.
4. **Sinh & Tinh chỉnh Ảnh Slide:** Tạo ảnh 16:9 song song, chỉnh riêng từng trang bằng câu lệnh tiếng Việt/tiếng Anh tự nhiên hoặc dùng cọ **Khoanh vùng vẽ lại (Region Inpainting)** để thay đổi đúng một vùng biểu đồ hay minh họa.
5. **Xuất bản đa định dạng:** Tải về **PPTX chuẩn** (kèm hiệu ứng chuyển trang), **Editable PPTX (Beta)** (dùng Google Gemini Vision + OpenCV inpainting cục bộ + tách nền icon RMBG-2.0 để tái tạo hộp chữ thật), **PDF**, bộ ảnh PNG hoặc **Video thuyết minh MP4** có phụ đề và giọng đọc AI.

## Chọn mô hình vận hành phù hợp

| Phương án | Phù hợp khi | Hạ tầng & Yêu cầu |
| :--- | :--- | :--- |
| **Ứng dụng Web trực tuyến** ([bananaslides.app](https://bananaslides.app/)) | Dùng ngay không cần cài đặt kèm Trình Lập Dàn Ý miễn phí không cần đăng nhập | Chỉ cần trình duyệt (đăng nhập Google để lưu dự án cloud) |
| **Docker Compose (Self-Host)** | Tự chạy cục bộ hoặc trên VPS riêng, tích hợp sẵn FFmpeg và OpenCV | Docker Desktop / Linux + khóa API Gemini hoặc chuẩn OpenAI |
| **Cloudflare + Supabase** | Triển khai web công khai/nội bộ chi phí thấp (~$5/tháng) | Cloudflare Pages, Containers, R2 + Supabase PostgreSQL |
| **Ứng dụng Desktop** | Làm việc cá nhân, lưu trữ dữ liệu trực tiếp trên máy | Bộ cài Windows / macOS |
| **`banana-slides-cli`** | Tự động hóa tạo slide bằng dòng lệnh hoặc AI coding agent | Node.js / npm CLI |

## Bắt đầu nhanh

<CardGroup :cols="2">
  <Card title="Cài đặt & Chạy thử (5 phút)" icon="rocket" href="/vi/quickstart">
    Trải nghiệm trực tuyến hoặc tự triển khai bằng Docker trong 5 phút
  </Card>
  <Card title="Triển khai Cloud (~$5/tháng)" icon="cloud" href="/vi/deployment">
    Đưa lên Cloudflare Pages, Containers, R2 và Supabase PostgreSQL
  </Card>
  <Card title="Cấu hình API & Bảo mật" icon="key" href="/vi/configuration">
    Thiết lập nhà cung cấp AI (Gemini / OpenAI), API Key và biến môi trường
  </Card>
  <Card title="So sánh với Gamma AI, Canva & Tome" icon="scale-balanced" href="/vi/comparison">
    Đánh giá kỹ thuật về khung hình 16:9, xuất PPTX và quyền tự triển khai
  </Card>
</CardGroup>

## Tính năng cốt lõi

<CardGroup :cols="2">
  <Card title="Tạo bài thuyết trình" icon="plus" href="/vi/features/creation">
    4 cách khởi tạo: từ ý tưởng, dàn ý, mô tả chi tiết hoặc làm mới PPT/PDF cũ
  </Card>
  <Card title="Biên tập Dàn ý" icon="list" href="/vi/features/outline">
    Tinh chỉnh cấu trúc bằng câu lệnh tự nhiên hoặc kéo thả sắp xếp trang
  </Card>
  <Card title="Viết Mô tả từng trang" icon="pencil" href="/vi/features/descriptions">
    Tạo hàng loạt, chỉnh sửa bằng AI hoặc sửa trực tiếp từng thẻ trang
  </Card>
  <Card title="Sinh & Tinh chỉnh Ảnh Slide" icon="image" href="/vi/features/images">
    Sinh ảnh song song, sửa một trang, chọn vùng khoanh và xem lịch sử phiên bản
  </Card>
  <Card title="Tư liệu & Tài liệu tham khảo" icon="paperclip" href="/vi/features/materials">
    Tải lên PDF/DOCX/PPTX, dán ảnh (Ctrl+V) hoặc tạo tư liệu bằng AI
  </Card>
  <Card title="Xuất bản đa định dạng" icon="download" href="/vi/features/export">
    Xuất PPTX chuẩn, Editable PPTX (Beta), PDF, bộ ảnh hoặc Video thuyết minh MP4
  </Card>
</CardGroup>
