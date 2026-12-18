import { useEffect, useRef, useState } from 'react'
import {
  ArrowRight, BriefcaseBusiness, CheckCircle2, ChevronDown, Menu,
  Moon, Search, Sparkles, Star, Sun, Users, X, Zap
} from 'lucide-react'

type Role = 'Freelancer' | 'Client' | 'Student' | 'Business'

const freelancers = [
  { name: 'Aisha Verma', role: 'Product Designer', skills: ['UI/UX', 'Figma'], rate: '$48/hr', score: '96', initials: 'AV', color: 'purple' },
  { name: 'Daniel Kim', role: 'Full-stack Developer', skills: ['React', 'Node.js'], rate: '$62/hr', score: '94', initials: 'DK', color: 'cyan' },
  { name: 'Maya Patel', role: 'Brand Strategist', skills: ['Branding', 'Growth'], rate: '$55/hr', score: '98', initials: 'MP', color: 'orange' },
]

const projects = [
  { title: 'AI Dashboard for a Fintech Startup', category: 'Product Design', budget: '$4k–$7k', match: 98, skills: ['Figma', 'SaaS'] },
  { title: 'React Developer for Logistics Platform', category: 'Development', budget: '$3k–$5k', match: 95, skills: ['React', 'TypeScript'] },
  { title: 'Growth Campaign for Climate Tech', category: 'Marketing', budget: '$2k–$4k', match: 91, skills: ['Strategy', 'Content'] },
]

function scrollToId(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
}

function Mascot({ onOpen }: { onOpen: () => void }) {
  const [pupil, setPupil] = useState({ x: 0, y: 0 })
  useEffect(() => {
    const move = (event: MouseEvent) => {
      const rect = document.querySelector('.mascot')?.getBoundingClientRect()
      if (!rect) return
      const cx = rect.left + rect.width / 2
      const cy = rect.top + rect.height / 2
      const angle = Math.atan2(event.clientY - cy, event.clientX - cx)
      const distance = Math.min(4, Math.hypot(event.clientX - cx, event.clientY - cy) / 35)
      setPupil({ x: Math.cos(angle) * distance, y: Math.sin(angle) * distance })
    }
    window.addEventListener('mousemove', move)
    return () => window.removeEventListener('mousemove', move)
  }, [])
  return (
    <button className="mascot" onClick={onOpen} aria-label="Open ConnectPros assistant">
      <span className="mascot-antenna" />
      <span className="mascot-face">
        <span className="mascot-eye" style={{ transform: `translate(${pupil.x}px, ${pupil.y}px)` }} />
        <span className="mascot-eye" style={{ transform: `translate(${pupil.x}px, ${pupil.y}px)` }} />
      </span>
    </button>
  )
}

function ParticleField() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    let frame = 0
    let width = 0
    let height = 0
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const points = Array.from({ length: 42 }, (_, i) => ({
      x: (i * 97) % 1200,
      y: (i * 53) % 800,
      vx: ((i * 17) % 10 - 5) * 0.012,
      vy: ((i * 11) % 10 - 5) * 0.012,
    }))
    const resize = () => {
      width = canvas.width = window.innerWidth
      height = canvas.height = window.innerHeight
    }
    resize()
    window.addEventListener('resize', resize)
    const draw = () => {
      ctx.clearRect(0, 0, width, height)
      points.forEach((p) => {
        if (!reduceMotion) { p.x += p.vx; p.y += p.vy }
        if (p.x < 0 || p.x > width) p.vx *= -1
        if (p.y < 0 || p.y > height) p.vy *= -1
      })
      ctx.fillStyle = 'rgba(139,92,246,.55)'
      points.forEach((p) => { ctx.beginPath(); ctx.arc(p.x % width, p.y % height, 1.3, 0, Math.PI * 2); ctx.fill() })
      ctx.strokeStyle = 'rgba(139,92,246,.09)'
      for (let i = 0; i < points.length; i++) for (let j = i + 1; j < points.length; j++) {
        const a = points[i], b = points[j]
        const d = Math.hypot(a.x - b.x, a.y - b.y)
        if (d < 120) { ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke() }
      }
      if (!reduceMotion) frame = requestAnimationFrame(draw)
    }
    draw()
    return () => { window.removeEventListener('resize', resize); cancelAnimationFrame(frame) }
  }, [])
  return <canvas ref={canvasRef} className="particle-field" aria-hidden="true" />
}

function App() {
  const [assistant, setAssistant] = useState(false)
  const [auth, setAuth] = useState(false)
  const [role, setRole] = useState<Role>('Freelancer')
  const [menu, setMenu] = useState(false)
  const [light, setLight] = useState(false)
  const [query, setQuery] = useState('')
  const [notice, setNotice] = useState('')
  const [faq, setFaq] = useState<number | null>(0)
  const [authLoading, setAuthLoading] = useState(false)
  const [authError, setAuthError] = useState('')

  useEffect(() => { document.documentElement.dataset.theme = light ? 'light' : 'dark' }, [light])

  const notify = (message: string) => { setNotice(message); window.setTimeout(() => setNotice(''), 2600) }
  const search = (e: React.FormEvent) => {
    e.preventDefault()
    scrollToId('talent')
    notify(query ? `Showing matches for “${query}”` : 'Showing all opportunities')
  }

  return (
    <div className="app">
      <ParticleField />
      <Mascot onOpen={() => setAssistant(true)} />
      {assistant && (
        <div className="assistant">
          <div className="assistant-head"><b>Nova</b><button onClick={() => setAssistant(false)} aria-label="Close assistant"><X size={17}/></button></div>
          <p>Hi! I can help you explore ConnectPros.</p>
          <button onClick={() => { scrollToId('talent'); setAssistant(false) }}>Find talent</button>
          <button onClick={() => { scrollToId('projects'); setAssistant(false) }}>Explore projects</button>
        </div>
      )}

      <nav className="nav">
        <button className="brand" onClick={() => scrollToId('top')} aria-label="Go to top">
          <span className="brand-mark">C</span><span>CONNECT<span>PROS</span></span>
        </button>
        <div className={`nav-links ${menu ? 'open' : ''}`}>
          <button onClick={() => scrollToId('talent')}>Talent</button>
          <button onClick={() => scrollToId('projects')}>Projects</button>
          <button onClick={() => scrollToId('how')}>How it works</button>
          <button onClick={() => scrollToId('features')}>AI Features</button>
        </div>
        <div className="nav-actions">
          <button className="icon-btn" onClick={() => setLight(!light)} aria-label="Toggle theme">{light ? <Moon size={18}/> : <Sun size={18}/>}</button>
          <button className="text-btn" onClick={() => setAuth(true)}>Log in</button>
          <button className="primary small" onClick={() => setAuth(true)}>Join now</button>
          <button className="icon-btn mobile-menu" onClick={() => setMenu(!menu)} aria-label="Menu">{menu ? <X size={20}/> : <Menu size={20}/>}</button>
        </div>
      </nav>

      <main id="top">
        <section className="hero-section">
          <div className="eyebrow"><Sparkles size={14}/> AI-powered professional collaboration</div>
          <h1>Your skills. Your network.<br/><span>Your next opportunity.</span></h1>
          <p className="hero-copy">Discover exceptional talent and meaningful work in an intelligent marketplace built for people who create, build, and grow.</p>
          <form className="search" onSubmit={search}>
            <Search size={20}/>
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search skills, projects, or talent" aria-label="Search"/>
            <button type="submit">Explore <ArrowRight size={17}/></button>
          </form>
          <div className="hero-actions">
            <button className="primary" onClick={() => scrollToId('projects')}>Explore opportunities <ArrowRight size={18}/></button>
            <button className="secondary" onClick={() => scrollToId('talent')}>Hire talent</button>
          </div>
          <div className="trusted">
            <span>TRUSTED BY TEAMS AT</span>
            <b>Northstar</b><b>◆ vertex</b><b>QUANTUM</b><b>acme</b>
          </div>
        </section>

        <section className="stats">
          <div><strong>48K+</strong><span>Professionals</span></div>
          <div><strong>12K+</strong><span>Projects delivered</span></div>
          <div><strong>94%</strong><span>Successful matches</span></div>
          <div><strong>120+</strong><span>Countries</span></div>
        </section>

        <section className="section" id="talent">
          <div className="section-head"><div><span className="kicker">TOP TALENT</span><h2>People doing exceptional work</h2></div><button className="link-btn" onClick={() => notify('Talent directory loaded')}>View all talent <ArrowRight size={16}/></button></div>
          <div className="talent-grid">
            {freelancers.map((person) => (
              <article className="talent-card" key={person.name}>
                <div className="card-top"><div className={`avatar ${person.color}`}>{person.initials}</div><div className="availability">Available</div></div>
                <h3>{person.name}</h3><p>{person.role}</p>
                <div className="tags">{person.skills.map(s => <span key={s}>{s}</span>)}</div>
                <div className="talent-foot"><span><Star size={14} fill="currentColor"/> {person.score}% match</span><b>{person.rate}</b></div>
                <button onClick={() => notify(`Opening ${person.name}'s profile`)}>View profile</button>
              </article>
            ))}
          </div>
        </section>

        <section className="section" id="projects">
          <div className="section-head"><div><span className="kicker">CURATED FOR YOU</span><h2>Projects worth building</h2></div><button className="link-btn" onClick={() => notify('Project filters opened')}>Browse projects <ArrowRight size={16}/></button></div>
          <div className="project-grid">
            {projects.map((project) => (
              <article className="project-card" key={project.title}>
                <div className="project-head"><span>{project.category}</span><b>{project.match}% match</b></div>
                <h3>{project.title}</h3>
                <div className="tags">{project.skills.map(s => <span key={s}>{s}</span>)}</div>
                <div className="project-foot"><b>{project.budget}</b><button onClick={() => notify(`Proposal starter opened for “${project.title}”`)}>View project <ArrowRight size={15}/></button></div>
              </article>
            ))}
          </div>
        </section>

        <section className="section how" id="how">
          <span className="kicker">HOW IT WORKS</span><h2>From possibility to partnership</h2>
          <div className="steps">
            {[['1','Create your signal','Tell us what you do, want to learn, or need built.'],['2','Meet your matches','Our AI connects the right people and opportunities.'],['3','Collaborate & grow','Work together, build trust, and unlock what comes next.']].map(step => (
              <div className="step" key={step[0]}><span>{step[0]}</span><h3>{step[1]}</h3><p>{step[2]}</p></div>
            ))}
          </div>
        </section>

        <section className="section features" id="features">
          <div className="feature-panel">
            <div><span className="kicker">AI THAT WORKS FOR YOU</span><h2>Less searching.<br/>More meaningful matches.</h2><p>ConnectPros understands skills, goals, and context—then brings the right people and opportunities forward.</p><button className="primary" onClick={() => notify('AI match preview started')}>Try AI matching <Zap size={17}/></button></div>
            <div className="match-demo">
              <div className="demo-head"><Sparkles size={18}/><span>Talent match</span><b>98% fit</b></div>
              {['Advanced React architecture','Strong fintech experience','Available this week'].map(x => <div className="demo-row" key={x}><CheckCircle2 size={17}/>{x}</div>)}
            </div>
          </div>
          <div className="feature-grid">
            {[
              [Sparkles,'AI Talent Discovery','Find proven talent based on real project needs.'],
              [BriefcaseBusiness,'Project Matching','Turn your profile into a personalized opportunity feed.'],
              [Users,'TeamUp','Form skilled teams and collaborate from one workspace.'],
              [Zap,'FairPrice AI','Get a grounded estimate for scope and complexity.'],
            ].map(([Icon,title,copy]) => {
              const I = Icon as typeof Sparkles
              return <article key={title as string}><I size={22}/><h3>{title as string}</h3><p>{copy as string}</p></article>
            })}
          </div>
        </section>

        <section className="section faq">
          <div><span className="kicker">FAQ</span><h2>Everything you need to know</h2></div>
          <div className="faq-list">
            {[
              ['Is ConnectPros free to join?','Yes. Creating a profile and exploring the marketplace is free. Service fees may apply to paid transactions.'],
              ['How does AI matching work?','The demo presents a matching experience. Production matching requires configured backend and AI provider credentials.'],
              ['Can businesses build teams?','Yes. TeamUp is designed for assembling, inviting, and managing collaborators.'],
            ].map((item,i) => (
              <div className="faq-item" key={item[0]}>
                <button onClick={() => setFaq(faq === i ? null : i)}>{item[0]}<ChevronDown size={18}/></button>
                {faq === i && <p>{item[1]}</p>}
              </div>
            ))}
          </div>
        </section>

        <section className="cta">
          <h2>Your next opportunity is closer than you think.</h2>
          <p>Join the professional network built around how great work happens.</p>
          <button className="primary" onClick={() => setAuth(true)}>Create your profile <ArrowRight size={18}/></button>
        </section>
      </main>

      <footer>
        <div className="brand footer-brand"><span className="brand-mark">C</span><span>CONNECT<span>PROS</span></span></div>
        <p>Find. Connect. Collaborate. Grow.</p>
        <div className="footer-links"><button onClick={() => scrollToId('talent')}>Talent</button><button onClick={() => scrollToId('projects')}>Projects</button><button onClick={() => scrollToId('features')}>AI</button></div>
        <span>© 2026 ConnectPros</span>
      </footer>

      {auth && (
        <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setAuth(false) }}>
          <div className="modal">
            <button className="modal-close" onClick={() => setAuth(false)} aria-label="Close"><X size={19}/></button>
            <span className="kicker">WELCOME TO CONNECTPROS</span><h2>Create your account</h2>
            <div className="roles">{(['Freelancer','Client','Student','Business'] as Role[]).map(r => <button className={role === r ? 'active' : ''} onClick={() => setRole(r)} key={r}>{r}</button>)}</div>
            <form onSubmit={async (e) => {
              e.preventDefault()
              setAuthLoading(true)
              setAuthError('')
              const form = new FormData(e.currentTarget)
              try {
                const response = await fetch('http://localhost:4000/api/auth/register', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ name: form.get('name'), email: form.get('email'), password: form.get('password'), role }),
                })
                const data = await response.json()
                if (!response.ok) throw new Error(data.error || 'Registration failed')
                localStorage.setItem('connectpros_token', data.token)
                setAuth(false)
                notify(`${role} account created`)
              } catch (error) {
                setAuthError(error instanceof Error ? error.message : 'Registration failed')
              } finally {
                setAuthLoading(false)
              }
            }}>
              <label>Full name<input name="name" required placeholder="Your name"/></label>
              <label>Email address<input name="email" required type="email" placeholder="you@example.com"/></label>
              <label>Password<input name="password" required minLength={8} type="password" placeholder="At least 8 characters"/></label>
              {authError && <p className="demo-note" style={{color:'#fb7185'}}>{authError}</p>}
              <button className="primary" type="submit" disabled={authLoading}>{authLoading ? 'Creating account…' : `Continue as ${role}`}</button>
            </form>
            <p className="demo-note">Accounts are stored by the local ConnectPros API.</p>
          </div>
        </div>
      )}
      {notice && <div className="toast"><CheckCircle2 size={18}/>{notice}</div>}
    </div>
  )
}

export default App
