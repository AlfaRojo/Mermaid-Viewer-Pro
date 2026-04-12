/**
 * renderer.js
 * Handles Mermaid diagram rendering with error handling.
 */

var Renderer = (function() {
    var renderCounter = 0;

    async function renderDiagram(code, outputEl) {
        if (!code.trim()) {
            return { success: false, error: 'No code provided' };
        }

        renderCounter++;
        var currentRender = renderCounter;
        var id = 'mermaid-svg-' + currentRender;

        try {
            outputEl.innerHTML = '';
            var result = await mermaid.render(id, code.trim());

            if (currentRender === renderCounter) {
                outputEl.innerHTML = result.svg;
                return { success: true };
            }
            return { success: false, error: 'Render superseded' };
        } catch(err) {
            if (currentRender === renderCounter) {
                var errDiv = document.getElementById('d' + id);
                if (errDiv) errDiv.remove();

                var message = (err.message || String(err)).substring(0, 300);
                return { success: false, error: message };
            }
            return { success: false, error: 'Render superseded' };
        }
    }

    return { renderDiagram: renderDiagram };
})();
