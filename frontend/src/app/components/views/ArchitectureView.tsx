import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router';
import {
  ReactFlow,
  Controls,
  Background,
  MarkerType,
  Handle,
  Position,
  useReactFlow,
  ReactFlowProvider,
  BackgroundVariant,
  useNodesState,
  useEdgesState,
  type Node,
  type Edge,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import dagre from 'dagre';
import { motion } from 'motion/react';
import { Activity, ArrowRight, ChevronDown, ChevronRight, Maximize2, Minimize2, Layers } from 'lucide-react';
import { useTheme } from 'next-themes';

/* ══════════════════════════════════════════════════════
   DATA MODEL
   ══════════════════════════════════════════════════════ */
interface TreeNode {
  id: string;
  title: string;
  details: string;
  color: string;
  image?: string | null;
  tags?: string[];
  children?: TreeNode[];
}

const rawData: TreeNode = {
  id: 'root',
  title: 'FinSight AI',
  details: 'Enterprise Financial Intelligence Platform',
  color: '#3B82F6',
  tags: ['React 18', 'FastAPI', 'Gemini', 'Conformal Prediction'],
  children: [
    {
      id: 'n1',
      title: 'Data Ingestion',
      details: 'Domain-specific datasets loaded into RAM for instant API responses.',
      color: '#7C3AED',
      image: '/unnamed.png',
      tags: ['CSV Upload', 'Schema Validation', 'Quality Score'],
      children: [
        { id: 'n1-1', title: 'SME Banking', details: 'Online Retail II + IBM Late Payments simulate cash crunches.', color: '#7C3AED' },
        { id: 'n1-2', title: 'Retail Banking', details: 'Bank Transaction dataset tracking running balances.', color: '#7C3AED' },
        { id: 'n1-3', title: 'Agri-Banking', details: 'Mandi Vegetable Prices mapped to crop value forecasting.', color: '#7C3AED' },
        { id: 'n1-4', title: 'Compliance Flex', details: 'JSON structures mapped to ReBIT API specs.', color: '#7C3AED' },
      ],
    },
    {
      id: 'n2',
      title: 'FastAPI Backend',
      details: 'POST /api/forecast — Single API endpoint for all What-If scenarios.',
      color: '#10B981',
      image: '/unnamed (3).png',
      tags: ['Pydantic', 'CORS', '< 3s Latency'],
      children: [
        { id: 'n2-1', title: 'Pydantic Validation', details: 'Schema enforcement on all incoming payloads.', color: '#10B981' },
        { id: 'n2-2', title: 'CORS Middleware', details: 'Secure React ↔ Python bridge.', color: '#10B981' },
        { id: 'n2-3', title: 'Fallback System', details: '3-second timeout triggers deterministic safe responses.', color: '#10B981' },
      ],
    },
    {
      id: 'n3',
      title: 'Math Engine',
      details: 'Three parallel statistical models eliminate hallucinations.',
      color: '#F59E0B',
      image: '/unnamed (3).png',
      tags: ['Ensemble', 'Trust Score', 'Zero Hallucination'],
      children: [
        { id: 'n3-1', title: 'Moving Average', details: 'Seasonal Naive baseline comparison.', color: '#F59E0B' },
        { id: 'n3-2', title: 'Holt-Winters', details: 'Exponential smoothing — the core workhorse.', color: '#F59E0B' },
        { id: 'n3-3', title: 'Linear Regression', details: 'Macro anchor preventing unrealistic spikes.', color: '#F59E0B' },
        { id: 'n3-4', title: 'Trust Score', details: '0–100 score via Coefficient of Variation.', color: '#F59E0B' },
      ],
    },
    {
      id: 'n4',
      title: 'Conformal Prediction',
      details: 'Distribution-free uncertainty — bypassing the Gaussian Trap.',
      color: '#EC4899',
      image: '/unnamed (2).png',
      tags: ['90% Coverage', 'Distribution-Free', '√t Scaling'],
      children: [
        { id: 'n4-1', title: '70/30 Split', details: 'Train on oldest 70%, calibrate on recent 30%.', color: '#EC4899' },
        { id: 'n4-2', title: 'Residual Extractor', details: 'Absolute error between actuals and predictions.', color: '#EC4899' },
        { id: 'n4-3', title: '90th Percentile', details: 'Mathematical coverage guarantee at 90% confidence.', color: '#EC4899' },
        { id: 'n4-4', title: 'Time-Scaling', details: 'Square root penalty creates growing uncertainty cone.', color: '#EC4899' },
      ],
    },
    {
      id: 'n5',
      title: 'LLM Cognitive Layer',
      details: 'Dual-agent Gemini integration for NL parsing.',
      color: '#6366F1',
      image: '/unnamed (1).png',
      tags: ['Zero-PII', 'Dual Agent', 'NL→JSON'],
      children: [
        { id: 'n5-1', title: 'Agent 1: NLU', details: 'Extracts scenario variables into strict JSON schema.', color: '#6366F1' },
        { id: 'n5-2', title: 'Agent 2: Translator', details: 'Converts math anomalies to plain-English alerts.', color: '#6366F1' },
        { id: 'n5-3', title: 'Zero-PII Gateway', details: 'Stateless — strips all personally identifiable info.', color: '#6366F1' },
      ],
    },
  ],
};

/* ══════════════════════════════════════════════════════
   DAGRE LAYOUT
   ══════════════════════════════════════════════════════ */
function layoutWithDagre(nodes: Node[], edges: Edge[]) {
  const g = new dagre.graphlib.Graph();
  g.setDefaultEdgeLabel(() => ({}));
  g.setGraph({ rankdir: 'LR', ranksep: 320, nodesep: 55, marginx: 50, marginy: 50 });

  nodes.forEach((node) => {
    const isTag = node.type === 'tagNode';
    const w = isTag ? 120 : node.data.isRoot ? 260 : node.data.hasChildren ? 280 : 220;
    const h = isTag ? 30 : node.data.image ? 260 : 90;
    g.setNode(node.id, { width: w, height: h });
  });
  edges.forEach((edge) => g.setEdge(edge.source, edge.target));
  dagre.layout(g);

  return nodes.map((node) => {
    const pos = g.node(node.id);
    const isTag = node.type === 'tagNode';
    const w = isTag ? 120 : node.data.isRoot ? 260 : node.data.hasChildren ? 280 : 220;
    const h = isTag ? 30 : node.data.image ? 260 : 90;
    return {
      ...node,
      targetPosition: Position.Left,
      sourcePosition: Position.Right,
      position: { x: pos.x - w / 2, y: pos.y - h / 2 },
    };
  });
}

/* ══════════════════════════════════════════════════════
   TAG NODE — small floating badges around expanded parents
   ══════════════════════════════════════════════════════ */
const TagNode = ({ data }: any) => (
  <div style={{
    padding: '4px 10px',
    borderRadius: '20px',
    background: `${data.color}15`,
    border: `1px solid ${data.color}35`,
    fontSize: '9.5px',
    fontFamily: 'JetBrains Mono, monospace',
    color: data.color,
    fontWeight: 600,
    letterSpacing: '0.02em',
    whiteSpace: 'nowrap',
    pointerEvents: 'none',
  }}>
    <Handle type="target" position={Position.Left} style={{ opacity: 0 }} />
    {data.label}
    <Handle type="source" position={Position.Right} style={{ opacity: 0 }} />
  </div>
);

/* ══════════════════════════════════════════════════════
   CUSTOM MAIN NODE
   ══════════════════════════════════════════════════════ */
const CustomNode = ({ data }: any) => {
  const { label, details, color, isRoot, hasChildren, isExpanded, image } = data;
  return (
    <div style={{
      padding: isRoot ? '20px 24px' : '14px 18px',
      borderRadius: isRoot ? '20px' : '14px',
      background: 'var(--bg-panel)',
      border: `1.5px solid var(--border-light)`,
      borderLeft: `4px solid ${color}`,
      boxShadow: isExpanded
        ? `0 12px 40px rgba(0,0,0,0.08), 0 0 0 1px ${color}20`
        : '0 4px 16px rgba(0,0,0,0.05)',
      minWidth: isRoot ? '240px' : '200px',
      maxWidth: isRoot ? '260px' : image ? '280px' : '240px',
      cursor: hasChildren ? 'pointer' : 'grab',
      transition: 'box-shadow 0.3s ease, border-color 0.3s ease',
    }}>
      <Handle type="target" position={Position.Left} style={{ opacity: 0 }} />

      {/* Title row */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
        <div style={{
          fontSize: isRoot ? '16px' : '13px', fontWeight: 700,
          color: 'var(--text-main)', fontFamily: 'Space Grotesk, sans-serif', lineHeight: 1.3,
        }}>
          {label}
        </div>
        {hasChildren && (
          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            width: '22px', height: '22px', borderRadius: '50%',
            background: isExpanded ? `${color}18` : 'transparent',
            border: `1.5px solid ${isExpanded ? color : 'var(--border-light)'}`,
            color: isExpanded ? color : 'var(--text-muted)',
            flexShrink: 0, transition: 'all 0.25s ease',
          }}>
            {isExpanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
          </div>
        )}
      </div>

      {/* Details */}
      <div style={{
        fontSize: '10.5px', color: 'var(--text-sub)',
        fontFamily: 'Inter, sans-serif', lineHeight: 1.5, marginTop: '6px',
      }}>
        {details}
      </div>

      {/* Image (when expanded) */}
      {image && isExpanded && (
        <div style={{
          marginTop: '12px', borderRadius: '10px', overflow: 'hidden',
          border: '1px solid var(--border-light)', boxShadow: '0 2px 12px rgba(0,0,0,0.06)',
        }}>
          <img src={image} alt={label} style={{ width: '100%', height: '130px', objectFit: 'cover', display: 'block' }} />
        </div>
      )}

      <Handle type="source" position={Position.Right} style={{ opacity: 0 }} />
    </div>
  );
};

const nodeTypes = { customNode: CustomNode, tagNode: TagNode };

/* ══════════════════════════════════════════════════════
   GRAPH COMPONENT
   ══════════════════════════════════════════════════════ */
const ArchitectureGraph = () => {
  const { theme } = useTheme();
  const { fitView } = useReactFlow();

  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set(['root']));
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  /* Build visible nodes + edges from tree expansion state */
  const generateElements = useCallback((expanded: Set<string>) => {
    const n: Node[] = [];
    const e: Edge[] = [];

    function walk(node: TreeNode, parentId: string | null) {
      const isRoot = node.id === 'root';
      const hasChildren = !!node.children?.length;
      const isExpanded = expanded.has(node.id);

      n.push({
        id: node.id,
        type: 'customNode',
        data: {
          label: node.title, details: node.details, color: node.color,
          isRoot, hasChildren, isExpanded,
          image: isExpanded && node.image ? node.image : null,
        },
        position: { x: 0, y: 0 },
        style: { transition: 'transform 0.5s cubic-bezier(.4,0,.2,1)' },
      });

      if (parentId) {
        e.push({
          id: `e-${parentId}-${node.id}`,
          source: parentId, target: node.id,
          type: 'default', animated: true,
          style: { stroke: node.color, strokeWidth: 1.5, opacity: 0.55 },
          markerEnd: { type: MarkerType.ArrowClosed, color: node.color, width: 18, height: 18 },
        });
      }

      // Floating tag nodes for expanded parents
      if (isExpanded && node.tags?.length) {
        node.tags.forEach((tag, i) => {
          const tagId = `tag-${node.id}-${i}`;
          n.push({
            id: tagId,
            type: 'tagNode',
            data: { label: tag, color: node.color },
            position: { x: 0, y: 0 },
            draggable: true,
            style: { transition: 'transform 0.5s cubic-bezier(.4,0,.2,1)' },
          });
          e.push({
            id: `e-tag-${node.id}-${i}`,
            source: node.id, target: tagId,
            type: 'default',
            style: { stroke: `${node.color}40`, strokeWidth: 1, strokeDasharray: '4 4' },
          });
        });
      }

      if (hasChildren && isExpanded) {
        node.children!.forEach((child) => walk(child, node.id));
      }
    }

    walk(rawData, null);
    return { n, e };
  }, []);

  /* Re-layout on expansion change */
  useEffect(() => {
    const { n, e } = generateElements(expandedIds);
    const laid = layoutWithDagre(n, e);
    setNodes(laid);
    setEdges(e);
    const timer = setTimeout(() => fitView({ duration: 600, padding: 0.15 }), 80);
    return () => clearTimeout(timer);
  }, [expandedIds, generateElements, fitView]);

  /* Toggle expansion on click */
  const onNodeClick = useCallback((_: React.MouseEvent, node: Node) => {
    if (node.type === 'tagNode') return; // ignore tag clicks
    if (!node.data.hasChildren) return;
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(node.id)) {
        next.delete(node.id);
        const collapse = (pid: string) => {
          findNode(rawData, pid)?.children?.forEach((c) => { next.delete(c.id); collapse(c.id); });
        };
        collapse(node.id);
      } else {
        next.add(node.id);
      }
      return next;
    });
  }, []);

  const expandAll = () => {
    const all = new Set<string>();
    const collect = (n: TreeNode) => { all.add(n.id); n.children?.forEach(collect); };
    collect(rawData);
    setExpandedIds(all);
  };
  const collapseAll = () => setExpandedIds(new Set(['root']));

  return (
    <>
      {/* Float controls */}
      <div style={{ position: 'absolute', zIndex: 10, top: 16, right: 16, display: 'flex', gap: '8px' }}>
        <button onClick={expandAll} style={floatBtnStyle}><Maximize2 size={13} /> Expand All</button>
        <button onClick={collapseAll} style={floatBtnStyle}><Minimize2 size={13} /> Collapse</button>
      </div>

      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onNodeClick={onNodeClick}
        colorMode={theme === 'dark' ? 'dark' : 'light'}
        fitView
        fitViewOptions={{ padding: 0.15 }}
        minZoom={0.08}
        maxZoom={2}
        nodesDraggable
        nodesConnectable={false}
        proOptions={{ hideAttribution: true }}
      >
        <Background variant={BackgroundVariant.Dots} color="var(--text-muted)" gap={28} size={1} />
        <Controls showInteractive={false} style={{ background: 'var(--bg-panel)', border: '1px solid var(--border-light)', borderRadius: '8px', boxShadow: '0 2px 8px rgba(0,0,0,0.08)' }} />
      </ReactFlow>
    </>
  );
};

const floatBtnStyle: React.CSSProperties = {
  background: 'var(--bg-panel)', border: '1px solid var(--border-light)',
  color: 'var(--text-main)', padding: '7px 14px', borderRadius: '8px',
  fontSize: '12px', cursor: 'pointer', display: 'flex', alignItems: 'center',
  gap: '6px', fontFamily: 'Inter, sans-serif', fontWeight: 500,
  boxShadow: '0 2px 8px rgba(0,0,0,0.06)', transition: 'background 0.15s',
};

/* ══════════════════════════════════════════════════════
   HELPERS
   ══════════════════════════════════════════════════════ */
function findNode(tree: TreeNode, id: string): TreeNode | null {
  if (tree.id === id) return tree;
  for (const child of tree.children ?? []) {
    const found = findNode(child, id);
    if (found) return found;
  }
  return null;
}

const legendItems = [
  { color: '#7C3AED', label: 'Data Ingestion' },
  { color: '#10B981', label: 'Backend API' },
  { color: '#F59E0B', label: 'Math Engine' },
  { color: '#EC4899', label: 'Conformal Prediction' },
  { color: '#6366F1', label: 'LLM Layer' },
];

/* ══════════════════════════════════════════════════════
   MAIN VIEW
   ══════════════════════════════════════════════════════ */
const ArchitectureView: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', background: 'var(--bg-page)', color: 'var(--text-main)', fontFamily: 'Inter, sans-serif' }}>

      {/* ── Navbar ── */}
      <nav style={{
        position: 'sticky', top: 0, zIndex: 100,
        background: 'var(--bg-panel-trans)', backdropFilter: 'blur(20px)',
        borderBottom: '1px solid var(--border-light)',
        padding: '0 40px', height: '64px',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        boxShadow: '0 1px 16px rgba(124,58,237,0.05)', flexShrink: 0,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <button onClick={() => navigate('/')} style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '9px', padding: '4px 0' }}>
            <div style={{ width: '28px', height: '28px', borderRadius: '7px', background: 'linear-gradient(135deg, #7C3AED, #4F46E5)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Activity size={13} color="white" />
            </div>
            <span style={{ fontSize: '16px', fontWeight: 700, color: 'var(--text-main)', fontFamily: 'Space Grotesk, sans-serif' }}>FinSight</span>
          </button>
          <span style={{ color: 'var(--border-light)' }}>/</span>
          <span style={{ fontSize: '14px', color: 'var(--text-muted)', fontFamily: 'JetBrains Mono' }}>architecture</span>
        </div>
        <button onClick={() => navigate('/app/drop')}
          style={{ background: 'linear-gradient(135deg, #7C3AED, #4F46E5)', border: 'none', color: 'white', padding: '8px 18px', borderRadius: '8px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '14px', fontWeight: 500, boxShadow: '0 0 16px rgba(124,58,237,0.25)' }}>
          Try Dashboard <ArrowRight size={14} />
        </button>
      </nav>

      {/* ── Info Banner ── */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2, duration: 0.5 }}
        style={{
          padding: '16px 40px', background: 'var(--bg-panel)',
          borderBottom: '1px solid var(--border-light)',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          flexShrink: 0, flexWrap: 'wrap', gap: '12px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{
            width: '40px', height: '40px', borderRadius: '12px',
            background: 'linear-gradient(135deg, rgba(124,58,237,0.12), rgba(79,70,229,0.08))',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Layers size={20} color="#7C3AED" />
          </div>
          <div>
            <h2 style={{ margin: 0, fontSize: '17px', fontWeight: 700, fontFamily: 'Space Grotesk, sans-serif', color: 'var(--text-main)' }}>
              System Architecture Blueprint
            </h2>
            <p style={{ margin: '2px 0 0', fontSize: '12px', color: 'var(--text-sub)' }}>
              Click any branch to expand · Drag nodes to rearrange · Scroll to zoom · Tags and images appear on expand
            </p>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '14px', alignItems: 'center', flexWrap: 'wrap' }}>
          {legendItems.map(item => (
            <div key={item.label} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: item.color, boxShadow: `0 0 6px ${item.color}50` }} />
              <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'JetBrains Mono' }}>{item.label}</span>
            </div>
          ))}
        </div>
      </motion.div>

      {/* ── Mind Map Canvas ── */}
      <div style={{ flex: 1, position: 'relative' }}>
        <ReactFlowProvider>
          <ArchitectureGraph />
        </ReactFlowProvider>
      </div>
    </div>
  );
};

export default ArchitectureView;
