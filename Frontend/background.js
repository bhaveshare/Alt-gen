const API_URL = "http://localhost:8000/describe";

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type !== "ALTGEN_FETCH_DESCRIPTION") {
    return false;
  }

  const imageUrl = message.imageUrl;
  console.log("[AltGen] Requesting description for:", imageUrl);

  fetch(API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ image_url: imageUrl })
  })
    .then(async (res) => {
      if (!res.ok) {
        throw new Error(`API responded with status ${res.status}`);
      }
      const data = await res.json();
      console.log("[AltGen] Response for", imageUrl, ":", data);

      const description =
        data.description ?? data.alt_text ?? data.caption ?? data.text ?? null;

      sendResponse({ ok: true, description });
    })
    .catch((err) => {
      console.error("[AltGen] Failed to fetch description for", imageUrl, err);
      sendResponse({ ok: false, error: err.message });
    });

  return true;
});
