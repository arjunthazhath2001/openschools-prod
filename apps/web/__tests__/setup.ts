import "@testing-library/jest-dom";

// jsdom does not implement window.matchMedia — mock it so components
// that call window.matchMedia() (e.g. Dropdown's touch-device check) don't throw.
Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: (query: string) => ({
    matches:            false,
    media:              query,
    onchange:           null,
    addListener:        () => {},
    removeListener:     () => {},
    addEventListener:   () => {},
    removeEventListener: () => {},
    dispatchEvent:      () => false,
  }),
});
