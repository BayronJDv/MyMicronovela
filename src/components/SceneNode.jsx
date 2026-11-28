import { Handle, Position } from '@xyflow/react'

export default function SceneNode({ data, selected }) {
  return (
    <div className={`scene-node${selected ? ' is-selected' : ''}`}>
      <Handle type="target" position={Position.Left} />
      <div className="scene-node__head">
        <strong>{data.title}</strong>
        {data.isStart && <span className="badge badge--start">Inicio</span>}
        {data.isEnd && <span className="badge badge--end">Final</span>}
      </div>
      <p className="scene-node__meta">
        {data.lines} diálogos · {data.choices} opciones
      </p>
      <Handle type="source" position={Position.Right} />
    </div>
  )
}
