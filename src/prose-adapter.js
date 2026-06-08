// Prose adapter — Phase 2.
//
// Turns a prose manuscript into the shared timeline model, reusing the same
// { entities, beats, facts } shape the script adapter produces.
//
// The Granite extraction is INJECTED so this stays unit-testable:
//   parseProse(text, { extract })
//     extract: async (text) => GraniteExtraction   (defaults to graniteExtract)
//
// GraniteExtraction shape (what Granite must return as JSON):
//   {
//     units: [
//       {
//         label,            // chapter/section label, e.g. "Chapter 1"
//         summary,          // one-line summary
//         chron,            // number | null — chronological position (year/day)
//         flashback,        // boolean (optional, default false)
//         facts: [          // facts asserted in this unit
//           { entity, type, value?, offstage? }
//           // type: 'presence' | 'knowledge' | 'state' | 'enter' | 'exit' | 'speak'
//           // entity: character/place NAME (string)
//         ]
//       }
//     ]
//   }
//
// Normalization rules:
//   - Each unit → one beat: { id, unit:'chapter', order_index (sequential),
//       summary, text_span:null, chron: unit.chron ?? null, flashback: !!unit.flashback }
//   - Entities deduped case-insensitively by name (uppercased key), keep aliases.
//   - Each unit fact → { entity_id, type, value?, offstage?, beat_id, order_index }
//       order_index sequential within the unit.
//   - Return { entities, beats, facts }.
//
// IMPLEMENT IN IBM BOB to make tests/prose-adapter.test.js pass.
export async function parseProse(text, { extract } = {}) {
  throw new Error('not implemented');
}
