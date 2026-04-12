/**
 * ui.js
 * UI state management: tabs, layouts, toasts, status bar, modals, diagram tabs.
 */

var UI = (function() {

    // ==================== TOAST ====================
    function showToast(message, type, duration) {
        type = type || 'success';
        duration = duration || 3000;
        var toast = document.getElementById('toast');
        toast.textContent = message;
        toast.className = 'toast ' + type + ' show';
        setTimeout(function() { toast.classList.remove('show'); }, duration);
    }

    // ==================== STATUS BAR ====================
    function setStatus(type, text) {
        document.getElementById('status-dot').className = 'status-indicator ' + type;
        document.getElementById('status-text').textContent = text;
    }

    function setAppTitle(title, subtitle) {
        document.getElementById('app-title').textContent = title;
        document.getElementById('app-subtitle').textContent = subtitle;
        document.title = title + ' — Mermaid Viewer Pro';
    }

    function setLineCount(count) {
        document.getElementById('status-lines').textContent = count + ' lineas';
    }

    function setStatusFile(fileName) {
        document.getElementById('status-file').textContent = fileName;
    }

    // ==================== WORKSPACE ====================
    function showWorkspace() {
        document.getElementById('upload-screen').classList.add('hidden');
        document.getElementById('workspace').classList.remove('hidden');
        document.getElementById('toolbar').style.display = 'flex';
        document.getElementById('tab-bar').style.display = 'flex';
        document.getElementById('diagram-tabs-bar').style.display = 'flex';
    }

    function setLayout(layout) {
        var ws = document.getElementById('workspace');
        ws.className = 'workspace layout-' + layout;

        document.querySelectorAll('.view-btn').forEach(function(b) { b.classList.remove('active'); });
        var activeBtn = document.querySelector('.view-btn[data-layout="' + layout + '"]');
        if (activeBtn) activeBtn.classList.add('active');

        document.querySelectorAll('.view-tab').forEach(function(t) { t.classList.remove('active'); });
        if (layout === 'diagram') {
            document.querySelector('.view-tab[data-view="diagram"]').classList.add('active');
        } else if (layout === 'code') {
            document.querySelector('.view-tab[data-view="code"]').classList.add('active');
        } else {
            document.querySelector('.view-tab[data-view="diagram"]').classList.add('active');
            document.querySelector('.view-tab[data-view="code"]').classList.add('active');
        }
    }

    function setRenderLoading(visible) {
        document.getElementById('render-loading').classList.toggle('visible', visible);
    }

    function setErrorBanner(message) {
        var el = document.getElementById('error-banner');
        if (message) {
            el.textContent = 'Error de sintaxis: ' + message;
            el.classList.add('visible');
        } else {
            el.classList.remove('visible');
        }
    }

    // ==================== ERROR MODAL ====================
    function showErrorModal(title, message) {
        document.getElementById('modal-error-title').textContent = title;
        document.getElementById('modal-error-message').textContent = message;
        document.getElementById('error-modal').classList.add('visible');
    }

    function hideErrorModal() {
        document.getElementById('error-modal').classList.remove('visible');
    }

    // ==================== ADD DIAGRAM DROPDOWN ====================
    function showAddMenu() {
        var menu = document.getElementById('add-diagram-menu');
        menu.classList.toggle('visible');
        if (menu.classList.contains('visible')) {
            setTimeout(function() {
                document.addEventListener('click', closeAddMenuOnOutside, { once: true });
            }, 0);
        }
    }

    function closeAddMenuOnOutside(e) {
        var menu = document.getElementById('add-diagram-menu');
        if (!menu.contains(e.target) && !e.target.closest('#btn-add-diagram')) {
            menu.classList.remove('visible');
        }
    }

    function hideAddMenu() {
        document.getElementById('add-diagram-menu').classList.remove('visible');
    }

    // ==================== URL INPUT MODAL ====================
    var urlSubmitCallback = null;

    function showUrlModal(onSubmit) {
        urlSubmitCallback = onSubmit;
        var modal = document.getElementById('url-modal');
        var input = document.getElementById('url-input');
        input.value = '';
        modal.classList.add('visible');
        setTimeout(function() { input.focus(); }, 100);
    }

    function hideUrlModal() {
        document.getElementById('url-modal').classList.remove('visible');
        urlSubmitCallback = null;
    }

    function submitUrlModal() {
        var input = document.getElementById('url-input');
        var url = input.value.trim();
        if (urlSubmitCallback && url) {
            urlSubmitCallback(url);
        }
        hideUrlModal();
    }

    // ==================== DIAGRAM TABS ====================
    function renderDiagramTabs(sessions, activeId, callbacks) {
        var container = document.getElementById('diagram-tabs');
        container.innerHTML = '';

        sessions.forEach(function(s) {
            var tab = document.createElement('div');
            tab.className = 'diagram-tab' + (s.id === activeId ? ' active' : '');
            tab.dataset.id = s.id;

            var label = document.createElement('span');
            label.className = 'diagram-tab-label';
            label.textContent = s.name;
            label.title = s.sourceRef || s.name;
            label.onclick = function() { callbacks.onSelect(s.id); };

            var closeBtn = document.createElement('span');
            closeBtn.className = 'diagram-tab-close';
            closeBtn.innerHTML = '&times;';
            closeBtn.title = 'Cerrar';
            closeBtn.onclick = function(e) { e.stopPropagation(); callbacks.onClose(s.id); };

            tab.appendChild(label);
            tab.appendChild(closeBtn);
            container.appendChild(tab);
        });
    }

    return {
        showToast: showToast,
        setStatus: setStatus,
        setAppTitle: setAppTitle,
        setLineCount: setLineCount,
        setStatusFile: setStatusFile,
        showWorkspace: showWorkspace,
        setLayout: setLayout,
        setRenderLoading: setRenderLoading,
        setErrorBanner: setErrorBanner,
        showErrorModal: showErrorModal,
        hideErrorModal: hideErrorModal,
        showAddMenu: showAddMenu,
        hideAddMenu: hideAddMenu,
        showUrlModal: showUrlModal,
        hideUrlModal: hideUrlModal,
        submitUrlModal: submitUrlModal,
        renderDiagramTabs: renderDiagramTabs
    };
})();
