// react-dom needs DOM globals before @testing-library/react loads, so this runs
// as a preload — see `[test] preload` in the bunfig.toml of every package
// that runs React tests.
import { GlobalRegistrator } from "@happy-dom/global-registrator";
// node:timers copies globalThis.setTimeout when first loaded. Loading it before
// register() and before any test pins Bun's own timers, whose refresh()
// engine.io calls, rather than happy-dom's or a test's stub.
import "node:timers";

GlobalRegistrator.register();

// happy-dom has no Web Animations API; a no-op stands in for animations that
// only decorate, such as a hint's bob.
if (!("animate" in Element.prototype)) {
  Object.defineProperty(Element.prototype, "animate", {
    value: () => ({ cancel: () => {}, finished: Promise.resolve() }),
  });
}

// A failed matcher prints what it received, and bun's default inspection of a
// node walks its document, window and React fibers: megabytes of text and
// seconds of CPU, enough to carry a waitFor retry past the test timeout.
Object.defineProperty(Node.prototype, Bun.inspect.custom, {
  value(this: Node) {
    return this instanceof Element ? this.outerHTML : this.nodeName;
  },
});

// Vite resolves image imports: a plain one to a URL, `?as=picture` to the
// descriptor vite-imagetools builds. Bun hands back the file path for both.
Bun.plugin({
  name: "image-imports",
  setup(build) {
    build.onLoad({ filter: /\.(avif|jpeg|jpg|png|webp)(\?|$)/ }, (args) => ({
      contents: args.path.includes("as=picture")
        ? 'export default { sources: {}, img: { src: "data:,", w: 1, h: 1 } };'
        : 'export default "data:,";',
      loader: "js",
    }));
  },
});

// Testing Library's own auto-cleanup registers only in the first file to
// import it, since bun shares one module cache across the run. Registered
// before the spy restore so unmount effects still see the test's spies.
const { cleanup } = await import("@testing-library/react/pure");
afterEach(cleanup);

// A spy or stored value left standing reaches every later test file, so it is
// reset here rather than per file. Set either up in `beforeEach`: one from
// `beforeAll` or file scope is gone after the file's first test.
afterEach(() => {
  jest.restoreAllMocks();
  localStorage.clear();
  sessionStorage.clear();
  if (!Reflect.deleteProperty(navigator, "clipboard")) {
    throw new Error(
      "navigator.clipboard was stubbed without configurable: true",
    );
  }
});

// bun's fake timers patch the real setTimeout in place, and useRealTimers
// leaves their `clock` marker on it. Testing Library reads that marker as fake
// timers still running, so every later waitFor throws. Resetting timers also
// clears setSystemTime, so fake timers and a mocked clock go in `beforeEach`.
afterEach(() => {
  jest.useRealTimers();
  Reflect.deleteProperty(setTimeout, "clock");
});
