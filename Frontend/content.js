function findImagesMissingAlt() {
  const images = Array.from(document.querySelectorAll("img"));
  return images.filter((img) => {
    const alt = img.getAttribute("alt");
    const isProcessing = img.getAttribute("data-altgen-processing") === "true";
    return (alt === null || alt.trim() === "") && !isProcessing;
  });
}

function resolveImageUrl(img) {
  try {
    return new URL(img.currentSrc || img.src, document.baseURI).href;
  } catch {
    return img.src;
  }
}

function scanAndLog() {
  const missing = findImagesMissingAlt();
  console.log(
    `[AltGen] Found ${missing.length} image(s) missing alt-text on ${window.location.href}`
  );
  missing.forEach((img, i) => {
    console.log(`[AltGen] (${i + 1}/${missing.length}) missing alt:`, resolveImageUrl(img));
  });
  return missing;
}

function describeAndFillIn(img) {
  const imageUrl = resolveImageUrl(img);

  // Mark as processing so we don't try to fill it again if user clicks twice
  img.setAttribute("data-altgen-processing", "true");

  return new Promise((resolve) => {
    chrome.runtime.sendMessage(
      { type: "ALTGEN_FETCH_DESCRIPTION", imageUrl },
      (response) => {
        // Clear the processing flag now that we got a response
        img.removeAttribute("data-altgen-processing");

        if (chrome.runtime.lastError) {
          console.error("[AltGen] Message error:", chrome.runtime.lastError.message);
          return resolve(false);
        }
        if (!response?.ok) {
          console.error("[AltGen] Could not describe image:", imageUrl, response?.error);
          return resolve(false);
        }
        if (!response.description) {
          console.warn("[AltGen] API returned no description for:", imageUrl);
          return resolve(false);
        }

        console.log("[AltGen] Setting alt text for", imageUrl, "->", response.description);
        img.setAttribute("alt", response.description);
        img.setAttribute("data-altgen-filled", "true");
        resolve(true); // Successfully filled
      }
    );
  });
}

async function scanAndFill() {
  const missing = scanAndLog();
  // Wait for all image description API calls to finish
  const results = await Promise.all(missing.map(describeAndFillIn));
  // Count how many promises resolved to true (success)
  const filledCount = results.filter(success => success === true).length;
  return filledCount;
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === "ALTGEN_SCAN_LOG_ONLY") {
    const missing = scanAndLog();
    sendResponse({ count: missing.length });
  } else if (message?.type === "ALTGEN_SCAN_AND_FILL") {
    scanAndFill().then(count => {
      sendResponse({ count });
    });
    // return true indicates that we will call sendResponse asynchronously
    return true;
  }
  return false;
});
