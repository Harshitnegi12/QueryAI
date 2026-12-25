import { useNavigate } from 'react-router'
import { useChat } from '../stores/chatStore.js'

/** Asks a question from any page and opens the chat. */
export function useAskInChat() {
  const navigate = useNavigate()
  const ask = useChat((state) => state.ask)
  return (question) => {
    ask(question)
    navigate('/chat')
  }
}
