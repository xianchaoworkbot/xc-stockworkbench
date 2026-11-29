const form = document.getElementById("quote-form");
const result = document.getElementById("result");
const cninfoForm = document.getElementById("cninfo-form");
const cninfoResult = document.getElementById("cninfo-result");
const checkCompanyButton = document.getElementById("check-company");

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const formData = new FormData(form);
  const symbol = String(formData.get("symbol") || "").trim();

  if (!symbol) {
    result.textContent = "Please input a symbol.";
    return;
  }

  result.textContent = "Loading...";

  try {
    const response = await fetch(`/api/quote?symbol=${encodeURIComponent(symbol)}`);
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "request failed");
    }

    result.textContent = JSON.stringify(data, null, 2);
  } catch (error) {
    result.textContent = error instanceof Error ? error.message : "Unknown error";
  }
});

async function checkCompany() {
  const symbol = String(document.getElementById("cninfo-symbol").value || "").trim();
  cninfoResult.textContent = "正在检查巨潮股票清单...";

  try {
    const response = await fetch(`/api/cninfo/company?symbol=${encodeURIComponent(symbol)}`);
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "检查失败");
    cninfoResult.textContent = JSON.stringify(data, null, 2);
  } catch (error) {
    cninfoResult.textContent = error instanceof Error ? error.message : "检查失败";
  }
}

checkCompanyButton.addEventListener("click", checkCompany);

cninfoForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const formData = new FormData(cninfoForm);

  cninfoResult.textContent = "正在查询并下载年报...";

  try {
    const response = await fetch("/api/cninfo/annual-reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        symbol: String(formData.get("symbol") || "").trim(),
        years: Number(formData.get("years") || 5)
      })
    });

    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "下载失败");

    cninfoResult.textContent = JSON.stringify(data, null, 2);

    for (const report of data.downloaded || []) {
      if (report.file) {
        const link = document.createElement("a");
        link.href = `/${report.file}`;
        link.target = "_blank";
        link.rel = "noopener";
        link.textContent = `打开：${report.title || report.file}`;
        cninfoResult.appendChild(document.createElement("br"));
        cninfoResult.appendChild(link);
      }
    }
  } catch (error) {
    cninfoResult.textContent = error instanceof Error ? error.message : "下载失败";
  }
});
