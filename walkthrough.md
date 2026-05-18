# Walkthrough: Synapse — Privacy-First Local Semantic Memory Graph

We have successfully completed the core development of **Synapse**, your custom local-first knowledge mapping and semantic memory dashboard! 

Below is an architectural walkthrough, the visual dashboard showcase, and the deployment instructions to spin up your new product right now.

![Synapse Dashboard Mockup](./synapse_dashboard_mockup.png)

---

## 📦 What Was Built

All files are structured cleanly in a modular standalone workspace at `/Users/gaurabbose/Documents/projects/synapse`:

1.  **Local ML Similarity Engine** (`src/engine.py`): Loads a lightweight 384-dimension SentenceTransformer (`all-MiniLM-L6-v2`) locally to compute document vectors on your Mac's CPU without internet latencies. Links nodes together when cosine similarity scores exceed `0.65`.
2.  **FastAPI Server Daemon** (`src/main.py` & `src/database.py`): Coordinates the local SQLite schema (`synapse.db`) storing page details and link weights. Exposes standard REST endpoints (`POST /index`, `GET /graph`) and supports CORS for extension integrations.
3.  **Chrome Scraper Extension** (`extension/`): Enforces a background active tab duration timer of `20s` to prevent indexing search queries/noise. Provides a manual **📍 Remember Page Now** button in a stunning glassmorphic popup cards container.
4.  **Interactive D3.js Dashboard** (`src/templates/dashboard.html` & `src/static/js/graph.js`): Orchestrates an organic force-directed canvas using D3.js physics. Colored clusters are dynamically grouped, hover highlights are active, and clicking a node pulls up an absolute sliding drawer showing the page description and links.

---

## 🚀 How to Run and Deploy Synapse Locally

Follow these three simple steps to boot up Synapse and begin capturing your knowledge graph:

### Step 1: Start the Local Python Daemon
From your terminal, go to your project directory and launch the web server:
```bash
cd /Users/gaurabbose/Documents/projects/synapse
uvicorn src.main:app --reload --port 5000
```
> [!NOTE]
> On the very first boot, `sentence-transformers` will download the tiny 90MB model from Hugging Face and cache it securely in `~/.cache/huggingface/`. Subsequent startups will load instantly in milliseconds!

---

### Step 2: Load the Chrome Extension
1. Open your Google Chrome browser.
2. Navigate to `chrome://extensions/`.
3. Enable **Developer mode** (the toggle switch in the top right corner).
4. Click the **Load unpacked** button in the top left.
5. Select your extension source directory:
   `/Users/gaurabbose/Documents/projects/synapse/extension`
6. **Pin** the Synapse icon to your browser toolbar for quick access!

---

### Step 3: Open your Brain Dashboard
Open your browser and head to the local visualizer:
👉 **[http://localhost:5000/dashboard](http://localhost:5000/dashboard)**

Spend 20 seconds reading articles or open the extension popup and click **📍 Remember Page Now**. You will instantly see nodes appear, floating and connecting in real-time!

---

## 💎 Product Builder Highlights

*   **Zero Noise Capture**: The 20-second active tracker filters out temporary tabs, ensuring only pages you actually *read* enter your second brain.
*   **Unified Portfolio Widget**: The visual dashboard was designed specifically to match the cosmic dark aesthetic of your site. In a future sprint, we can host this database publically and let users browse an interactive, live representation of your reading history directly on your website!
