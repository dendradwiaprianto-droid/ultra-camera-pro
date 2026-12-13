# Ultra Camera Pro — Liquid Glass PWA

## Run
Camera access requires a secure context:
- Deploy this folder to an HTTPS host, or
- Run locally with a development server (localhost is treated as secure).

Do not open `index.html` as a `file://` URL; browser camera permission will not work.

## Install on Android
1. Host the folder on HTTPS (for example, GitHub Pages).
2. Open the site in Chrome on Android.
3. Allow camera and microphone permissions.
4. Open Chrome menu → **Install app** or **Add to Home screen**.

## Included
- Live rear/front camera preview
- Photo capture and WebM video recording
- Zoom with native camera zoom constraints where available, otherwise preview scaling
- Tap-to-focus UI and exposure compensation where supported
- Torch toggle where supported
- Orientation level indicator, rule-of-thirds grid
- Liquid Glass responsive controls and style adjustments

## Browser limitations
A web app cannot guarantee access to every physical lens or native camera feature. RAW, ProRes, Live Photo, native gallery integration, computational night mode, depth segmentation, and hardware-specific lens switching require a native Android implementation and device-specific camera APIs. Downloads are saved through the browser rather than directly into a native gallery database.
