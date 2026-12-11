import OpenAI from "openai";
import { NextRequest, NextResponse } from "next/server";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

export const runtime = "nodejs";
const schema = {
  type: "object",
  additionalProperties: false,
  properties: {
    designs: { type: "array", minItems: 3, maxItems: 3, items: {
      type: "object", additionalProperties: false,
      properties: {
        name: { type: "string" }, rationale: { type: "string" },
        elements: { type: "array", minItems: 2, maxItems: 18, items: {
          type: "object", additionalProperties: false,
          properties: {
            id:{type:"string"}, type:{type:"string",enum:["text","path","circle","rect","line"]},
            text:{type:["string","null"]}, d:{type:["string","null"]},
            x:{type:"number"}, y:{type:"number"}, width:{type:["number","null"]}, height:{type:["number","null"]},
            radius:{type:["number","null"]}, x2:{type:["number","null"]}, y2:{type:["number","null"]},
            fontFamily:{type:["string","null"]}, fontSize:{type:["number","null"]}, fontWeight:{type:["string","null"]},
            letterSpacing:{type:["number","null"]}, anchor:{type:["string","null"],enum:["start","middle","end",null]},
            fill:{type:["string","null"]}, stroke:{type:["string","null"]}, strokeWidth:{type:["number","null"]}
          },
          required:["id","type","text","d","x","y","width","height","radius","x2","y2","fontFamily","fontSize","fontWeight","letterSpacing","anchor","fill","stroke","strokeWidth"]
        }}
      }, required:["name","rationale","elements"]
    }}
  }, required:["designs"]
};

async function checkRateLimit(ip: string) {
  const url=process.env.UPSTASH_REDIS_REST_URL, token=process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return { success: true, configured: false };
  const limiter = new Ratelimit({ redis: new Redis({ url, token }), limiter: Ratelimit.slidingWindow(Number(process.env.RATE_LIMIT_MAX || 10), "1 h"), analytics: true, prefix: "logo-designer" });
  return { ...(await limiter.limit(ip)), configured: true };
}
export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const limit = await checkRateLimit(ip);
    if (!limit.success) return NextResponse.json({ error:"Bạn đã sử dụng hết lượt tạo logo tạm thời. Vui lòng thử lại sau." }, { status:429 });
    const body = await req.json();
    const { brandName, industry, slogan, phone, address, extra, palette, style, symbol, referenceImage } = body ?? {};
    if (typeof brandName !== "string" || !brandName.trim()) return NextResponse.json({error:"Vui lòng nhập tên thương hiệu."},{status:400});
    if (JSON.stringify(body).length > 7_000_000) return NextResponse.json({error:"Dữ liệu ảnh tham khảo quá lớn (tối đa khoảng 5 MB)."}, {status:413});
    const apiKey=process.env.OPENAI_API_KEY;
    if (!apiKey) return NextResponse.json({error:"Máy chủ chưa cấu hình OPENAI_API_KEY."},{status:503});
    const client = new OpenAI({ apiKey });
    const brief = { brandName, industry, slogan, phone, address, extra, palette, style, symbol };
    const content: any[] = [{ type:"input_text", text:
`Bạn là giám đốc sáng tạo chuyên thiết kế logo vector cho quán cà phê, trà sữa và thương hiệu đồ uống tại Việt Nam.
Tạo đúng 3 phương án logo khác biệt rõ ràng: (1) hiện đại tối giản, (2) sang trọng, (3) trẻ trung sáng tạo.
Brief khách hàng: ${JSON.stringify(brief)}
YÊU CẦU BẮT BUỘC:
- Trả về đối tượng vector độc lập trong hệ tọa độ 600x600, không tạo bitmap, không nhúng ảnh, không dùng URL ngoài.
- Chỉ dùng text, path, circle, rect, line. Tối đa 18 đối tượng mỗi phương án.
- Dùng path SVG đơn giản, hợp lệ; không dùng script, foreignObject, filter, image, CSS hoặc tham chiếu ngoài.
- Chữ phải đúng chính tả tiếng Việt và giữ nguyên tên thương hiệu. Logo rõ khi in 1 màu, cân đối, có điểm nhận diện riêng.
- Nếu có slogan/số điện thoại/địa chỉ thì đưa vào vừa phải, không bắt buộc nếu gây rối.
- Mỗi phương án phải có bố cục và lựa chọn biểu tượng khác nhau. Tọa độ trong 0..600; màu dạng #RRGGBB; text x,y là baseline.
- Chỉ trả về JSON theo schema.` }];
    if (typeof referenceImage === "string" && /^data:image\/(png|jpeg|webp);base64,/.test(referenceImage)) {
      content.push({type:"input_image", image_url:referenceImage, detail:"low"});
    }
    const response = await client.responses.create({
      model: process.env.OPENAI_MODEL || "gpt-5-mini",
      input: [{ role:"user", content }],
      text: { format: { type:"json_schema", name:"logo_designs", strict:true, schema } },
      max_output_tokens: 9000
    });
    const parsed = JSON.parse(response.output_text);
    // Server-side allowlist validation before returning SVG instructions.
    for (const design of parsed.designs ?? []) {
      for (const el of design.elements ?? []) {
        if (!["text","path","circle","rect","line"].includes(el.type)) throw new Error("Invalid vector element type");
        if (el.type === "path" && (typeof el.d !== "string" || el.d.length > 5000 || !/^[MmLlHhVvCcSsQqTtAaZz0-9eE+.,\s-]+$/.test(el.d))) throw new Error("Invalid SVG path");
        for (const n of ["x","y","width","height","radius","x2","y2","fontSize","letterSpacing","strokeWidth"]) if (typeof el[n] === "number" && Math.abs(el[n]) > 2000) throw new Error("Vector coordinate out of range");
      }
    }
    return NextResponse.json({ ...parsed, rateLimitConfigured: limit.configured });
  } catch (err: any) {
    console.error("logo-design-error", err);
    return NextResponse.json({error: err?.message?.includes("API") ? "Không gọi được dịch vụ AI. Kiểm tra API key và quyền truy cập model." : "Không thể tạo logo lúc này. Vui lòng thử lại."}, {status:500});
  }
}
