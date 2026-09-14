function withActiveTab(callback) {
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (tabs[0]?.id != null) callback(tabs[0].id);
  });
}

function setButtonsDisabled(disabled) {
  document.getElementById("scan-log-btn").disabled = disabled;
  document.getElementById("scan-fill-btn").disabled = disabled;
}

function sendScanMessage(type) {
  const resultEl = document.getElementById("result");

  // Disable both buttons so the user can't trigger another scan mid-flight
  setButtonsDisabled(true);

  if (type === "ALTGEN_SCAN_AND_FILL") {
    resultEl.textContent = "Scanning and generating (this may take a moment)...";
  } else {
    resultEl.textContent = "Scanning...";
  }

  withActiveTab((tabId) => {
    chrome.tabs.sendMessage(tabId, { type }, (response) => {
      // Always re-enable buttons, whether it succeeded or failed
      setButtonsDisabled(false);

      if (chrome.runtime.lastError) {
        resultEl.textContent = "Could not reach page. Try reloading it.";
        return;
      }
      if (type === "ALTGEN_SCAN_AND_FILL") {
        resultEl.textContent = `Successfully filled alt-text for ${response?.count ?? 0} image(s).`;
      } else {
        resultEl.textContent = `Found ${response?.count ?? 0} image(s) missing alt-text.`;
      }
    });
  });
}

document.addEventListener("DOMContentLoaded", async () => {
  const statusEl = document.getElementById("backend-status");

  // Check if backend is reachable when popup opens
  try {
    await fetch("http://localhost:8000/");
    statusEl.textContent = "Backend is online";
    statusEl.className = "status online";
  } catch (err) {
    statusEl.textContent = "Backend is offline";
    statusEl.className = "status offline";
  }

  // Register button clicks inside DOMContentLoaded so the DOM is guaranteed to exist
  document.getElementById("scan-log-btn").addEventListener("click", () => {
    sendScanMessage("ALTGEN_SCAN_LOG_ONLY");
  });

  document.getElementById("scan-fill-btn").addEventListener("click", () => {
    sendScanMessage("ALTGEN_SCAN_AND_FILL");
  });
});
