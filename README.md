# Canvas Fingerprint Defender

Chrome extension that defeats canvas fingerprinting by injecting deterministic noise into canvas read-back APIs (`toDataURL`, `toBlob`, `getImageData`).

## How it works

- Derives a stable seed from browser properties (or accepts one via `window.__CFD_SEED`)
- Applies ±1 noise to ~1/512 pixels on canvas readback
- Noise is deterministic — same profile always produces the same output
- Alters the canvas hash enough to break cross-site tracking without breaking rendering

## Install

1. Go to `chrome://extensions`
2. Enable **Developer mode**
3. Click **Load unpacked** and select this directory