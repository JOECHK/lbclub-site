import type { MissionChoice, PlayerView } from './engine'

export type ClientAction =
  | { type: 'join'; room: string; clientId: string; name?: string }
  | { type: 'rename'; name: string }
  | { type: 'ackRole' }
  | { type: 'selectTeam'; team: number[] }
  | { type: 'vote'; approve: boolean }
  | { type: 'mission'; choice: MissionChoice }
  | { type: 'assassinate'; target: number }
  | { type: 'chat'; text: string }
  | { type: 'passSpeech' }

export type HostMessage = { type: 'state'; view: PlayerView } | { type: 'error'; message: string }

export function isClientAction(value: unknown): value is ClientAction {
  if (!value || typeof value !== 'object') return false
  const record = value as Record<string, unknown>
  return typeof record.type === 'string'
}

export function isHostMessage(value: unknown): value is HostMessage {
  if (!value || typeof value !== 'object') return false
  const record = value as Record<string, unknown>
  return record.type === 'state' || record.type === 'error'
}
