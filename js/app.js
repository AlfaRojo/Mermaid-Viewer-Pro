/**
 * app.js
 * Main application — multi-tab diagram management with localStorage persistence.
 * Depends on: MermaidLoader, Storage, Editor, Renderer, Exporter, FileHandler, UI
 */

(function() {
    'use strict';

    // ==================== STATE ====================
    var sessions = [];
    var activeSessionId = null;
    var editor = null;
    var autoSaveTimer = null;

    // ==================== INIT ====================
    async function init() {
        var loaded = await MermaidLoader.loadMermaid();
        if (loaded) {
            UI.setStatus('ok', 'Mermaid cargado');
        } else {
            UI.setStatus('err', 'Error cargando Mermaid');
            UI.showToast('No se pudo cargar Mermaid.js. Verifica tu conexion.', 'error');
            return;
        }

        // Setup editor
        var editorEl = document.getElementById('code-editor');
        editor = Editor.createEditor(editorEl, {
            onChange: function(value) {
                if (!activeSessionId) return;
                var s = getActiveSession();
                if (s) {
                    s.code = value;
                    scheduleAutoSave();
                }
                UI.setLineCount(editor.getLineCount());
                doRender(value);
            },
            debounceMs: 500
        });

        // File input handlers
        var fileInput = document.getElementById('file-input');
        var addFileInput = document.getElementById('add-file-input');
        var dropZone = document.getElementById('drop-zone');

        fileInput.addEventListener('change', function(e) {
            if (e.target.files.length) handleFile(e.target.files[0]);
            fileInput.value = '';
        });

        addFileInput.addEventListener('change', function(e) {
            if (e.target.files.length) handleFile(e.target.files[0]);
            addFileInput.value = '';
        });

        if (dropZone) FileHandler.setupDragDrop(dropZone, handleFile);
        FileHandler.setupGlobalDragDrop(handleFile);

        // Expose globals for HTML onclick handlers
        window.openFile = function() { fileInput.click(); };
        window.setView = function(view) {
            if (view === 'diagram') changeLayout('diagram');
            else if (view === 'code') changeLayout('code');
        };
        window.setLayout = changeLayout;
        window.handleExportPNG = handleExportPNG;
        window.handleExportSVG = handleExportSVG;
        window.showAddMenu = UI.showAddMenu;
        window.hideAddMenu = UI.hideAddMenu;
        window.addFromFile = function() { UI.hideAddMenu(); addFileInput.click(); };
        window.addFromUrl = function() { UI.hideAddMenu(); UI.showUrlModal(handleUrl); };
        window.importFromUrl = function() {
            var urlInput = document.getElementById('upload-url-input');
            var url = urlInput ? urlInput.value.trim() : '';
            if (url) {
                handleUrl(url);
                urlInput.value = '';
            } else {
                UI.showUrlModal(handleUrl);
            }
        };
        window.hideErrorModal = UI.hideErrorModal;
        window.hideUrlModal = UI.hideUrlModal;
        window.submitUrlModal = UI.submitUrlModal;

        // URL modal Enter key
        document.getElementById('url-input').addEventListener('keydown', function(e) {
            if (e.key === 'Enter') UI.submitUrlModal();
            if (e.key === 'Escape') UI.hideUrlModal();
        });

        // Error modal Escape
        document.addEventListener('keydown', function(e) {
            if (e.key === 'Escape') {
                UI.hideErrorModal();
                UI.hideUrlModal();
            }
        });

        // Restore saved sessions
        restoreSessions();
    }

    // ==================== SESSION MANAGEMENT ====================
    function getActiveSession() {
        return sessions.find(function(s) { return s.id === activeSessionId; }) || null;
    }

    function addSession(data) {
        var session = {
            id: Storage.generateId(),
            name: data.name,
            source: data.source || 'file',
            sourceRef: data.sourceRef || data.name,
            code: data.code,
            updatedAt: Date.now()
        };
        sessions.push(session);
        Storage.saveSession(session);
        switchToSession(session.id);
        UI.showWorkspace();
    }

    function switchToSession(id) {
        activeSessionId = id;
        var s = getActiveSession();
        if (!s) return;

        editor.setValue(s.code);
        UI.setLineCount(editor.getLineCount());
        UI.setAppTitle(s.name, s.sourceRef);
        UI.setStatusFile(s.sourceRef);
        updateDiagramTabs();
        doRender(s.code);
    }

    function closeSession(id) {
        var idx = sessions.findIndex(function(s) { return s.id === id; });
        if (idx < 0) return;

        sessions.splice(idx, 1);
        Storage.removeSession(id);

        if (sessions.length === 0) {
            activeSessionId = null;
            Storage.clearSessions();
            document.getElementById('upload-screen').classList.remove('hidden');
            document.getElementById('workspace').classList.add('hidden');
            document.getElementById('toolbar').style.display = 'none';
            document.getElementById('tab-bar').style.display = 'none';
            document.getElementById('diagram-tabs-bar').style.display = 'none';
            document.getElementById('mermaid-output').innerHTML = '';
            UI.setAppTitle('Mermaid Viewer Pro', 'Carga un archivo para comenzar');
            UI.setStatus('ok', 'Listo');
            UI.setStatusFile('Sin archivo');
            UI.setLineCount(0);
            return;
        }

        if (activeSessionId === id) {
            var newIdx = Math.min(idx, sessions.length - 1);
            switchToSession(sessions[newIdx].id);
        } else {
            updateDiagramTabs();
        }
    }

    function updateDiagramTabs() {
        UI.renderDiagramTabs(sessions, activeSessionId, {
            onSelect: switchToSession,
            onClose: closeSession
        });
    }

    // ==================== AUTO-SAVE ====================
    function scheduleAutoSave() {
        clearTimeout(autoSaveTimer);
        autoSaveTimer = setTimeout(function() {
            var s = getActiveSession();
            if (s) Storage.saveSession(s);
        }, 1000);
    }

    function restoreSessions() {
        var saved = Storage.loadSessions();
        if (saved.length === 0) return;

        sessions = saved;
        var savedLayout = Storage.loadLayout();

        UI.showWorkspace();
        if (savedLayout) changeLayout(savedLayout);

        var sorted = sessions.slice().sort(function(a, b) { return (b.updatedAt || 0) - (a.updatedAt || 0); });
        switchToSession(sorted[0].id);

        UI.showToast(sessions.length + ' sesion(es) restaurada(s)', 'success');
    }

    // ==================== FILE & URL HANDLERS ====================
    async function handleFile(file) {
        var result = await FileHandler.processFile(file);
        if (!result) {
            UI.showErrorModal(
                'Formato no soportado',
                'El archivo "' + file.name + '" no tiene un formato valido.\n\n' +
                'Formatos soportados: .mermaid, .mmd, .md, .txt'
            );
            return;
        }

        addSession({
            name: result.baseName,
            source: 'file',
            sourceRef: result.name,
            code: result.content
        });
    }

    async function handleUrl(url) {
        UI.setStatus('loading', 'Descargando...');
        UI.showToast('Importando desde URL...');

        try {
            var result = await FileHandler.fetchFromUrl(url);
            addSession({
                name: result.baseName,
                source: 'url',
                sourceRef: result.sourceUrl,
                code: result.content
            });
        } catch(err) {
            UI.setStatus('err', 'Error de importacion');
            UI.showErrorModal('Error al importar URL', err.message);
        }
    }

    // ==================== RENDER ====================
    async function doRender(code) {
        if (!code || !code.trim()) return;

        UI.setRenderLoading(true);
        UI.setStatus('loading', 'Renderizando...');
        UI.setErrorBanner(null);

        var outputEl = document.getElementById('mermaid-output');
        var result = await Renderer.renderDiagram(code, outputEl);

        if (result.success) {
            UI.setRenderLoading(false);
            UI.setStatus('ok', 'Renderizado correctamente');
        } else if (result.error !== 'Render superseded') {
            UI.setRenderLoading(false);
            UI.setErrorBanner(result.error);
            UI.setStatus('err', 'Error de sintaxis');
        }
    }

    // ==================== LAYOUT ====================
    function changeLayout(layout) {
        UI.setLayout(layout);
        Storage.saveLayout(layout);
    }

    // ==================== EXPORTS ====================
    async function handleExportPNG() {
        var svgEl = document.querySelector('#mermaid-output svg');
        if (!svgEl) { UI.showToast('No hay diagrama para exportar', 'error'); return; }

        var s = getActiveSession();
        var scale = parseInt(document.getElementById('scale-select').value);
        UI.showToast('Generando PNG a ' + scale + 'x...');

        var result = await Exporter.exportToPNG(svgEl, scale, s ? s.name : 'diagram');
        if (result.success) {
            var msg = 'PNG ' + result.scale + 'x descargado';
            if (result.sizeMB) msg += ' (' + result.sizeMB + ' MB)';
            if (result.reduced) msg = 'Escala reducida a ' + result.scale + 'x. ' + msg;
            UI.showToast(msg);
        } else {
            UI.showToast(result.error || 'Error exportando PNG', 'error');
        }
    }

    function handleExportSVG() {
        var svgEl = document.querySelector('#mermaid-output svg');
        if (!svgEl) { UI.showToast('No hay diagrama para exportar', 'error'); return; }

        var s = getActiveSession();
        Exporter.exportToSVG(svgEl, s ? s.name : 'diagram');
        UI.showToast('SVG descargado');
    }

    // ==================== START ====================
    document.addEventListener('DOMContentLoaded', init);

})();
