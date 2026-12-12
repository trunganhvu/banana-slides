---
title: "Cấu hình"
description: "Biến môi trường, Google Gemini, LLM tự host chuẩn OpenAI và cấu hình Production"
---

# Cấu hình

## Nhà cung cấp AI (AI Provider)

Giao diện **Cài đặt** của Banana Slides tập trung vào 2 luồng cấu hình chính, đồng thời vẫn hỗ trợ các định dạng nâng cao khác qua tệp `.env`:

| Định dạng | Mô tả |
|-----------|-------|
| `gemini` | Google Gemini API (mặc định — `gemini-3.5-flash-lite` cho văn bản/nhận diện ảnh và `gemini-3.1-flash-lite-image` cho sinh ảnh slide) |
| `openai` | Self-Hosted LLM hoặc API tương thích chuẩn OpenAI (Ollama, LM Studio, vLLM, llama.cpp, LocalAI, OpenAI) |
| `vertex` | Google Cloud Vertex AI (qua `.env` backend) |
| `anthropic` | Anthropic Claude API cho văn bản/nhận diện ảnh (qua `.env` backend) |
| `volcengine` / `lazyllm` | Tùy chọn điều tuyến đa nhà cung cấp cũ (qua `.env` backend) |

::: info Lưu trữ API Key phía trình duyệt (BYOK)
Ở chế độ Web, khóa API và cấu hình endpoint mặc định được lưu ngay trong trình duyệt của người dùng và gửi kèm theo từng yêu cầu, đảm bảo an toàn và tách biệt hoàn toàn giữa các người dùng.
:::

## Google Gemini (Mặc định)

```env
AI_PROVIDER_FORMAT=gemini
GOOGLE_API_KEY=your-api-key
GOOGLE_API_BASE=https://generativelanguage.googleapis.com
TEXT_MODEL=gemini-3.5-flash-lite
IMAGE_MODEL=gemini-3.1-flash-lite-image
IMAGE_CAPTION_MODEL=gemini-3.5-flash-lite
```

- **Độ phân giải ảnh mặc định**: `2K` (giao diện hỗ trợ chọn `1K` và `2K`).
- **Xuất Editable PPTX không cần dịch vụ ngoài**: Hệ thống dùng trực tiếp Google Gemini Vision kết hợp xóa chữ nền bằng OpenCV cục bộ, không bắt buộc cài thêm MinerU hay Baidu OCR.

::: warning Cảnh báo
Gói miễn phí của Gemini API hỗ trợ sinh văn bản (`gemini-3.5-flash-lite`), nhưng mô hình sinh hình ảnh (`gemini-3.1-flash-lite-image`) thường yêu cầu bật thanh toán (Billing) trên Google AI Studio.
:::

## Self-Hosted & Chuẩn OpenAI (OpenAI-Compatible)

Chuyển nhà cung cấp trong **Cài đặt** sang **Self-Hosted / Chuẩn OpenAI** (`AI_PROVIDER_FORMAT=openai`) để kết nối các máy chủ AI cục bộ hoặc từ xa:

```env
AI_PROVIDER_FORMAT=openai
OPENAI_API_KEY=your-api-key
OPENAI_API_BASE=http://localhost:11434/v1
```

Giao diện **Cài đặt** tích hợp sẵn nút chọn nhanh 1 chạm và tự động dò danh sách mô hình (`/models`) cho:

| Preset | Địa chỉ mặc định |
|--------|------------------|
| **Ollama** | `http://localhost:11434/v1` |
| **LM Studio** | `http://localhost:1234/v1` |
| **vLLM** | `http://localhost:8000/v1` |
| **llama.cpp** | `http://localhost:8080/v1` |
| **LocalAI** | `http://localhost:8080/v1` |

Bạn cũng có thể phối hợp riêng từng tác vụ (`TEXT_MODEL_SOURCE`, `IMAGE_MODEL_SOURCE`, `IMAGE_CAPTION_MODEL_SOURCE`), ví dụ dùng LLM tự host để viết dàn ý/mô tả và dùng Google Gemini để vẽ ảnh slide.

## Ngôn ngữ đầu ra & Giới hạn token văn bản

- **Ngôn ngữ đầu ra**: Đặt `OUTPUT_LANGUAGE=vi` (mặc định), `en` hoặc `auto` trong `.env` hoặc trong **Cài đặt**.
- **Số token đầu ra tối đa**: Tại **Cài đặt → Cài đặt nâng cao → Cấu hình hiệu năng**, thiết lập **Số token đầu ra tối đa** (mặc định **32768**), hoặc đặt `TEXT_MAX_OUTPUT_TOKENS=32768` trong `.env` (`ANTHROPIC_MAX_TOKENS` vẫn được giữ làm dự phòng khi `TEXT_MAX_OUTPUT_TOKENS` chưa đặt).

Các lời gọi chuẩn OpenAI dùng `max_tokens` (riêng GPT-5 và `o1`/`o3`/`o4` dùng `max_completion_tokens`), Anthropic dùng `max_tokens`, còn Gemini/Vertex dùng `max_output_tokens`. Nếu mô tả dài bị cắt ngang, hãy tăng giá trị này.

## Biến môi trường Bảo mật, Cơ sở dữ liệu & Lưu trữ Production

Khi triển khai công khai (ví dụ theo [hướng dẫn Cloudflare + Supabase](/vi/deployment)), cần cấu hình thêm nhóm biến dưới đây:

| Biến | Bắt buộc | Mô tả |
|------|----------|-------|
| `DATABASE_URL` | Tùy chọn (mặc định SQLite) | Chuỗi kết nối PostgreSQL (`postgresql://...`). Dùng **Session pooler** (cổng `5432`) trên Supabase cho môi trường container IPv4. |
| `SECRET_KEY` | Có (production) | Khóa bí mật ký phiên JWT người dùng (chuỗi ngẫu nhiên >= 32 ký tự). |
| `GOOGLE_CLIENT_ID` | Có (production) | OAuth 2.0 Client ID phục vụ đăng nhập Google SSO. |
| `ADMIN_EMAILS` | Khuyến nghị | Danh sách email quản trị viên cách nhau bằng dấu phẩy. Nếu để trống, chỉ tài khoản đầu tiên đăng ký được cấp quyền admin. |
| `ENABLE_DEV_LOGIN` | Tắt ở production | Giữ trống hoặc `false` để `/api/auth/dev-login` trả `403 DEV_LOGIN_DISABLED`. |
| `CORS_ORIGINS` | Có (production) | Danh sách origin Frontend được phép gọi API (VD: `https://bananaslides.app`). |
| `R2_ACCOUNT_ID` / `R2_BUCKET_NAME` | Khi dùng R2 | Account ID và tên bucket Cloudflare R2 mount vào `/app/uploads`. |
| `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY` | Khi dùng R2 | Thông tin R2 Account API Token quyền **Object Read & Write**. |

## ElevenLabs (Giọng đọc Video thuyết minh)

Mặc định tính năng xuất Video thuyết minh dùng [edge-tts](https://github.com/rany2/edge-tts) (giọng Microsoft Edge miễn phí, không cần API key — hỗ trợ Tiếng Việt `vi-VN-HoaiMyNeural`, `vi-VN-NamMinhNeural` và Tiếng Anh `en-US-JennyNeural`). Bạn có thể chuyển sang [ElevenLabs](https://elevenlabs.io) nếu muốn giọng đọc tự nhiên hơn.

**Cách lấy API key:**

1. Đăng ký tài khoản tại [elevenlabs.io](https://elevenlabs.io) (có gói miễn phí 10.000 ký tự/tháng).
2. Vào **Profile → API Keys** ([elevenlabs.io/app/settings/api-keys](https://elevenlabs.io/app/settings/api-keys)).
3. Nhấn **Create API Key** và sao chép khóa.

**Cấu hình qua giao diện Cài đặt (khuyên dùng):**

Mở **Cài đặt → ElevenLabs Text-to-Speech**, bật công tắc và dán API key (không cần khởi động lại).

**Hoặc cấu hình qua `.env`:**

```env
ELEVENLABS_API_KEY=your-elevenlabs-api-key
```

::: info Ghi chú
Gói miễn phí cấp 10.000 ký tự/tháng. Mỗi trang thuyết minh trung bình khoảng 200–500 ký tự (bộ 10 trang tốn ~2.000–5.000 ký tự/lần xuất).
:::

## Nhà cung cấp & Tùy chọn Backend nâng cao

### Vertex AI

```env
AI_PROVIDER_FORMAT=vertex
VERTEX_PROJECT_ID=your-gcp-project-id
VERTEX_LOCATION=global
GOOGLE_APPLICATION_CREDENTIALS=./gcp-service-account.json
```

::: tip Mẹo
Dòng mô hình `gemini-3-*` yêu cầu đặt `VERTEX_LOCATION=global`.
:::

### Anthropic (Claude)

```env
AI_PROVIDER_FORMAT=anthropic
ANTHROPIC_API_KEY=your-anthropic-api-key
ANTHROPIC_API_BASE=https://api.anthropic.com
```

### MinerU (Phân tích PDF)

Mặc định Banana Slides trích xuất PDF trực tiếp bằng `PyMuPDF` / `MarkItDown`. Với các tài liệu PDF học thuật phức tạp hoặc file scan, bạn có thể tùy chọn cấu hình thêm [MinerU](https://mineru.net) (đăng ký token tại [mineru.net/apiManage/token](https://mineru.net/apiManage/token)):

```env
MINERU_API_BASE=https://mineru.net
MINERU_TOKEN=your-mineru-token
```

### Baidu API Key

Xuất Editable PPTX mặc định sử dụng **Google Gemini Vision + OpenCV inpainting cục bộ** và hoạt động ngay không cần khóa ngoài. Nếu muốn dùng Baidu OCR làm tùy chọn dự phòng, tạo [IAM API Key](https://console.bce.baidu.com/iam/#/iam/apikey/list) tại Baidu Cloud và cấu hình:

```env
BAIDU_API_KEY=your-baidu-api-key
```

### Điều tuyến đa nhà cung cấp cũ (`volcengine` / `lazyllm`)

Nếu triển khai nâng cao qua `.env` với các nhà cung cấp khu vực (Volcengine Ark, DeepSeek, Qwen, GLM, SiliconFlow, MiniMax, Kimi, SenseNova), tham khảo các biến `VOLCENGINE_*` và `LAZYLLM` trong tệp `.env.example` ở thư mục gốc mã nguồn.

## Ghi đè cấu hình khi chạy (Runtime Settings Override)

Toàn bộ cấu hình AI chính ở trên đều có thể chỉnh ngay trong trang **Cài đặt** trên giao diện web. Cấu hình lưu trong cơ sở dữ liệu (hoặc bộ nhớ trình duyệt) sẽ ghi đè giá trị `.env`; nhấn **Đặt lại mặc định** để khôi phục theo `.env`.
