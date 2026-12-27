
import fs from "node:fs";
import path from "node:path";

const UPDATES_PATH = path.resolve("updates.json");

const KEYWORDS = [
  "6183",
  "5510",
  "tecil",
  "gecikme zammı",
  "tahsilat genel tebliği",
  "icra",
  "haciz",
  "teminat",
  "prim borcu",
  "sgk"
];

function getTodayParts() {
  const now = new Date();
  // Türkiye saati (UTC+3)
  const tr = new Date(now.getTime() + 3 * 60 * 60 * 1000);
  const yyyy = tr.getUTCFullYear();
  const mm = String(tr.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(tr.getUTCDate()).padStart(2, "0");
  return { yyyy, mm, dd, display: `${dd}.${mm}.${yyyy}`, idDate: `${yyyy}-${mm}-${dd}` };
}

function readExisting() {
  if (!fs.existsSync(UPDATES_PATH)) {
    return { lastChecked: "", updates: [] };
  }
  return JSON.parse(fs.readFileSync(UPDATES_PATH, "utf-8"));
}

async function checkResmiGazete(today) {
  const url = `https://www.resmigazete.gov.tr/eskiler/${today.yyyy}/${today.mm}/${today.yyyy}${today.mm}${today.dd}.htm`;
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": "Mozilla/5.0 (compatible; SGK-IcraRehber-Bot/1.0)" }
    });
    if (!res.ok) return null;

    const buffer = await res.arrayBuffer();
    const html = new TextDecoder("windows-1254").decode(buffer);
    const lower = html.toLocaleLowerCase("tr-TR");

    const matched = KEYWORDS.filter((kw) => lower.includes(kw.toLocaleLowerCase("tr-TR")));
    if (matched.length === 0) return null;

    return {
      id: `rg-${today.idDate}`,
      source: "Resmî Gazete",
      date: today.display,
      title: `Resmî Gazete (${today.display}) — İlgili Mevzuat Eşleşmesi`,
      summary: `Bugünkü sayıda şu anahtar kelimeler bulundu: ${matched.join(", ")}.`,
      sourceUrl: url,
      matchedKeywords: matched
    };
  } catch (err) {
    console.error("Resmî Gazete kontrol hatası:", err.message);
    return null;
  }
}

async function checkSgkGenelgeler(today) {
  const url = "https://www.sgk.gov.tr/Content/Post/Genelgeler-2026-85f0a2c7-e1c5-49d0-94c6-0a512a6c954e";
  const fallbackUrl = "https://www.sgk.gov.tr/Mevzuat/Genelgeler";
  try {
    let res = await fetch(fallbackUrl, {
      headers: { "User-Agent": "Mozilla/5.0 (compatible; SGK-IcraRehber-Bot/1.0)" }
    });
    if (!res.ok) {
      res = await fetch(url, {
        headers: { "User-Agent": "Mozilla/5.0 (compatible; SGK-IcraRehber-Bot/1.0)" }
      });
    }
    if (!res.ok) return null;

    const html = await res.text();
    const lower = html.toLocaleLowerCase("tr-TR");

    // Yalnızca icra/tecil/6183 veya 2026/XX formatında genelge yakala
    const matched = KEYWORDS.filter((kw) => lower.includes(kw.toLocaleLowerCase("tr-TR")));
    const genelgeCodes = [...new Set(html.match(/2026\/\d{1,3}/g) || [])].slice(0, 5);

    if (matched.length === 0 && genelgeCodes.length === 0) return null;

    return {
      id: `sgk-genelge-${today.idDate}-${genelgeCodes[0]?.replace("/", "-") || "list"}`,
      source: "SGK Genelgeler",
      date: today.display,
      title: `SGK Genelgeler (${today.display}) — Yeni/Güncel Kontrol`,
      summary: `Tespit edilen genelge kodları: ${genelgeCodes.join(", ") || "liste tarandı"}. Eşleşen terimler: ${matched.join(", ") || "yok"}.`,
      sourceUrl: fallbackUrl,
      matchedKeywords: matched,
      genelgeCodes
    };
  } catch (err) {
    console.error("SGK Genelgeler kontrol hatası:", err.message);
    return null;
  }
}

async function main() {
  const today = getTodayParts();
  const data = readExisting();
  data.lastChecked = today.display;

  const [rgResult, sgkResult] = await Promise.all([
    checkResmiGazete(today),
    checkSgkGenelgeler(today)
  ]);

  let changed = false;
  for (const item of [rgResult, sgkResult]) {
    if (item && !data.updates.some((u) => u.id === item.id)) {
      data.updates.unshift(item);
      changed = true;
    }
  }

  // En güncel 20 bildirimi tut
  data.updates = data.updates.slice(0, 20);
  fs.writeFileSync(UPDATES_PATH, JSON.stringify(data, null, 2), "utf-8");

  console.log(`Kontrol tamamlandı (${today.display}). Yeni kayıt eklendi mi: ${changed}`);
}

main();
