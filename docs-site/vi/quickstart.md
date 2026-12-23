---
title: "Bắt đầu nhanh"
description: "Trải nghiệm ngay bản web trực tuyến hoặc tự triển khai Banana Slides cục bộ bằng Docker Compose hay mã nguồn chỉ trong 5 phút."
---

# Bắt đầu nhanh

Bạn có thể sử dụng Banana Slides ngay trên trình duyệt mà không cần cài đặt gì thêm, hoặc tự triển khai một bản riêng tư trên máy cá nhân / máy chủ công ty bằng Docker Compose, ứng dụng Desktop hoặc Cloudflare.

## Cách 1: Dùng ngay Ứng dụng Web trực tuyến (Không cần cài đặt)

Truy cập [bananaslides.app](https://bananaslides.app/):

- **Trình Lập Dàn Ý không cần đăng nhập:** Dùng ngay công cụ lập dàn ý 6–12 slide và công thức prompt 4 yếu tố trên trang chủ để chỉnh tiêu đề và tải tệp Markdown (`.md`) miễn phí.
- **Không gian làm việc AI đầy đủ:** Đăng nhập với Google để tải lên tài liệu PDF/DOCX/PPTX, sinh bộ slide 16:9 theo 4 phong cách studio, khoanh vùng vẽ lại (Region Inpainting) và xuất PPTX chuẩn, Editable PPTX (Beta) hoặc PDF.

::: tip Triển khai Cloud riêng (~$5/tháng)
Muốn tự vận hành hệ thống công khai hoặc nội bộ trên **Cloudflare Pages + Containers + R2 + Supabase PostgreSQL**? Xem ngay [Hướng dẫn triển khai Cloud](/vi/deployment).
:::

---

## Cách 2: Tự triển khai bằng Docker Compose (Khuyên dùng)

Bản Docker Compose đã đóng gói sẵn Python, OpenCV (phục vụ chế độ Editable PPTX Beta) và FFmpeg kèm `libass` (phục vụ xuất Video thuyết minh MP4).

### Bước 1: Cài đặt Docker

<Tabs>
<Tab title="Windows / macOS">

Tải và cài đặt [Docker Desktop](https://www.docker.com/products/docker-desktop/). Sau khi cài xong, khởi động ứng dụng và kiểm tra biểu tượng Docker đang chạy ổn định trên khay hệ thống (Windows) hoặc thanh menu (macOS).

</Tab>
<Tab title="Linux">

```bash
curl -fsSL https://get.docker.com | sh
```

</Tab>
</Tabs>

### Bước 2: Tải mã nguồn, cấu hình `.env` và khởi chạy

Clone repository về máy và tạo tệp cấu hình môi trường:

```bash
git clone https://github.com/trunganhvu/banana-slides
cd banana-slides
cp .env.example .env
```

Mở tệp `.env` để điền thông tin nhà cung cấp AI (xem đầy đủ biến môi trường tại [Cấu hình](/vi/configuration)):

- **Google Gemini:** Điền `GOOGLE_API_KEY` (dùng đồng thời cho lập dàn ý, sinh ảnh slide và trích xuất văn bản Editable PPTX Beta).
- **API chuẩn OpenAI:** Cấu hình Base URL, API key và tên mô hình văn bản/hình ảnh trong `.env` hoặc trực tiếp trong mục **Cài đặt** trên giao diện web.

Dựng và khởi chạy hệ thống:

```bash
docker compose up -d --build
```

### Bước 3: Kiểm tra hoạt động & Tạo bộ slide đầu tiên

1. Mở [http://localhost:3011](http://localhost:3011) trên trình duyệt (cổng mặc định: `3011` cho Frontend và `5011` cho Backend; có thể đổi bằng `FRONTEND_PORT` và `BACKEND_PORT` trong `.env`).
2. Kiểm tra API tình trạng hệ thống trả về HTTP `200` tại `http://localhost:5011/health`.
3. Tạo dự án đầu tiên bằng công thức prompt 4 yếu tố (Chủ đề + Khán giả + Mục tiêu + Số trang), rà soát kỹ trong **Biên tập Dàn ý**, chọn 1 trong 4 phong cách studio và xuất **PPTX** hoặc **PDF**.

---

## Cập nhật phiên bản & Xem nhật ký (Logs)

Trong ứng dụng, mở **Cài đặt → Giới thiệu → Kiểm tra cập nhật** để đối chiếu Git SHA hiện tại với bản mới nhất. Để kéo mã mới và dựng lại container:

```bash
git pull && docker compose up -d --build
```

Theo dõi log backend theo thời gian thực khi kiểm tra khóa API hoặc tác vụ xuất file:

```bash
docker logs -f --tail 100 banana-slides-backend
```

## Xử lý nhanh các lỗi cài đặt phổ biến

- **Trùng cổng `3011` hoặc `5011`:** Đổi `FRONTEND_PORT` và `BACKEND_PORT` trong tệp `.env`, sau đó chạy lại `docker compose up -d`.
- **Lỗi `EXPORT_STYLE_MODEL_UNSUPPORTED` khi xuất Editable PPTX (Beta):** Vào mục **Cài đặt** và chọn mô hình hỗ trợ thị giác (vision-capable như Gemini Vision) cho phần phân tích ảnh.
- **Lỗi xuất Video thuyết minh khi chạy từ mã nguồn:** Docker đã tích hợp sẵn FFmpeg + `libass`; nếu chạy trực tiếp từ source cần cài bản FFmpeg hỗ trợ bộ lọc phụ đề `ass` theo hướng dẫn tại [Tùy chọn xuất bản](/vi/features/export).
- **Cần tạo slide tự động từ dòng lệnh?** Xem thêm hướng dẫn [npm CLI & AI Skills (`banana-slides-cli`)](/vi/npm-cli).

---

## Cách 3: Chạy trực tiếp từ mã nguồn

::: details Mở rộng để xem hướng dẫn chạy từ mã nguồn
### Yêu cầu hệ thống

- Python 3.10+
- Trình quản lý gói [uv](https://github.com/astral-sh/uv)
- Node.js 18+ và npm

### Khởi chạy Backend

```bash
git clone https://github.com/trunganhvu/banana-slides
cd banana-slides
cp .env.example .env  # Chỉnh .env và điền API Key
cd backend
uv run alembic upgrade head && uv run python app.py
```

### Khởi chạy Frontend

```bash
cd frontend
npm install
npm run dev
```
:::
