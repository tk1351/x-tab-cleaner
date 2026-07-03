(function attachTimelineTabs(root) {
  "use strict";

  const HIDDEN_ATTRIBUTE = "data-x-tab-cleaner-hidden";
  const TABLIST_SELECTOR = 'div[role="tablist"][data-testid="ScrollSnap-List"]';
  const TARGET_LABEL = "おすすめ";
  const FOLLOWING_LABEL = "フォロー中";

  function normalizeVisibleText(text) {
    return String(text || "").replace(/\s+/g, " ").trim();
  }

  function getElementText(element) {
    return normalizeVisibleText(element && element.textContent);
  }

  function getTimelineTabCandidates(tablist) {
    const presentationTabs = Array.from(
      tablist.querySelectorAll(':scope > [role="presentation"] > [role="tab"]'),
    );

    if (presentationTabs.length > 0) {
      return presentationTabs;
    }

    return Array.from(tablist.querySelectorAll(':scope > [role="tab"]'));
  }

  function hasExpectedTimelineTabs(tabs) {
    const labels = tabs.map(getElementText);
    return labels.includes(TARGET_LABEL) && labels.includes(FOLLOWING_LABEL);
  }

  function findRecommendedTabTarget(tablist) {
    const tabs = getTimelineTabCandidates(tablist);

    if (!hasExpectedTimelineTabs(tabs)) {
      return null;
    }

    const matches = tabs.filter((tab) => getElementText(tab) === TARGET_LABEL);

    if (matches.length !== 1) {
      return null;
    }

    const tab = matches[0];
    const wrapper = tab.closest('[role="presentation"]');

    return {
      tab,
      elementToHide: wrapper && tablist.contains(wrapper) ? wrapper : tab,
    };
  }

  function hideRecommendedTabInTablist(tablist) {
    const target = findRecommendedTabTarget(tablist);

    if (!target) {
      return false;
    }

    target.elementToHide.setAttribute(HIDDEN_ATTRIBUTE, "true");
    target.elementToHide.style.setProperty("display", "none", "important");
    return true;
  }

  function hideRecommendedTabs(documentRoot) {
    const tablists = Array.from(documentRoot.querySelectorAll(TABLIST_SELECTOR));
    return tablists.reduce((hiddenCount, tablist) => {
      return hiddenCount + (hideRecommendedTabInTablist(tablist) ? 1 : 0);
    }, 0);
  }

  const api = {
    FOLLOWING_LABEL,
    HIDDEN_ATTRIBUTE,
    TABLIST_SELECTOR,
    TARGET_LABEL,
    findRecommendedTabTarget,
    getTimelineTabCandidates,
    hideRecommendedTabInTablist,
    hideRecommendedTabs,
    normalizeVisibleText,
  };

  root.XTabCleaner = api;

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : window);
