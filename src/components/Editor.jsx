import { useEffect, useMemo, useState } from 'react'
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  MarkerType,
  useNodesState,
  useEdgesState,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import SceneNode from './SceneNode'
import ScenePanel from './ScenePanel'
import StoryPanel from './StoryPanel'
import { layoutPositions, newScene, storyToFlow, uid, uniqueSceneId, validateStory } from '../story/schema'
import { downloadStory } from '../story/io'

const nodeTypes = { scene: SceneNode }

export default function Editor({ story, update, onSave, onReload, canSave }) {
  const [nodes, setNodes, onNodesChange] = useNodesState([])
  const [edges, setEdges, onEdgesChange] = useEdgesState([])
  const [selectedId, setSelectedId] = useState(null)
  const [view, setView] = useState('scene')

  const flow = useMemo(() => storyToFlow(story), [story])

  useEffect(() => {
    setNodes((current) =>
      flow.nodes.map((node) => {
        const existing = current.find((item) => item.id === node.id)
        return {
          ...node,
          position: existing ? existing.position : node.position,
          selected: node.id === selectedId,
        }
      }),
    )
    setEdges(flow.edges.map((edge) => ({ ...edge, markerEnd: { type: MarkerType.ArrowClosed } })))
  }, [flow, selectedId, setNodes, setEdges])

  const selectedScene = selectedId ? story.scenes[selectedId] : null
  const issues = validateStory(story)

  const addScene = () => {
    const id = uniqueSceneId(story, 'escena')
    update((current) => ({ ...current, scenes: { ...current.scenes, [id]: newScene(id) } }))
    setSelectedId(id)
  }

  const deleteScene = (id) => {
    update((current) => {
      const scenes = {}
      for (const [sceneId, scene] of Object.entries(current.scenes)) {
        if (sceneId === id) continue
        scenes[sceneId] = {
          ...scene,
          choices: scene.choices.map((choice) =>
            choice.target === id ? { ...choice, target: null } : choice,
          ),
        }
      }
      const positions = { ...current.positions }
      delete positions[id]
      const remaining = Object.keys(scenes)
      return {
        ...current,
        scenes,
        positions,
        startNode: current.startNode === id ? (remaining[0] ?? '') : current.startNode,
        endNodes: current.endNodes.filter((item) => item !== id),
      }
    })
    setSelectedId(null)
  }

  const duplicateScene = (id) => {
    const source = story.scenes[id]
    if (!source) return
    const newId = uniqueSceneId(story, `${id}-copia`)
    const copy = structuredClone(source)
    copy.id = newId
    copy.title = `${source.title} (copia)`
    copy.choices = copy.choices.map((choice) => ({
      ...choice,
      id: `${newId}-choice-${uid()}`,
    }))
    update((current) => ({ ...current, scenes: { ...current.scenes, [newId]: copy } }))
    setSelectedId(newId)
  }

  const autoLayout = () => {
    const positions = layoutPositions(story)
    update((current) => ({ ...current, positions }))
    setNodes((current) => current.map((node) => ({ ...node, position: positions[node.id] ?? node.position })))
  }

  return (
    <section className="editor">
      <div className="editor__toolbar">
        <button
          type="button"
          className={`button${view === 'story' ? ' is-active' : ''}`}
          onClick={() => setView('story')}
        >
          Historia
        </button>
        <button
          type="button"
          className="button"
          disabled={!canSave}
          title={canSave ? undefined : 'Inicia sesión para editar'}
          onClick={addScene}
        >
          Nueva escena
        </button>
        <button
          type="button"
          className="button"
          disabled={!canSave}
          title={canSave ? undefined : 'Inicia sesión para editar'}
          onClick={autoLayout}
        >
          Auto-organizar
        </button>
        <button type="button" className="button" onClick={onSave} disabled={!canSave}>
          Guardar ahora
        </button>
        <button type="button" className="button" onClick={onReload}>
          Recargar de Supabase
        </button>
        <button type="button" className="button" onClick={() => downloadStory(story)}>
          Exportar JSON
        </button>
        <span className={`editor__issues editor__issues--${issues.length ? 'active' : 'ok'}`}>
          {issues.length ? `${issues.length} aviso(s)` : 'Sin avisos'}
        </span>
        {!canSave && <span className="editor__readonly">Modo consulta: inicia sesión para editar</span>}
      </div>

      <div className="editor__main">
        <div className="editor__canvas">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            nodesDraggable={canSave}
            nodesConnectable={false}
            onNodeClick={(event, node) => {
              setSelectedId(node.id)
              setView('scene')
            }}
            onNodeDragStop={
              canSave
                ? (event, node) =>
                    update((current) => ({
                      ...current,
                      positions: {
                        ...current.positions,
                        [node.id]: { x: node.position.x, y: node.position.y },
                      },
                    }))
                : undefined
            }
            nodeTypes={nodeTypes}
            fitView
            proOptions={{ hideAttribution: true }}
          >
            <Background />
            <Controls />
            <MiniMap pannable zoomable />
          </ReactFlow>
        </div>

        <aside className="editor__panel">
          {view === 'story' ? (
            <StoryPanel story={story} update={update} canSave={canSave} />
          ) : selectedScene ? (
            <ScenePanel
              story={story}
              scene={selectedScene}
              update={update}
              canSave={canSave}
              onDelete={deleteScene}
              onDuplicate={duplicateScene}
              onClose={() => setSelectedId(null)}
              onRenamed={setSelectedId}
            />
          ) : (
            <div className="editor__empty">
              <p>Selecciona una escena del mapa para editarla, o abre “Historia”.</p>
            </div>
          )}
          <div className="issues">
            {issues.map((issue, index) => (
              <p key={index} className={`issue issue--${issue.level}`}>
                {issue.message}
              </p>
            ))}
          </div>
        </aside>
      </div>
    </section>
  )
}
