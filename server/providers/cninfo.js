import fs from "node:fs/promises";
import path from "node:path";

const CNINFO_BASE = "https://www.cninfo.com.cn";
const STATIC_BASE = "https://static.cninfo.com.cn";
const DATA_DIR = path.join(process.cwd(), "data");
let companyCache = null;
let companyCacheAt = 0;

function marketFromCode(code) {
  if (/^(600|601|603|605|688|689|900)/.test(code)) return "sse";
  if (/^(000|001|002|003|300|301|200)/.test(code)) return "szse";
  if (/^(430|831|833|834|836|837|838|839|870|871|872|873|920)/.test(code)) return "bse";
  return null;
}

export function validateStockCode(input) {
  const code = String(input || "").trim().replace(/^(sh|sz|bj)\./i, "");

  if (!/^\d{6}$/.test(code)) {
    return { valid: false, code, reason: "请输入 6 位数字的 A 股代码，例如 600519。" };
  }

  const market = marketFromCode(code);
  if (!market) {
    return { valid: false, code, reason: "该代码不属于常见的沪深北 A 股编号段。" };
  }

  return { valid: true, code, market };
}

async function fetchJson(url) {
  const response = await fetch(url, {
    headers: {
      "User-Agent": "Mozilla/5.0 StockWorkbench/1.0",
      Referer: `${CNINFO_BASE}/`
    }
  });

  if (!response.ok) {
    throw new Error(`巨潮股票清单请求失败: ${response.status}`);
  }

  return response.json();
}

async function loadCompanyRegistry() {
  const now = Date.now();
  if (companyCache && now - companyCacheAt < 24 * 60 * 60 * 1000) return companyCache;

  const files = [
    ["sse", `${CNINFO_BASE}/new/data/sse_stock.json`],
    ["szse", `${CNINFO_BASE}/new/data/szse_stock.json`],
    ["bse", `${CNINFO_BASE}/new/data/bse_stock.json`]
  ];

  const companies = new Map();
  const sourceErrors = [];

  await Promise.all(files.map(async ([market, url]) => {
    try {
      const payload = await fetchJson(url);
      for (const item of payload.stockList || []) {
        if (/^\d{6}$/.test(item.code)) {
          const codeMarket = marketFromCode(item.code);
          companies.set(item.code, {
            code: item.code,
            name: item.zwjc || item.jc || "",
            orgId: item.orgId || "",
            market: codeMarket || market,
            category: item.category || ""
          });
        }
      }
    } catch (error) {
      sourceErrors.push({ market, message: error instanceof Error ? error.message : String(error) });
    }
  }));

  companyCache = { companies, sourceErrors };
  companyCacheAt = now;
  return companyCache;
}

export async function findCompany(input) {
  const format = validateStockCode(input);
  if (!format.valid) return { found: false, ...format };

  const registry = await loadCompanyRegistry();
  const company = registry.companies.get(format.code);

  if (company) {
    return { found: true, ...format, ...company };
  }

  return {
    found: false,
    ...format,
    reason: "代码格式正确，但巨潮资讯网当前公开清单中没有找到该上市公司；可能是退市、暂停上市，或清单暂时不可用。"
  };
}

function reportYears(count) {
  const currentYear = new Date().getFullYear();
  return Array.from({ length: count }, (_, index) => currentYear - index - 1);
}

export async function downloadAnnualReports(input, count = 5) {
  const company = await findCompany(input);
  if (!company.found) return company;

  const years = reportYears(Math.min(Math.max(Number(count) || 5, 1), 10));
  const startYear = years.at(-1);
  const endYear = years[0];
  const plate = company.market === "sse" ? "sh" : company.market === "szse" ? "sz" : "bj";
  const params = new URLSearchParams({
    stock: company.orgId ? `${company.code},${company.orgId}` : company.code,
    searchkey: "",
    pageNum: "1",
    pageSize: "100",
    column: company.market,
    category: "category_ndbg_szsh",
    plate,
    trade: "",
    seDate: `${startYear}-01-01~${endYear}-12-31`,
    sortName: "",
    sortType: "",
    isHLtitle: "true"
  });

  const response = await fetch(`${CNINFO_BASE}/new/hisAnnouncement/query`, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
      "User-Agent": "Mozilla/5.0 StockWorkbench/1.0",
      Referer: `${CNINFO_BASE}/new/commonUrl?url=disclosure/list/notice`,
      "X-Requested-With": "XMLHttpRequest"
    },
    body: params
  });

  if (!response.ok) {
    throw new Error(`巨潮年报查询失败: ${response.status}`);
  }

  const payload = await response.json();
  const announcements = Array.isArray(payload.announcements) ? payload.announcements : [];
  const selected = announcements
    .filter((item) => item.adjunctUrl)
    .sort((a, b) => String(b.announcementTime || "").localeCompare(String(a.announcementTime || "")))
    .slice(0, Number(count) || 5);

  await fs.mkdir(DATA_DIR, { recursive: true });
  const downloaded = [];

  for (const item of selected) {
    const fileName = `${company.code}_${String(item.announcementTitle || "annual-report")
      .replace(/[\\/:*?"<>|\n\r]+/g, "_")}.pdf`;
    const filePath = path.join(DATA_DIR, fileName);

    try {
      const url = item.adjunctUrl.startsWith("http")
        ? item.adjunctUrl
        : `${STATIC_BASE}/${item.adjunctUrl.replace(/^\/+/, "")}`;
      const fileResponse = await fetch(url);
      if (!fileResponse.ok) throw new Error(`HTTP ${fileResponse.status}`);

      await fs.writeFile(filePath, Buffer.from(await fileResponse.arrayBuffer()));
      downloaded.push({
        title: item.announcementTitle,
        date: item.announcementTime,
        file: `data/${path.basename(filePath)}`,
        size: (await fs.stat(filePath)).size
      });
    } catch (error) {
      downloaded.push({
        title: item.announcementTitle,
        date: item.announcementTime,
        error: error instanceof Error ? error.message : String(error)
      });
    }
  }

  return { found: true, company, years, downloaded };
}
