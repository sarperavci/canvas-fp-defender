(function () {
    'use strict';

    if (window.__CFD_LOADED) return;

    function deriveSeed() {
        if (typeof window.__CFD_SEED === 'number') {
            return window.__CFD_SEED >>> 0;
        }

        const parts = [
            navigator.userAgent       || '',
            navigator.language        || '',
            String(screen.width),
            String(screen.height),
            String(screen.colorDepth),
            String(navigator.hardwareConcurrency || 0),
            String(typeof navigator.deviceMemory !== 'undefined'
                   ? navigator.deviceMemory : -1),
        ];
        const str = parts.join('\x1f');

        let h = 0xdeadbeef >>> 0;
        for (let i = 0; i < str.length; i++) {
            h = Math.imul(h ^ str.charCodeAt(i), 0x9e3779b9);
            h ^= h >>> 16;
            h  = Math.imul(h, 0x85ebca6b) >>> 0;
            h ^= h >>> 13;
            h  = Math.imul(h, 0xc2b2ae35) >>> 0;
            h ^= h >>> 16;
        }
        return h >>> 0;
    }

    const SEED = deriveSeed();

    function _hash(x, y) {
        let h = SEED;
        h = Math.imul(h ^ (x * 374761393  | 0), 668265263  | 0);
        h = Math.imul(h ^ (y * 1274126177 | 0), 2246822519 | 0);
        return (h ^ (h >>> 15)) >>> 0;
    }

    function noisyImageData(src, sx, sy) {
        const dst = new ImageData(
            new Uint8ClampedArray(src.data),
            src.width,
            src.height
        );
        const d = dst.data;
        const w = dst.width;
        for (let i = 0; i < d.length; i += 4) {
            const idx = i >>> 2;
            const px  = (idx % w) + (sx | 0);
            const py  = Math.floor(idx / w) + (sy | 0);
            const h   = _hash(px, py);
            if ((h & 0x1FF) !== 0) continue;
            const ch  = (h >>> 8) % 3;
            const dir = (h >>> 10) & 1 ? 1 : -1;
            d[i + ch] += dir;
        }
        return dst;
    }

    const _getImageData = CanvasRenderingContext2D.prototype.getImageData;
    const _toDataURL    = HTMLCanvasElement.prototype.toDataURL;
    const _toBlob       = HTMLCanvasElement.prototype.toBlob;

    CanvasRenderingContext2D.prototype.getImageData = function (sx, sy, sw, sh, settings) {
        const raw = _getImageData.apply(this, arguments);
        try {
            return noisyImageData(raw, sx | 0, sy | 0);
        } catch (_) {
            return raw;
        }
    };

    function noisyDataURL(canvas, type, quality) {
        const w = canvas.width, h = canvas.height;
        if (!w || !h) return _toDataURL.call(canvas, type, quality);

        const off    = document.createElement('canvas');
        off.width    = w;
        off.height   = h;
        const octx   = off.getContext('2d');

        octx.drawImage(canvas, 0, 0);

        const raw   = _getImageData.call(octx, 0, 0, w, h);
        const noisy = noisyImageData(raw, 0, 0);
        octx.putImageData(noisy, 0, 0);

        return _toDataURL.call(off, type, quality);
    }

    HTMLCanvasElement.prototype.toDataURL = function (type, quality) {
        try   { return noisyDataURL(this, type, quality); }
        catch (_) { return _toDataURL.apply(this, arguments); }
    };

    HTMLCanvasElement.prototype.toBlob = function (callback, type, quality) {
        try {
            const w = this.width, h = this.height;
            if (!w || !h) { _toBlob.apply(this, arguments); return; }

            const off  = document.createElement('canvas');
            off.width  = w;
            off.height = h;
            const octx = off.getContext('2d');
            octx.drawImage(this, 0, 0);

            const raw   = _getImageData.call(octx, 0, 0, w, h);
            const noisy = noisyImageData(raw, 0, 0);
            octx.putImageData(noisy, 0, 0);

            _toBlob.call(off, callback, type, quality);
        } catch (_) {
            _toBlob.apply(this, arguments);
        }
    };

    if (typeof OffscreenCanvas !== 'undefined'
        && typeof OffscreenCanvasRenderingContext2D !== 'undefined') {
        const _offGetImageData = OffscreenCanvasRenderingContext2D.prototype.getImageData;
        OffscreenCanvasRenderingContext2D.prototype.getImageData = function (sx, sy, sw, sh) {
            const raw = _offGetImageData.apply(this, arguments);
            try   { return noisyImageData(raw, sx | 0, sy | 0); }
            catch (_) { return raw; }
        };
    }

})();
