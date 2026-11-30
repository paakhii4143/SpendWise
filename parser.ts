// Offline rule-based parser. Used when the AI parser is unreachable.
import type { CategoryKey } from "@/src/categories";
import { shiftDays, todayISO } from "@/src/format";

export type Draft = { amount: number | null; description: string; category: CategoryKey; date: string };

const WORDS: Record<CategoryKey, string[]> = {
  "Food & Dining": ["lunch", "dinner", "breakfast", "nashta", "khana", "khaana", "food", "meal", "restaurant", "zomato", "swiggy", "pizza", "burger", "biryani", "coffee", "chai", "tea", "snack", "snacks", "juice", "samosa", "maggi", "momos", "dosa", "लंच", "खाना", "चाय", "कॉफी", "कॉफ़ी", "नाश्ता", "डिनर", "स्नैक्स"],
  Groceries: ["grocery", "groceries", "sabzi", "sabji", "vegetables", "fruits", "fruit", "milk", "doodh", "ration", "kirana", "atta", "rice", "eggs", "bread", "दूध", "सब्जी", "राशन", "किराना"],
  "Travel & Transport": ["petrol", "diesel", "fuel", "auto", "cab", "uber", "ola", "rapido", "bus", "metro", "train", "taxi", "ticket", "flight", "rickshaw", "parking", "पेट्रोल", "ऑटो", "मेट्रो", "बस"],
  Shopping: ["shopping", "clothes", "kapde", "shirt", "tshirt", "shoes", "jeans", "amazon", "flipkart", "myntra", "dress", "gift", "शॉपिंग", "कपड़े"],
  Education: ["book", "books", "kitab", "kitaab", "fees", "fee", "course", "tuition", "stationery", "pen", "notebook", "exam", "किताब", "फीस"],
  "Bills & Utilities": ["bill", "electricity", "bijli", "recharge", "wifi", "internet", "rent", "kiraya", "gas", "water", "mobile", "बिल", "रिचार्ज", "किराया", "बिजली"],
  Entertainment: ["movie", "movies", "film", "netflix", "spotify", "game", "games", "concert", "party", "outing", "फिल्म", "मूवी"],
  Health: ["medicine", "medicines", "dawai", "dawa", "doctor", "hospital", "pharmacy", "gym", "medical", "tablet", "दवाई", "दवा", "डॉक्टर"],
  Other: [],
};

const LOOKUP = new Map<string, CategoryKey>();
(Object.keys(WORDS) as CategoryKey[]).forEach((k) => WORDS[k].forEach((w) => LOOKUP.set(w, k)));

const NUM_WORDS: Record<string, number> = { ek: 1, one: 1, do: 2, two: 2, teen: 3, three: 3, char: 4, chaar: 4, four: 4, paanch: 5, panch: 5, five: 5, das: 10, ten: 10, bees: 20, twenty: 20, pachas: 50, fifty: 50, dedh: 1.5, dhai: 2.5 };
const UNITS: Record<string, number> = { k: 1000, hazar: 1000, hazaar: 1000, hajar: 1000, thousand: 1000, "हज़ार": 1000, "हजार": 1000, lakh: 100000, lac: 100000, sau: 100, hundred: 100, "सौ": 100 };

const UNIT_RE = "(k|hazaa?r|hajar|thousand|हज़ार|हजार|lakh|lac|sau|hundred|सौ)";

function normalize(text: string): string {
  let t = text.toLowerCase().replace(/[०-९]/g, (d) => String("०१२३४५६७८९".indexOf(d)));
  t = t.replace(/₹\s*/g, " ").replace(/\brs\.?\s*/g, " ").replace(/(\d),(\d)/g, "$1$2");
  t = t.replace(new RegExp(`\\b(${Object.keys(NUM_WORDS).join("|")})\\s+${UNIT_RE}`, "g"), (_, w, u) => `${NUM_WORDS[w]} ${u}`);
  t = t.replace(/(^|\s)(sau|hundred)(\s+(rupaye|rupees|rupay|ka|ki|ke))/g, "$1100$3");
  return t;
}

function wordsOf(s: string): string[] {
  return s.split(/[^a-z0-9\u0900-\u097F]+/).filter(Boolean);
}

export function localParse(text: string): Draft[] {
  const t = normalize(text);
  const date = /\b(kal|yesterday)\b|कल/.test(t) ? shiftDays(-1) : /\b(parso|parson)\b|परसों/.test(t) ? shiftDays(-2) : todayISO();
  const re = new RegExp(`(\\d+(?:\\.\\d+)?)\\s*${UNIT_RE}?(?![a-z])`, "g");
  const matches: { value: number; start: number; end: number }[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(t))) {
    const value = parseFloat(m[1]) * (m[2] ? UNITS[m[2]] ?? 1 : 1);
    if (value > 0) matches.push({ value, start: m.index, end: m.index + m[0].length });
  }
  const findKeyword = (s: string) => {
    for (const w of wordsOf(s)) {
      const cat = LOOKUP.get(w) ?? LOOKUP.get(w.replace(/s$/, ""));
      if (cat) return { word: w, cat };
    }
    return null;
  };
  const label = (w: string) => w.charAt(0).toUpperCase() + w.slice(1);

  if (!matches.length) {
    const kw = findKeyword(t);
    return kw ? [{ amount: null, description: label(kw.word), category: kw.cat, date }] : [];
  }
  return matches.map((cur, i) => {
    const prevEnd = i > 0 ? matches[i - 1].end : 0;
    const nextStart = i < matches.length - 1 ? matches[i + 1].start : t.length;
    const after = t.slice(cur.end, nextStart).split(/\b(aur|and|then|phir|plus)\b|और|,/)[0];
    const before = t.slice(prevEnd, cur.start);
    const kw = findKeyword(after) ?? findKeyword(before);
    return { amount: cur.value, description: kw ? label(kw.word) : "Expense", category: kw?.cat ?? "Other", date };
  });
}
