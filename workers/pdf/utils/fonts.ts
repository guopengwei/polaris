let fontsReady = false;

// Keep this explicit hook so we can swap to custom font registration later
// without touching the renderer call sites.
export function ensurePdfFontsRegistered() {
  if (fontsReady) {
    return;
  }
  fontsReady = true;
}
