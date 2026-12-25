import { currentDatasetKey } from '../stores/datasetStore.js'
import { api } from './client.js'

const NO_SERVER = 'QueryAI cannot reach its server. Check that the backend is running, then try again.'

/**
 * Asks the AI and calls `onStep` for each step the server reports, as soon as it arrives.
 * The last step holds the answer or the error. axios cannot read a reply bit by bit, so fetch is used.
 */
export async function askQuestion({ question, earlierIds, signal, onStep }) {
  const response = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Dataset': currentDatasetKey() },
    body: JSON.stringify({ question, earlier_ids: earlierIds }),
    signal,
  })
  if (!response.ok) {
    const { detail } = await response.json().catch(() => ({}))
    throw new Error(typeof detail === 'string' ? detail : NO_SERVER)
  }

  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader()
  let text = ''
  for (;;) {
    const { done, value } = await reader.read()
    if (done) return
    const lines = (text + value).split('\n')
    text = lines.pop()
    lines.forEach((line) => onStep(JSON.parse(line)))
  }
}

/** A question whose words were changed. The server writes the SQL from a template, without the AI. */
export const askPlan = async (plan) => (await api.post('/chat/plan', plan)).data
