import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  BarChart3, Bookmark, ChevronRight, Compass, Copy, Mail,
  MapPin, Menu, MessageCircle, Phone, Search, Sparkles, UserRound, X,
  ExternalLink, Globe2, Send, CreditCard, CheckCircle2, LogOut
} from 'lucide-react'
import { Chatbot, type ChatAction } from './components/Chatbot'

const API=import.meta.env.VITE_API_URL||'http://localhost:4000'
const expertiseOptions=['Website Development','UI/UX Design','Graphic Design','Digital Marketing','SEO','Social Media Management','Video Editing','Content Writing','App Development']
type View='overview'|'discover'|'saved'|'contacted'|'outreach'|'profile'|'subscription'
type AppRole='Freelancer'|'Client'|'Admin'
type Lead={id:string;businessName:string;category:string;address:string|null;phone:string|null;website:string|null;email:string|null;mapsUrl:string;socialLinks:string[];serviceMatch:string;relevanceScore:number;reason:string}
  & {demo?:boolean}
type Managed={id:string;placeId:string;status:string;notes:string;lead:Lead}

function Mascot({onOpen}:{onOpen:()=>void}) {
  const [pupil,setPupil]=useState({x:0,y:0})
  useEffect(()=>{
    const move=(event:MouseEvent)=>{
      const rect=document.querySelector('.mascot')?.getBoundingClientRect()
      if(!rect)return
      const cx=rect.left+rect.width/2,cy=rect.top+rect.height/2
      const angle=Math.atan2(event.clientY-cy,event.clientX-cx)
      const d=Math.min(4,Math.hypot(event.clientX-cx,event.clientY-cy)/35)
      setPupil({x:Math.cos(angle)*d,y:Math.sin(angle)*d})
    }
    window.addEventListener('mousemove',move);return()=>window.removeEventListener('mousemove',move)
  },[])
  return <button className="mascot" onClick={onOpen} aria-label="Open ConnectPros assistant">
    <span className="mascot-status" title="Nova is online"/>
    <span className="mascot-antenna"/><span className="mascot-face">
      <span className="mascot-eye" style={{transform:`translate(${pupil.x}px,${pupil.y}px)`}}/>
      <span className="mascot-eye" style={{transform:`translate(${pupil.x}px,${pupil.y}px)`}}/>
      <span className="mascot-mouth"/>
    </span>
    <span className="mascot-tooltip">Ask Nova</span>
  </button>
}

function App(){
  const [token,setToken]=useState(localStorage.getItem('connectpros_token')||'')
  const [authOpen,setAuthOpen]=useState(!localStorage.getItem('connectpros_token'))
  const [authMode,setAuthMode]=useState<'login'|'register'>('register')
  const [selectedRole,setSelectedRole]=useState<AppRole>('Freelancer')
  const [appRole,setAppRole]=useState<AppRole>((sessionStorage.getItem('connectpros_role') as AppRole)||'Freelancer')
  const [adminStats,setAdminStats]=useState<{users:number;projects:number;applications:number;note:string}|null>(null)
  const [adminUsers,setAdminUsers]=useState<any[]>([])
  const [view,setView]=useState<View>('overview')
  const [sidebar,setSidebar]=useState(false)
  const [assistant,setAssistant]=useState(false)
  const [notice,setNotice]=useState('')
  const [loading,setLoading]=useState(false)
  const [error,setError]=useState('')
  const [userName,setUserName]=useState('')
  const [profile,setProfile]=useState<any>(null)
  const [location,setLocation]=useState('')
  const [radius,setRadius]=useState(10)
  const [expertise,setExpertise]=useState<string[]>([])
  const [leads,setLeads]=useState<Lead[]>([])
  const [managed,setManaged]=useState<Managed[]>([])
  const [selectedLead,setSelectedLead]=useState<Lead|null>(null)
  const [outreach,setOutreach]=useState('')
  const [demoNotice,setDemoNotice]=useState('')
  const [categoryFilter,setCategoryFilter]=useState('All')
  const [websiteFilter,setWebsiteFilter]=useState('All')

  const notify=(message:string)=>{setNotice(message);window.setTimeout(()=>setNotice(''),3000)}
  const authHeaders=useMemo<Record<string,string>>(()=>{
    const headers:Record<string,string>={}
    if(token) headers.Authorization=`Bearer ${token}`
    return headers
  },[token])
  const loadManaged=useCallback(async()=>{
    if(!token)return
    const r=await fetch(`${API}/api/leads/manage`,{headers:authHeaders})
    if(r.ok){const d=await r.json();setManaged(d.leads)}
  },[token,authHeaders])
  useEffect(()=>{
    if(token){
      fetch(`${API}/api/auth/me`,{headers:authHeaders}).then(r=>r.ok?r.json():null).then(d=>d&&setUserName(d.user.name))
      fetch(`${API}/api/profiles/me`,{headers:authHeaders}).then(r=>r.ok?r.json():null).then(d=>{
        if(d?.profile){setProfile(d.profile);setLocation(d.profile.city||'');setRadius(d.profile.radius||10);setExpertise(d.profile.expertise||d.profile.skills||[])}
      })
      loadManaged()
    }
  },[token,authHeaders,loadManaged])

  useEffect(()=>{
    if(!token||appRole!=='Admin')return
    fetch(`${API}/api/admin/stats`,{headers:authHeaders}).then(r=>r.ok?r.json():null).then(d=>d&&setAdminStats(d))
    fetch(`${API}/api/admin/users`,{headers:authHeaders}).then(r=>r.ok?r.json():null).then(d=>d&&setAdminUsers(d.users||[]))
  },[token,appRole,authHeaders])

  useEffect(()=>{
    const navigateFromLocation=()=>{
      if(window.location.hash==='#!landing'){
        if(token){
          window.history.replaceState({view:'app'},'', '#!app')
          setAuthOpen(false)
        }else{
          setAuthOpen(true)
        }
        return
      }
      if(window.location.hash==='#!app'){
        if(token)setAuthOpen(false)
        else{
          setAuthOpen(true)
          window.history.replaceState({view:'landing'},'', '#!landing')
        }
      }
    }
    if(!window.location.hash){
      if(token){
        window.history.replaceState({view:'landing'},'', '#!landing')
        window.history.pushState({view:'app'},'', '#!app')
      }else{
        window.history.replaceState({view:'landing'},'', '#!landing')
      }
    }
    navigateFromLocation()
    window.addEventListener('popstate',navigateFromLocation)
    window.addEventListener('hashchange',navigateFromLocation)
    return()=>{
      window.removeEventListener('popstate',navigateFromLocation)
      window.removeEventListener('hashchange',navigateFromLocation)
    }
  },[token])

  const showApp=()=>{
    window.history.pushState({view:'app'},'', '#!app')
    setAuthOpen(false)
  }

  const logout=async()=>{
    try{
      await fetch(`${API}/api/auth/logout`,{method:'POST',headers:authHeaders})
    }catch{}
    localStorage.removeItem('connectpros_token')
    setToken('')
    setUserName('')
    setProfile(null)
    setView('overview')
    setAuthMode('login')
    setAppRole('Freelancer')
    sessionStorage.removeItem('connectpros_role')
    setAuthOpen(true)
    setSidebar(false)
    window.history.pushState({view:'landing'},'', '#!landing')
  }

  const submitAuth=async(e:React.FormEvent<HTMLFormElement>)=>{
    e.preventDefault();setLoading(true);setError('')
    const form=new FormData(e.currentTarget)
    const body=authMode==='register'
      ?{name:form.get('name'),email:form.get('email'),password:form.get('password'),role:selectedRole==='Client'?'Client':'Freelancer'}
      :{email:form.get('email'),password:form.get('password')}
    try{
      const r=await fetch(`${API}/api/auth/${authMode==='register'?'register':'login'}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
      let d:any
      try{
        d=await r.json()
      }catch{
        throw new Error('The server returned an invalid response. Make sure the backend is running.')
      }
      if(!r.ok)throw new Error(d.error||'Authentication failed')
      let role:AppRole=selectedRole
      if(selectedRole==='Admin'){
        const statsResponse=await fetch(`${API}/api/admin/stats`,{headers:{Authorization:`Bearer ${d.token}`}})
        if(!statsResponse.ok)throw new Error('Administrator access required')
        const stats=await statsResponse.json();setAdminStats(stats)
        const usersResponse=await fetch(`${API}/api/admin/users`,{headers:{Authorization:`Bearer ${d.token}`}})
        if(usersResponse.ok)setAdminUsers((await usersResponse.json()).users||[])
      }else if(authMode==='login' && d.user.role!==selectedRole){
        throw new Error(`This account is registered as ${d.user.role}. Choose the matching login.`)
      }
      localStorage.setItem('connectpros_token',d.token);sessionStorage.setItem('connectpros_role',role);setToken(d.token);setAppRole(role);setUserName(d.user.name);showApp()
    }catch(e){
      if(e instanceof TypeError) setError('Cannot reach the server. Make sure the backend is running and the API URL is reachable.')
      else setError(e instanceof Error?e.message:'Authentication failed')
    }finally{setLoading(false)}
  }
  const saveProfile=async(e:React.FormEvent<HTMLFormElement>)=>{
    e.preventDefault();setLoading(true);setError('')
    const form=new FormData(e.currentTarget)
    const skills=expertise
    const body={title:String(form.get('title')),bio:String(form.get('bio')),skills,hourlyRate:Number(form.get('hourlyRate')||0),experience:String(form.get('experience')),availability:'Available',expertise,city:String(form.get('city')),area:String(form.get('area')||''),radius:Number(form.get('radius')),portfolioUrl:String(form.get('portfolio')||''),experienceText:String(form.get('experienceText')||'')}
    const r=await fetch(`${API}/api/profiles/me`,{method:'PUT',headers:{...authHeaders,'Content-Type':'application/json'},body:JSON.stringify(body)})
    const d=await r.json();if(r.ok){setProfile(d.profile);notify('Professional profile saved');setView('overview')}else setError(d.error||'Could not save profile')
    setLoading(false)
  }
  const discover=async()=>{
    if(!location||!expertise.length){setError('Add a location and at least one expertise in My Profile.');setView('profile');return}
    setLoading(true);setError('')
    const r=await fetch(`${API}/api/leads/discover`,{method:'POST',headers:{...authHeaders,'Content-Type':'application/json'},body:JSON.stringify({location,radius,expertise})})
    const d=await r.json()
    if(!r.ok)setError(d.error||'Lead discovery failed')
    else{setLeads(d.leads||[]);setDemoNotice(d.demo?d.notice||'Demo businesses shown':'');notify(`${d.leads?.length||0} ${d.demo?'demo':'public'} leads discovered`)}
    setLoading(false)
  }
  const manageLead=async(lead:Lead,status:string,notes='')=>{
    const r=await fetch(`${API}/api/leads/manage`,{method:'POST',headers:{...authHeaders,'Content-Type':'application/json'},body:JSON.stringify({placeId:lead.id,lead,status,notes})})
    if(r.ok){await loadManaged();notify(status==='saved'?'Lead saved':'Lead status updated')}
  }
  const generateOutreach=async(lead:Lead,channel='WhatsApp')=>{
    setSelectedLead(lead);setOutreach('');setLoading(true)
    const prompt=`Write a concise, respectful ${channel} outreach message to ${lead.businessName}, a ${lead.category} in ${lead.address||'their area'}. Freelancer service: ${lead.serviceMatch}. Specific publicly observable opportunity: ${lead.reason}. Do not invent facts or claim unmet needs not in the prompt.`
    const r=await fetch(`${API}/api/ai/generate`,{method:'POST',headers:{...authHeaders,'Content-Type':'application/json'},body:JSON.stringify({prompt})})
    const d=await r.json();setLoading(false)
    if(r.ok)setOutreach(d.text);else setError(d.error||'AI outreach is unavailable')
  }
  const filtered=leads.filter(l=>(categoryFilter==='All'||l.category.toLowerCase().includes(categoryFilter.toLowerCase()))&&(websiteFilter==='All'||(websiteFilter==='Available' ? Boolean(l.website):!l.website)))

  const nav:[View,string,any][]=[
    ['overview','Overview',BarChart3],['discover','Discover Leads',Compass],['saved','My Saved Leads',Bookmark],
    ['contacted','Contacted Leads',Phone],['outreach','AI Outreach Assistant',Sparkles],
    ['profile','My Profile',UserRound],['subscription','Subscription / Usage',CreditCard]]

  const handleChatAction=(action:ChatAction)=>{
    if(action.type==='outreach'&&action.text){
      setOutreach(action.text)
      setView('outreach')
      notify('Draft loaded into AI Outreach Assistant')
      return
    }
    if(action.type==='discover'){
      setView('discover')
      void discover()
      return
    }
    if(action.view){
      setView(action.view)
    }
  }

  const chatbotNode=(
    <Chatbot
      key={`${token ? appRole.toLowerCase() : 'guest'}-${token ? 'authenticated' : 'guest'}`}
      apiBase={API}
      open={assistant}
      onToggle={setAssistant}
      token={token}
      userName={userName}
      appRole={appRole}
      view={view}
      location={location}
      expertise={expertise}
      leadsCount={leads.length}
      selectedLead={selectedLead}
      onAction={handleChatAction}
    />
  )

  if(!token||authOpen)return <><div className="auth-page">
    <div className="ambient-orbs" aria-hidden="true"><i/><i/><i/><i/></div>
    <Mascot onOpen={()=>setAssistant(!assistant)} />
    <div className="auth-brand"><span className="brand-mark">C</span><b>CONNECT<span>PROS</span></b></div>
    <div className="auth-card">
      <span className="auth-kicker">CONNECTPROS WORKSPACE</span><h1>{authMode==='register'?'Create your workspace':'Welcome back'}</h1>
      <p>{selectedRole==='Admin'?'Administrator sign-in and platform controls.':selectedRole==='Client'?'Post work and manage professional engagements.':'Discover real nearby businesses and approach them professionally.'}</p>
      <div className="role-tabs" aria-label="Account type">
        {(['Freelancer','Client','Admin'] as AppRole[]).map(role=><button type="button" key={role} className={selectedRole===role?'active':''} onClick={()=>{setSelectedRole(role);setError('');if(role==='Admin')setAuthMode('login')}}>{role}</button>)}
      </div>
      <div className="auth-tabs"><button className={authMode==='register'?'active':''} onClick={()=>setAuthMode('register')}>Sign up</button><button className={authMode==='login'?'active':''} onClick={()=>setAuthMode('login')}>Log in</button></div>
      <form onSubmit={submitAuth}>
        {authMode==='register'&&selectedRole!=='Admin'&&<label>Full name<input name="name" required/></label>}
        <label>Email address<input name="email" type="email" required/></label>
        <label>Password<input name="password" type="password" minLength={8} required/></label>
        {error&&<div className="error-box">{error}</div>}
        {selectedRole==='Admin'&&<div className="demo-note">Admin access requires the account email to be listed in the server’s ADMIN_EMAILS setting.</div>}
        <button className="primary" disabled={loading||selectedRole==='Admin'&&authMode==='register'}>{loading?'Please wait…':authMode==='register'?'Create account':'Log in'}</button>
      </form>
    </div>
  </div>{chatbotNode}</>

  if(appRole==='Client') return <><div className="dashboard role-dashboard">
    <Mascot onOpen={()=>setAssistant(!assistant)} />
    <aside className="role-sidebar"><div className="logo"><span className="brand-mark">C</span><b>CONNECT<span>PROS</span></b></div><div className="role-side-title">CLIENT WORKSPACE</div><button className="active">Overview</button><button>Projects</button><button>Messages</button></aside>
    <main className="main"><header className="topbar"><div className="topbar-title">Client Overview</div><button className="logout-top" onClick={logout}><LogOut size={16}/>Log out</button></header><div className="content role-content">
      <div className="page-heading"><div><h1>Welcome, {userName||'Client'}</h1><p>Plan engagements and review professional support.</p></div></div>
      <div className="role-stat-grid"><div><span>Active projects</span><strong>0</strong></div><div><span>Open proposals</span><strong>0</strong></div><div><span>Saved freelancers</span><strong>0</strong></div></div>
      <div className="role-panel"><h2>Get started</h2><p>Create a project brief, invite professionals, and manage collaboration from one focused workspace.</p><button className="primary">Create project brief</button></div>
    </div></main>
  </div>{chatbotNode}</>

  if(appRole==='Admin') return <><div className="dashboard role-dashboard">
    <Mascot onOpen={()=>setAssistant(!assistant)} />
    <aside className="role-sidebar"><div className="logo"><span className="brand-mark">C</span><b>CONNECT<span>PROS</span></b></div><div className="role-side-title">ADMIN CONSOLE</div><button className="active">Overview</button><button>Users</button><button>Platform</button></aside>
    <main className="main"><header className="topbar"><div className="topbar-title">Administrator Overview</div><button className="logout-top" onClick={logout}><LogOut size={16}/>Log out</button></header><div className="content role-content">
      <div className="page-heading"><div><h1>Platform overview</h1><p>Local platform totals and account administration.</p></div></div>
      <div className="role-stat-grid"><div><span>Users</span><strong>{adminStats?.users ?? '—'}</strong></div><div><span>Projects</span><strong>{adminStats?.projects ?? '—'}</strong></div><div><span>Applications</span><strong>{adminStats?.applications ?? '—'}</strong></div></div>
      <div className="role-panel"><h2>Registered users</h2>{adminUsers.length?<div className="admin-user-list">{adminUsers.slice(0,12).map((u:any)=><div key={u.id}><b>{u.name}</b><span>{u.email}</span><em>{u.role}</em></div>)}</div>:<p>{adminStats?.note||'No user records loaded.'}</p>}</div>
    </div></main>
  </div>{chatbotNode}</>

  return <><div className="dashboard">
    <Mascot onOpen={()=>setAssistant(!assistant)} />
    <aside className={`sidebar ${sidebar?'open':''}`}>
      <div className="logo"><span className="brand-mark">C</span><b>CONNECT<span>PROS</span></b><button onClick={()=>setSidebar(false)}><X size={18}/></button></div>
      <div className="nav-label">WORKSPACE</div>
      {nav.map(([id,label,Icon])=><button key={id} className={view===id?'active':''} onClick={()=>{setView(id);setSidebar(false)}}><Icon size={18}/>{label}</button>)}
      <div className="sidebar-foot"><div className="avatar-mini">{userName.slice(0,1)||'F'}</div><div><b>{userName||'Freelancer'}</b><span>Freelancer plan</span></div><button className="logout-btn" onClick={logout} title="Log out" aria-label="Log out"><LogOut size={17}/></button></div>
    </aside>
    <main className="main">
      <header className="topbar"><button className="menu-btn" onClick={()=>setSidebar(true)}><Menu size={20}/></button><div className="topbar-title">{nav.find(n=>n[0]===view)?.[1]}</div><button className="profile-btn" onClick={()=>setView('profile')}>{userName.slice(0,1)||'F'}<span>{userName||'Freelancer'}</span></button></header>
      <div className="content">
        {notice&&<div className="success-toast"><CheckCircle2 size={16}/>{notice}</div>}
        {error&&<div className="error-banner">{error}<button onClick={()=>setError('')}><X size={15}/></button></div>}
        {view==='overview'&&<>
          <div className="page-heading"><div><h1>Good to see you, {userName.split(' ')[0]||'Freelancer'}</h1><p>Here is what is happening in your local lead pipeline.</p></div><button className="primary" onClick={()=>{setView('discover');discover()}}><Compass size={18}/>Discover Leads</button></div>
          <div className="stats-grid">
            {[['Leads Discovered',leads.length,Compass],['Saved Leads',managed.filter(m=>m.status==='saved').length,Bookmark],['Contacted',managed.filter(m=>m.status==='contacted').length,Phone],['Interested',managed.filter(m=>m.status==='interested').length,MessageCircle],['Converted',managed.filter(m=>m.status==='converted').length,CheckCircle2]].map(([label,value,Icon]:any)=><div className="stat-card" key={label}><div><span>{label}</span><strong>{value}</strong></div><Icon size={20}/></div>)}
          </div>
          <div className="panel"><h2>Pipeline activity</h2>{managed.length?<div className="activity-list">{managed.slice(0,5).map(m=><div key={m.id}><span className={`status-dot ${m.status}`}/><b>{m.lead.businessName}</b><em>{m.status}</em></div>)}</div>:<div className="empty-state"><Compass/><h3>Your pipeline is ready</h3><p>Discover nearby public businesses to begin.</p><button onClick={()=>setView('discover')}>Discover Leads</button></div>}</div>
        </>}
        {view==='discover'&&<>
          <div className="page-heading"><div><h1>Discover Leads</h1><p>Find permitted public business records near you.</p></div></div>
          <div className="discovery-bar">
            <label><MapPin size={16}/>Location<input value={location} onChange={e=>setLocation(e.target.value)} placeholder="City or area"/></label>
            <label>Radius<select value={radius} onChange={e=>setRadius(Number(e.target.value))}>{[5,10,25,50].map(n=><option key={n} value={n}>{n} km</option>)}</select></label>
            <button className="primary" onClick={discover} disabled={loading}>{loading?'Searching…':'Discover Leads'}<ChevronRight size={17}/></button>
          </div>
          <div className="filters"><select value={categoryFilter} onChange={e=>setCategoryFilter(e.target.value)}><option>All</option><option>Cafe</option><option>Restaurant</option><option>Salon</option><option>Gym</option><option>Clinic</option></select><select value={websiteFilter} onChange={e=>setWebsiteFilter(e.target.value)}><option>All</option><option>Available</option><option>Not available</option></select><span>{filtered.length} leads</span></div>
          {demoNotice&&<div className="demo-banner"><b>DEMO DATA</b> {demoNotice}</div>}
          {loading?<div className="loading">Searching permitted public business sources…</div>:filtered.length?<div className="lead-grid">{filtered.map(lead=><LeadCard key={lead.id} lead={lead} onSave={()=>manageLead(lead,'saved')} onStatus={status=>manageLead(lead,status)} onOutreach={()=>{setView('outreach');generateOutreach(lead)}}/> )}</div>:<div className="empty-state"><Search/><h3>No leads to show yet</h3><p>Choose Discover Leads. Real results appear only when a configured provider returns permitted records.</p></div>}
        </>}
        {(view==='saved'||view==='contacted')&&<><div className="page-heading"><div><h1>{view==='saved'?'My Saved Leads':'Contacted Leads'}</h1><p>Your outreach pipeline.</p></div></div><div className="lead-list">{managed.filter(m=>view==='saved'?m.status==='saved':m.status==='contacted').map(m=><LeadCard key={m.id} lead={m.lead} onSave={()=>manageLead(m.lead,'saved')} onStatus={status=>manageLead(m.lead,status)} onOutreach={()=>{setView('outreach');generateOutreach(m.lead)}}/>)}{!managed.some(m=>view==='saved'?m.status==='saved':m.status==='contacted')&&<div className="empty-state"><Bookmark/><h3>No leads here</h3></div>}</div></>}
        {view==='outreach'&&<div className="outreach-layout"><section className="panel"><h2>AI Outreach Assistant</h2>{selectedLead?<><h3>{selectedLead.businessName}</h3><p>{selectedLead.address}</p><div className="channel-tabs">{['WhatsApp','Email','Instagram DM'].map(c=><button key={c} onClick={()=>generateOutreach(selectedLead,c)}>{c}</button>)}</div><textarea value={outreach} onChange={e=>setOutreach(e.target.value)} placeholder="Choose Generate Outreach Message from a lead"/><div className="outreach-actions"><button onClick={()=>navigator.clipboard.writeText(outreach)}><Copy size={16}/>Copy</button>{selectedLead.phone&&<a href={`https://wa.me/${selectedLead.phone.replace(/\D/g,'')}?text=${encodeURIComponent(outreach)}`} target="_blank"><Send size={16}/>Open WhatsApp</a>}<a href={`mailto:${selectedLead.email||''}?subject=${encodeURIComponent(`Professional ${selectedLead.category} services`) }&body=${encodeURIComponent(outreach)}`}><Mail size={16}/>Open email draft</a></div></>:<div className="empty-state"><Sparkles/><h3>Select a lead</h3><p>Use Generate Outreach Message on a discovered lead.</p></div>}</section></div>}
        {view==='profile'&&<div className="profile-layout"><section className="panel"><div className="panel-head"><h2>Professional Profile</h2><span>Freelancer</span></div><form className="profile-form" onSubmit={saveProfile}>
          <label>Professional title<input name="title" defaultValue={profile?.title||''} required/></label>
          <label>City / preferred location<input name="city" value={location} onChange={e=>setLocation(e.target.value)} required/></label>
          <label>Area (optional)<input name="area" defaultValue={profile?.area||''}/></label>
          <label>Search radius<select name="radius" value={radius} onChange={e=>setRadius(Number(e.target.value))}>{[5,10,25,50].map(n=><option key={n} value={n}>{n} km</option>)}</select></label>
          <label>Portfolio URL<input name="portfolio" type="url" defaultValue={profile?.portfolioUrl||''}/></label>
          <label>Experience<select name="experience" defaultValue={profile?.experience||'Entry'}><option>Entry</option><option>Intermediate</option><option>Expert</option></select></label>
          <label>Hourly rate (optional)<input name="hourlyRate" type="number" min="0" defaultValue={profile?.hourlyRate||''}/></label>
          <label className="full">Professional biography<textarea name="bio" minLength={20} defaultValue={profile?.bio||''} required/></label>
          <label className="full">Experience details<textarea name="experienceText" defaultValue={profile?.experienceText||''}/></label>
          <fieldset className="full"><legend>Expertise / services</legend><div className="expertise-grid">{expertiseOptions.map(e=><button type="button" key={e} className={expertise.includes(e)?'selected':''} onClick={()=>setExpertise(expertise.includes(e)?expertise.filter(x=>x!==e):[...expertise,e])}>{e}</button>)}</div></fieldset>
          {error&&<div className="error-box full">{error}</div>}<button className="primary full" disabled={loading||!expertise.length}>{loading?'Saving…':'Save professional profile'}</button>
        </form></section></div>}
        {view==='subscription'&&<div className="subscription-grid">{[['Free','0','25 lead discoveries / month'],['Professional','499','Unlimited lead discovery'],['Business','1499','Team and usage controls']].map(p=><div className="plan" key={p[0]}><h3>{p[0]}</h3><strong>{p[1]}<span>/month</span></strong><p>{p[2]}</p><button>Current / configure</button></div>)}</div>}
      </div>
    </main>
  </div>{chatbotNode}</>

  function LeadCard({lead,onSave,onStatus,onOutreach}:{lead:Lead,onSave:()=>void,onStatus:(status:string)=>void,onOutreach:()=>void}){
    return <article className="lead-card">{lead.demo&&<div className="demo-card-label">DEMO BUSINESS</div>}<div className="lead-card-top"><span className="category">{lead.category}</span><b>{lead.relevanceScore}% match</b></div><h3>{lead.businessName}</h3><p className="reason">{lead.reason}</p><div className="lead-info">{lead.address&&<span><MapPin size={15}/>{lead.address}</span>} {lead.phone&&<span><Phone size={15}/>{lead.phone}</span>} {lead.website?<a href={lead.website} target="_blank"><Globe2 size={15}/>Website</a>:<span><Globe2 size={15}/>Website not listed</span>}<a href={lead.mapsUrl} target="_blank"><ExternalLink size={15}/>Maps search</a></div><div className="lead-actions"><button onClick={onSave}><Bookmark size={15}/>Save</button><select aria-label="Lead status" defaultValue="saved" onChange={e=>onStatus(e.target.value)}><option value="saved">Saved</option><option value="contacted">Contacted</option><option value="interested">Interested</option><option value="converted">Converted</option><option value="removed">Remove</option></select><button className="ai" onClick={onOutreach}><Sparkles size={15}/>Generate Outreach Message</button></div></article>
  }
}

export default App
