/**
 * mermaidLoader.js
 * Handles loading Mermaid.js from CDN with fallback support.
 */

var MermaidLoader = (function() {
    var CDN_PRIMARY = 'https://cdnjs.cloudflare.com/ajax/libs/mermaid/11.4.1/mermaid.min.js';
    var CDN_FALLBACK = 'https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.min.js';

    var CONFIG = {
        startOnLoad: false,
        theme: 'dark',
        flowchart: {
            useMaxWidth: false,
            htmlLabels: true,
            curve: 'basis',
            nodeSpacing: 50,
            rankSpacing: 70,
            padding: 15
        },
        themeVariables: {
            fontSize: '14px',
            fontFamily: 'Segoe UI, system-ui, sans-serif',
            darkMode: true,
            background: '#141a26',
            primaryColor: '#1f6feb',
            primaryTextColor: '#e6edf3',
            primaryBorderColor: '#30363d',
            lineColor: '#8b949e',
            secondaryColor: '#1c2333',
            tertiaryColor: '#161b22'
        }
    };

    function loadScript(src) {
        return new Promise(function(resolve, reject) {
            var script = document.createElement('script');
            script.src = src;
            script.onload = resolve;
            script.onerror = reject;
            document.head.appendChild(script);
        });
    }

    async function loadMermaid() {
        try {
            await loadScript(CDN_PRIMARY);
        } catch(e) {
            try {
                await loadScript(CDN_FALLBACK);
            } catch(e2) {
                return false;
            }
        }
        mermaid.initialize(CONFIG);
        return true;
    }

    return { loadMermaid: loadMermaid, CONFIG: CONFIG };
})();
