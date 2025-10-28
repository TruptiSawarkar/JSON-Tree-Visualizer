import { useCallback, useEffect, useRef, useState } from "react";
import ReactFlow, { Background, Controls, MarkerType } from "reactflow";
import "reactflow/dist/style.css";

const SAMPLE_JSON = `{
  "user": {
    "id": 123,
    "name": "Alice",
    "address": {
      "city": "Mumbai",
      "zip": "400001"
    },
    "roles": ["admin", "editor"],
    "active": true
  },
  "items": [
    { "name": "Apple", "price": 1.2 },
    { "name": "Banana", "price": 0.8 }
  ]
}`;

const isPrimitive = (v) => v === null || ["string", "number", "boolean"].includes(typeof v);
const prettyValue = (v) => (v === null ? "null" : typeof v === "string" ? `"${v}"` : String(v));

function buildTree(json) {
  const nodes = [], edges = [], levels = {};
  const getY = (d) => (levels[d] = (levels[d] || 0) + 1) * 100;

  const addNode = (id, label, d, type, value) => {
    const colors = { object: "#7c3aed", array: "#16a34a", primitive: "#f97316" };
    nodes.push({
      id,
      data: { label, path: id, value },
      position: { x: d * 250, y: getY(d) },
      style: {
        background: colors[type],
        color: "white",
        borderRadius: 8,
        padding: 8,
        border: "1px solid #00000020",
      },
    });
  };

  function traverse(val, path, depth, parent) {
    const type = Array.isArray(val)
      ? "array"
      : val && typeof val === "object"
      ? "object"
      : "primitive";

    addNode(
      path,
      type === "primitive"
        ? `${path.split(".").pop()}: ${prettyValue(val)}`
        : path.split(".").pop() || "root",
      depth,
      type,
      val
    );

    if (parent)
      edges.push({ id: `${parent}->${path}`, source: parent, target: path, markerEnd: { type: MarkerType.Arrow } });

    if (type === "object") Object.keys(val).forEach((k) => traverse(val[k], `${path}.${k}`, depth + 1, path));
    else if (type === "array") val.forEach((v, i) => traverse(v, `${path}[${i}]`, depth + 1, path));
  }

  traverse(json, "$", 0, null);
  return { nodes, edges };
}

export default function App() {
  const [input, setInput] = useState(SAMPLE_JSON);
  const [nodes, setNodes] = useState([]);
  const [edges, setEdges] = useState([]);
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const [darkMode, setDarkMode] = useState(true);
  const [showPanel, setShowPanel] = useState(true);
  const flowRef = useRef(null);

  // ✅ Apply Tailwind dark mode properly
  useEffect(() => {
    if (darkMode) document.documentElement.classList.add("dark");
    else document.documentElement.classList.remove("dark");
  }, [darkMode]);

  const generate = useCallback(() => {
    try {
      const parsed = JSON.parse(input);
      const { nodes, edges } = buildTree(parsed);
      setNodes(nodes);
      setEdges(edges);
      setMessage("✅ Tree generated successfully!");
    } catch (e) {
      setMessage("❌ Invalid JSON!");
      setNodes([]);
      setEdges([]);
    }
  }, [input]);

  const searchNode = () => {
    if (!search) return setMessage("Enter a JSON path like $.user.name");
    const found = nodes.find((n) => n.id === search.trim());
    if (found) {
      setNodes((nds) =>
        nds.map((n) => ({
          ...n,
          style: {
            ...n.style,
            outline: n.id === found.id ? "4px solid #f87171" : "none",
          },
        }))
      );
      setMessage("✅ Match found!");
    } else setMessage("❌ No match found!");
  };

  return (
    <div
      className={`flex flex-col min-h-screen transition-colors duration-500 ${
        darkMode ? "bg-slate-950 text-white" : "bg-gray-50 text-gray-900"
      }`}
    >
      {/* Header */}
      <div
        className={`flex justify-between items-center px-6 py-4 shadow-md transition-all ${
          darkMode ? "bg-slate-900" : "bg-gray-200"
        }`}
      >
        <h1 className="text-2xl md:text-3xl font-bold text-cyan-500">
          🌳 JSON Tree Visualizer
        </h1>

        <div className="flex gap-3">

          <button
            onClick={() => setDarkMode((p) => !p)}
            className={`px-4 py-2 rounded-md font-semibold transition-all ${
              darkMode
                ? "bg-yellow-400 hover:bg-yellow-300 text-black"
                : "bg-cyan-600 hover:bg-cyan-700 text-white"
            }`}
          >
            {darkMode ? "☀️ Light Mode" : "🌙 Dark Mode"}
          </button>
        </div>
      </div>

      {/* Collapsible Top Panel */}
      <div
        className={`transition-all duration-500 overflow-hidden ${
          showPanel ? "max-h-[600px] opacity-100" : "max-h-0 opacity-0"
        }`}
      >
        <div
          className={`flex flex-col md:flex-row justify-center items-start gap-6 p-4 shadow-inner transition-colors ${
            darkMode ? "bg-slate-800" : "bg-gray-100"
          }`}
        >
          {/* JSON Input */}
          <div className="w-full md:w-1/2 flex flex-col">
            <label className="text-sm mb-1">JSON Input:</label>
            <textarea
              className={`border rounded-md p-3 h-48 resize-none focus:ring-2 focus:ring-cyan-500 outline-none ${
                darkMode
                  ? "border-gray-700 bg-slate-900 text-green-300"
                  : "border-gray-400 bg-white text-gray-800"
              }`}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Paste or type JSON here..."
            />
            <button
              onClick={generate}
              className="mt-3 bg-cyan-600 hover:bg-cyan-700 text-white py-2 px-4 rounded-md transition-all"
            >
              Generate Tree
            </button>
          </div>

          {/* Search Section */}
          <div className="w-full md:w-1/3 flex flex-col gap-2">
            <label className="text-sm mb-1">Search Node:</label>
            <input
              className={`border rounded-md p-2 focus:ring-2 focus:ring-cyan-500 outline-none ${
                darkMode
                  ? "border-gray-700 bg-slate-900 text-white"
                  : "border-gray-400 bg-white text-gray-800"
              }`}
              placeholder="e.g. $.user.address.city"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <button
              onClick={searchNode}
              className="bg-emerald-600 hover:bg-emerald-700 text-white py-2 px-4 rounded-md transition-all"
            >
              Search
            </button>
            <p
              className={`text-sm mt-2 ${
                message.includes("✅") ? "text-emerald-500" : "text-rose-500"
              }`}
            >
              {message}
            </p>
          </div>
        </div>
      </div>

      {/* Tree View */}
      <div className="flex-1 transition-all duration-300">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          fitView
          style={{
            background: darkMode ? "#0f172a" : "#f8fafc",
            transition: "background 0.5s ease",
          }}
          onInit={(inst) => (flowRef.current = inst)}
        >
          <Background gap={16} color={darkMode ? "#555" : "#aaa"} />
          <Controls />
        </ReactFlow>
      </div>

      {/* Footer */}
      <footer
        className={`text-center py-3 text-xs transition-all ${
          darkMode ? "bg-slate-900 text-gray-400" : "bg-gray-200 text-gray-600"
        }`}
      >
        © {new Date().getFullYear()} JSON Visualizer | Built with 💙 React + Tailwind
      </footer>
    </div>
  );
}
