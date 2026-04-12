/**
 * storage.js
 * localStorage auto-save and session restoration.
 * Stores up to MAX_SESSIONS diagram sessions for recovery.
 */

var Storage = (function() {
    var STORAGE_KEY = 'mermaid-viewer-pro-sessions';
    var LAYOUT_KEY = 'mermaid-viewer-pro-layout';
    var MAX_SESSIONS = 10;
    var SESSION_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

    function loadSessions() {
        try {
            var raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) return [];
            var sessions = JSON.parse(raw);
            if (!Array.isArray(sessions)) return [];

            // Filter out expired sessions (older than 24hrs)
            var now = Date.now();
            var valid = sessions.filter(function(s) {
                return s.updatedAt && (now - s.updatedAt) < SESSION_TTL_MS;
            });

            // If some were pruned, persist the cleaned list
            if (valid.length < sessions.length) {
                if (valid.length > 0) {
                    localStorage.setItem(STORAGE_KEY, JSON.stringify(valid));
                } else {
                    localStorage.removeItem(STORAGE_KEY);
                }
            }

            return valid;
        } catch(e) {
            return [];
        }
    }

    function saveSessions(sessions) {
        try {
            var trimmed = sessions.slice(-MAX_SESSIONS);
            localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
        } catch(e) {
            console.warn('localStorage save failed:', e.message);
        }
    }

    function saveSession(session) {
        var sessions = loadSessions();
        var idx = sessions.findIndex(function(s) { return s.id === session.id; });
        session.updatedAt = Date.now();
        if (idx >= 0) {
            sessions[idx] = session;
        } else {
            sessions.push(session);
        }
        saveSessions(sessions);
    }

    function removeSession(id) {
        var sessions = loadSessions().filter(function(s) { return s.id !== id; });
        saveSessions(sessions);
    }

    function clearSessions() {
        try { localStorage.removeItem(STORAGE_KEY); } catch(e) {}
    }

    function saveLayout(layout) {
        try { localStorage.setItem(LAYOUT_KEY, layout); } catch(e) {}
    }

    function loadLayout() {
        try { return localStorage.getItem(LAYOUT_KEY); } catch(e) { return null; }
    }

    function generateId() {
        return 'sess_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 7);
    }

    return {
        loadSessions: loadSessions,
        saveSessions: saveSessions,
        saveSession: saveSession,
        removeSession: removeSession,
        clearSessions: clearSessions,
        saveLayout: saveLayout,
        loadLayout: loadLayout,
        generateId: generateId
    };
})();
