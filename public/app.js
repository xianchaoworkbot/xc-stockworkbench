const form = document.getElementById("quote-form");
const result = document.getElementById("result");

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
