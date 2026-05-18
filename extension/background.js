// Synapse Background Service Worker

let activeTabId = null;
let activeTabUrl = null;
let readingTimer = null;
const READING_THRESHOLD_MS = 20000; // 20 seconds

// Blacklisted domains and query strings
const BLACKLISTED_PATTERNS = [
  "chrome://",
  "chrome-extension://",
  "localhost",
  "127.0.0.1",
  "google.com/search",
  "bing.com/search",
  "youtube.com/results",
  "duckduckgo.com"
];

function isBlacklisted(url) {
  if (!url) return true;
  return BLACKLISTED_PATTERNS.some(pattern => url.includes(pattern));
}

// Triggered when a tab is activated/focused
chrome.tabs.onActivated.addListener(activeInfo => {
  activeTabId = activeInfo.tabId;
  resetTimer();
  chrome.tabs.get(activeTabId, tab => {
    if (tab && tab.url) {
      activeTabUrl = tab.url;
      startTimer(activeTabId, activeTabUrl);
    }
  });
});

// Triggered when a tab finishes loading or changes URL
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (tabId === activeTabId && changeInfo.status === "complete") {
    resetTimer();
    if (tab.url) {
      activeTabUrl = tab.url;
      startTimer(tabId, activeTabUrl);
    }
  }
});

function resetTimer() {
  if (readingTimer) {
    clearTimeout(readingTimer);
    readingTimer = null;
  }
}

function startTimer(tabId, url) {
  if (isBlacklisted(url)) {
    return;
  }
  
  resetTimer();
  
  readingTimer = setTimeout(() => {
    triggerIndex(tabId);
  }, READING_THRESHOLD_MS);
}

function triggerIndex(tabId) {
  chrome.tabs.sendMessage(tabId, { action: "getPageDetails" }, response => {
    if (chrome.runtime.lastError || !response) {
      console.log("Failed to retrieve page details. Tab might be closed or non-interactive.");
      return;
    }
    
    sendToDaemon(response);
  });
}

function sendToDaemon(pageData) {
  const endpoint = "http://localhost:5000/index";
  
  fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      url: pageData.url,
      title: pageData.title,
      snippet: pageData.snippet
    })
  })
  .then(res => {
    if (!res.ok) throw new Error("Daemon responded with error code " + res.status);
    return res.json();
  })
  .then(data => {
    console.log("Synapse indexed successfully:", data);
    // Flash extension action badge to notify the user of visual linking
    chrome.action.setBadgeText({ text: "+" + data.links_created });
    chrome.action.setBadgeBackgroundColor({ color: "#D97706" }); // Warm orange aura
    setTimeout(() => chrome.action.setBadgeText({ text: "" }), 4000);
  })
  .catch(err => {
    console.error("Failed to log to local Synapse daemon. Is localhost:5000 running?", err);
  });
}
