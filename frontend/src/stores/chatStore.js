import { create } from 'zustand'
import { api, errorMessage } from '../api/client.js'

const FOLLOW_UP_MEMORY = 3

/** The current chat. It stays while the employee visits other pages. */
export const useChat = create((set, get) => ({
  messages: [],

  ask: async (question) => {
    if (get().messages.some((message) => message.isLoading)) return
    const id = crypto.randomUUID()
    const earlierIds = get()
      .messages.filter((message) => message.answer)
      .slice(-FOLLOW_UP_MEMORY)
      .map((message) => message.answer.id)
    const update = (changes) =>
      set((state) => ({
        messages: state.messages.map((message) => (message.id === id ? { ...message, ...changes } : message)),
      }))

    set((state) => ({ messages: [...state.messages, { id, question, isLoading: true }] }))
    try {
      const { data } = await api.post('/chat', { question, earlier_ids: earlierIds })
      update({ isLoading: false, answer: data })
    } catch (error) {
      update({ isLoading: false, error: errorMessage(error) })
    }
  },

  clear: () => set({ messages: [] }),
}))
