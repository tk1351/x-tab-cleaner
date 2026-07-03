interface RecommendedTabTarget {
  elementToHide: HTMLElement;
  tab: HTMLElement;
}

interface XTabCleanerApi {
  FOLLOWING_LABEL: string;
  HIDDEN_ATTRIBUTE: string;
  TABLIST_SELECTOR: string;
  TARGET_LABEL: string;
  findRecommendedTabTarget: (tablist: ParentNode) => RecommendedTabTarget | null;
  getTimelineTabCandidates: (tablist: ParentNode) => HTMLElement[];
  hideRecommendedTabInTablist: (tablist: ParentNode) => boolean;
  hideRecommendedTabs: (documentRoot: ParentNode) => number;
  normalizeVisibleText: (text: string | null | undefined) => string;
}

interface XTabCleanerRoot {
  XTabCleaner?: XTabCleanerApi;
}
