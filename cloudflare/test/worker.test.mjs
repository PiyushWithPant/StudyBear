import test from "node:test";
import assert from "node:assert/strict";
import worker from "../worker.mjs";

function request(path, body) {
  return new Request(`https://example.test${path}`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "cf-connecting-ip": "192.0.2.1",
      origin: "https://example.test",
    },
    body: JSON.stringify(body),
  });
}

function environment(run) {
  return {
    AI: { run },
    API_LIMITER: { limit: async () => ({ success: true }) },
  };
}

test("embedding request returns vectors from the configured model", async () => {
  const vector = Array(768).fill(0.5);
  const env = environment(async (model, input) => {
    assert.equal(model, "@cf/baai/bge-base-en-v1.5");
    assert.deepEqual(input.text, ["paper"]);
    return { data: [vector] };
  });
  const response = await worker.fetch(request("/api/embed", { texts: ["paper"] }), env);
  assert.equal(response.status, 200);
  assert.deepEqual((await response.json()).vectors, [vector]);
});

test("answer request uses the selected Llama model and returns its response", async () => {
  const env = environment(async (model, input) => {
    assert.equal(model, "@cf/meta/llama-3.3-70b-instruct-fp8-fast");
    assert.match(input.messages[1].content, /Excerpt/);
    return { response: "An answer." };
  });
  const response = await worker.fetch(request("/api/answer", {
    question: "What happened?",
    context: ["Excerpt"],
  }), env);
  assert.equal(response.status, 200);
  assert.equal((await response.json()).answer, "An answer.");
});

test("invalid or oversized inputs are rejected before invoking AI", async () => {
  const env = environment(() => { throw new Error("AI should not run"); });
  for (const [path, body] of [
    ["/api/embed", { texts: ["x".repeat(401)] }],
    ["/api/embed", { texts: Array(17).fill("x") }],
    ["/api/answer", { question: "x".repeat(251), context: ["excerpt"] }],
    ["/api/answer", { question: "question", context: [] }],
  ]) {
    const response = await worker.fetch(request(path, body), env);
    assert.equal(response.status, 400);
  }
});

test("rate limits and provider failures are reported without exposing provider details", async () => {
  const limited = environment(() => { throw new Error("AI should not run"); });
  limited.API_LIMITER.limit = async () => ({ success: false });
  assert.equal((await worker.fetch(request("/api/embed", { texts: ["a"] }), limited)).status, 429);

  const failed = environment(async () => { throw new Error("private provider details"); });
  const response = await worker.fetch(request("/api/embed", { texts: ["a"] }), failed);
  assert.equal(response.status, 503);
  assert.doesNotMatch(JSON.stringify(await response.json()), /private provider details/);
});
