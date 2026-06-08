// Granite extraction wrapper — Phase 2 (I/O, not unit-tested).
//
// Calls IBM Granite to extract structured continuity data from prose.
// Must return the GraniteExtraction shape documented in prose-adapter.js
// ({ units: [...] }).
//
// IMPLEMENT IN IBM BOB:
//   - Read GRANITE_API_KEY / endpoint from env (do NOT hardcode secrets).
//   - Send `text` with a schema-constrained prompt instructing Granite to
//     return ONLY JSON matching the GraniteExtraction shape.
//   - Parse + return the JSON. Throw on malformed output.
// Smoke-test manually with a real chapter; this is not in the unit suite.
export async function graniteExtract(text) {
  throw new Error('not implemented');
}
