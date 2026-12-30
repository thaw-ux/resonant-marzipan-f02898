import type { Context } from '@netlify/functions';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

export default async function handler(req: Request, _context: Context): Promise<Response> {
  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method Not Allowed' }, 405);
  }

  try {
    const body: any = await req.json();
    const apiKey = (body?.userApiKey || process.env.GEMINI_API_KEY || '').trim();

    if (!apiKey) {
      return jsonResponse(
        { error: 'NO_API_KEY', message: 'ยังไม่ได้ตั้งค่า Gemini API Key' },
        400
      );
    }

    const stock = body?.stock;
    const valuation = body?.valuation;
    if (!stock?.meta?.symbol) {
      return jsonResponse({ error: 'ข้อมูลหุ้นไม่ครบถ้วน' }, 400);
    }

    const prompt = `คุณคือนักวิเคราะห์หุ้นแนวเน้นคุณค่า (Value Investing สไตล์วอร์เรน บัฟเฟตต์) ที่เขียนภาษาไทยกระชับ อ่านง่าย เหมือนคลิปสรุปหุ้น 8 สไลด์
จงวิเคราะห์หุ้นต่อไปนี้จากข้อมูลจริงที่ให้ไว้ (ห้ามแต่งตัวเลขใหม่ ใช้เฉพาะตัวเลขจริงที่ให้):

บริษัท: ${stock.meta.companyName} (${stock.meta.symbol})
กลุ่มธุรกิจ: ${stock.meta.sector} / ${stock.meta.industry}
คำอธิบายธุรกิจ (EN): ${(stock.meta.businessSummary || '').slice(0, 1000)}
ราคาปัจจุบัน: $${stock.price.current} | 52W High: $${stock.price.fiftyTwoWeekHigh} (${stock.price.dropFromHighPct}%)
Gross Margin: ${stock.financials.grossMarginPct}% | Net Margin: ${stock.financials.netMarginPct}% | ROE: ${stock.financials.roePct}%
Revenue CAGR: ${stock.financials.revenueCagrPct}% | Free Cash Flow: ${stock.financials.freeCashFlow} USD
Cash: ${stock.financials.totalCash} USD | Debt: ${stock.financials.totalDebt} USD | Debt/Asset: ${stock.financials.debtToAssetPct}%
DCF Intrinsic Value: $${valuation?.intrinsicValuePerShare?.toFixed?.(2) ?? 'N/A'} | Current MoS: ${valuation?.currentMarginOfSafetyPct?.toFixed?.(1) ?? 'N/A'}%
ข่าวล่าสุด: ${(stock.news || []).slice(0, 4).map((n: any) => `- ${n.title}`).join('\n')}

ตอบกลับเป็น JSON ล้วนตามโครงสร้างนี้เท่านั้น (ภาษาไทยธรรมชาติ กระชับ อ่านเข้าใจง่ายเหมือนพูดให้มือใหม่ฟัง):
{
  "headlineHook": "พาดหัวสั้นดึงดูดใจสไตล์บัฟเฟตต์ ไม่เกิน 55 ตัวอักษร เช่น ร่วงแรงสวนกำไร... ถูกจริงหรือกับดัก?",
  "sentimentVsFundamentals": {
    "marketSentimentTitle": "อารมณ์ตลาดชั่วคราว",
    "marketSentimentPoints": ["ประเด็นข่าว/อารมณ์ตลาดระยะสั้นข้อ 1", "พาดหัวข่าวหรือความกังวลระยะสั้นข้อ 2"],
    "marketSentimentFooter": "เขย่าราคาระยะสั้น ไม่เปลี่ยนมูลค่าระยะยาว",
    "fundamentalsTitle": "พื้นฐานธุรกิจจริง",
    "fundamentalsPoints": ["ฐานลูกค้าและพลังสร้างเงินสดข้อ 1", "ปัจจัยพื้นฐานธุรกิจระยะยาวข้อ 2"],
    "fundamentalsFooter": "สร้างกระแสเงินสดให้ผู้ถือหุ้น 5-10 ปี"
  },
  "businessModel": {
    "subtitle": "ชื่อบริษัทไทย ทำธุรกิจอะไร & หาเงินยังไง?",
    "steps": [
      {
        "title": "หัวข้อขั้นที่ 1 สินค้า/บริการหลัก",
        "description": "อธิบายสั้นๆ ว่าขายอะไร ใครเป็นลูกค้า",
        "highlight": "จุดเด่น: ..."
      },
      {
        "title": "หัวข้อขั้นที่ 2 จุดแข็งต้นทุน/สเกล/ระบบนิเวศ",
        "badge": "คำสั้นๆ ในวงกลม เช่น โรงงาน & สเกล หรือ แพลตฟอร์ม",
        "description": "อธิบายทำไมคู่แข่งเลียนแบบยาก",
        "highlight": "ผลลัพธ์: ..."
      },
      {
        "title": "หัวข้อขั้นที่ 3 ความเสี่ยงและราคาหุ้น",
        "description": "อธิบายความท้าทาย/คู่แข่งหลัก",
        "highlight": "สรุปสิ่งที่ต้องจับตาเรื่องราคาและคู่แข่ง"
      }
    ],
    "fcfNote": "ข้อความสั้นๆ อธิบายกระแสเงินสดอิสระ",
    "bottomSummary": "ผลิตภัณฑ์หลัก: ... • คูเมือง: ..."
  },
  "moat": {
    "strengths": ["จุดแข็งปราสาทข้อ 1 (ระบุจุดเด่นเฉพาะตัวของบริษัทนี้)", "จุดแข็งปราสาทข้อ 2 (เชื่อมกับ Gross Margin และ ROE)"],
    "watchpoints": ["จุดที่ต้องระวังข้อ 1 (ระบุคู่แข่งหรือความเสี่ยงจริง)", "ห้ามจ่ายซื้อแพงเกินมูลค่าแม้ธุรกิจจะดีมาก"],
    "verdictText": "สรุปสั้น 1 ประโยคว่าผ่านเกณฑ์คูเมืองบัฟเฟตต์หรือไม่"
  },
  "riskTagline": "ข้อความสั้นไม่เกิน 65 ตัวอักษรสรุปความเสี่ยงหลัก เช่น แข่งเดือด + กดดันราคา + MoS ..."
}`;

    const models = ['gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-2.0-flash', 'gemini-2.0-flash-lite'];
    let lastError = '';
    let lastStatus = 502;

    for (const model of models) {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.4,
            responseMimeType: 'application/json',
          },
        }),
      });

      if (!res.ok) {
        const errText = await res.text();
        lastStatus = res.status;
        lastError = `${model}: HTTP ${res.status} ${errText.slice(0, 220)}`;
        // Stop early on invalid API key (400/401/403)
        if (res.status === 400 || res.status === 401 || res.status === 403) {
          break;
        }
        continue;
      }

      const data: any = await res.json();
      const rawText: string =
        data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      if (!rawText) {
        lastError = `${model}: empty response`;
        continue;
      }

      const cleaned = rawText
        .replace(/^```json\s*/i, '')
        .replace(/^```\s*/i, '')
        .replace(/\s*```$/, '')
        .trim();
      const parsed = JSON.parse(cleaned);
      return jsonResponse({
        ...parsed,
        source: 'gemini',
      });
    }

    const friendlyMsg =
      lastStatus === 400 || lastStatus === 401 || lastStatus === 403
        ? 'Gemini API Key ไม่ถูกต้องหรือยังไม่ได้เปิดสิทธิ์ใช้งาน'
        : lastStatus === 429
        ? 'โควต้า Gemini API เต็มชั่วคราว (Rate Limit)'
        : 'เรียก Gemini API ไม่สำเร็จ';

    return jsonResponse(
      { error: friendlyMsg, detail: lastError },
      502
    );
  } catch (err: any) {
    return jsonResponse(
      { error: 'ไม่สามารถวิเคราะห์ด้วย AI ได้', detail: err?.message || String(err) },
      500
    );
  }
}
