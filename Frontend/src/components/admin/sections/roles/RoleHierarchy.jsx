import React, { useCallback, useEffect, useState } from "react";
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
import axios from "../../../../axiosConfig";
import { AlertCircle } from "lucide-react";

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
      x: (nodeWithPosition?.x || 0) - nodeWidth / 2,
      y: (nodeWithPosition?.y || 0) - nodeHeight / 2,
    };

    return node;
  });

  return { nodes: layoutedNodes, edges };
};

const RoleHierarchy = ({ roles = [], fetchRoles, token }) => {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [errorMsg, setErrorMsg] = useState("");

  const authConfig = token ? { headers: { Authorization: `Bearer ${token}` } } : undefined;

  // Transform roles data into Graph Elements
  useEffect(() => {
    const supremeId = "supreme_root";
    const safeRoles = Array.isArray(roles) ? roles : [];
    const validRoleIds = new Set(safeRoles.map((r) => String(r._id || r.id)));

    // Define Supreme Node
    const supremeNode = {
      id: supremeId,
      type: "input", // Input type implies it's a source only (top)
      data: { label: "Supreme Admin (UDYVEXA)" },
      position: { x: 0, y: 0 },
      style: {
        background: "linear-gradient(135deg, #02122c, #003882)",
        color: "white",
        border: "1px solid #018ffc",
        borderRadius: "12px",
        fontWeight: "bold",
        fontSize: "12px",
        boxShadow: "0 4px 12px rgba(2, 18, 44, 0.25)",
        width: 190,
      },
    };

    const roleNodes = safeRoles.map((r) => ({
      id: String(r._id || r.id),
      data: { label: r.name },
      position: { x: 0, y: 0 }, // Position handled by dagre
      style: {
        background: r.type === "Manager" ? "#f0f9ff" : "#ffffff",
        border: r.type === "Manager" ? "1.5px solid #018ffc" : "1px solid #cbd5e1",
        color: r.type === "Manager" ? "#0369a1" : "#334155",
        width: 180,
        borderRadius: "12px",
        fontWeight: r.type === "Manager" ? "600" : "500",
        fontSize: "12px",
        boxShadow: "0 2px 6px rgba(0,0,0,0.04)",
      },
    }));

    const allNodes = [supremeNode, ...roleNodes];

    const allEdges = safeRoles.map((r) => {
      const roleId = String(r._id || r.id);
      const rawParent = r.reportsTo ? String(r.reportsTo) : null;
      const source =
        rawParent && rawParent !== roleId && validRoleIds.has(rawParent)
          ? rawParent
          : supremeId;
      return {
        id: `e-${source}-${roleId}`,
        source,
        target: roleId,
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

  const wouldCreateCycle = useCallback(
    (sourceId, targetId) => {
      if (sourceId === "supreme_root") return false;
      if (sourceId === targetId) return true;
      const safeRoles = Array.isArray(roles) ? roles : [];
      const parentMap = new Map(
        safeRoles.map((r) => [
          String(r._id || r.id),
          r.reportsTo ? String(r.reportsTo) : null,
        ])
      );
      let current = String(sourceId);
      const visited = new Set([String(targetId)]);
      while (current) {
        if (visited.has(current)) return true;
        visited.add(current);
        current = parentMap.get(current) || null;
      }
      return false;
    },
    [roles]
  );

  const onConnect = useCallback(
    async (params) => {
      setErrorMsg("");
      if (!params.source || !params.target || params.source === params.target) return;
      if (params.target === "supreme_root") return;

      if (wouldCreateCycle(params.source, params.target)) {
        setErrorMsg("Invalid hierarchy: circular reporting is not allowed.");
        return;
      }

      // Optimistic update: replace any previous incoming edge for target
      setEdges((eds) =>
        addEdge(
          {
            ...params,
            type: "smoothstep",
            markerEnd: { type: MarkerType.ArrowClosed },
            animated: true,
          },
          eds.filter((e) => e.target !== params.target)
        )
      );

      const targetRoleId = params.target;
      const sourceRoleId = params.source;
      const reportsTo = sourceRoleId === "supreme_root" ? null : sourceRoleId;

      try {
        await axios.put(`/roles/${targetRoleId}`, { reportsTo }, authConfig);
        await fetchRoles();
      } catch (err) {
        console.error("Failed to link roles", err);
        setErrorMsg(err.response?.data?.message || "Failed to update hierarchy.");
        await fetchRoles();
      }
    },
    [setEdges, authConfig, fetchRoles, wouldCreateCycle]
  );

  return (
    <div className="h-[600px] w-full border rounded-xl bg-slate-50 overflow-hidden shadow-inner flex flex-col">
      {errorMsg && (
        <div className="px-3 py-2 bg-red-50 border-b border-red-200 flex items-center gap-2 text-xs text-red-700">
          <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
          <span>{errorMsg}</span>
        </div>
      )}
      <div className="flex-1 min-h-0">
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
      </div>
      <div className="p-2 text-xs text-slate-500 bg-white border-t text-center shrink-0">
        Drag from one role&apos;s bottom handle to another&apos;s top handle to assign hierarchy.
        Supreme Admin is the default parent.
      </div>
    </div>
  );
};

export default RoleHierarchy;
