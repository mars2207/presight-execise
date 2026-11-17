import { afterEach } from "vitest";
import { cleanup } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

// Vitest globals aren't enabled (tests import `describe`/`it`/`expect` explicitly),
// so @testing-library/react's automatic afterEach cleanup — which detects a global
// `afterEach` — never registers itself. Do it explicitly instead.
afterEach(() => {
  cleanup();
});

// jsdom doesn't implement ResizeObserver; @tanstack/react-virtual and our
// column-count hook both need it. A no-op stub is enough for tests that
// don't assert on live resize behavior.
class ResizeObserverStub {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}

if (typeof globalThis.ResizeObserver === "undefined") {
  globalThis.ResizeObserver = ResizeObserverStub as unknown as typeof ResizeObserver;
}

// jsdom has no real layout engine, so every element reports 0x0. That's fine
// for most components, but @tanstack/react-virtual uses the scroll
// container's measured size to decide how many rows to render — with a
// real 0, it renders none. Give elements a plausible fixed viewport size so
// virtualized lists actually render their rows in tests.
Object.defineProperty(HTMLElement.prototype, "offsetHeight", { configurable: true, value: 800 });
Object.defineProperty(HTMLElement.prototype, "offsetWidth", { configurable: true, value: 1280 });
Object.defineProperty(HTMLElement.prototype, "clientHeight", { configurable: true, value: 800 });
Object.defineProperty(HTMLElement.prototype, "clientWidth", { configurable: true, value: 1280 });
HTMLElement.prototype.getBoundingClientRect = () =>
  ({
    width: 1280,
    height: 800,
    top: 0,
    left: 0,
    bottom: 800,
    right: 1280,
    x: 0,
    y: 0,
    toJSON() {},
  }) as DOMRect;

// jsdom doesn't implement the Popover API (used by UserCard's "+n" hobby
// popover). This minimal stand-in covers what our components use: the
// show/hide/toggle methods, `beforetoggle`/`toggle` events with `newState`,
// declarative `popovertarget` buttons, and hidden-until-open styling (so
// `toBeVisible()` behaves). Open state is tracked via `data-popover-open`.
if (typeof HTMLElement.prototype.showPopover !== "function") {
  const fire = (el: HTMLElement, type: string, newState: "open" | "closed") => {
    const event = new Event(type);
    Object.assign(event, { newState, oldState: newState === "open" ? "closed" : "open" });
    el.dispatchEvent(event);
  };
  const isOpen = (el: HTMLElement) => el.hasAttribute("data-popover-open");

  HTMLElement.prototype.showPopover = function showPopover(this: HTMLElement) {
    if (isOpen(this)) return;
    fire(this, "beforetoggle", "open");
    this.setAttribute("data-popover-open", "");
    fire(this, "toggle", "open");
  };
  HTMLElement.prototype.hidePopover = function hidePopover(this: HTMLElement) {
    if (!isOpen(this)) return;
    fire(this, "beforetoggle", "closed");
    this.removeAttribute("data-popover-open");
    fire(this, "toggle", "closed");
  };
  HTMLElement.prototype.togglePopover = function togglePopover(this: HTMLElement) {
    if (isOpen(this)) this.hidePopover();
    else this.showPopover();
    return isOpen(this);
  };

  document.addEventListener("click", (event) => {
    const invoker = (event.target as Element | null)?.closest?.("[popovertarget]");
    const id = invoker?.getAttribute("popovertarget");
    const target = id ? document.getElementById(id) : null;
    target?.togglePopover();
  });

  const style = document.createElement("style");
  // jsdom's built-in UA sheet already hides `[popover]:not(:popover-open)` with
  // a more specific selector (jsdom ranks it by specificity, not origin), and
  // `:popover-open` can't match our stand-in — so force open ones visible.
  style.textContent = "[popover][data-popover-open] { display: block !important; }";
  document.head.appendChild(style);
}
