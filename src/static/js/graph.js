// Synapse D3.js Force Directed Graph Orchestrator

const svg = d3.select("#graph-svg");
const width = window.innerWidth;
const height = window.innerHeight;

svg.attr("width", width).attr("height", height);

// Setup global zoom behaviors
const g = svg.append("g");
svg.call(d3.zoom()
  .scaleExtent([0.1, 4])
  .on("zoom", (event) => {
    g.attr("transform", event.transform);
  })
);

// Theme Color Definitions (matching gaurabbose.github.io)
const THEME = {
  accent: "#D97706",
  accentMuted: "rgba(217, 119, 6, 0.2)",
  nodeDefault: "#475569",
  nodeDefaultGlow: "rgba(71, 85, 105, 0.3)",
  linkDefault: "rgba(255, 255, 255, 0.08)",
  linkHigh: "rgba(217, 119, 6, 0.4)"
};

// Initialize physics simulation
const simulation = d3.forceSimulation()
  .force("link", d3.forceLink().id(d => d.id).distance(120).strength(d => d.weight))
  .force("charge", d3.forceManyBody().strength(-350))
  .force("center", d3.forceCenter(width / 2, height / 2))
  .force("collide", d3.forceCollide(45));

// Fetch mapping data and render
fetch("/graph")
  .then(res => res.json())
  .then(data => {
    renderGraph(data.nodes, data.links);
  })
  .catch(err => console.error("Failed to load graph data from daemon:", err));

function renderGraph(nodes, links) {
  // Update top counter stats
  document.getElementById("stat-nodes").textContent = nodes.length;
  document.getElementById("stat-edges").textContent = links.length;

  if (nodes.length === 0) {
    g.append("text")
      .attr("x", width / 2)
      .attr("y", height / 2)
      .attr("text-anchor", "middle")
      .attr("fill", "#94A3B8")
      .style("font-size", "14px")
      .text("Memory Graph is empty. Spend >20s on websites or press 'Remember Page' to begin indexing!");
    return;
  }

  // Draw Links/Edges
  const link = g.append("g")
    .attr("stroke-width", 1.5)
    .selectAll("line")
    .data(links)
    .join("line")
    .attr("stroke", d => d.weight >= 0.75 ? THEME.linkHigh : THEME.linkDefault);

  // Draw Nodes
  const node = g.append("g")
    .selectAll("g")
    .data(nodes)
    .join("g")
    .attr("class", "node-group")
    .call(drag(simulation));

  // Node glowing background rings
  node.append("circle")
    .attr("r", 14)
    .attr("fill", "transparent")
    .attr("stroke", THEME.nodeDefaultGlow)
    .attr("stroke-width", 4)
    .attr("class", "glow-ring");

  // Node core visual dots
  node.append("circle")
    .attr("r", 8)
    .attr("fill", THEME.nodeDefault)
    .attr("class", "node-core");

  // Page Title Labels
  node.append("text")
    .attr("x", 14)
    .attr("y", 4)
    .attr("fill", "#E2E8F0")
    .style("font-size", "10px")
    .style("font-weight", "500")
    .style("pointer-events", "none")
    .text(d => {
      // Truncate label string
      return d.title.length > 28 ? d.title.substring(0, 25) + "..." : d.title;
    });

  // Simulation tick cycle
  simulation.nodes(nodes).on("tick", () => {
    link
      .attr("x1", d => d.source.x)
      .attr("y1", d => d.source.y)
      .attr("x2", d => d.target.x)
      .attr("y2", d => d.target.y);

    node.attr("transform", d => `translate(${d.x},${d.y})`);
  });

  simulation.force("link").links(links);

  // ─── INTERACTION HANDLERS ───
  
  // Click on empty background cancels selection
  svg.on("click", (event) => {
    if (event.target.tagName === "svg") {
      resetSelection();
    }
  });

  // Handle node hover effects
  node.on("mouseenter", function(event, d) {
    d3.select(this).select(".node-core")
      .transition().duration(150)
      .attr("r", 10)
      .attr("fill", THEME.accent);
    d3.select(this).select(".glow-ring")
      .transition().duration(150)
      .attr("stroke-width", 8)
      .attr("stroke", "rgba(217, 119, 6, 0.25)");
  });

  node.on("mouseleave", function(event, d) {
    // Keep highlighted styling if selected
    const isSelected = document.getElementById("inspect-url").href === d.url;
    if (!isSelected) {
      d3.select(this).select(".node-core")
        .transition().duration(150)
        .attr("r", 8)
        .attr("fill", THEME.nodeDefault);
      d3.select(this).select(".glow-ring")
        .transition().duration(150)
        .attr("stroke-width", 4)
        .attr("stroke", THEME.nodeDefaultGlow);
    }
  });

  // Handle node selections
  node.on("click", function(event, d) {
    event.stopPropagation(); // Prevent empty background trigger
    selectNode(this, d);
  });

  // Double click opens page in new tab
  node.on("dblclick", (event, d) => {
    window.open(d.url, "_blank");
  });

  function selectNode(nodeElement, d) {
    // 1. Highlight selected node, dim others
    node.selectAll(".node-core").attr("fill", THEME.nodeDefault);
    node.selectAll(".glow-ring").attr("stroke", THEME.nodeDefaultGlow);
    
    d3.select(nodeElement).select(".node-core").attr("fill", THEME.accent);
    d3.select(nodeElement).select(".glow-ring").attr("stroke", "rgba(217, 119, 6, 0.4)");

    // Dim unconnected edges
    link.transition().duration(200)
      .attr("stroke", l => {
        const isConnected = l.source.id === d.id || l.target.id === d.id;
        if (isConnected) {
          return l.weight >= 0.75 ? THEME.accent : "rgba(217, 119, 6, 0.3)";
        }
        return "rgba(255, 255, 255, 0.02)";
      });

    // Dim unconnected nodes
    const connectedNodeIds = new Set();
    connectedNodeIds.add(d.id);
    links.forEach(l => {
      if (l.source.id === d.id) connectedNodeIds.add(l.target.id);
      if (l.target.id === d.id) connectedNodeIds.add(l.source.id);
    });

    node.transition().duration(200)
      .style("opacity", n => connectedNodeIds.has(n.id) ? 1 : 0.15);

    // 2. Populate and animate slide-up Inspector
    document.getElementById("inspect-title").textContent = d.title;
    document.getElementById("inspect-url").textContent = d.url;
    document.getElementById("inspect-url").href = d.url;
    document.getElementById("inspect-visit-btn").href = d.url;
    document.getElementById("inspect-snippet").textContent = d.snippet || "No description indexed for this tab.";
    
    const inspector = document.getElementById("inspector");
    inspector.classList.remove("collapsed");
  }

  function resetSelection() {
    // Restore original nodes/links visual scales
    node.transition().duration(200).style("opacity", 1);
    node.selectAll(".node-core").attr("fill", THEME.nodeDefault);
    node.selectAll(".glow-ring").attr("stroke", THEME.nodeDefaultGlow);
    
    link.transition().duration(200)
      .attr("stroke", l => l.weight >= 0.75 ? THEME.linkHigh : THEME.linkDefault);
      
    // Hide/collapse inspector
    const inspector = document.getElementById("inspector");
    inspector.classList.add("collapsed");
  }
}

// D3 Drag physics behavior bindings
function drag(sim) {
  return d3.drag()
    .on("start", (event, d) => {
      if (!event.active) sim.alphaTarget(0.3).restart();
      d.fx = d.x;
      d.fy = d.y;
    })
    .on("drag", (event, d) => {
      d.fx = event.x;
      d.fy = event.y;
    })
    .on("end", (event, d) => {
      if (!event.active) sim.alphaTarget(0);
      d.fx = null;
      d.fy = null;
    });
}

// Handle screen resizes
window.addEventListener("resize", () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  svg.attr("width", w).attr("height", h);
  simulation.force("center", d3.forceCenter(w / 2, h / 2)).alpha(0.3).restart();
});
