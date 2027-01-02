// Les observations UTC conservent les positions du paquet Tempest obs_st.
// Le serveur efface la mesure de batterie sur la page publique.
type Sample = number | null
type Reading = [time: number, ...fields: Sample[]]
type Observation = Reading | []
type CardId = 2 | 8 | 6 | 10 | 12 | 11 | 9 | 15
type MediaMap = Record<string, string | number | null>
type Language = "fr" | "en" | "ar"
interface Appearance {
  screen_language?: Language
  screen_rotation_seconds?: number | null
  name: string
  lat?: Sample
  lon?: Sample
  logo?: string | null
  media?: MediaMap
  hide_friday?: boolean
}
interface Config extends Appearance {
  ip: string
  live_only: boolean
  alt?: Sample
  scene?: string | null
  uploads?: Record<string, string | null>
}
interface Stats {
  rain24: Sample
  strikes24: Sample
  trend: Sample
  pressure: Sample
  plots: Record<6 | 9 | 12, number[]>
}
interface PublicData extends Appearance, Stats {
  now: number
  version: string
  obs: Reading | null
  wind: Reading | null
  flash: Reading | null
  strike: boolean
  rain: boolean
}
interface Hardware {
  firmware_revision?: string | number
  serial_number?: string
  rssi?: number
  sensor_status?: number
  voltage?: number
}
interface Events {
  wind?: Reading | null
  strike?: Reading | null
  rain?: Reading | null
  device?: Hardware
  hub_status?: Hardware
  error?: string | null
}
interface Station extends Events {
  config: Config
  last_udp?: { at: number, ip: string, kind: string } | null
  packets?: number
  filtered?: number
  observations?: number
  last_observation?: number | null
}
interface LiveData {
  now: number
  station: Station
  obs?: Reading | null
  ip?: string
  serial?: string
  hub?: string
  stats?: Stats
  public_port?: number
  readonly?: boolean
}
interface RemoteDevice {
  name: string
  id: number
  serial: string
  lat?: number
  lon?: number
  hub?: string
  version?: number
}
interface Account {token: string, device: RemoteDevice}
interface RemoteSession extends Account {
  rows: Reading[]
  station: Events
  busy?: boolean
  socket?: WebSocket
  retry?: number
  timer?: number
}
interface StationReply {
  station_id: number
  name?: string
  public_name?: string
  latitude?: number
  longitude?: number
  devices?: {device_type: string, serial_number: string, device_id: number, firmware_revision?: number}[]
}
type RemoteReply = {stations?: StationReply[], obs?: Reading[]}
type Message = {device_id: number} & (
  {type: 'obs_st', obs: Reading[]} | {type: 'rapid_wind', ob: Reading} |
  {type: 'evt_strike' | 'evt_precip', evt: Reading}
)
type PageElement<K extends string> =
  K extends 'uiLanguage' | 'screenLanguage' | 'metric' | 'devices' | 'photoFor' | 'source' ? HTMLSelectElement :
  K extends 'favicon' ? HTMLLinkElement :
  K extends 'project' | 'openScreen' ? HTMLAnchorElement :
  K extends 'token' | 'screenSeconds' | 'adminSecret' | 'friday' | 'walkers' | 'logoFile' | 'photoFile' ? HTMLInputElement :
  K extends 'admin' | 'detail' ? HTMLDialogElement :
  K extends 'form' ? HTMLFormElement :
  K extends 'identityLogo' ? HTMLImageElement :
  K extends 'find' | 'csv' ? HTMLButtonElement : HTMLElement
