(function runXTabCleaner(root: XTabCleanerRoot & typeof globalThis) {
  "use strict";

  const cleaner = root.XTabCleaner;

  if (!cleaner || !root.document || !root.MutationObserver) {
    return;
  }

  const activeCleaner = cleaner;
  let scheduled = false;

  function applyCleaner(): void {
    scheduled = false;
    activeCleaner.hideRecommendedTabs(root.document);
  }

  function scheduleCleaner(): void {
    if (scheduled) {
      return;
    }

    scheduled = true;

    if (root.requestAnimationFrame) {
      root.requestAnimationFrame(applyCleaner);
      return;
    }

    root.setTimeout(applyCleaner, 0);
  }

  activeCleaner.hideRecommendedTabs(root.document);

  const observer = new root.MutationObserver(scheduleCleaner);
  observer.observe(root.document.documentElement, {
    childList: true,
    characterData: true,
    subtree: true,
  });
})(globalThis);
