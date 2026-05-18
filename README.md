# 🧠 Synapse — Privacy-First Local Semantic Memory Graph

Synapse is a local-first personal knowledge mapping tool and semantic memory visualizer. It captures your browsing history, processes it using lightweight, local machine learning models, and constructs an organic, interactive force-directed mind map of your thoughts and reading history—all entirely on your local machine.

![Synapse Dashboard Mockup](./synapse_dashboard_mockup.png)

---

## 🚀 Features

- **Privacy-First Semantic Indexing**: Loads a 384-dimension SentenceTransformer (`all-MiniLM-L6-v2`) locally to generate vector embeddings of indexed pages on your Mac's CPU—no internet API calls, no privacy leaks.
- **Smart Noise Filtering**: A Chrome scraper extension monitors active tabs and enforces a `20-second` read threshold before automatically indexing a page, filtering out transient search engine queries and brief page hops. Manual overrides are also supported via a sleek popup menu.
- **Organic Force-Directed Visualization**: An elegant, high-performance D3.js mind-map dashboard groups related pages into clusters based on semantic similarity scores, showing relationships between the topics you read.
- **Detailed Context Drawer**: Clicking any node in your graph slides out an immersive side panel featuring page details, descriptions, and clickable links to related nodes.

---

## 📂 Project Structure

```text
synapse/
├── extension/                   # Chrome scraper extension
│   ├── background.js            # Monitors page view time and sends page snippets
│   ├── content.js               # Extracts main article content & titles safely
│   ├── popup.html / popup.js    # Stunning glassmorphic extension control panel
│   └── manifest.json            # Chrome Extension v3 manifest configuration
├── src/                         # Python FastAPI Local Daemon
│   ├── database.py              # SQLite database connection, schema, and nodes/links management
│   ├── engine.py                # Local SentenceTransformer embedding and cosine similarity engine
│   ├── main.py                  # Main FastAPI application with REST & Dashboard visualizer endpoints
│   ├── static/                  # Dashboard static files
│   │   └── js/graph.js          # Force-directed D3.js visualization logic and animations
│   └── templates/               # Dashboard UI templates
│       └── dashboard.html       # Core dashboard HTML interface
├── requirements.txt             # Python package dependencies
├── walkthrough.md               # In-depth architectural walkthrough and highlights
└── synapse_dashboard_mockup.png # Dashboard visual asset
```

---

## 🛠️ Installation & Setup

For a comprehensive, step-by-step guide, check out [walkthrough.md](./walkthrough.md). Here is the quick setup:

### 1. Start the local Python Daemon
Make sure you have Python 3.9+ installed. Navigate to the project folder, install requirements, and start the web server:
```bash
pip install -r requirements.txt
uvicorn src.main:app --reload --port 5000
```
> [!NOTE]
> On first boot, the local daemon will securely download the 90MB SentenceTransformer model from Hugging Face and cache it. Subsequent startups will load instantaneously in milliseconds.

### 2. Load the Chrome Extension
1. Open Google Chrome and go to `chrome://extensions/`.
2. Toggle **Developer mode** on in the top-right corner.
3. Click **Load unpacked** in the top-left corner.
4. Select the `/extension` folder from this repository.
5. Pin the Synapse icon to your extension toolbar for easy manual bookmarking.

### 3. Open Your Mind Map
Open your browser and go to:
👉 **[http://localhost:5000/dashboard](http://localhost:5000/dashboard)**

Index some pages by reading them for more than 20 seconds, or use the extension popup manual trigger. You will instantly see nodes floating and linking together in real-time based on semantic similarity.

---

## 📄 License

MIT License. Local-first, open-source, and built for privacy.
