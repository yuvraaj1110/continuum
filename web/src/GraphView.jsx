import { useMemo, useState, useCallback, useRef, useEffect } from 'react';
import ForceGraph2D from 'react-force-graph-2d';
import { buildGraph } from '../../src/graph-model.js';

// Grimoire palette
const CYAN = '#38e0e0';   // character
const GOLD = '#e0b43c';   // event
const RED = '#ff2d4a';    // violation
const DIM = 0.12;         // opacity for de-emphasised elements on hover

function nodeColor(node) {
  if (node.violation) return RED;
  return node.kind === 'character' ? CYAN : GOLD;
}

function nodeRadius(node) {
  return 4 + Math.min(node.degree, 8) * 1.1;
}

export default function GraphView({ timeline, contradictions, onSelectCharacter, onSelectBeat }) {
  const fgRef = useRef();
  const wrapRef = useRef();
  const [size, setSize] = useState({ w: 800, h: 520 });
  const [hoverId, setHoverId] = useState(null);

  const graph = useMemo(
    () => (timeline ? buildGraph(timeline, contradictions || []) : { nodes: [], links: [] }),
    [timeline, contradictions]
  );

  // Adjacency for hover isolation (by node id)
  const adjacency = useMemo(() => {
    const adj = new Map();
    graph.nodes.forEach((n) => adj.set(n.id, new Set([n.id])));
    graph.links.forEach((l) => {
      const s = typeof l.source === 'object' ? l.source.id : l.source;
      const t = typeof l.target === 'object' ? l.target.id : l.target;
      adj.get(s)?.add(t);
      adj.get(t)?.add(s);
    });
    return adj;
  }, [graph]);

  const lit = useCallback(
    (id) => (hoverId == null ? true : adjacency.get(hoverId)?.has(id) ?? false),
    [hoverId, adjacency]
  );

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      setSize({ w: el.clientWidth, h: el.clientHeight });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const paintNode = useCallback(
    (node, ctx, globalScale) => {
      const r = nodeRadius(node);
      const on = lit(node.id);
      const alpha = on ? 1 : DIM;
      ctx.globalAlpha = alpha;
      const color = nodeColor(node);

      if (node.kind === 'character') {
        ctx.beginPath();
        ctx.arc(node.x, node.y, r, 0, 2 * Math.PI);
        ctx.fillStyle = '#0a1c1e';
        ctx.fill();
        ctx.lineWidth = node.violation ? 2.4 : 1.8;
        ctx.strokeStyle = color;
        ctx.stroke();
      } else {
        // triangle for event
        const h = r * 1.7;
        ctx.beginPath();
        ctx.moveTo(node.x, node.y - h / 2);
        ctx.lineTo(node.x + r, node.y + h / 2);
        ctx.lineTo(node.x - r, node.y + h / 2);
        ctx.closePath();
        ctx.fillStyle = node.violation ? 'rgba(255,45,74,0.18)' : 'rgba(224,180,60,0.14)';
        ctx.fill();
        ctx.lineWidth = node.violation ? 2.4 : 1.6;
        ctx.strokeStyle = color;
        ctx.stroke();
      }

      // labels: when zoomed in, or the node is lit while something is hovered
      const showLabel = globalScale > 1.4 || (hoverId != null && on);
      if (showLabel) {
        const fontSize = Math.max(10 / globalScale, 3);
        ctx.font = `${fontSize}px ui-monospace, monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillStyle = node.violation ? '#ff8090' : '#cde8e5';
        ctx.fillText(node.label, node.x, node.y + nodeRadius(node) + 2);
      }
      ctx.globalAlpha = 1;
    },
    [lit, hoverId]
  );

  const linkColor = useCallback(
    (link) => {
      const s = typeof link.source === 'object' ? link.source.id : link.source;
      const t = typeof link.target === 'object' ? link.target.id : link.target;
      const on = hoverId == null || (lit(s) && lit(t) && (s === hoverId || t === hoverId));
      if (link.violation) return on ? 'rgba(255,45,74,0.85)' : 'rgba(255,45,74,0.1)';
      return on ? 'rgba(56,224,224,0.55)' : 'rgba(56,224,224,0.06)';
    },
    [hoverId, lit]
  );

  const handleClick = useCallback(
    (node) => {
      if (!node) return;
      if (node.kind === 'character') onSelectCharacter?.(node.id);
      else onSelectBeat?.(node.id);
    },
    [onSelectCharacter, onSelectBeat]
  );

  return (
    <div ref={wrapRef} className="graph-canvas">
      <ForceGraph2D
        ref={fgRef}
        width={size.w}
        height={size.h}
        graphData={graph}
        backgroundColor="rgba(0,0,0,0)"
        nodeCanvasObject={paintNode}
        nodePointerAreaPaint={(node, color, ctx) => {
          const r = nodeRadius(node) + 3;
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(node.x, node.y, r, 0, 2 * Math.PI);
          ctx.fill();
        }}
        linkColor={linkColor}
        linkWidth={(l) => (l.violation ? 2 : 1)}
        onNodeHover={(node) => setHoverId(node ? node.id : null)}
        onNodeClick={handleClick}
        cooldownTicks={120}
        d3VelocityDecay={0.3}
        onEngineStop={() => fgRef.current?.zoomToFit(400, 60)}
      />
    </div>
  );
}
