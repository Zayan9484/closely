/**
 * The single switch between preview mode (sample data, nothing connected)
 * and real mode. Every preview-aware code path must call this helper rather
 * than checking for itself.
 */
export function isPreviewMode(): boolean {
  // Milestone 1.5: nothing is connected yet, so the app always runs in preview.
  return true;
}
