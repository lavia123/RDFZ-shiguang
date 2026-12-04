import type { Config } from "./config.js";
import { DEEPSEEK_MODEL, DEEPSEEK_URL } from "./config.js";
import {
  ITEM_CATEGORIES,
  classifyCategoryByRules,
  isItemCategory,
  type ItemCategory,
} from "../shared/categories.js";

/** 用 AI 归类；无 Key 或失败时回退规则。 */
export async function classifyItemCategory(
  description: string,
  config: Config,
  request: typeof fetch = fetch,
): Promise<ItemCategory> {
  const fallback = classifyCategoryByRules(description);
  if (!config.aiKey || !description.trim()) return fallback;
  try {
    const response = await request(DEEPSEEK_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${config.aiKey}`,
      },
      signal: AbortSignal.timeout(20000),
      body: JSON.stringify({
        model: DEEPSEEK_MODEL,
        thinking: { type: "disabled" },
        temperature: 0,
        max_tokens: 20,
        messages: [
          {
            role: "user",
            content:
              "你是校园失物招领分类助手。根据物品描述，只输出下列分类之一（不要解释、不要标点）：" +
              ITEM_CATEGORIES.join("、") +
              "。\n描述：" +
              description.slice(0, 500),
          },
        ],
      }),
    });
    if (!response.ok) return fallback;
    const data = (await response.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const raw = String(data.choices?.[0]?.message?.content || "")
      .trim()
      .replace(/^["'“‘]|["'”’]$/g, "");
    const hit = ITEM_CATEGORIES.find((name) => raw.includes(name));
    if (hit) return hit;
    if (isItemCategory(raw)) return raw;
    return fallback;
  } catch {
    return fallback;
  }
}
