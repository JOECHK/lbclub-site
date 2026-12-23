import type { RoleId } from './engine'
import merlin from '../assets/avalon/roles/merlin.webp'
import percival from '../assets/avalon/roles/percival.webp'
import servant from '../assets/avalon/roles/servant.webp'
import morgana from '../assets/avalon/roles/morgana.webp'
import mordred from '../assets/avalon/roles/mordred.webp'
import oberon from '../assets/avalon/roles/oberon.webp'
import minion from '../assets/avalon/roles/minion.webp'
import assassin from '../assets/avalon/roles/assassin.webp'

/** Character portraits used across the Avalon handbook and game screens. */
export const ROLE_ART: Record<RoleId, string> = {
  merlin,
  percival,
  servant,
  morgana,
  mordred,
  oberon,
  minion,
  assassin,
}
