import '@testing-library/jest-dom/vitest';

// jsdom lacks matchMedia — TDS and other responsive libs expect it to exist.
// Stub with a no-op implementation so component tests don't crash.
if (typeof window !== 'undefined' && !window.matchMedia) {
  window.matchMedia = (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  });
}
