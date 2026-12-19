import { useMemo, useState } from 'react';
import { useI18n } from '../context/I18nContext';

function computeSimplePositions(nodes, width, height) {
  const cy = height / 2;
  const positions = {};

  const skills = nodes.filter((n) => n.type === 'skill');
  const gaps = nodes.filter((n) => n.type === 'missing_skill');

  positions['user-root'] = { x: 150, y: cy };
  positions['target-role'] = { x: 520, y: cy };

  skills.forEach((node, idx) => {
    const angle = -Math.PI * 0.42 + ((idx + 1) / (skills.length + 1)) * Math.PI * 0.84;
    const radius = 165 + (idx % 2) * 35;
    positions[node.id] = {
      x: Math.max(70, Math.min(430, 240 + Math.cos(angle) * radius)),
      y: Math.max(40, Math.min(height - 45, cy + Math.sin(angle) * radius)),
    };
  });

  // Arrange skill gaps in 2 clean vertical columns on the right with generous spacing
  const cols = gaps.length > 5 ? 2 : 1;
  gaps.forEach((node, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const totalRows = Math.ceil(gaps.length / cols);
    const rowSpacing = totalRows > 1 ? (height - 95) / (totalRows - 1) : 0;
    positions[node.id] = {
      x: cols === 2 ? 670 + col * 125 : 720,
      y: totalRows === 1 ? cy : 45 + row * rowSpacing,
    };
  });

  return positions;
}

function computeForcePositions(nodes, edges, width, height, seedShift = 0) {
  const pos = {};
  nodes.forEach((n, idx) => {
    const angle = (idx / Math.max(1, nodes.length)) * Math.PI * 2 + seedShift;
    const r = n.type === 'user' || n.type === 'role' ? 75 : 155;
    pos[n.id] = {
      x: width / 2 + Math.cos(angle) * r,
      y: height / 2 + Math.sin(angle) * r,
      vx: 0,
      vy: 0,
    };
  });

  // Deterministic 80-step Fruchterman-Reingold style relaxation
  for (let step = 0; step < 80; step++) {
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const a = pos[nodes[i].id];
        const b = pos[nodes[j].id];
        const dx = b.x - a.x || 0.1;
        const dy = b.y - a.y || 0.1;
        const distSq = Math.max(225, dx * dx + dy * dy);
        const dist = Math.sqrt(distSq);
        const repulse = 2600 / distSq;
        const fx = (dx / dist) * repulse;
        const fy = (dy / dist) * repulse;
        a.vx -= fx;
        a.vy -= fy;
        b.vx += fx;
        b.vy += fy;
      }
    }

    for (const e of edges) {
      const a = pos[e.source];
      const b = pos[e.target];
      if (!a || !b) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.max(1, Math.sqrt(dx * dx + dy * dy));
      const targetDist = 115;
      const attract = (dist - targetDist) * 0.045;
      const fx = (dx / dist) * attract;
      const fy = (dy / dist) * attract;
      a.vx += fx;
      a.vy += fy;
      b.vx -= fx;
      b.vy -= fy;
    }

    for (const n of nodes) {
      const p = pos[n.id];
      p.vx += (width / 2 - p.x) * 0.012;
      p.vy += (height / 2 - p.y) * 0.012;
      p.x = Math.max(55, Math.min(width - 55, p.x + p.vx * 0.6));
      p.y = Math.max(36, Math.min(height - 36, p.y + p.vy * 0.6));
      p.vx *= 0.65;
      p.vy *= 0.65;
    }
  }

  return pos;
}

export default function SkillGraphView({
  nodes = [],
  edges = [],
  viewMode = 'simple',
  showLabels = true,
  highContrast = false,
  resetSignal = 0,
}) {
  const { t } = useI18n();
  const [selectedId, setSelectedId] = useState(null);
  const width = 860;
  const height = 420;

  const positions = useMemo(() => {
    if (!nodes.length) return {};
    return viewMode === 'force'
      ? computeForcePositions(nodes, edges, width, height, resetSignal * 0.35)
      : computeSimplePositions(nodes, width, height);
  }, [nodes, edges, viewMode, resetSignal]);

  if (!nodes.length) {
    return (
      <div className="h-72 flex flex-col items-center justify-center text-center px-6 text-slate-500">
        <div className="w-16 h-16 rounded-full bg-pink-50 border border-pink-100 flex items-center justify-center text-3xl mb-3">
          🧠
        </div>
        <p className="max-w-md text-sm">{t('graph.emptyState')}</p>
      </div>
    );
  }

  function getNodeStyle(node) {
    if (highContrast) {
      if (node.type === 'user') return { fill: '#0f172a', stroke: '#ffffff', text: '#0f172a' };
      if (node.type === 'role') return { fill: '#312e81', stroke: '#ffffff', text: '#1e1b4b' };
      if (node.type === 'missing_skill') return { fill: '#9f1239', stroke: '#ffffff', text: '#881337' };
      return { fill: '#047857', stroke: '#ffffff', text: '#064e3b' };
    }
    if (node.type === 'user') return { fill: '#4f46e5', stroke: '#c7d2fe', text: '#1e293b' };
    if (node.type === 'role') return { fill: '#7c3aed', stroke: '#ddd6fe', text: '#1e293b' };
    if (node.type === 'missing_skill') return { fill: '#f43f5e', stroke: '#fecdd3', text: '#9f1239' };
    return { fill: '#10b981', stroke: '#a7f3d0', text: '#065f46' };
  }

  const selectedNode = nodes.find((n) => n.id === selectedId);

  return (
    <div className="space-y-3">
      <div
        className={`rounded-2xl border overflow-hidden ${
          highContrast ? 'bg-white border-slate-900' : 'bg-slate-50/70 border-indigo-100'
        }`}
      >
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto max-h-[420px]"
          role="img"
          aria-label={t('graph.title')}
        >
          {/* Edges */}
          {edges.map((edge, idx) => {
            const s = positions[edge.source];
            const trg = positions[edge.target];
            if (!s || !trg) return null;
            const isGapEdge = edge.label === 'requires';
            return (
              <line
                key={`${edge.source}-${edge.target}-${idx}`}
                x1={s.x}
                y1={s.y}
                x2={trg.x}
                y2={trg.y}
                stroke={highContrast ? '#1e293b' : isGapEdge ? '#fda4af' : '#c7d2fe'}
                strokeWidth={highContrast ? 2 : 1.5}
                strokeDasharray={isGapEdge ? '5 4' : undefined}
              />
            );
          })}

          {/* Nodes */}
          {nodes.map((node) => {
            const p = positions[node.id];
            if (!p) return null;
            const st = getNodeStyle(node);
            const r = node.type === 'user' || node.type === 'role' ? 22 : 14;
            const isSelected = selectedId === node.id;

            return (
              <g
                key={node.id}
                transform={`translate(${p.x}, ${p.y})`}
                onClick={() => setSelectedId(node.id)}
                className="cursor-pointer"
              >
                <circle
                  r={isSelected ? r + 4 : r}
                  fill={st.fill}
                  stroke={isSelected ? '#f59e0b' : st.stroke}
                  strokeWidth={isSelected ? 3.5 : 2.5}
                />
                {showLabels && (
                  <text
                    y={r + 14}
                    textAnchor="middle"
                    fill={st.text}
                    fontSize="11"
                    fontWeight={node.type === 'user' || node.type === 'role' ? '700' : '600'}
                  >
                    {node.label.length > 20 ? `${node.label.slice(0, 18)}…` : node.label}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Legend + selected node */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 px-1">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-indigo-600 inline-block" /> You
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-violet-600 inline-block" /> Target Role
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-emerald-500 inline-block" /> Current Skill
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-rose-500 inline-block" /> Skill Gap
          </span>
        </div>
        {selectedNode && (
          <div className="font-semibold text-indigo-700">
            Selected: {selectedNode.label} ({selectedNode.type.replace('_', ' ')})
          </div>
        )}
      </div>
    </div>
  );
}
