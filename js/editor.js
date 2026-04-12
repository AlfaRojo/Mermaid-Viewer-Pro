/**
 * editor.js
 * Code editor functionality with live rendering support.
 */

var Editor = (function() {
    /**
     * Creates an editor controller bound to a textarea element.
     * @param {HTMLTextAreaElement} textareaEl
     * @param {Object} options
     * @param {Function} options.onChange
     * @param {number} [options.debounceMs=500]
     * @returns {Object} Editor controller
     */
    function createEditor(textareaEl, options) {
        options = options || {};
        var onChange = options.onChange;
        var debounceMs = options.debounceMs || 500;
        var debounceTimer = null;

        function handleInput() {
            clearTimeout(debounceTimer);
            debounceTimer = setTimeout(function() {
                if (onChange) onChange(textareaEl.value);
            }, debounceMs);
        }

        function handleKeydown(e) {
            if (e.key === 'Tab') {
                e.preventDefault();
                var start = textareaEl.selectionStart;
                var end = textareaEl.selectionEnd;
                textareaEl.value =
                    textareaEl.value.substring(0, start) +
                    '    ' +
                    textareaEl.value.substring(end);
                textareaEl.selectionStart = textareaEl.selectionEnd = start + 4;
                handleInput();
            }
        }

        textareaEl.addEventListener('input', handleInput);
        textareaEl.addEventListener('keydown', handleKeydown);

        return {
            setValue: function(value) { textareaEl.value = value; },
            getValue: function() { return textareaEl.value; },
            getLineCount: function() { return (textareaEl.value.match(/\n/g) || []).length + 1; },
            destroy: function() {
                clearTimeout(debounceTimer);
                textareaEl.removeEventListener('input', handleInput);
                textareaEl.removeEventListener('keydown', handleKeydown);
            }
        };
    }

    return { createEditor: createEditor };
})();
