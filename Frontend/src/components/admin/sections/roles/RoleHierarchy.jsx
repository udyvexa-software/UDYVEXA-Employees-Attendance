import React, { useCallback, useEffect, useMemo } from "react";
import ReactFlow, {
  useNodesState,
  useEdgesState,
  addEdge,
  MiniMap,
  Controls,
  Background,
  MarkerType,
} from "reactflow";
import "reactflow/dist/style.css";
import dagre from "dagre";
import axios from "axios";

// Node dimensions for layout
const nodeWidth = 180;
const nodeHeight = 50;

const getLayoutedElements = (nodes, edges, direction = "TB") => {
  const dagreGraph = new dagre.graphlib.Graph();
  dagreGraph.setDefaultEdgeLabel(() => ({}));

  dagreGraph.setGraph({ rankdir: direction });

  nodes.forEach((node) => {
    dagreGraph.setNode(node.id, { width: nodeWidth, height: nodeHeight });
  });

  edges.forEach((edge) => {
    dagreGraph.setEdge(edge.source, edge.target);
  });

  dagre.layout(dagreGraph);

  const layoutedNodes = nodes.map((node) => {
    const nodeWithPosition = dagreGraph.node(node.id);
    node.targetPosition = "top";
    node.sourcePosition = "bottom";

    // We are shifting the dagre node position (anchor=center center) to the top left
    // so it matches the React Flow node anchor point (top left).
    node.position = {
      x: nodeWithPosition.x - nodeWidth / 2,
      y: nodeWithPosition.y - nodeHeight / 2,
    };

    return node;
  });

  return { nodes: layoutedNodes, edges };
};

const RoleHierarchy = ({ roles, fetchRoles, token }) => {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // Transform roles data into Graph Elements
  useEffect(() => {
    const supremeId = "supreme_root";
    
    // Define Supreme Node
    const supremeNode = {
      id: supremeId,
      type: "input", // Input type implies it's a source only (top)
      data: { label: "Supreme Admin" },
      position: { x: 0, y: 0 },
      style: { 
        background: '#4f46e5', 
        color: 'white', 
        border: '1px solid #312e81', 
        borderRadius: '8px', 
        fontWeight: 'bold',
        width: 180 
      },
    };

    const roleNodes = roles.map((r) => ({
      id: r._id,
      data: { label: r.name },
      position: { x: 0, y: 0 }, // Position handled by dagre
      style: {
        background: r.type === "Manager" ? "#f3e8ff" : "#ffffff",
        border: r.type === "Manager" ? "1px solid #9333ea" : "1px solid #cbd5e1",
        color: r.type === "Manager" ? "#6b21a8" : "#334155",
        width: 180,
        borderRadius: '8px', 
      },
    }));

    const allNodes = [supremeNode, ...roleNodes];

    const allEdges = roles.map((r) => {
      const source = r.reportsTo ? r.reportsTo : supremeId;
      return {
        id: `e-${source}-${r._id}`,
        source: source,
        target: r._id,
        type: "smoothstep",
        markerEnd: {
          type: MarkerType.ArrowClosed,
        },
        animated: true,
      };
    });

    const { nodes: layoutedNodes, edges: layoutedEdges } = getLayoutedElements(
      allNodes,
      allEdges
    );

    setNodes(layoutedNodes);
    setEdges(layoutedEdges);
  }, [roles, setNodes, setEdges]);

  const onConnect = useCallback(
    async (params) => {
      // Prevent connecting to self
      if (params.source === params.target) return;

      // Optimistic update
      setEdges((eds) => addEdge(params, eds));

      const targetRoleId = params.target;
      const sourceRoleId = params.source; // ID of the new manager (or supreme_root)

      const reportsTo = sourceRoleId === "supreme_root" ? null : sourceRoleId;

      try {
        await axios.put(
            `/roles/${targetRoleId}`,
            { reportsTo },
            { headers: { Authorization: `Bearer ${token}` } }
        );
        fetchRoles(); // Refresh to ensure sync
      } catch (err) {
        console.error("Failed to link roles", err);
        // Revert (could be improved)
        fetchRoles();
      }
    },
    [setEdges, token, fetchRoles]
  );

  return (
    <div className="h-[600px] w-full border rounded-xl bg-slate-50 overflow-hidden shadow-inner">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        fitView
      >
        <Controls />
        <MiniMap />
        <Background gap={12} size={1} />
      </ReactFlow>
      <div className="p-2 text-xs text-slate-500 bg-white border-t text-center">
        Drag from one role's bottom handle to another's top handle to assign hierarchy. 
        Supreme Admin is the default parent.
      </div>
    </div>
  );
};

export default RoleHierarchy;
