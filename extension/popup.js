// Synapse Extension Popup controller

document.addEventListener("DOMContentLoaded", () => {
  const daemonStatusEl = document.getElementById("daemon-status");
  const manualPinBtn = document.getElementById("manual-pin");
  const statusDescEl = document.getElementById("status-desc");
  
  const daemonEndpoint = "http://localhost:5000/";
  
  // 1. Perform health check on local daemon
  fetch(daemonEndpoint)
    .then(res => {
      if (!res.ok) throw new Error("Offline");
      return res.json();
    })
    .then(data => {
      daemonStatusEl.textContent = "Online";
      daemonStatusEl.className = "status-online";
      manualPinBtn.disabled = false;
    })
    .catch(err => {
      daemonStatusEl.textContent = "Offline";
      daemonStatusEl.className = "";
      daemonStatusEl.style.color = "#EF4444";
      manualPinBtn.disabled = true;
      manualPinBtn.style.opacity = "0.5";
      manualPinBtn.style.cursor = "not-allowed";
      statusDescEl.textContent = "Synapse Daemon is offline. Please run 'uvicorn src.main:app --port 5000' in terminal.";
      statusDescEl.style.color = "#EF4444";
    });
    
  // 2. Wire manual pin button
  manualPinBtn.addEventListener("click", () => {
    chrome.tabs.query({ active: true, currentWindow: true }, tabs => {
      const activeTab = tabs[0];
      if (!activeTab) return;
      
      manualPinBtn.textContent = "⏳ Mapping...";
      manualPinBtn.disabled = true;
      
      chrome.tabs.sendMessage(activeTab.id, { action: "getPageDetails" }, response => {
        if (chrome.runtime.lastError || !response) {
          manualPinBtn.textContent = "⚠️ Failed to Scrape";
          setTimeout(() => {
            manualPinBtn.textContent = "📍 Remember Page Now";
            manualPinBtn.disabled = false;
          }, 2000);
          return;
        }
        
        // POST manual trigger directly
        fetch(daemonEndpoint + "index", {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            url: response.url,
            title: response.title,
            snippet: response.snippet
          })
        })
        .then(res => {
          if (!res.ok) throw new Error();
          return res.json();
        })
        .then(data => {
          manualPinBtn.textContent = "✓ Page Remembered!";
          manualPinBtn.style.background = "#10B981"; // Dynamic green aura on success
          setTimeout(() => {
            manualPinBtn.textContent = "📍 Remember Page Now";
            manualPinBtn.style.background = "";
            manualPinBtn.disabled = false;
          }, 3000);
        })
        .catch(err => {
          manualPinBtn.textContent = "❌ Error Saving";
          setTimeout(() => {
            manualPinBtn.textContent = "📍 Remember Page Now";
            manualPinBtn.disabled = false;
          }, 2000);
        });
      });
    });
  });
});
