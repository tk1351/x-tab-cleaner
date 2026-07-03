(function attachTimelineTabs(root: XTabCleanerRoot) {
  "use strict";

  const HIDDEN_ATTRIBUTE = "data-x-tab-cleaner-hidden";
  const TABLIST_SELECTOR = 'div[role="tablist"][data-testid="ScrollSnap-List"]';
  const TARGET_LABEL = "おすすめ";
  const FOLLOWING_LABEL = "フォロー中";

  function normalizeVisibleText(text: string | null | undefined): string {
    return String(text || "")
      .replace(/\s+/g, " ")
      .trim();
  }

  function getElementText(element: Element | null): string {
    return normalizeVisibleText(element && element.textContent);
  }

  function getTimelineTabCandidates(tablist: ParentNode): HTMLElement[] {
    const presentationTabs = Array.from(
      tablist.querySelectorAll<HTMLElement>(':scope > [role="presentation"] > [role="tab"]'),
    );

    if (presentationTabs.length > 0) {
      return presentationTabs;
    }

    return Array.from(tablist.querySelectorAll<HTMLElement>(':scope > [role="tab"]'));
  }

  function hasExpectedTimelineTabs(tabs: readonly HTMLElement[]): boolean {
    const labels = tabs.map(getElementText);
    return labels.includes(TARGET_LABEL) && labels.includes(FOLLOWING_LABEL);
  }

  function isHTMLElement(element: Element | null): element is HTMLElement {
    return element !== null && "style" in element;
  }

  function findRecommendedTabTarget(tablist: ParentNode): RecommendedTabTarget | null {
    const tabs = getTimelineTabCandidates(tablist);

    if (!hasExpectedTimelineTabs(tabs)) {
      return null;
    }

    const matches = tabs.filter((tab) => getElementText(tab) === TARGET_LABEL);

    if (matches.length !== 1) {
      return null;
    }

    const tab = matches[0];

    if (!tab) {
      return null;
    }

    const wrapper = tab.closest('[role="presentation"]');
    const elementToHide = isHTMLElement(wrapper) && tablist.contains(wrapper) ? wrapper : tab;

    return {
      tab,
      elementToHide,
    };
  }

  function hideRecommendedTabInTablist(tablist: ParentNode): boolean {
    const target = findRecommendedTabTarget(tablist);

    if (!target) {
      return false;
    }

    target.elementToHide.setAttribute(HIDDEN_ATTRIBUTE, "true");
    target.elementToHide.style.setProperty("display", "none", "important");
    return true;
  }

  function hideRecommendedTabs(documentRoot: ParentNode): number {
    const tablists = Array.from(documentRoot.querySelectorAll(TABLIST_SELECTOR));
    return tablists.reduce((hiddenCount, tablist) => {
      return hiddenCount + (hideRecommendedTabInTablist(tablist) ? 1 : 0);
    }, 0);
  }

  const api: XTabCleanerApi = {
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
})(globalThis as XTabCleanerRoot);
