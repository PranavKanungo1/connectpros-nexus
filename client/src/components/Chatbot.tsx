import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { Bot, Check, Copy, RotateCcw, Send, Sparkles, X } from 'lucide-react'

export type ChatView = 'overview' | 'discover' | 'saved' | 'contacted' | 'outreach' | 'profile' | 'subscription'
export type ChatRole = 'Freelancer' | 'Client' | 'Admin'

export type ChatLeadContext = {
  businessName: string
  category: string
  address?: string | null
  website?: string | null
  phone?: string | null
  serviceMatch?: string
  reason?: string
}

export type ChatAction = {
  label: string
  type: 'navigate' | 'outreach' | 'discover'
  view?: ChatView
  text?: string
}

type ChatMessage = {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: string
  actions?: ChatAction[]
}

type ChatbotProps = {
  apiBase: string
  open: boolean
  onToggle: (next: boolean) => void
  token: string
  userName: string
  appRole: ChatRole
  view: ChatView
  location: string
  expertise: string[]
  leadsCount: number
  selectedLead: ChatLeadContext | null
  onAction: (action: ChatAction) => void
}

function nowTime() {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

function makeWelcomeMessage(token: string, userName: string, appRole: ChatRole): ChatMessage {
  const firstName = userName.trim().split(' ')[0]
  let content =
    "Hi! I'm **Nova**, your ConnectPros assistant. Ask me how lead discovery, outreach, or account roles work."
  if (token) {
    if (appRole === 'Client') {
      content = `Hi ${firstName || 'there'}! I'm **Nova**. Ask me how to structure a project brief or how freelancer matching works.`
    } else if (appRole === 'Admin') {
      content = `Hi ${firstName || 'Admin'}! I'm **Nova**. Ask me about platform metrics or administrator access controls.`
    } else {
      content = `Hi ${firstName || 'there'}! I'm **Nova**, your ConnectPros AI assistant. I can help you discover leads, draft personalized pitches, or review your pipeline.`
    }
  }
  return {
    id: 'welcome',
    role: 'assistant',
    content,
    timestamp: nowTime(),
  }
}

function renderInlineFormatting(text: string): ReactNode[] {
  const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g)
  return tokens.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return <strong key={idx}>{part.slice(2, -2)}</strong>
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return <code key={idx}>{part.slice(1, -1)}</code>
    }
    return part
  })
}

function FormattedMessage({ content }: { content: string }) {
  const lines = content.split('\n')
  return (
    <div className="nova-msg-text">
      {lines.map((line, idx) => {
        const trimmed = line.trim()
        if (!trimmed) return <div key={idx} className="nova-msg-spacer" />
        if (trimmed.startsWith('• ') || trimmed.startsWith('- ')) {
          return (
            <div key={idx} className="nova-msg-bullet">
              <span>•</span>
              <div>{renderInlineFormatting(trimmed.slice(2))}</div>
            </div>
          )
        }
        return <p key={idx}>{renderInlineFormatting(line)}</p>
      })}
    </div>
  )
}

export function Chatbot({
  apiBase,
  open,
  onToggle,
  token,
  userName,
  appRole,
  view,
  location,
  expertise,
  leadsCount,
  selectedLead,
  onAction,
}: ChatbotProps) {
  const storageKey = `connectpros_nova_${token ? appRole.toLowerCase() : 'guest'}`

  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    try {
      const saved = sessionStorage.getItem(storageKey)
      if (saved) {
        const parsed = JSON.parse(saved) as ChatMessage[]
        if (Array.isArray(parsed) && parsed.length > 0) return parsed
      }
    } catch {
      // ignore storage errors
    }
    return [makeWelcomeMessage(token, userName, appRole)]
  })

  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [mode, setMode] = useState<'gemini' | 'built-in' | null>(null)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [chatError, setChatError] = useState('')
  const endRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(storageKey)
      if (saved) {
        const parsed = JSON.parse(saved) as ChatMessage[]
        if (Array.isArray(parsed) && parsed.length > 0) {
          setMessages(parsed)
          return
        }
      }
    } catch {
      // ignore storage errors
    }
    setMessages([makeWelcomeMessage(token, userName, appRole)])
  }, [storageKey, token, userName, appRole])

  useEffect(() => {
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(messages.slice(-30)))
    } catch {
      // ignore storage errors
    }
  }, [messages, storageKey])

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages, open, sending])

  const quickPrompts = useMemo(() => {
    if (!token) {
      return [
        'How does ConnectPros work?',
        'Freelancer vs Client',
        'How do I sign in as Admin?',
      ]
    }
    if (appRole === 'Client') {
      return [
        'How to structure a project brief?',
        'How are freelancers matched?',
      ]
    }
    if (appRole === 'Admin') {
      return [
        'Explain platform stats',
        'How is admin access controlled?',
      ]
    }
    const list = [
      'Help me discover local leads',
      'Review my pipeline',
      'Tips to improve my profile',
    ]
    if (selectedLead) {
      list.unshift(`Draft WhatsApp pitch for ${selectedLead.businessName}`)
    } else {
      list.unshift('Draft an outreach message')
    }
    return list
  }, [token, appRole, selectedLead])

  const sendMessage = async (rawText?: string) => {
    const text = (rawText ?? input).trim()
    if (!text || sending) return

    const userMsg: ChatMessage = {
      id: `${Date.now()}-u`,
      role: 'user',
      content: text,
      timestamp: nowTime(),
    }

    const nextMessages = [...messages, userMsg]
    setMessages(nextMessages)
    if (!rawText) setInput('')
    setChatError('')
    setSending(true)

    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' }
      if (token) headers.Authorization = `Bearer ${token}`

      const response = await fetch(`${apiBase}/api/ai/chat`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          messages: nextMessages
            .filter(m => m.id !== 'welcome')
            .slice(-16)
            .map(m => ({ role: m.role, content: m.content })),
          context: {
            view,
            appRole,
            location,
            expertise,
            leadsCount,
            selectedLead,
          },
        }),
      })

      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.error || 'Assistant could not respond')
      }

      if (data.mode === 'gemini' || data.mode === 'built-in') {
        setMode(data.mode)
      }

      const assistantMsg: ChatMessage = {
        id: `${Date.now()}-a`,
        role: 'assistant',
        content: data.reply || 'No response received.',
        timestamp: nowTime(),
        actions: Array.isArray(data.actions) ? data.actions : undefined,
      }
      setMessages(prev => [...prev, assistantMsg])
    } catch (err) {
      setChatError(err instanceof Error ? err.message : 'Unable to reach Nova right now')
    } finally {
      setSending(false)
    }
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      void sendMessage()
    }
  }

  const clearConversation = () => {
    const welcome = makeWelcomeMessage(token, userName, appRole)
    setMessages([welcome])
    setChatError('')
    try {
      sessionStorage.removeItem(storageKey)
    } catch {
      // ignore storage errors
    }
  }

  const copyMessage = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedId(id)
      window.setTimeout(() => setCopiedId(prev => (prev === id ? null : prev)), 1800)
    } catch {
      // ignore clipboard errors
    }
  }

  return (
    <>
      {!open && (
        <button
          type="button"
          className="nova-launcher"
          onClick={() => onToggle(true)}
          aria-label="Open Nova chatbot"
        >
          <span className="nova-launcher-icon">
            <Bot size={19} />
            <span className="nova-online-dot" />
          </span>
          <span>Chat with Nova</span>
        </button>
      )}

      {open && (
        <section className="nova-chat" aria-label="Nova Chatbot">
          <header className="nova-chat-head">
            <div className="nova-chat-title">
              <div className="nova-avatar">
                <Sparkles size={16} />
              </div>
              <div>
                <div className="nova-name-row">
                  <strong>Nova</strong>
                  <span className="nova-badge">
                    {mode === 'gemini' ? 'Gemini AI' : 'Smart Assistant'}
                  </span>
                </div>
                <span className="nova-sub">
                  {selectedLead ? `Context: ${selectedLead.businessName}` : 'ConnectPros Copilot'}
                </span>
              </div>
            </div>
            <div className="nova-head-actions">
              <button
                type="button"
                onClick={clearConversation}
                title="Reset conversation"
                aria-label="Reset conversation"
              >
                <RotateCcw size={15} />
              </button>
              <button
                type="button"
                onClick={() => onToggle(false)}
                title="Close chatbot"
                aria-label="Close chatbot"
              >
                <X size={16} />
              </button>
            </div>
          </header>

          <div className="nova-messages">
            {messages.map(msg => (
              <div key={msg.id} className={`nova-msg ${msg.role}`}>
                <div className="nova-bubble">
                  <FormattedMessage content={msg.content} />
                  {msg.actions && msg.actions.length > 0 && (
                    <div className="nova-msg-actions">
                      {msg.actions.map((act, i) => (
                        <button key={i} type="button" onClick={() => onAction(act)}>
                          {act.label}
                        </button>
                      ))}
                    </div>
                  )}
                  <div className="nova-msg-meta">
                    <span>{msg.timestamp}</span>
                    {msg.role === 'assistant' && msg.id !== 'welcome' && (
                      <button
                        type="button"
                        className="nova-copy-btn"
                        onClick={() => void copyMessage(msg.id, msg.content)}
                        aria-label="Copy message"
                        title="Copy reply"
                      >
                        {copiedId === msg.id ? <Check size={12} /> : <Copy size={12} />}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}

            {sending && (
              <div className="nova-msg assistant">
                <div className="nova-bubble nova-typing">
                  <span />
                  <span />
                  <span />
                </div>
              </div>
            )}

            {chatError && <div className="nova-error">{chatError}</div>}
            <div ref={endRef} />
          </div>

          <div className="nova-chips">
            {quickPrompts.map(prompt => (
              <button
                key={prompt}
                type="button"
                disabled={sending}
                onClick={() => void sendMessage(prompt)}
              >
                {prompt}
              </button>
            ))}
          </div>

          <form
            className="nova-input-row"
            onSubmit={e => {
              e.preventDefault()
              void sendMessage()
            }}
          >
            <textarea
              rows={1}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask Nova anything about leads or pitches…"
              aria-label="Message Nova"
              disabled={sending}
            />
            <button
              type="submit"
              className="nova-send-btn"
              disabled={sending || !input.trim()}
              aria-label="Send message"
            >
              <Send size={16} />
            </button>
          </form>
        </section>
      )}
    </>
  )
}
