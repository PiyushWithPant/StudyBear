import test from "node:test";
import assert from "node:assert/strict";
import { onRequest } from "../../functions/api/[[path]].js";

test("Pages forwards the original request and backend response", async () => {
  const request = new Request("https://scholargpt.pages.dev/api/answer", {
    method: "POST",
    headers: { origin: "https://scholargpt.pages.dev" },
    body: "question data",
  });
  const expected = new Response("backend answer", { status: 200 });
  const response = await onRequest({
    request,
    env: { BACKEND: { fetch: async (actual) => {
      assert.equal(actual, request);
      return expected;
    } } },
  });
  assert.equal(response, expected);
});

test("Pages reports a backend connection failure", async () => {
  const response = await onRequest({
    request: new Request("https://scholargpt.pages.dev/api/embed"),
    env: { BACKEND: { fetch: async () => { throw new Error("sensitive details"); } } },
  });
  assert.equal(response.status, 503);
  assert.doesNotMatch(JSON.stringify(await response.json()), /sensitive details/);
});
