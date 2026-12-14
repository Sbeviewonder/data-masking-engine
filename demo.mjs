import {maskExamples, maskRequest, simulateProvider, restore, modelCost} from "./masking.mjs";

const input = maskExamples.find(example => example.language === (process.argv[2] ?? "en"));
if (!input) throw new Error("Choose en or fr.");
const {payload, tokens} = maskRequest(input.input, input.context, "strict");
const providerReply = simulateProvider(payload, input.language);
console.log(JSON.stringify({
  input: input.input,
  retrievedContext: input.context,
  providerPayload: payload,
  providerReply,
  userReply: restore(providerReply, tokens),
  exampleRequestCostUSD: modelCost(12000, 500, [1, 4])
}, null, 2));
