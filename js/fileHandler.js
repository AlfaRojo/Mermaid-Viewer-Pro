/**
 * fileHandler.js
 * Handles file input, drag & drop, URL fetching, and file parsing.
 */

var FileHandler = (function() {
    var VALID_EXTENSIONS = ['.mermaid', '.mmd', '.md', '.txt'];

    function isValidFile(fileName) {
        var ext = '.' + fileName.split('.').pop().toLowerCase();
        return VALID_EXTENSIONS.includes(ext);
    }

    function getBaseName(fileName) {
        return fileName.replace(/\.[^.]+$/, '');
    }

    function stripFrontmatter(content) {
        var trimmed = content.trimStart();
        if (!trimmed.startsWith('---')) return content;

        var firstDash = content.indexOf('---');
        var secondDash = content.indexOf('---', firstDash + 3);

        if (secondDash === -1) return content;
        return content.substring(secondDash + 3).trim();
    }

    function readFileAsText(file) {
        return new Promise(function(resolve, reject) {
            var reader = new FileReader();
            reader.onload = function(e) { resolve(e.target.result); };
            reader.onerror = reject;
            reader.readAsText(file);
        });
    }

    async function processFile(file) {
        if (!isValidFile(file.name)) return null;

        var raw = await readFileAsText(file);
        var content = stripFrontmatter(raw);

        return {
            name: file.name,
            baseName: getBaseName(file.name),
            content: content
        };
    }

    function toRawUrl(url) {
        var ghMatch = url.match(/^https?:\/\/github\.com\/([^/]+)\/([^/]+)\/blob\/(.+)$/);
        if (ghMatch) {
            return 'https://raw.githubusercontent.com/' + ghMatch[1] + '/' + ghMatch[2] + '/' + ghMatch[3];
        }
        return url;
    }

    function getFileNameFromUrl(url) {
        try {
            var pathname = new URL(url).pathname;
            var segments = pathname.split('/').filter(Boolean);
            return segments.pop() || 'diagram';
        } catch(e) {
            return 'diagram';
        }
    }

    async function fetchFromUrl(url) {
        if (!url || !url.trim()) {
            throw new Error('La URL esta vacia. Ingresa una URL valida.');
        }

        var parsedUrl;
        try {
            var urlWithProtocol = url.match(/^https?:\/\//) ? url : 'https://' + url;
            parsedUrl = new URL(urlWithProtocol);
        } catch(e) {
            throw new Error('URL no valida. Verifica el formato (ej: https://raw.githubusercontent.com/...)');
        }

        var rawUrl = toRawUrl(parsedUrl.href);
        var fileName = getFileNameFromUrl(rawUrl);

        if (!isValidFile(fileName)) {
            throw new Error(
                'Formato no soportado: "' + fileName + '". ' +
                'Formatos validos: ' + VALID_EXTENSIONS.join(', ')
            );
        }

        var response;
        try {
            response = await fetch(rawUrl, {
                mode: 'cors',
                headers: { 'Accept': 'text/plain, text/markdown, */*' }
            });
        } catch(e) {
            throw new Error(
                'No se pudo conectar a la URL. Posibles causas:\n' +
                '• La URL no existe o esta mal escrita\n' +
                '• El servidor no permite solicitudes CORS\n' +
                '• No tienes conexion a internet\n' +
                'Detalle: ' + e.message
            );
        }

        if (!response.ok) {
            var statusMessages = {
                404: 'Archivo no encontrado (404). Verifica que la URL sea correcta.',
                403: 'Acceso denegado (403). El archivo puede ser privado.',
                500: 'Error del servidor (500). Intenta mas tarde.'
            };
            throw new Error(
                statusMessages[response.status] ||
                'Error HTTP ' + response.status + ': ' + response.statusText
            );
        }

        var contentType = response.headers.get('content-type') || '';
        if (contentType.includes('text/html') && !fileName.endsWith('.md')) {
            throw new Error(
                'La URL devolvio HTML en lugar de texto plano. ' +
                'Si es un archivo en GitHub, usa el boton "Raw" o pega la URL raw.'
            );
        }

        var raw = await response.text();

        if (!raw.trim()) {
            throw new Error('El archivo esta vacio.');
        }

        var content = stripFrontmatter(raw);

        var firstLine = content.trim().split('\n')[0].trim().toLowerCase();
        var mermaidKeywords = [
            'graph', 'flowchart', 'sequencediagram', 'sequence-diagram',
            'classdiagram', 'class-diagram', 'statediagram', 'state-diagram',
            'erdiagram', 'er-diagram', 'gantt', 'pie', 'gitgraph', 'mindmap',
            'timeline', 'sankey', 'xychart', 'block'
        ];
        var looksLikeMermaid = mermaidKeywords.some(function(kw) {
            return firstLine.startsWith(kw.toLowerCase());
        });

        if (!looksLikeMermaid && firstLine.indexOf('-->') === -1 && firstLine.indexOf('---') === -1) {
            throw new Error(
                'El contenido no parece ser un diagrama Mermaid valido. ' +
                'El archivo debe comenzar con un tipo de diagrama (flowchart, graph, sequence, etc.)'
            );
        }

        return {
            name: fileName,
            baseName: getBaseName(fileName),
            content: content,
            sourceUrl: parsedUrl.href
        };
    }

    function setupDragDrop(dropTarget, onFile) {
        dropTarget.addEventListener('dragover', function(e) {
            e.preventDefault();
            dropTarget.classList.add('dragover');
        });
        dropTarget.addEventListener('dragleave', function() {
            dropTarget.classList.remove('dragover');
        });
        dropTarget.addEventListener('drop', function(e) {
            e.preventDefault();
            dropTarget.classList.remove('dragover');
            if (e.dataTransfer.files.length) onFile(e.dataTransfer.files[0]);
        });
    }

    function setupGlobalDragDrop(onFile) {
        document.body.addEventListener('dragover', function(e) { e.preventDefault(); });
        document.body.addEventListener('drop', function(e) {
            e.preventDefault();
            if (e.dataTransfer.files.length) onFile(e.dataTransfer.files[0]);
        });
    }

    return {
        VALID_EXTENSIONS: VALID_EXTENSIONS,
        isValidFile: isValidFile,
        getBaseName: getBaseName,
        processFile: processFile,
        fetchFromUrl: fetchFromUrl,
        setupDragDrop: setupDragDrop,
        setupGlobalDragDrop: setupGlobalDragDrop
    };
})();
