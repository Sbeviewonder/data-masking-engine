import test from "node:test";
import assert from "node:assert/strict";
import {maskExamples, maskRequest, simulateProvider, restore, modelCost} from "./masking.mjs";

for (const example of maskExamples) {
  test(example.language + " masking round trip and provider boundary", () => {
    const {payload, tokens} = maskRequest(example.input, example.context, "strict");
    const serialized = JSON.stringify(payload);
    assert.equal(tokens.size, 4);
    for (const [token, raw] of tokens) {
      assert.ok(serialized.includes(token));
      assert.ok(!serialized.includes(raw));
    }
    const reply = restore(simulateProvider(payload, example.language), tokens);
    for (const raw of tokens.values()) assert.ok(reply.includes(raw));
    assert.equal(restore("__EMAIL_99__", tokens), "__EMAIL_99__");
  });
}

test("request cost uses separate input and output prices", () => {
  assert.equal(modelCost(12000, 500, [1, 4]), 0.014);
});
