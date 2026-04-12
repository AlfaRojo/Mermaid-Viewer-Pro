# Mermaid Viewer Pro

Open-source Mermaid diagram viewer, live editor, and high-resolution exporter. Built entirely with vanilla HTML, CSS, and JavaScript — no build tools, no frameworks, no dependencies beyond Mermaid.js loaded from CDN.

![Dark themed Mermaid diagram viewer with code editor and export controls](assets/preview.png)

---

## Features

- **File loader** — Drag & drop or click to load `.mermaid`, `.mmd`, `.md`, and `.txt` files. YAML frontmatter is automatically stripped.
- **Live editor** — Edit Mermaid code with syntax-aware tab indentation and see changes rendered in real time (500ms debounce).
- **Split views** — Four layout modes: diagram only, code only, horizontal split (code left / diagram right), and vertical split (code top / diagram bottom).
- **PNG export** — Export at 2x, 3x, 4x, or 5x scale with automatic safe-scale detection. If a scale exceeds the browser's canvas pixel limit, it gracefully reduces to the maximum safe scale.
- **SVG export** — Lossless vector export with embedded styles for use in Figma, draw.io, Illustrator, or any SVG-compatible tool.
- **Dark mode** — Full dark interface with navy blue chrome, optimized for extended use.
- **Error handling** — Syntax errors display a non-blocking banner over the diagram panel without losing your last valid render.
- **Status bar** — Real-time status indicator, file name, line count, and Mermaid version.
- **Zero backend** — Runs entirely in the browser. No data leaves your machine.

## Quick Start

1. Clone the repository:
   ```bash
   git clone https://github.com/your-username/mermaid-viewer-pro.git
   cd mermaid-viewer-pro
   ```

2. Open `index.html` in your browser. That's it — no installation, no build step.

3. Alternatively, serve it locally to avoid `file://` restrictions:
   ```bash
   python3 -m http.server 8080
   # Open http://localhost:8080
   ```

## Usage

1. Open `index.html` in any modern browser.
2. Drag a `.mermaid` file onto the upload zone (or click to select).
3. The diagram renders immediately. Use the tab bar to switch between diagram view, code view, or split views.
4. Edit code in the editor panel — the diagram updates live.
5. Export using the **PNG** or **SVG** buttons in the top bar. Select your desired scale before exporting PNG.

## Project Structure

```
mermaid-viewer-pro/
├── index.html              # Main HTML entry point
├── css/
│   └── styles.css          # All styles (dark theme, layouts, components)
├── js/
│   ├── app.js              # Main entry — wires all modules, manages state
│   ├── mermaidLoader.js    # CDN loading with fallback + Mermaid config
│   ├── fileHandler.js      # File input, drag & drop, frontmatter stripping
│   ├── editor.js           # Code editor controller with debounced onChange
│   ├── renderer.js         # Mermaid rendering with error isolation
│   ├── exporter.js         # PNG/SVG export with canvas safety checks
│   └── ui.js               # UI state: tabs, layouts, toasts, status bar
├── assets/
│   └── preview.png         # Screenshot for README (add your own)
├── LICENSE                  # MIT License
├── .gitignore
└── README.md
```

## Architecture Decisions

- **ES Modules** — All JavaScript uses native `import`/`export` with `<script type="module">`. No bundler required.
- **No frameworks** — Pure DOM manipulation. The entire app is ~600 lines of JS across 6 focused modules.
- **Base64 SVG for PNG export** — Uses `data:image/svg+xml;base64,...` instead of `URL.createObjectURL()` to avoid "tainted canvas" errors when opened via `file://` protocol.
- **Canvas pixel limit detection** — Before creating the export canvas, calculates total pixels (`width * scale * height * scale`) against a conservative 200M pixel limit. Automatically reduces scale if it would exceed the browser's capability.
- **Mermaid CDN with fallback** — Loads from Cloudflare CDN first, falls back to jsDelivr if unavailable.

## Supported Formats

| Extension   | Description                        |
|-------------|-------------------------------------|
| `.mermaid`  | Standard Mermaid diagram file       |
| `.mmd`      | Mermaid shorthand extension         |
| `.md`       | Markdown (frontmatter auto-stripped)|
| `.txt`      | Plain text containing Mermaid code  |

## Export Scales

| Scale | Use Case                          | Notes                                      |
|-------|------------------------------------|--------------------------------------------|
| 2x    | Screen, presentations, documents   | Fast, lightweight                          |
| 3x    | Print (A3/Tabloid)                 | Good balance of quality and size           |
| 4x    | Detailed review, large prints      | Recommended default                        |
| 5x    | Posters, ultra-high-res displays   | May auto-reduce for very large diagrams    |

## Browser Compatibility

Tested on Chrome 120+, Firefox 120+, Safari 17+, and Edge 120+. Requires ES Module support (all modern browsers).

## Contributing

Contributions are welcome. Please open an issue first to discuss what you'd like to change.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## Credits

**Primary developer**: [Claude](https://claude.ai) (Anthropic's AI assistant) — architecture, implementation, and iterative refinement.

**Project direction and requirements**: Kevin Ramirez — feature specification, UX feedback, and testing.

Built during a collaborative session designing the Community Manager AI architecture, where the need for a proper Mermaid visualization tool became apparent. What started as a simple export utility evolved into a full-featured viewer through iterative feedback.

## License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.
