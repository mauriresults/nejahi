import test from "node:test";
import assert from "node:assert/strict";
import { ensureNavigation, pushNavigation, backNavigation, navigationEntry } from "../lib/navigationHistory.mjs";
test("navigation preserves history metadata, same-path steps, back, forward and deduplication", () => {
  const stack = [{ state: { __NA: true, tree: "next" }, url: "https://example.test/" }];
  let index = 0;
  globalThis.location = new URL(stack[0].url);
  const update = () => { globalThis.location = new URL(stack[index].url); };
  globalThis.history = {
    get state() { return stack[index].state; },
    replaceState(state, _, url) { stack[index] = {state,url:new URL(url, location.href).href}; update(); },
    pushState(state, _, url) { stack.splice(index+1); stack.push({state,url:new URL(url, location.href).href}); index++; update(); },
    back() { if(index) index--; update(); },
    forward() { if(index+1<stack.length) index++; update(); }
  };
  try {
    const home = ensureNavigation();
    assert.equal(backNavigation(), false);
    const year = pushNavigation("/#year-2025", {view:"year"});
    assert.equal(history.state.__NA,true);
    assert.equal(year.parent.id,home.id);
    assert.equal(pushNavigation("/#year-2025",{view:"year"}).id,year.id);
    const exam = pushNavigation("/#bac-2025",{view:"exam"});
    const result = pushNavigation("/#result",{view:"result"});
    assert.equal(backNavigation(),true);
    assert.equal(navigationEntry().id,exam.id);
    history.forward();
    assert.equal(navigationEntry().id,result.id);
    assert.equal(backNavigation("/"),false);
    const panel = pushNavigation("/#result",{view:"result",panel:"details"});
    assert.notEqual(panel.id,result.id);
    assert.equal(backNavigation(),true);
    assert.equal(navigationEntry().id,result.id);
    assert.equal(pushNavigation("/#result",{view:"result"}, {force:true}).parent.id,result.id);
  } finally { delete globalThis.history; delete globalThis.location; }
});
