/**
 * exporter.js
 * PNG and SVG export functionality with canvas size safety.
 */

var Exporter = (function() {
    var MAX_CANVAS_PIXELS = 200000000;
    var EXPORT_BG_COLOR = '#141a26';
    var EXPORT_PADDING = 30;

    function inlineComputedStyles(source, target) {
        var props = [
            'fill', 'stroke', 'stroke-width', 'stroke-dasharray',
            'font-family', 'font-size', 'font-weight', 'color', 'opacity',
            'transform', 'text-anchor', 'dominant-baseline', 'filter'
        ];

        var sourceChildren = source.children;
        var targetChildren = target.children;

        for (var i = 0; i < sourceChildren.length; i++) {
            if (sourceChildren[i] && targetChildren[i]) {
                var computed = window.getComputedStyle(sourceChildren[i]);
                props.forEach(function(prop) {
                    var val = computed.getPropertyValue(prop);
                    if (val) targetChildren[i].style.setProperty(prop, val);
                });
                inlineComputedStyles(sourceChildren[i], targetChildren[i]);
            }
        }
    }

    function prepareSvgForExport(svgEl) {
        var clone = svgEl.cloneNode(true);
        clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
        clone.setAttribute('xmlns:xlink', 'http://www.w3.org/1999/xlink');

        svgEl.querySelectorAll('style').forEach(function(s) {
            var styleClone = s.cloneNode(true);
            clone.insertBefore(styleClone, clone.firstChild);
        });

        inlineComputedStyles(svgEl, clone);

        var bbox = svgEl.getBBox();
        var width = bbox.width + EXPORT_PADDING * 2;
        var height = bbox.height + EXPORT_PADDING * 2;

        var bgRect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
        bgRect.setAttribute('x', bbox.x - EXPORT_PADDING);
        bgRect.setAttribute('y', bbox.y - EXPORT_PADDING);
        bgRect.setAttribute('width', width);
        bgRect.setAttribute('height', height);
        bgRect.setAttribute('fill', EXPORT_BG_COLOR);
        clone.insertBefore(bgRect, clone.firstChild);

        var vb = (bbox.x - EXPORT_PADDING) + ' ' + (bbox.y - EXPORT_PADDING) + ' ' + width + ' ' + height;
        clone.setAttribute('viewBox', vb);
        clone.setAttribute('width', width);
        clone.setAttribute('height', height);

        return { clone: clone, width: width, height: height };
    }

    function getMaxSafeScale(width, height) {
        return Math.floor(Math.sqrt(MAX_CANVAS_PIXELS / (width * height)));
    }

    function triggerDownload(url, filename) {
        var a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.click();
    }

    function exportToPNG(svgEl, requestedScale, fileName) {
        return new Promise(function(resolve) {
            var prepared = prepareSvgForExport(svgEl);
            var clone = prepared.clone;
            var width = prepared.width;
            var height = prepared.height;

            var maxSafe = getMaxSafeScale(width, height);
            var scale = Math.min(requestedScale, maxSafe);
            var reduced = scale < requestedScale;

            var svgData = new XMLSerializer().serializeToString(clone);
            var svgBase64 = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svgData)));

            var img = new Image();

            img.onload = function() {
                try {
                    var canvas = document.createElement('canvas');
                    canvas.width = Math.round(width * scale);
                    canvas.height = Math.round(height * scale);
                    var ctx = canvas.getContext('2d');

                    if (!ctx) {
                        resolve({ success: false, scale: scale, reduced: reduced, error: 'Canvas context unavailable' });
                        return;
                    }

                    ctx.fillStyle = EXPORT_BG_COLOR;
                    ctx.fillRect(0, 0, canvas.width, canvas.height);
                    ctx.scale(scale, scale);
                    ctx.drawImage(img, 0, 0, width, height);

                    canvas.toBlob(function(blob) {
                        if (!blob) {
                            try {
                                var dataUrl = canvas.toDataURL('image/png');
                                triggerDownload(dataUrl, fileName + '_' + scale + 'x.png');
                                resolve({ success: true, scale: scale, reduced: reduced, sizeMB: 0 });
                            } catch(e) {
                                resolve({ success: false, scale: scale, reduced: reduced, error: 'Export blocked by browser' });
                            }
                            return;
                        }

                        var url = URL.createObjectURL(blob);
                        triggerDownload(url, fileName + '_' + scale + 'x.png');
                        URL.revokeObjectURL(url);

                        var sizeMB = (blob.size / 1024 / 1024).toFixed(1);
                        resolve({ success: true, scale: scale, reduced: reduced, sizeMB: sizeMB });
                    }, 'image/png', 1.0);

                } catch(e) {
                    resolve({ success: false, scale: scale, reduced: reduced, error: e.message });
                }
            };

            img.onerror = function() {
                resolve({ success: false, scale: scale, reduced: reduced, error: 'Failed to load SVG as image' });
            };

            img.src = svgBase64;
        });
    }

    function exportToSVG(svgEl, fileName) {
        var clone = svgEl.cloneNode(true);
        clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');

        svgEl.querySelectorAll('style').forEach(function(s) {
            var styleEl = document.createElementNS('http://www.w3.org/2000/svg', 'style');
            styleEl.textContent = s.textContent;
            clone.insertBefore(styleEl, clone.firstChild);
        });

        var svgData = new XMLSerializer().serializeToString(clone);
        var blob = new Blob([svgData], { type: 'image/svg+xml' });
        var url = URL.createObjectURL(blob);
        triggerDownload(url, fileName + '.svg');
        URL.revokeObjectURL(url);
    }

    return {
        exportToPNG: exportToPNG,
        exportToSVG: exportToSVG,
        getMaxSafeScale: getMaxSafeScale,
        MAX_CANVAS_PIXELS: MAX_CANVAS_PIXELS
    };
})();
