---
'@zucker-framework/ai': patch
---

`executeLangChainStructured` with `method: 'functionCalling'` binds the result tool itself, streams the reply and parses the complete tool arguments. LangChain's Anthropic output parser read the tool input from the first stream chunk, which is still empty, so streamed Claude structured output always failed with `Failed to parse. Text: ""`. Truncated arguments are now a parse failure that reaches the caller's single repair attempt instead of being accepted as a smaller object.
