# Data Masking Engine for AI Workflows

A runnable demonstration of the provider boundary in a privacy-conscious model gateway. A single request-scoped registry covers both the user's message and retrieved context. The upstream simulator receives only the masked JSON, and the local process restores known placeholders in the user-facing reply.

```powershell
node demo.mjs en
node demo.mjs fr
node --test
```

Inspect the original request, retrieved context, provider payload, simulated provider response, and restored reply in order. The strict mode also masks synthetic quote references. The cost helper prices input and output tokens separately against a supplied rate card.

The fixtures are fictional. This offline reproduction uses preset bilingual detection rules and a deterministic provider. It demonstrates scoped restoration and payload inspection. Broader entity detection, request logging, model behavior, and deployment controls require separate validation.

[Case study](https://sbeviewonder.github.io/case-studies/privacy-and-cost.html) · [Masking playground](https://sbeviewonder.github.io/demos.html#masking) · [Cost controls](https://sbeviewonder.github.io/demos.html#cost)
