import { create } from 'zustand'
import { askPlan, askQuestion } from '../api/chat.js'
import { errorMessage } from '../api/client.js'
import { useToast } from './toastStore.js'

const FOLLOW_UP_MEMORY = 3
const NO_ANSWER = 'The answer did not arrive. Please try again.'

/** Lets Stop end the request that is running. */
let running = null

/**
 * The current chat. It stays while the employee visits other pages.
 * A message has `steps` while the AI works, and then an `answer` or an `error`.
 */
export const useChat = create((set, get) => ({
  messages: [],

  update: (id, changes) =>
    set((state) => ({
      messages: state.messages.map((message) => (message.id === id ? { ...message, ...changes } : message)),
    })),

  ask: async (question) => {
    if (get().messages.some((message) => message.isLoading)) return
    const id = crypto.randomUUID()
    const earlierIds = get()
      .messages.filter((message) => message.answer)
      .slice(-FOLLOW_UP_MEMORY)
      .map((message) => message.answer.id)
    set((state) => ({ messages: [...state.messages, { id, question, steps: [], isLoading: true }] }))

    const { update } = get()
    const steps = []
    const onStep = (step) => {
      if (step.step === 'answer') update(id, { isLoading: false, answer: step })
      else if (step.step === 'error') update(id, { isLoading: false, error: step.detail, isMisunderstood: step.reason === 'cannot_answer' })
      else {
        steps.push(step)
        update(id, { steps: [...steps] })
      }
    }

    running = new AbortController()
    try {
      await askQuestion({ question, earlierIds, signal: running.signal, onStep })
      if (get().messages.find((message) => message.id === id)?.isLoading) update(id, { isLoading: false, error: NO_ANSWER })
    } catch (error) {
      if (error.name === 'AbortError') update(id, { isLoading: false, isStopped: true })
      else update(id, { isLoading: false, error: error instanceof TypeError ? NO_ANSWER : error.message })
    }
  },

  stop: () => running?.abort(),

  /** Changes one word of an answered question. The old answer stays until the new one is there. */
  change: async (id, plan) => {
    const { update } = get()
    update(id, { isChanging: true })
    try {
      const answer = await askPlan(plan)
      update(id, { isChanging: false, answer, question: answer.question, steps: [] })
    } catch (error) {
      update(id, { isChanging: false })
      useToast.getState().say(errorMessage(error))
    }
  },

  clear: () => {
    running?.abort()
    set({ messages: [] })
  },
}))
