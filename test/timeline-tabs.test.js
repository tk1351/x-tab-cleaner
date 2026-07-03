const assert = require("node:assert/strict");
const test = require("node:test");
const cleaner = require("../src/timeline-tabs");

class FakeStyle {
  constructor() {
    this.values = new Map();
  }

  setProperty(name, value, priority) {
    this.values.set(name, { value, priority });
  }

  getPropertyValue(name) {
    return this.values.get(name)?.value || "";
  }

  getPropertyPriority(name) {
    return this.values.get(name)?.priority || "";
  }
}

class FakeElement {
  constructor(tagName, attributes = {}, children = [], text = "") {
    this.tagName = tagName.toLowerCase();
    this.attributes = new Map(Object.entries(attributes));
    this.children = [];
    this.parentElement = null;
    this.ownText = text;
    this.style = new FakeStyle();

    children.forEach((child) => this.appendChild(child));
  }

  appendChild(child) {
    child.parentElement = this;
    this.children.push(child);
  }

  get textContent() {
    return `${this.ownText}${this.children.map((child) => child.textContent).join("")}`;
  }

  getAttribute(name) {
    return this.attributes.get(name) || null;
  }

  setAttribute(name, value) {
    this.attributes.set(name, value);
  }

  contains(candidate) {
    if (candidate === this) {
      return true;
    }

    return this.children.some((child) => child.contains(candidate));
  }

  closest(selector) {
    let current = this;

    while (current) {
      if (matchesSimpleSelector(current, selector)) {
        return current;
      }

      current = current.parentElement;
    }

    return null;
  }

  querySelectorAll(selector) {
    if (selector === cleaner.TABLIST_SELECTOR) {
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

function matchesSimpleSelector(element, selector) {
  const roleMatch = selector.match(/^\[role="([^"]+)"\]$/);

  if (roleMatch) {
    return element.getAttribute("role") === roleMatch[1];
  }

  return false;
}

function collectDescendants(element) {
  return element.children.flatMap((child) => [child, ...collectDescendants(child)]);
}

function div(attributes = {}, children = [], text = "") {
  return new FakeElement("div", attributes, children, text);
}

function tab(label, attributes = {}) {
  return div({ role: "tab", ...attributes }, [], label);
}

function wrappedTab(label, attributes = {}) {
  return div({ role: "presentation" }, [tab(label, attributes)]);
}

function timelineTablist(children) {
  return div(
    {
      role: "tablist",
      "data-testid": "ScrollSnap-List",
    },
    children,
  );
}

test("normalizes visible text by trimming and collapsing whitespace", () => {
  assert.equal(cleaner.normalizeVisibleText("  おす\nす\tめ  "), "おす す め");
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

  assert.equal(cleaner.hideRecommendedTabInTablist(tablist), true);
  assert.equal(recommendedWrapper.getAttribute(cleaner.HIDDEN_ATTRIBUTE), "true");
  assert.equal(recommendedWrapper.style.getPropertyValue("display"), "none");
  assert.equal(recommendedWrapper.style.getPropertyPriority("display"), "important");
});

test("does not hide unrelated recommendation text outside the scoped timeline tablist", () => {
  const recommendationArea = div({}, [], "おすすめユーザー");
  const documentRoot = div({}, [recommendationArea]);

  assert.equal(cleaner.hideRecommendedTabs(documentRoot), 0);
  assert.equal(recommendationArea.getAttribute(cleaner.HIDDEN_ATTRIBUTE), null);
});

test("does nothing when the expected following tab is missing", () => {
  const recommendedWrapper = wrappedTab("おすすめ");
  const tablist = timelineTablist([recommendedWrapper, wrappedTab("通知")]);

  assert.equal(cleaner.hideRecommendedTabInTablist(tablist), false);
  assert.equal(recommendedWrapper.getAttribute(cleaner.HIDDEN_ATTRIBUTE), null);
});

test("does nothing when there are multiple exact recommended tabs in the tablist", () => {
  const firstRecommended = wrappedTab("おすすめ");
  const secondRecommended = wrappedTab("おすすめ");
  const tablist = timelineTablist([
    firstRecommended,
    secondRecommended,
    wrappedTab("フォロー中"),
  ]);

  assert.equal(cleaner.hideRecommendedTabInTablist(tablist), false);
  assert.equal(firstRecommended.getAttribute(cleaner.HIDDEN_ATTRIBUTE), null);
  assert.equal(secondRecommended.getAttribute(cleaner.HIDDEN_ATTRIBUTE), null);
});

test("does not treat partial labels as the target recommended tab", () => {
  const userRecommendations = wrappedTab("おすすめユーザー");
  const tablist = timelineTablist([userRecommendations, wrappedTab("フォロー中")]);

  assert.equal(cleaner.hideRecommendedTabInTablist(tablist), false);
  assert.equal(userRecommendations.getAttribute(cleaner.HIDDEN_ATTRIBUTE), null);
});
