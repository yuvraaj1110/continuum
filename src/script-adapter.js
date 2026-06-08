// Script adapter — Phase 1 deterministic parser.
//
// Parses a stage-script string into the shared timeline model.
// Recognizes:
//   - Scene headers:  lines starting "SCENE <n>" (optionally "— TITLE")
//   - Character cues:  "NAME:" or "NAME (O.S.): ..." → a 'speak' fact (offstage if O.S./V.O.)
//   - Stage directions in parentheses containing enter/exit verbs:
//       "(CLARA exits)", "(EXIT CLARA)", "(MARTIN enters)", "(ENTER MARTIN)"
//   - Name aliases: same name in different casing maps to ONE entity.
//
// Returns: { entities, beats, facts } per the shape documented in rules/presence.js.
//
// IMPLEMENT IN IBM BOB to make tests/script-adapter.test.js pass.
export function parseScript(text) {
  throw new Error('not implemented');
}
