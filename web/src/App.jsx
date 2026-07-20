import { useState, useEffect, useRef, useCallback } from 'react';
import './App.css';
import { buildBoard } from '../../src/view-model.js';
import { buildBible } from '../../src/bible.js';
import PixelSprite from './PixelSprite.jsx';
import { spriteForIndex } from './sprites.js';
import GraphView from './GraphView.jsx';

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

// Novel-mode sample: a returning writer pastes prose and checks continuity.
// (Public-domain characters; Elizabeth acts on the letter's contents before reading it.)
const NOVEL_SAMPLE = `Chapter 1 — Meryton

At the assembly, Mr. Bingley danced twice with Jane Bennet, while his friend Mr. Darcy stood apart, cold and proud. Elizabeth Bennet, slighted by Darcy, found far pleasanter company in Mr. Wickham, a charming officer. Wickham confided that Darcy had cruelly denied him a living the late Mr. Darcy had promised him. Elizabeth and her friend Charlotte Lucas thought Wickham most ill-used.

Chapter 2 — The Accusation

The next morning Elizabeth met Wickham upon the lane and rounded on him. "I know the whole truth," she said. "You squandered the three thousand pounds Mr. Darcy's father left you, and then you schemed to elope with his fifteen-year-old sister, Georgiana." Wickham paled and could not answer.

Chapter 3 — The Letter

It was only that same afternoon that Mr. Darcy placed a letter in Elizabeth's hand. In it he revealed, for the very first time, how Wickham had wasted his inheritance and had plotted to elope with young Georgiana. Elizabeth read it twice, astonished, for until this moment she had believed every word of Wickham's account.`;

function App() {
  const [activeTimelineTab, setActiveTimelineTab] = useState('timeline');
  const [view, setView] = useState('board'); // 'board' | 'graph'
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
    // Swap the built-in sample when the editor still holds the *other* mode's
    // untouched default — so each mode demos with fitting content, without
    // ever clobbering text the writer has actually edited.
    let text = manuscriptText;
    if (newMode === 'prose' && manuscriptText === CLARA_SCRIPT) {
      text = NOVEL_SAMPLE;
      setManuscriptText(text);
    } else if (newMode === 'script' && manuscriptText === NOVEL_SAMPLE) {
      text = CLARA_SCRIPT;
      setManuscriptText(text);
    }
    analyze(text, newMode);
  };

  // Export Bible handler
  const handleExportBible = () => {
    if (!timeline) return;
    
    // Get title from manuscript (first line if it looks like a title, or default)
    const firstLine = manuscriptText.trim().split('\n')[0];
    const title = firstLine.length < 100 ? firstLine : 'Story Bible';
    
    // Build the bible markdown
    const markdown = buildBible(timeline, contradictions, { title });
    
    // Create a Blob and trigger download
    const blob = new Blob([markdown], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'story-bible.md';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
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
        <div className="view-toggle">
          <button
            className={`view-btn ${view === 'board' ? 'active' : ''}`}
            onClick={() => setView('board')}
          >
            Board
          </button>
          <button
            className={`view-btn ${view === 'graph' ? 'active' : ''}`}
            onClick={() => setView('graph')}
          >
            Graph
          </button>
        </div>
      </div>

      {view === 'graph' ? (
        <div className="app-container">
          <GraphView
            timeline={timeline}
            contradictions={contradictions}
            onSelectCharacter={(id) => setSelectedCharacterId(id)}
            onSelectBeat={(id) => {
              const beat = timeline?.beats?.find((b) => b.id === id);
              handleBeatSelect(id);
              if (beat?.text_span) jumpToTextSpan(beat.text_span);
            }}
          />
        </div>
      ) : (
      <div className="app-container">
        {/* Top Row: Editor + Characters */}
        <div className="top-row">
          {/* Editor Card */}
          <div className="card editor-card">
            <div className="card-header">
              <h2 className="card-title">Editor</h2>
              <button
                className="export-bible-btn"
                onClick={handleExportBible}
                disabled={!timeline || isLoading}
                title="Export Story Bible as Markdown"
              >
                Export Bible
              </button>
            </div>
            <div className="editor-content">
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
                        Novel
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
                    placeholder={
                      mode === 'prose'
                        ? "Paste your manuscript — or just the new scene you're about to write — and Continuum checks it against your story's continuity."
                        : 'Paste your script here — scene headers, NAME: cues, (enter/exit) stage directions.'
                    }
                    disabled={isLoading}
                  />
                  {error && (
                    <div className="error-message">
                      ⚠ {error}
                    </div>
                  )}
              </>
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
                  {board.characters.map((character, charIdx) => {
                    const visibleConflicts = getVisibleConflicts(character.contradictions);
                    const hasVisibleConflict = visibleConflicts.length > 0;

                    return (
                      <div key={character.id} className="character-wrapper">
                        <div
                          className={`character-item ${hasVisibleConflict ? 'conflict' : ''} ${selectedCharacterId === character.id ? 'selected' : ''}`}
                        >
                          <div className="bar-name-label">
                            {character.name}
                          </div>
                          <PixelSprite
                            sprite={spriteForIndex(charIdx)}
                            px={4}
                            conflict={hasVisibleConflict}
                          />
                          <div className="presence-strip">
                            {character.cells.map((cell) => {
                              const isPlayhead = playheadBeatId === cell.beat_id;
                              return (
                                <div
                                  key={cell.beat_id}
                                  className={`presence-cell ${cell.state} ${isPlayhead ? 'playhead' : ''}`}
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
      )}
    </>
  );
}

export default App;

// Made with Bob
