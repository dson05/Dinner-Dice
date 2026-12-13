const { test, mock } = require("node:test");
const assert = require("node:assert/strict");
const { once } = require("node:events");
const mongoose = require("mongoose");
const Recipe = require("../models/Recipe");
const mealApi = require("../mealApi");

test("browser-specific save, retrieve, and remove flow", async t => {
  const meal = { mealId: "12345", name: "Pasta & vegetables", area: "Italian", category: "Pasta", image: "https://example.com/pasta.jpg", ingredients: ["1 cup pasta"], instructions: "Boil pasta.\nServe." };
  let rows = [];
  let apiAvailable = true;
  function matches(row, filter) {
    assert.ok(filter.deviceId, "Every database read/delete must be scoped to this browser");
    return Object.entries(filter).every(([key, value]) => value?.$in ? value.$in.includes(row[key]) : String(row[key]) === String(value));
  }
  mock.method(mealApi, "getMeals", async () => {
    assert.ok(apiAvailable, "Saved recipes must not require the API");
    return [meal];
  });
  mock.method(Recipe, "find", filter => {
    const query = { select() { return this; }, sort() { return this; }, async lean() { return rows.filter(row => matches(row, filter)); } };
    return query;
  });
  mock.method(Recipe, "findOne", filter => ({ async lean() { return rows.find(row => matches(row, filter)) || null; } }));
  mock.method(Recipe, "exists", async filter => rows.some(row => matches(row, filter)));
  mock.method(Recipe, "create", async data => {
    const document = new Recipe(data);
    await document.validate();
    if (rows.some(row => row.deviceId === data.deviceId && row.mealId === data.mealId)) {
      throw Object.assign(new Error("duplicate"), { code: 11000 });
    }
    rows.push({ ...data, _id: new mongoose.Types.ObjectId().toString() });
  });
  mock.method(Recipe, "findOneAndDelete", async filter => {
    const row = rows.find(row => matches(row, filter));
    if (row) rows = rows.filter(item => item !== row);
    return row;
  });
  const app = require("../server");
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => { server.closeAllConnections(); server.close(); mock.restoreAll(); });
  const base = `http://127.0.0.1:${server.address().port}`;
  async function request(path, cookie, body) {
    return fetch(base + path, {
      method: body === undefined ? "GET" : "POST", redirect: "manual",
      headers: { ...(cookie ? { Cookie: cookie } : {}), ...(body !== undefined ? { "Content-Type": "application/x-www-form-urlencoded" } : {}) }, body
    });
  }
  const a = await request("/");
  const b = await request("/");
  const cookieA = a.headers.get("set-cookie").split(";")[0];
  const cookieB = b.headers.get("set-cookie").split(";")[0];

  await t.test("anonymous persistent cookies and per-list unique index", async () => {
    assert.notEqual(cookieA, cookieB);
    assert.match(a.headers.get("set-cookie"), /HttpOnly/);
    assert.match(a.headers.get("set-cookie"), /SameSite=Lax/);
    assert.equal(a.headers.get("cache-control"), "private, no-store");
    assert.ok(Recipe.schema.indexes().some(([keys, options]) => keys.deviceId === 1 && keys.mealId === 1 && options.unique));
    assert.equal(Recipe.schema.path("pickedBy"), undefined);
    assert.equal(Recipe.schema.path("note"), undefined);
  });
  await t.test("save directly from search without any personal fields", async () => {
    const result = await request("/saved/12345", cookieA, "q=pasta");
    assert.equal(result.status, 303);
    assert.equal(result.headers.get("location"), "/?q=pasta&message=added");
    const html = await (await request("/?q=pasta&message=added", cookieA)).text();
    assert.doesNotMatch(html, /Recipe saved!/);
    assert.match(html, /<span>Saved<\/span>/);
    assert.doesNotMatch(html, /pickedBy|Choose who/);
  });
  await t.test("different browsers can save the same recipe independently", async () => {
    const other = await (await request("/?q=pasta", cookieB)).text();
    assert.match(other, /<span>Save recipe<\/span>/);
    assert.equal((await request("/saved/12345", cookieB, "")).status, 303);
    assert.equal(rows.length, 2);
    const duplicate = await request("/saved/12345", cookieA, "q=pasta");
    assert.match(duplicate.headers.get("location"), /message=duplicate/);
    assert.equal(rows.length, 2);
  });
  await t.test("saved pages retrieve full stored recipes without the API", async () => {
    apiAvailable = false;
    const html = await (await request(`/saved/${rows[0]._id}`, cookieA)).text();
    assert.match(html, /1 cup pasta/);
    assert.match(html, /Boil pasta/);
    assert.match(await (await request("/saved", cookieA)).text(), /Pasta &amp; vegetables/);
  });
  await t.test("a browser cannot open or delete another browser's recipe", async () => {
    const id = rows[0]._id;
    assert.equal((await request(`/saved/${id}`, cookieB)).status, 404);
    assert.equal((await request(`/saved/${id}/delete`, cookieB, "")).status, 404);
    assert.equal(rows.length, 2);
  });
  await t.test("removal affects only the current browser", async () => {
    assert.equal((await request(`/saved/${rows[0]._id}/delete`, cookieA, "")).status, 303);
    assert.equal(rows.length, 1);
    assert.match(await (await request("/saved", cookieA)).text(), /No saved recipes yet/);
    assert.match(await (await request("/saved", cookieB)).text(), /Pasta &amp; vegetables/);
  });
  await t.test("missing/cleared cookie starts an empty list and saving requires cookies", async () => {
    assert.match(await (await request("/saved")).text(), /No saved recipes yet/);
    assert.equal((await request("/saved/12345", "", "")).status, 400);
    assert.equal((await request("/saved/12345", "dinner_dice_device=invalid", "")).status, 400);
  });
});
