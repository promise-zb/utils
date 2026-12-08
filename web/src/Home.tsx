import { tools, type ToolId } from '@local/shared'
import { Link } from 'react-router-dom'

interface ToolIconProps {
  id: ToolId
}

function ToolIcon({ id }: ToolIconProps) {
  return (
    <span className={`home-icon home-icon-${id}`} aria-hidden="true">
      {id === 'floor-area' ? (
        <svg viewBox="0 0 24 24">
          <rect x="4" y="4" width="16" height="16" rx="2" />
          <path d="M8 16V8M8 16h8" />
        </svg>
      ) : null}
      {id === 'sign' ? (
        <svg viewBox="0 0 24 24">
          <path d="M14 5l5 5-9.5 9.5H4.5V14.5L14 5z" />
          <path d="M12 7l5 5" />
        </svg>
      ) : null}
      {id === 'cidr' ? (
        <svg viewBox="0 0 24 24">
          <circle cx="6" cy="12" r="2.2" />
          <circle cx="18" cy="7" r="2.2" />
          <circle cx="18" cy="17" r="2.2" />
          <path d="M8.2 12H16M16.2 8.6 8.2 12l8 3.4" />
        </svg>
      ) : null}
      {id === 'sz-map' ? (
        <svg viewBox="0 0 24 24">
          <path d="M4 7l5-2 6 2 5-2v12l-5 2-6-2-5 2V7z" />
          <path d="M9 5v12M15 7v12" />
        </svg>
      ) : null}
    </span>
  )
}

export default function Home() {
  return (
    <main className="home">
      <h1>工具</h1>
      <ul>
        {tools.map((tool) => (
          <li key={tool.id}>
            <Link to={tool.path}>
              <strong>
                <ToolIcon id={tool.id} />
                {tool.name}
              </strong>
              <span>{tool.summary}</span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  )
}
