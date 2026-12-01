import { useEffect, useState } from 'react'
import {
  Bot,
  Send,
  User,
  Sparkles,
  HeartPulse,
  Activity,
  ShieldCheck,
  PlusCircle,
  AlertCircle,
} from 'lucide-react'
import PageLayout from '../components/layout/PageLayout'
import { useAuth } from '../context/useAuth'
import {
  createConversation,
  getConversations,
  getErrorMessage,
  updateConversation,
} from '../api/client'

const suggestions = [
  'What is diabetes?',
  'What are common heart disease risk factors?',
  'What does BMI mean?',
  'How does NIVORIX work?',
]

const responses = {
  diabetes:
    'Diabetes is a condition in which blood glucose levels remain higher than normal. Common risk factors include family history, physical inactivity, excess body weight, and certain metabolic conditions. A healthcare professional can evaluate your individual risk.',
  heart:
    'Common heart disease risk factors include high blood pressure, high cholesterol, smoking, diabetes, physical inactivity, and family history. Regular health checkups and healthy lifestyle habits can help manage cardiovascular risk.',
  bmi:
    'BMI stands for Body Mass Index. It is calculated using weight in kilograms divided by height in metres squared. BMI is a screening measure, not a diagnosis, and does not directly measure body fat or overall health.',
  nivorix:
    'NIVORIX is an explainable AI-based health risk assessment platform. It is designed to assess diabetes and heart disease risk using machine learning, explain model outputs using SHAP, and provide understandable information through generative AI.',
  default:
    'Thank you for your question. Your conversation is saved in MongoDB, while assistant replies currently use predefined health information until an LLM service is integrated on the backend.',
}

const initialGreeting = {
  id: 'welcome',
  sender: 'assistant',
  text: 'Hello! I am the NIVORIX AI Health Assistant. I can help you understand general health information, diabetes, heart disease, and how this platform works. What would you like to know?',
}

let messageSequence = 0
function nextMessageId(prefix) {
  messageSequence += 1
  return `${prefix}-${messageSequence}`
}

function getResponse(question) {
  const text = question.toLowerCase()

  if (text.includes('diabetes') || text.includes('glucose')) {
    return responses.diabetes
  }

  if (
    text.includes('heart') ||
    text.includes('cardiac') ||
    text.includes('cholesterol')
  ) {
    return responses.heart
  }

  if (text.includes('bmi') || text.includes('body mass')) {
    return responses.bmi
  }

  if (text.includes('nivorix') || text.includes('platform')) {
    return responses.nivorix
  }

  return responses.default
}

function Assistant() {
  const { user } = useAuth()
  const [messages, setMessages] = useState([initialGreeting])
  const [conversationId, setConversationId] = useState(null)
  const [input, setInput] = useState('')
  const [saving, setSaving] = useState(false)
  const [syncStatus, setSyncStatus] = useState('Not saved yet')
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    async function loadLatestConversation() {
      try {
        const res = await getConversations(user?.id)
        if (!active) return

        const latest = res.conversations?.[0]
        if (latest && Array.isArray(latest.messages) && latest.messages.length > 0) {
          setConversationId(latest.conversation_id)
          setMessages(
            latest.messages.map((msg, index) => ({
              id: `${latest.conversation_id}-${index}`,
              sender: msg.role,
              text: msg.content,
            }))
          )
          setSyncStatus('Loaded from MongoDB')
        } else {
          setConversationId(null)
          setMessages([initialGreeting])
          setSyncStatus('New conversation')
        }
      } catch (err) {
        if (!active) return
        setError(getErrorMessage(err, 'Could not load saved conversations.'))
      }
    }

    loadLatestConversation()

    return () => {
      active = false
    }
  }, [user?.id])

  const sendMessage = async (message = input) => {
    const question = message.trim()
    if (!question || saving) return

    const userMessage = {
      id: nextMessageId('user'),
      sender: 'user',
      text: question,
    }

    const assistantMessage = {
      id: nextMessageId('assistant'),
      sender: 'assistant',
      text: getResponse(question),
    }

    const nextMessages = [...messages, userMessage, assistantMessage]
    setMessages(nextMessages)
    setInput('')
    setError('')
    setSaving(true)
    setSyncStatus('Saving to MongoDB...')

    const payloadMessages = nextMessages.map((msg) => ({
      role: msg.sender,
      content: msg.text,
    }))

    try {
      if (conversationId) {
        await updateConversation(conversationId, { messages: payloadMessages })
      } else {
        const created = await createConversation({
          user_id: user?.id || null,
          messages: payloadMessages,
        })
        setConversationId(created.conversation_id)
      }
      setSyncStatus('Saved to MongoDB')
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to save conversation to backend.'))
      setSyncStatus('Save failed')
    } finally {
      setSaving(false)
    }
  }

  const startNewChat = () => {
    setConversationId(null)
    setMessages([initialGreeting])
    setError('')
    setSyncStatus('New conversation')
  }

  return (
    <PageLayout title="AI Health Assistant">
      <div className="space-y-6">
        {/* Heading */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-medium text-teal-700">
              INTELLIGENT HEALTH SUPPORT
            </p>
            <h1 className="mt-2 text-3xl font-bold text-slate-800">
              AI Health Assistant
            </h1>
            <p className="mt-2 text-slate-500">
              Ask questions and persist your conversation history in MongoDB.
            </p>
          </div>

          <button
            onClick={startNewChat}
            className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-600 hover:bg-slate-50"
          >
            <PlusCircle size={17} />
            New conversation
          </button>
        </div>

        {/* Assistant Status */}
        <div className="flex items-center gap-3 rounded-xl border border-teal-100 bg-teal-50 p-4">
          <div className="rounded-xl bg-white p-3 text-teal-700">
            <Sparkles size={22} />
          </div>
          <div>
            <p className="font-semibold text-teal-900">NIVORIX Assistant</p>
            <p className="text-sm text-teal-700">
              Connected to MongoDB · Predefined replies until LLM service is
              added
            </p>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <span
              className={`h-2 w-2 rounded-full ${
                syncStatus === 'Save failed' ? 'bg-rose-500' : 'bg-emerald-500'
              }`}
            />
            <span className="text-xs font-medium text-teal-800">
              {syncStatus}
            </span>
          </div>
        </div>

        {error && (
          <div className="flex items-center gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
            <AlertCircle className="shrink-0" size={19} />
            <span>{error}</span>
          </div>
        )}

        {/* Chat Window */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {/* Chat Header */}
          <div className="flex items-center gap-3 border-b border-slate-100 p-5">
            <div className="rounded-full bg-teal-100 p-3 text-teal-700">
              <Bot size={23} />
            </div>
            <div>
              <h2 className="font-bold text-slate-800">Health Conversation</h2>
              <p className="text-xs text-slate-500">
                {conversationId
                  ? `Thread ID: ${conversationId}`
                  : 'Your NIVORIX assistant'}
              </p>
            </div>
          </div>

          {/* Messages */}
          <div className="max-h-[480px] min-h-[350px] space-y-5 overflow-y-auto bg-slate-50 p-5 sm:p-7">
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex gap-3 ${
                  message.sender === 'user' ? 'justify-end' : 'justify-start'
                }`}
              >
                {message.sender === 'assistant' && (
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teal-100 text-teal-700">
                    <Bot size={19} />
                  </div>
                )}

                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-7 sm:max-w-[75%] ${
                    message.sender === 'user'
                      ? 'rounded-br-sm bg-teal-700 text-white'
                      : 'rounded-bl-sm border border-slate-200 bg-white text-slate-700'
                  }`}
                >
                  {message.text}
                </div>

                {message.sender === 'user' && (
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-200 text-slate-600">
                    <User size={18} />
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Suggested Questions */}
          <div className="border-t border-slate-100 p-5">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
              Suggested questions
            </p>

            <div className="flex flex-wrap gap-2">
              {suggestions.map((question) => (
                <button
                  key={question}
                  onClick={() => sendMessage(question)}
                  disabled={saving}
                  className="rounded-full border border-teal-100 bg-teal-50 px-3 py-2 text-xs font-medium text-teal-800 transition hover:bg-teal-100 disabled:opacity-50"
                >
                  {question}
                </button>
              ))}
            </div>
          </div>

          {/* Message Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault()
              sendMessage()
            }}
            className="flex gap-3 border-t border-slate-100 p-4 sm:p-5"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask a health-related question..."
              className="min-w-0 flex-1 rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-teal-600"
            />

            <button
              type="submit"
              disabled={!input.trim() || saving}
              className="flex items-center justify-center gap-2 rounded-xl bg-teal-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Send size={17} />
              <span className="hidden sm:inline">Send</span>
            </button>
          </form>
        </div>

        {/* Safety Notice */}
        <div className="flex gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
          <ShieldCheck className="shrink-0 text-amber-700" size={21} />
          <div>
            <p className="font-semibold text-amber-900">
              Health information disclaimer
            </p>
            <p className="mt-1 text-sm leading-6 text-amber-800">
              This assistant provides general educational information only. It
              does not diagnose diseases, interpret your personal medical
              condition, or replace a qualified healthcare professional. For
              urgent symptoms, seek immediate medical attention.
            </p>
          </div>
        </div>

        {/* Information Cards */}
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="mb-3 flex items-center gap-3">
              <div className="rounded-xl bg-blue-50 p-3 text-blue-700">
                <Activity size={21} />
              </div>
              <h3 className="font-bold text-slate-800">
                Diabetes Information
              </h3>
            </div>
            <p className="text-sm leading-6 text-slate-500">
              Explore general information about blood glucose, BMI, diabetes
              risk factors, and preventive health habits.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="mb-3 flex items-center gap-3">
              <div className="rounded-xl bg-rose-50 p-3 text-rose-700">
                <HeartPulse size={21} />
              </div>
              <h3 className="font-bold text-slate-800">
                Heart Health Information
              </h3>
            </div>
            <p className="text-sm leading-6 text-slate-500">
              Learn about cholesterol, blood pressure, cardiovascular risk
              factors, and general heart health.
            </p>
          </div>
        </div>
      </div>
    </PageLayout>
  )
}

export default Assistant
