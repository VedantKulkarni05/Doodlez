import { test } from "node:test";
import assert from "node:assert/strict";
import { runInNewContext } from "node:vm";
import { normalizeTheme, themeBootstrap, THEME_STORAGE_KEY, getServerTheme, getTheme, setTheme, subscribeTheme, getResolvedTheme, getServerResolvedTheme, subscribeResolvedTheme } from "../src/lib/theme.ts";

test("only explicit light/dark preferences are valid", () => {
  for (const value of [undefined, null, "", "auto", "DARK", {}, 3, "system"]) assert.equal(normalizeTheme(value), "system");
  assert.equal(normalizeTheme("light"), "light");
  assert.equal(normalizeTheme("dark"), "dark");
  assert.equal(getServerTheme(), "system");
});

test("prepaint script restores preference without accessing server APIs", () => {
  for (const preference of ["light", "dark", "system", null, "<script>"]) {
    const dataset = {};
    runInNewContext(themeBootstrap, {
      document: { documentElement: { dataset } },
      localStorage: { getItem(key) { assert.equal(key, THEME_STORAGE_KEY); return preference; } },
    });
    assert.equal(dataset.theme, normalizeTheme(preference));
  }
});

test("blocked storage does not prevent the bootstrap from choosing a safe theme", () => {
  const dataset = {};
  runInNewContext(themeBootstrap, {
    document: { documentElement: { dataset } },
    localStorage: { getItem() { throw new Error("denied"); } },
  });
  assert.equal(dataset.theme, "system");
});

test("theme store synchronizes local changes, external storage events and cleanup", () => {
  const previousDocument = globalThis.document;
  const previousWindow = globalThis.window;
  const dataset = { theme: "system" };
  const values = new Map();
  const target = new globalThis.EventTarget();
  target.localStorage = { setItem(key, value) { values.set(key, value); } };
  globalThis.document = { documentElement: { dataset } };
  globalThis.window = target;
  const storageEvent = (key, newValue) => {
    const event = new globalThis.Event("storage");
    Object.defineProperties(event, { key: { value: key }, newValue: { value: newValue } });
    target.dispatchEvent(event);
  };
  let calls = 0;
  const unsubscribe = subscribeTheme(() => { calls++; });
  try {
    setTheme("dark");
    assert.equal(getTheme(), "dark");
    assert.equal(values.get(THEME_STORAGE_KEY), "dark");
    assert.equal(calls, 1);
    storageEvent("unrelated", "light");
    assert.equal(getTheme(), "dark");
    assert.equal(calls, 1);
    storageEvent(THEME_STORAGE_KEY, "light");
    assert.equal(getTheme(), "light");
    assert.equal(calls, 2);
    storageEvent(null, null);
    assert.equal(getTheme(), "system");
    assert.equal(calls, 3);
    target.localStorage.setItem = () => { throw new Error("blocked"); };
    setTheme("dark");
    assert.equal(getTheme(), "dark");
    assert.equal(calls, 4);
    unsubscribe();
    setTheme("light");
    assert.equal(getTheme(), "light");
    assert.equal(calls, 4);
  } finally {
    unsubscribe();
    if (previousDocument === undefined) delete globalThis.document;
    else globalThis.document = previousDocument;
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
  }
});


test("resolved theme follows system changes and explicit overrides, with listener cleanup", () => {
  const oldDocument = globalThis.document;
  const oldWindow = globalThis.window;
  const dataset = { theme: "system" };
  const target = new globalThis.EventTarget();
  const media = new globalThis.EventTarget();
  media.matches = false;
  target.matchMedia = () => media;
  target.localStorage = { setItem() {} };
  globalThis.document = { documentElement: { dataset } };
  globalThis.window = target;
  let calls = 0;
  const stop = subscribeResolvedTheme(() => { calls++; });
  try {
    assert.equal(getServerResolvedTheme(), "light");
    assert.equal(getResolvedTheme(), "light");
    media.matches = true;
    media.dispatchEvent(new globalThis.Event("change"));
    assert.equal(getResolvedTheme(), "dark");
    assert.equal(calls, 1);
    setTheme("light");
    assert.equal(getResolvedTheme(), "light");
    assert.equal(calls, 2);
    setTheme("system");
    assert.equal(getResolvedTheme(), "dark");
    assert.equal(calls, 3);
    stop();
    media.dispatchEvent(new globalThis.Event("change"));
    setTheme("dark");
    assert.equal(calls, 3);
  } finally {
    stop();
    if (oldDocument === undefined) delete globalThis.document;
    else globalThis.document = oldDocument;
    if (oldWindow === undefined) delete globalThis.window;
    else globalThis.window = oldWindow;
  }
});
