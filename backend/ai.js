export async function aiDishes(payload) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error("Chưa cấu hình OPENAI_API_KEY");
  const baseUrl = (process.env.OPENAI_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "");
  const model = process.env.OPENAI_MODEL || "gpt-4o-mini";
  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model,
      temperature: 0,
      messages: [{ role: "user", content: [
        { type: "text", text: "Nhận diện tên các món trong ảnh thực đơn. Chỉ trả về JSON object dạng {\"dishes\":[\"Tên món\"]}, không giải thích." },
        { type: "image_url", image_url: { url: `data:${payload.mime || "image/jpeg"};base64,${payload.image}` } }
      ] }]
    })
  });
  if (!response.ok) throw new Error(`AI trả lỗi ${response.status}`);
  const data = await response.json();
  const text = data.choices?.[0]?.message?.content || "{}";
  const parsed = JSON.parse(text.replace(/```json|```/g, "").trim());
  return Array.isArray(parsed.dishes) ? parsed.dishes.map((name) => String(name).trim()).filter(Boolean) : [];
}
