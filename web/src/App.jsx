import { useState, useMemo } from 'react';
import './App.css';
import { buildBoard } from '../../src/view-model.js';
import { parseScript } from '../../src/script-adapter.js';
import { checkPresence } from '../../src/rules/presence.js';
import { checkTimeline } from '../../src/rules/timeline.js';
import { checkKnowledge } from '../../src/rules/knowledge.js';

// Hard-coded Clara script sample (the classic presence bug)
const CLARA_SCRIPT = `SCENE 1 — THE DOCK

(CLARA enters.)

CLARA: The storm is coming. We should have left hours ago.

(MARTIN enters.)

MARTIN: It's too late now. The bridge is already flooded.

CLARA: Then we're trapped here.

(CLARA exits.)

CLARA: Wait, I forgot my bag!

(MARTIN exits.)

SCENE 2 — THE TOWER

(MARTIN enters.)

MARTIN: At least we're safe up here.`;

function App() {
  const [activeEditorTab, setActiveEditorTab] = useState('manuscript');
  const [activeTimelineTab, setActiveTimelineTab] = useState('timeline');
  const [playheadBeatId, setPlayheadBeatId] = useState(null);

  // Parse the script and run contradiction checks
  const { timeline, contradictions, board } = useMemo(() => {
    const timeline = parseScript(CLARA_SCRIPT);
    
    // Run all rule checkers
    const presenceContradictions = checkPresence(timeline);
    const timelineContradictions = checkTimeline(timeline);
    const knowledgeContradictions = checkKnowledge(timeline);
    
    const contradictions = [
      ...presenceContradictions,
      ...timelineContradictions,
      ...knowledgeContradictions,
    ];
    
    // Build the board view model
    const board = buildBoard(timeline, contradictions);
    
    return { timeline, contradictions, board };
  }, []);

  return (
    <>
      <div className="masthead">
        <h1>Continuum</h1>
        <p className="tagline">Continuity checker for writers</p>
      </div>

      <div className="app-container">
        {/* Top Row: Editor + Characters */}
        <div className="top-row">
          {/* Editor Card */}
          <div className="card editor-card">
            <div className="card-header">
              <h2 className="card-title">Editor</h2>
              <div className="tabs">
                <button
                  className={`tab ${activeEditorTab === 'manuscript' ? 'active' : ''}`}
                  onClick={() => setActiveEditorTab('manuscript')}
                >
                  Manuscript
                </button>
                <button
                  className={`tab ${activeEditorTab === 'bible' ? 'active' : ''}`}
                  onClick={() => setActiveEditorTab('bible')}
                >
                  Bible
                </button>
                <button
                  className={`tab ${activeEditorTab === 'knowledge' ? 'active' : ''}`}
                  onClick={() => setActiveEditorTab('knowledge')}
                >
                  Knowledge
                </button>
              </div>
            </div>
            <div className="editor-content">
              {activeEditorTab === 'manuscript' && (
                <textarea
                  className="editor-textarea"
                  value={CLARA_SCRIPT}
                  readOnly
                  placeholder="Your manuscript goes here..."
                />
              )}
              {activeEditorTab === 'bible' && (
                <div className="empty-state">
                  Story bible coming soon...
                </div>
              )}
              {activeEditorTab === 'knowledge' && (
                <div className="empty-state">
                  Knowledge tracking coming soon...
                </div>
              )}
            </div>
          </div>

          {/* Characters Card */}
          <div className="card characters-card">
            <div className="card-header">
              <h2 className="card-title">Characters</h2>
            </div>
            <div className="characters-content">
              <div className="character-list">
                {board.characters.map((character) => (
                  <div
                    key={character.id}
                    className={`character-item ${character.status === 'conflict' ? 'conflict' : ''}`}
                  >
                    <div className="character-chip">
                      {character.name}
                    </div>
                    <div className="presence-strip">
                      {character.cells.map((cell) => (
                        <div
                          key={cell.beat_id}
                          className={`presence-cell ${cell.state}`}
                          title={`${character.name} in ${cell.label}: ${cell.state}`}
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom: Timeline Card */}
        <div className="card timeline-card">
          <div className="card-header">
            <h2 className="card-title">Timeline</h2>
            <div className="tabs">
              <button
                className={`tab ${activeTimelineTab === 'timeline' ? 'active' : ''}`}
                onClick={() => setActiveTimelineTab('timeline')}
              >
                Timeline
              </button>
              <button
                className={`tab ${activeTimelineTab === 'problems' ? 'active' : ''}`}
                onClick={() => setActiveTimelineTab('problems')}
              >
                Problems
                {board.problems.length > 0 && (
                  <span className="badge">{board.problems.length}</span>
                )}
              </button>
            </div>
          </div>
          <div className="timeline-content">
            {activeTimelineTab === 'timeline' && (
              <div className="timeline-ribbon">
                {board.beats.map((beat) => (
                  <div
                    key={beat.id}
                    className={`beat-card ${playheadBeatId === beat.id ? 'playhead' : ''} ${beat.hasProblem ? 'has-problem' : ''}`}
                    onClick={() => setPlayheadBeatId(beat.id)}
                  >
                    <div className="beat-label">{beat.label}</div>
                    {beat.hasProblem && (
                      <div className="beat-summary" style={{ color: 'var(--red)' }}>
                        ⚠ Has contradictions
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
            {activeTimelineTab === 'problems' && (
              <div className="problems-list">
                {board.problems.length === 0 ? (
                  <div className="empty-state">
                    No contradictions detected. Your story is consistent! ✨
                  </div>
                ) : (
                  board.problems.map((problem, index) => (
                    <div key={index} className="problem-item">
                      <div className="problem-rule">{problem.rule}</div>
                      <div className="problem-message">{problem.message}</div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

export default App;

// Made with Bob
