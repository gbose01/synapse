// Content scraper for Synapse
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "getPageDetails") {
    // Get page title
    const title = document.title || window.location.hostname;
    
    // Get meta description if available, otherwise fall back to paragraph text
    let description = "";
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc && metaDesc.getAttribute("content")) {
      description = metaDesc.getAttribute("content");
    } else {
      // Scrape first couple of paragraphs
      const paragraphs = Array.from(document.querySelectorAll("p"))
        .map(p => p.innerText.trim())
        .filter(text => text.length > 30)
        .slice(0, 2);
        
      description = paragraphs.join(" ");
    }
    
    // Limit description snippet to 300 characters
    if (description.length > 300) {
      description = description.substring(0, 297) + "...";
    }
    
    sendResponse({
      url: window.location.href,
      title: title,
      snippet: description
    });
  }
  return true; // Keep message canal open for asynchronous sendResponse
});
