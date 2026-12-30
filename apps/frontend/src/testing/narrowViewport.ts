/** Every media query stops matching, as `min-width` ones do on a phone. Undone by `jest.restoreAllMocks`. */
export const narrowViewport = () =>
  jest.spyOn(window, "matchMedia").mockImplementation((media) =>
    Object.assign(new EventTarget(), {
      matches: false,
      media,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
    }),
  );
