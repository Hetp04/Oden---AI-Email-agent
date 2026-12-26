import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles.css'

function App() {
  return (
    <div className="flex min-h-screen">
      <aside
        className="w-52 shrink-0 border-r border-gray-200 bg-gray-50 px-6 py-8"
        aria-label="Application"
      >
        <span className="text-xl font-semibold tracking-tight">Loop</span>
        <p className="mt-2 text-sm text-gray-500">Your action inbox</p>
      </aside>
      <main className="flex flex-1 items-center justify-center p-10">
        <section className="max-w-md">
          <h1 className="text-2xl font-semibold tracking-tight">
            A home for your follow-through.
          </h1>
          <p className="mt-4 leading-7 text-gray-600">
            Keep track of what you owe, what you’re waiting on, and what needs a
            follow-up.
          </p>
          <div className="mt-8 border-t border-gray-200 pt-5 text-sm leading-6 text-gray-600">
            <p>
              {window.loop?.platform === 'desktop'
                ? 'Desktop foundation is ready.'
                : 'Desktop bridge is unavailable. Open Loop from the desktop app.'}
            </p>
            <p className="mt-2">
              This initial build does not connect to email or AI yet. Demo
              screens and card interactions come next.
            </p>
          </div>
        </section>
      </main>
    </div>
  )
}

const root = document.getElementById('root')
if (!root) throw new Error('Missing application root')
createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
