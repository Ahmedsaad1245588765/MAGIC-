// دالة لوحدها: بتبعت ردك من صفحة inbox.html للزبون. لازم تبقى Public
const FIREBASE_KEY = "AIzaSyA-URIOTwy3G72jzonCTAwPEkC568Kom2k";
const OWNER_UID = "8hMlJZ02nxd6wmqibNiwgJhlEdy2";

async function handler(request, env) {
  const cors = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type"
  };
  const reply = (status, data) => new Response(JSON.stringify(data),
    { status, headers: { ...cors, "Content-Type": "application/json" } });
  if (request.method === "OPTIONS") return new Response(null, { headers: cors });

  try {
    const { idToken, to, text, phoneId } = await request.json();

    // لازم اللي بيبعت يكون إنت (بحسابك في Firebase)
    const check = await fetch("https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=" + FIREBASE_KEY, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken: String(idToken || "") })
    });
    const user = (await check.json()).users?.[0];
    if (!check.ok || user?.localId !== OWNER_UID) return reply(403, { error: "غير مسموح" });
    if (!to || !String(text || "").trim() || !/^\d+$/.test(String(phoneId))) return reply(400, { error: "بيانات ناقصة" });

    const target = /^\d+$/.test(to) ? { to } : { recipient: to };
    const res = await fetch(`https://api.kapso.ai/meta/whatsapp/v24.0/${phoneId}/messages`, {
      method: "POST",
      headers: { "X-API-Key": env.KAPSO_API_KEY.trim(), "Content-Type": "application/json" },
      body: JSON.stringify({ messaging_product: "whatsapp", ...target, type: "text", text: { body: String(text).trim() } })
    });
    if (!res.ok) return reply(502, { error: "الإرسال فشل: " + (await res.text()).slice(0, 200) });
    return reply(200, { ok: true });
  } catch (e) {
    console.log("INBOX_ERROR: " + e.message);
    return reply(500, { error: e.message });
  }
}
