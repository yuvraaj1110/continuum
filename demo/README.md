# Continuity demo pieces

Three test/demo passages drawn from **public-domain** famous novels. Each has **5+ named
characters**, establishes a fact, then plants a **contradictory continuation** that Continuum
should catch. Paste a whole `.txt` into the app in **Novel** mode and click Analyze.

The prose is written to be extraction-friendly (the learn/use, dates, and physical states are
stated plainly) so IBM Granite reliably picks them up.

| # | Source | Characters | Planted contradiction | Rule that catches it |
|---|--------|-----------|-----------------------|----------------------|
| 01 | *Pride and Prejudice* | Elizabeth, Jane, Bingley, Darcy, Wickham, Charlotte, Mrs. Bennet, Georgiana | Elizabeth accuses Wickham of squandering his inheritance and the Georgiana elopement (Ch2) **before** Darcy's letter reveals it to her (Ch3) | **knowledge** — acts on information before learning it |
| 02 | *A Study in Scarlet* (Sherlock Holmes) | Stamford, Holmes, Watson, Lestrade, Gregson, Mrs. Hudson | Watson's Jezail bullet wound is in his **shoulder** (Ch1) but throbs in his **leg** (Ch2) — famously a real Doyle continuity slip | **state** — an impossible reversal of a permanent physical state |
| 03 | *Dracula* | Harker, Mina, Seward, Renfield, Arthur, Lucy, Quincey, Van Helsing | Ch1 is 1893, Ch2 is 1894, then Ch3 jumps back to **1891** with no flashback marker | **timeline** — chronology regresses without a flashback |

## Notes
- **01 (knowledge)** and **03 (timeline)** work today.
- **02 (state)** is caught once the `checkState` rule + Granite `state` extraction land
  (Tasks 15 / 17 in `bob/TASKS.md`).
- All three double as the kind of material a returning novelist would paste into **Novel mode**
  to check "did I break anything while I was away?"
