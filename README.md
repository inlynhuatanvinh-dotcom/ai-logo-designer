# AI Logo Designer Online — Vercel

Website Next.js cho thiết kế logo vector với OpenAI Responses API. Frontend biên tập các đối tượng SVG độc lập; API key chỉ nằm ở server.

## Chạy local
1. Cài Node.js 20.9+.
2. Sao chép `.env.example` thành `.env.local`.
3. Điền `OPENAI_API_KEY` (và model được cấp quyền).
4. Cài dependencies: `npm install`
5. Chạy: `npm run dev`
6. Mở `http://localhost:3000`

## Deploy Vercel
1. Tạo repository GitHub mới và upload toàn bộ thư mục này.
2. Đăng nhập https://vercel.com bằng GitHub.
3. Chọn Add New → Project → Import repository.
4. Framework tự nhận Next.js; nhấn Deploy.
5. Trong Project → Settings → Environment Variables, thêm:
   - `OPENAI_API_KEY` = API key của OpenAI Platform
   - `OPENAI_MODEL` = model text hỗ trợ Structured Outputs và vision, mặc định `gpt-5-mini`
   - `UPSTASH_REDIS_REST_URL` và `UPSTASH_REDIS_REST_TOKEN` (khuyến nghị bắt buộc khi public)
   - `RATE_LIMIT_MAX` = `10`
6. Redeploy sau khi thêm biến môi trường.
7. Vercel cấp URL `https://<project>.vercel.app` miễn phí theo điều kiện gói Vercel hiện hành. Có thể mua domain sau và gắn trong Settings → Domains.

## OpenAI API
- Tạo key tại https://platform.openai.com/api-keys.
- Nạp phương thức thanh toán / hạn mức API nếu tài khoản yêu cầu.
- API route dùng Responses API với Structured Outputs JSON Schema, và có thể nhận ảnh tham khảo.
- API key tuyệt đối không đặt trong biến `NEXT_PUBLIC_*`, không commit `.env.local`.
- Nếu model mặc định không có quyền trong project, đổi `OPENAI_MODEL` sang model tương thích được cấp quyền.

## Chống lạm dụng (rất quan trọng vì website công khai)
- Tạo database Redis tại https://upstash.com, chọn Redis REST.
- Sao chép REST URL và REST token vào Vercel Environment Variables.
- Nếu bỏ qua Upstash, API route sẽ không giới hạn lượt gọi; không nên public production khi chưa cấu hình.
- Cân nhắc thêm CAPTCHA, giới hạn chi phí/budget ở OpenAI Platform, logging và cảnh báo sử dụng.

## Lưu trữ
- Bản hiện tại tự lưu thiết kế trong localStorage của trình duyệt: người dùng mở lại cùng trình duyệt sẽ thấy dự án trên thiết bị đó.
- Chưa có tài khoản người dùng, đồng bộ cloud hay thư viện dự án dùng chung. Để mở rộng thành dịch vụ công khai có tài khoản, cần thêm Supabase Auth + Postgres + Storage và chính sách quyền truy cập.

## Vector và CorelDRAW
- SVG xuất ra dùng các đối tượng vector `text`, `path`, `circle`, `rect`, `line`; không nhúng ảnh AI bitmap.
- PDF được tạo từ SVG bằng svg2pdf.js nên giữ các hình học vector; font có thể phụ thuộc font hệ thống và hỗ trợ của renderer.
- Chữ SVG hiện là text element, chưa tự động outline thành path. Mở SVG trong CorelDRAW, kiểm tra font rồi Convert to Curves trước khi in. Không tuyên bố file đã được kiểm thử CorelDRAW: cần mở thử trên bản CorelDRAW thực tế.
- Người dùng nên kiểm tra chính tả, tính độc đáo thương hiệu và quyền sử dụng trước khi in hoặc đăng ký nhãn hiệu.

## An toàn
- Server validate loại đối tượng SVG và ký tự path; không chấp nhận script, image, foreignObject hoặc external URL.
- Không đưa ảnh khách hàng nhạy cảm lên website công khai nếu chưa có quyền.
