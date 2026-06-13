import { useState, useEffect, useRef, useCallback } from 'react';
import './App.css';
import { buildBoard } from '../../src/view-model.js';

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
  const [selectedCharacterId, setSelectedCharacterId] = useState(null);
  
  // Manuscript state
  const [manuscriptText, setManuscriptText] = useState(CLARA_SCRIPT);
  const [mode, setMode] = useState('script'); // 'script' or 'prose'
  
  // API state
  const [timeline, setTimeline] = useState(null);
  const [contradictions, setContradictions] = useState([]);
  const [board, setBoard] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  
  // Dismissed conflicts tracking
  const [dismissedConflicts, setDismissedConflicts] = useState(new Set());
  
  // Refs
  const textareaRef = useRef(null);
  const debounceTimerRef = useRef(null);

  // Analyze function - calls the API
  const analyze = useCallback(async (text, analysisMode) => {
    if (!text.trim()) {
      setTimeline(null);
      setContradictions([]);
      setBoard(null);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ text, mode: analysisMode }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Analysis failed');
      }

      const data = await response.json();
      setTimeline(data.timeline);
      setContradictions(data.contradictions);
      
      // Build the board view model
      const newBoard = buildBoard(data.timeline, data.contradictions);
      setBoard(newBoard);
    } catch (err) {
      setError(err.message);
      console.error('Analysis error:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Initial analysis on mount
  useEffect(() => {
    analyze(manuscriptText, mode);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Debounced analysis on text change
  const handleTextChange = (e) => {
    const newText = e.target.value;
    setManuscriptText(newText);

    // Clear existing timer
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    // Set new timer for debounced analysis
    debounceTimerRef.current = setTimeout(() => {
      analyze(newText, mode);
    }, 500);
  };

  // Immediate analysis on button click
  const handleAnalyzeClick = () => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    analyze(manuscriptText, mode);
  };

  // Mode toggle handler
  const handleModeToggle = (newMode) => {
    setMode(newMode);
    analyze(manuscriptText, newMode);
  };

  // Jump to text span in editor
  const jumpToTextSpan = (textSpan) => {
    if (!textSpan || !textareaRef.current) return;

    const textarea = textareaRef.current;
    const [start, end] = textSpan;
    
    // Set selection
    textarea.focus();
    textarea.setSelectionRange(start, end);
    
    // Scroll into view
    const lineHeight = 24; // approximate line height
    const lines = manuscriptText.substring(0, start).split('\n').length;
    textarea.scrollTop = Math.max(0, (lines - 5) * lineHeight);
  };

  // Handle beat selection (from timeline or character cell)
  const handleBeatSelect = (beatId, characterId = null) => {
    setPlayheadBeatId(beatId);
    if (characterId) {
      setSelectedCharacterId(characterId);
    }
  };

  // Handle conflict action: Jump
  const handleConflictJump = (contradiction) => {
    handleBeatSelect(contradiction.beat_id, contradiction.entity_id);
    if (contradiction.text_span) {
      jumpToTextSpan(contradiction.text_span);
    }
  };

  // Handle conflict action: Dismiss
  const handleConflictDismiss = (contradiction) => {
    const key = `${contradiction.entity_id}-${contradiction.beat_id}-${contradiction.rule}`;
    setDismissedConflicts(prev => new Set([...prev, key]));
  };

  // Filter out dismissed conflicts for display
  const getVisibleConflicts = (characterConflicts) => {
    return characterConflicts.filter(c => {
      const key = `${c.entity_id}-${c.beat_id}-${c.rule}`;
      return !dismissedConflicts.has(key);
    });
  };

  // Handle problem item click
  const handleProblemClick = (problem) => {
    handleBeatSelect(problem.beat_id, problem.entity_id);
    setActiveTimelineTab('timeline');
    if (problem.text_span) {
      jumpToTextSpan(problem.text_span);
    }
  };

  if (!board) {
    return (
      <>
        <div className="masthead">
          <h1>Continuum</h1>
          <p className="tagline">Continuity checker for writers</p>
        </div>
        <div className="app-container">
          <div className="loading-state">
            {isLoading ? 'Analyzing manuscript...' : 'Loading...'}
          </div>
        </div>
      </>
    );
  }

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
                <>
                  <div className="editor-toolbar">
                    <div className="mode-toggle">
                      <button
                        className={`mode-btn ${mode === 'script' ? 'active' : ''}`}
                        onClick={() => handleModeToggle('script')}
                        disabled={isLoading}
                      >
                        Script
                      </button>
                      <button
                        className={`mode-btn ${mode === 'prose' ? 'active' : ''}`}
                        onClick={() => handleModeToggle('prose')}
                        disabled={isLoading}
                      >
                        Prose
                      </button>
                    </div>
                    <button
                      className="analyze-btn"
                      onClick={handleAnalyzeClick}
                      disabled={isLoading}
                    >
                      {isLoading ? 'Analyzing...' : 'Analyze'}
                    </button>
                  </div>
                  <textarea
                    ref={textareaRef}
                    className="editor-textarea"
                    value={manuscriptText}
                    onChange={handleTextChange}
                    placeholder="Your manuscript goes here..."
                    disabled={isLoading}
                  />
                  {error && (
                    <div className="error-message">
                      ⚠ {error}
                    </div>
                  )}
                </>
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
              {isLoading ? (
                <div className="loading-state">Analyzing characters...</div>
              ) : (
                <div className="character-list">
                  {board.characters.map((character) => {
                    const visibleConflicts = getVisibleConflicts(character.contradictions);
                    const hasVisibleConflict = visibleConflicts.length > 0;
                    
                    return (
                      <div key={character.id} className="character-wrapper">
                        <div
                          className={`character-item ${hasVisibleConflict ? 'conflict' : ''} ${selectedCharacterId === character.id ? 'selected' : ''}`}
                        >
                          <div className="character-chip">
                            {character.name}
                          </div>
                          <div className="presence-strip">
                            {character.cells.map((cell) => {
                              const isPlayhead = playheadBeatId === cell.beat_id;
                              return (
                                <div
                                  key={cell.beat_id}
                                  className={`presence-cell ${cell.state} ${isPlayhead ? 'playhead' : ''}`}
                                  title={`${character.name} in ${cell.label}: ${cell.state}`}
                                  onClick={() => handleBeatSelect(cell.beat_id, character.id)}
                                />
                              );
                            })}
                          </div>
                        </div>
                        
                        {/* Conflict messages */}
                        {hasVisibleConflict && (
                          <div className="conflict-messages">
                            {visibleConflicts.map((contradiction, idx) => (
                              <div key={idx} className="conflict-message">
                                <div className="conflict-text">
                                  {contradiction.message}
                                </div>
                                <div className="conflict-actions">
                                  <button
                                    className="conflict-action-btn"
                                    onClick={() => handleConflictJump(contradiction)}
                                  >
                                    Jump
                                  </button>
                                  <button
                                    className="conflict-action-btn"
                                    onClick={() => {/* Add re-entry placeholder */}}
                                    disabled
                                  >
                                    Add re-entry
                                  </button>
                                  <button
                                    className="conflict-action-btn dismiss"
                                    onClick={() => handleConflictDismiss(contradiction)}
                                  >
                                    Dismiss
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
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
                {isLoading ? (
                  <div className="loading-state">Building timeline...</div>
                ) : (
                  board.beats.map((beat) => (
                    <div
                      key={beat.id}
                      className={`beat-card ${playheadBeatId === beat.id ? 'playhead' : ''} ${beat.hasProblem ? 'has-problem' : ''}`}
                      onClick={() => handleBeatSelect(beat.id)}
                    >
                      <div className="beat-label">{beat.label}</div>
                      {beat.hasProblem && (
                        <div className="beat-summary" style={{ color: 'var(--red)' }}>
                          ⚠ Has contradictions
                        </div>
                      )}
                    </div>
                  ))
                )}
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
                    <div
                      key={index}
                      className="problem-item clickable"
                      onClick={() => handleProblemClick(problem)}
                    >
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
