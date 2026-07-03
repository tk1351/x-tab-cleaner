import assert from "node:assert/strict";
import test from "node:test";
import "../dist/timeline-tabs.js";

const cleaner = (globalThis as XTabCleanerRoot).XTabCleaner;

if (!cleaner) {
  throw new Error("XTabCleaner API was not attached to globalThis.");
}

const cleanerApi = cleaner;

type TestAttributes = Record<string, string>;

interface TestStyleDeclaration {
  getPropertyPriority(name: string): string;
  getPropertyValue(name: string): string;
  setProperty(name: string, value: string, priority?: string): void;
}

class FakeStyle {
  private readonly values = new Map<string, { priority: string; value: string }>();

  setProperty(name: string, value: string, priority = ""): void {
    this.values.set(name, { value, priority });
  }

  getPropertyValue(name: string): string {
    return this.values.get(name)?.value || "";
  }

  getPropertyPriority(name: string): string {
    return this.values.get(name)?.priority || "";
  }
}

class FakeElement {
  readonly attributes: Map<string, string>;
  readonly children: FakeElement[] = [];
  readonly ownText: string;
  readonly style: TestStyleDeclaration = new FakeStyle();
  readonly tagName: string;
  parentElement: FakeElement | null = null;

  constructor(
    tagName: string,
    attributes: TestAttributes = {},
    children: readonly FakeElement[] = [],
    text = "",
  ) {
    this.tagName = tagName.toLowerCase();
    this.attributes = new Map(Object.entries(attributes));
    this.ownText = text;

    children.forEach((child) => this.appendChild(child));
  }

  appendChild(child: FakeElement): void {
    child.parentElement = this;
    this.children.push(child);
  }

  get textContent(): string {
    return `${this.ownText}${this.children.map((child) => child.textContent).join("")}`;
  }

  getAttribute(name: string): string | null {
    return this.attributes.get(name) || null;
  }

  setAttribute(name: string, value: string): void {
    this.attributes.set(name, value);
  }

  contains(candidate: FakeElement): boolean {
    if (candidate === this) {
      return true;
    }

    return this.children.some((child) => child.contains(candidate));
  }

  closest(selector: string): FakeElement | null {
    if (matchesSimpleSelector(this, selector)) {
      return this;
    }

    let current = this.parentElement;
    while (current) {
      if (matchesSimpleSelector(current, selector)) {
        return current;
      }

      current = current.parentElement;
    }

    return null;
  }

  querySelectorAll(selector: string): FakeElement[] {
    if (selector === cleanerApi.TABLIST_SELECTOR) {
      return collectDescendants(this).filter((element) => {
        return (
          element.tagName === "div" &&
          element.getAttribute("role") === "tablist" &&
          element.getAttribute("data-testid") === "ScrollSnap-List"
        );
      });
    }

    if (selector === ':scope > [role="presentation"] > [role="tab"]') {
      return this.children.flatMap((child) => {
        if (child.getAttribute("role") !== "presentation") {
          return [];
        }

        return child.children.filter((grandchild) => grandchild.getAttribute("role") === "tab");
      });
    }

    if (selector === ':scope > [role="tab"]') {
      return this.children.filter((child) => child.getAttribute("role") === "tab");
    }

    throw new Error(`Unsupported test selector: ${selector}`);
  }
}

function asParentNode(element: FakeElement): ParentNode {
  return element as unknown as ParentNode;
}

function matchesSimpleSelector(element: FakeElement, selector: string): boolean {
  const roleMatch = selector.match(/^\[role="([^"]+)"\]$/);

  if (roleMatch) {
    return element.getAttribute("role") === roleMatch[1];
  }

  return false;
}

function collectDescendants(element: FakeElement): FakeElement[] {
  return element.children.flatMap((child) => [child, ...collectDescendants(child)]);
}

function div(
  attributes: TestAttributes = {},
  children: readonly FakeElement[] = [],
  text = "",
): FakeElement {
  return new FakeElement("div", attributes, children, text);
}

function tab(label: string, attributes: TestAttributes = {}): FakeElement {
  return div({ role: "tab", ...attributes }, [], label);
}

function wrappedTab(label: string, attributes: TestAttributes = {}): FakeElement {
  return div({ role: "presentation" }, [tab(label, attributes)]);
}

function timelineTablist(children: readonly FakeElement[]): FakeElement {
  return div(
    {
      role: "tablist",
      "data-testid": "ScrollSnap-List",
    },
    children,
  );
}

test("normalizes visible text by trimming and collapsing whitespace", () => {
  assert.equal(cleanerApi.normalizeVisibleText("  おす\nす\tめ  "), "おす す め");
});

test("hides the presentation wrapper for the single recommended home timeline tab", () => {
  const recommendedWrapper = wrappedTab("おすすめ", {
    "aria-selected": "false",
    tabindex: "-1",
  });
  const tablist = timelineTablist([
    recommendedWrapper,
    wrappedTab("フォロー中", { "aria-selected": "true", tabindex: "0" }),
  ]);

  assert.equal(cleanerApi.hideRecommendedTabInTablist(asParentNode(tablist)), true);
  assert.equal(recommendedWrapper.getAttribute(cleanerApi.HIDDEN_ATTRIBUTE), "true");
  assert.equal(recommendedWrapper.style.getPropertyValue("display"), "none");
  assert.equal(recommendedWrapper.style.getPropertyPriority("display"), "important");
});

test("does not hide unrelated recommendation text outside the scoped timeline tablist", () => {
  const recommendationArea = div({}, [], "おすすめユーザー");
  const documentRoot = div({}, [recommendationArea]);

  assert.equal(cleanerApi.hideRecommendedTabs(asParentNode(documentRoot)), 0);
  assert.equal(recommendationArea.getAttribute(cleanerApi.HIDDEN_ATTRIBUTE), null);
});

test("does nothing when the expected following tab is missing", () => {
  const recommendedWrapper = wrappedTab("おすすめ");
  const tablist = timelineTablist([recommendedWrapper, wrappedTab("通知")]);

  assert.equal(cleanerApi.hideRecommendedTabInTablist(asParentNode(tablist)), false);
  assert.equal(recommendedWrapper.getAttribute(cleanerApi.HIDDEN_ATTRIBUTE), null);
});

test("does nothing when there are multiple exact recommended tabs in the tablist", () => {
  const firstRecommended = wrappedTab("おすすめ");
  const secondRecommended = wrappedTab("おすすめ");
  const tablist = timelineTablist([firstRecommended, secondRecommended, wrappedTab("フォロー中")]);

  assert.equal(cleanerApi.hideRecommendedTabInTablist(asParentNode(tablist)), false);
  assert.equal(firstRecommended.getAttribute(cleanerApi.HIDDEN_ATTRIBUTE), null);
  assert.equal(secondRecommended.getAttribute(cleanerApi.HIDDEN_ATTRIBUTE), null);
});

test("does not treat partial labels as the target recommended tab", () => {
  const userRecommendations = wrappedTab("おすすめユーザー");
  const tablist = timelineTablist([userRecommendations, wrappedTab("フォロー中")]);

  assert.equal(cleanerApi.hideRecommendedTabInTablist(asParentNode(tablist)), false);
  assert.equal(userRecommendations.getAttribute(cleanerApi.HIDDEN_ATTRIBUTE), null);
});
