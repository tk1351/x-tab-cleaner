(function runXTabCleaner(root) {
  "use strict";

  const cleaner = root.XTabCleaner;

  if (!cleaner || !root.document || !root.MutationObserver) {
    return;
  }

  let scheduled = false;

  function applyCleaner() {
    scheduled = false;
    cleaner.hideRecommendedTabs(root.document);
  }

  function scheduleCleaner() {
    if (scheduled) {
      return;
    }

    scheduled = true;
    const scheduleFrame = root.requestAnimationFrame || root.setTimeout;
    scheduleFrame(applyCleaner);
  }

  cleaner.hideRecommendedTabs(root.document);

  const observer = new root.MutationObserver(scheduleCleaner);
  observer.observe(root.document.documentElement, {
    childList: true,
    characterData: true,
    subtree: true,
  });
})(globalThis);
