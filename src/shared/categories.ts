/** 招领浏览常用分类；归类由后台 AI（失败时用规则）决定。 */
export const ITEM_CATEGORIES = [
  "饭卡证件",
  "电子产品",
  "服饰",
  "学习用品",
  "日常用品",
  "其他",
] as const;

export type ItemCategory = (typeof ITEM_CATEGORIES)[number];

export function isItemCategory(value: unknown): value is ItemCategory {
  return (
    typeof value === "string" &&
    (ITEM_CATEGORIES as readonly string[]).includes(value)
  );
}

/** 无 AI 时按描述关键词归类，默认「其他」。 */
export function classifyCategoryByRules(description: string): ItemCategory {
  const text = description.trim().toLowerCase();
  if (!text) return "其他";
  const hit = (words: string[]) => words.some((w) => text.includes(w));
  if (
    hit([
      "饭卡",
      "校园卡",
      "一卡通",
      "学生证",
      "身份证",
      "证件",
      "护照",
      "银行卡",
      "门禁卡",
      "公交卡",
      "钥匙扣卡",
    ])
  )
    return "饭卡证件";
  if (
    hit([
      "手机",
      "平板",
      "电脑",
      "笔记本电脑",
      "耳机",
      "音响",
      "相机",
      "充电器",
      "充电宝",
      "手表",
      "手环",
      "鼠标",
      "键盘",
      "u盘",
      "优盘",
      "硬盘",
      "ipad",
      "airpods",
      "蓝牙",
    ])
  )
    return "电子产品";
  if (
    hit([
      "衣服",
      "外套",
      "裤子",
      "裙子",
      "鞋",
      "帽",
      "围巾",
      "手套",
      "袜子",
      "校服",
      "羽绒服",
      "卫衣",
      "T恤",
      "t恤",
      "包",
      "书包",
      "背包",
    ])
  )
    return "服饰";
  if (
    hit([
      "书",
      "课本",
      "笔记本",
      "本子",
      "笔",
      "文具",
      "试卷",
      "作业",
      "计算器",
      "尺子",
      "橡皮",
      "文件夹",
      "文具袋",
    ])
  )
    return "学习用品";
  if (
    hit([
      "水杯",
      "瓶子",
      "保温杯",
      "雨伞",
      "伞",
      "钥匙",
      "眼镜",
      "口罩",
      "纸巾",
      "毛巾",
      "杯子",
      "饭盒",
      "餐盒",
      "水壶",
    ])
  )
    return "日常用品";
  return "其他";
}
