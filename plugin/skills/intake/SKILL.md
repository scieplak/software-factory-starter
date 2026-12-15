---
name: intake
description: Turn a business request into a reviewed spec with acceptance criteria, a negative case and a risk class, and list the business decisions the owner must make. Use when someone describes a feature, fix or change they want; this does not build anything.
argument-hint: "[business request]"
---

Turn the request below into a spec. Do not design, plan or implement in this step.

1. Delegate to the `analyst` agent with the request and pointers to the relevant ADRs, specs and product context.
2. Run the risk classifier from the plugin's `bin` directory: `factory-risk --paths <expected paths, one per argument>`. It reads `.factory/risk.json`. If that file is missing, it uses the plugin default. Report the class and the rule that set it. The class predicts gates only. GitHub enforces the real ones.
3. Show the owner the spec, the risk class and the open business questions. Each question gets the options and your recommendation.
4. Stop. Do not continue to delivery until the owner confirms the spec or the request already said to proceed. Answers about audience, budget or visibility are requirements, not permission to build.

Request:
$ARGUMENTS
