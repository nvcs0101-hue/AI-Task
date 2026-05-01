import { openai } from "@workspace/integrations-openai-ai-server";

interface ExtractedBillData {
  customerName?: string | null;
  consumerNumber?: string | null;
  address?: string | null;
  meterNumber?: string | null;
  billingMonth?: string | null;
  unitsConsumed?: number | null;
  connectedLoad?: number | null;
  tariffCategory?: string | null;
  billAmount?: number | null;
  ratePerUnit?: number | null;
  numberOfDays?: number | null;
  peakUnits?: number | null;
  offPeakUnits?: number | null;
  discom?: string | null;
  state?: string | null;
  notes?: string | null;
}

export async function extractBillFromText(text: string): Promise<ExtractedBillData> {
  const prompt = `You are an expert at reading Indian electricity bills, especially MSEDCL (Maharashtra State Electricity Distribution Company Limited) bills.

Extract the following fields from this electricity bill text. Return a JSON object with these exact keys:
- customerName: Customer/consumer name
- consumerNumber: Consumer number or account number
- address: Service address
- meterNumber: Meter number
- billingMonth: Billing period/month (e.g. "March 2025" or "Feb-Mar 2025")
- unitsConsumed: Total units consumed in kWh (numeric only)
- connectedLoad: Sanctioned/connected load in kW (numeric only)
- tariffCategory: Tariff category (e.g. "LT-I Residential", "LT-II Commercial", "LT-III Industrial")
- billAmount: Total bill amount in INR (numeric only)
- ratePerUnit: Effective rate per unit in INR (numeric only, calculate if not directly given: billAmount/unitsConsumed)
- numberOfDays: Number of days in the billing period (numeric only)
- peakUnits: Peak hour units consumed if mentioned (numeric only, null if not available)
- offPeakUnits: Off-peak units consumed if mentioned (numeric only, null if not available)
- discom: Electricity distribution company name (e.g. "MSEDCL", "BESCOM", "TPDDL")
- state: State name (e.g. "Maharashtra", "Karnataka")
- notes: Any important observations or notes about this bill (brief, 1-2 sentences)

For numeric fields, return only the number (no units, no currency symbols).
If a field is not found or cannot be determined, return null.

Electricity bill text:
${text}

Return ONLY valid JSON, no explanation.`;

  const response = await openai.chat.completions.create({
    model: "gpt-5.4",
    max_completion_tokens: 2048,
    messages: [{ role: "user", content: prompt }],
  });

  const content = response.choices[0]?.message?.content ?? "{}";
  
  try {
    const cleanedContent = content.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
    return JSON.parse(cleanedContent) as ExtractedBillData;
  } catch {
    return { notes: "Could not parse AI response. Please try again." };
  }
}

export async function extractBillFromImage(
  imageBuffer: Buffer,
  mimeType: string
): Promise<ExtractedBillData> {
  const base64Image = imageBuffer.toString("base64");
  const imageUrl = `data:${mimeType};base64,${base64Image}`;

  const response = await openai.chat.completions.create({
    model: "gpt-5.4",
    max_completion_tokens: 2048,
    messages: [
      {
        role: "user",
        content: [
          {
            type: "image_url",
            image_url: { url: imageUrl },
          },
          {
            type: "text",
            text: `You are an expert at reading Indian electricity bills, especially MSEDCL (Maharashtra State Electricity Distribution Company Limited) bills.

Extract the following fields from this electricity bill image. Return a JSON object with these exact keys:
- customerName: Customer/consumer name
- consumerNumber: Consumer number or account number
- address: Service address
- meterNumber: Meter number
- billingMonth: Billing period/month (e.g. "March 2025" or "Feb-Mar 2025")
- unitsConsumed: Total units consumed in kWh (numeric only)
- connectedLoad: Sanctioned/connected load in kW (numeric only)
- tariffCategory: Tariff category (e.g. "LT-I Residential", "LT-II Commercial", "LT-III Industrial")
- billAmount: Total bill amount in INR (numeric only)
- ratePerUnit: Effective rate per unit in INR (numeric only, calculate if not directly given: billAmount/unitsConsumed)
- numberOfDays: Number of days in the billing period (numeric only)
- peakUnits: Peak hour units consumed if mentioned (numeric only, null if not available)
- offPeakUnits: Off-peak units consumed if mentioned (numeric only, null if not available)
- discom: Electricity distribution company name (e.g. "MSEDCL", "BESCOM", "TPDDL")
- state: State name (e.g. "Maharashtra", "Karnataka")
- notes: Any important observations or notes about this bill (brief, 1-2 sentences)

For numeric fields, return only the number (no units, no currency symbols).
If a field is not found or cannot be determined, return null.

Return ONLY valid JSON, no explanation.`,
          },
        ],
      },
    ],
  });

  const content = response.choices[0]?.message?.content ?? "{}";
  
  try {
    const cleanedContent = content.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
    return JSON.parse(cleanedContent) as ExtractedBillData;
  } catch {
    return { notes: "Could not parse AI response. Please try again." };
  }
}
