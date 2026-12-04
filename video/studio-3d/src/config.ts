// Parâmetros centralizados do filme. Trocar o problema de negócio, os textos ou o ritmo começa aqui.
export const FPS = 30
export const DURATION = 27
export const BPM = 120
export const BEAT = 60 / BPM            // 0,5 s
export const BAR = BEAT * 4             // 2 s
export const beat = (n: number) => n * BEAT

export const PALETTE = {
  carbon: '#0D0D0D', graphite: '#1C1C1C', concrete: '#A1A1A1', paper: '#F3F0EA',
  signal: '#FF6A2B', signalDeep: '#A83C0C', inkSoft: '#55524C',
  // estúdio claro (derivado de paper, sem sair da família quente da marca)
  studioTop: '#ECE8E1', studioBottom: '#D9D4CB', card: '#FBFAF6',
  studioDarkTop: '#1A1A1A', studioDarkBottom: '#070707',
}

export const FONTS = {
  display: { family: 'Archivo', file: 'archivo-latin-wght-normal.woff2', weight: '100 900' },
  grotesk: { family: 'Space Grotesk', file: 'space-grotesk-latin-wght-normal.woff2', weight: '300 700' },
  body: { family: 'Manrope', file: 'manrope-latin-wght-normal.woff2', weight: '200 800' },
  mono: { family: 'IBM Plex Mono', file: 'ibm-plex-mono-latin-500-normal.woff2', weight: '500' },
}

/** Cenas do roteiro (segundos). */
export const SCENES = {
  awakening: [0, 2], problems: [2, 9], overload: [9, 12], transformation: [12, 16], solution: [16, 22], reveal: [22, 27],
} as const
export const SCENE_LIST = Object.entries(SCENES).map(([id, [a, b]], i) => ({ id, a, b, n: i + 1 }))

/** Tempo da "congelada" da sobrecarga. */
export const FREEZE = { start: 9.8, end: 10.35 }

export const COPY = {
  // Mensagens do problema (tom de quem vive o improviso). Rótulos genéricos de canal, sem marcas de terceiros.
  problems: [
    { t: beat(4), from: 'MENSAGEM · CLIENTE', text: 'Esqueci de responder o cliente.' },
    { t: beat(6), from: 'E-MAIL · FINANCEIRO', text: 'Cadê aquele orçamento?' },
    { t: beat(8), from: 'GRUPO · EQUIPE', text: 'Alguém atualizou a planilha?' },
    { t: beat(10), from: 'COMERCIAL', text: 'Perdemos mais uma venda.' },
    { t: beat(12), from: 'NOTA · VOCÊ', text: 'Tem como automatizar isso?' },
    { t: beat(14), from: 'NOTA · VOCÊ', text: 'Preciso de um sistema.' },
  ],
  noise: [
    'Nova mensagem', 'Retornar ligação', 'Orcamento_v4_final.xlsx', 'Reunião remarcada', 'Cliente aguardando resposta',
    'Pedido sem responsável', 'Lembrete: follow-up', 'Agenda em conflito', 'Planilha desatualizada', 'Lead sem retorno',
    'Tarefa atrasada', 'Mensagem encaminhada', 'Quem ficou com isso?', 'Aprovação pendente', 'Arquivo duplicado',
    'Ligação perdida', 'Proposta sem envio', 'Senha da planilha?',
  ],
  noiseFrom: ['MENSAGEM', 'E-MAIL', 'PLANILHA', 'AGENDA', 'TAREFAS', 'TELEFONE', 'GRUPO'],
  overload: 'Chega de improviso',
  modules: [
    { id: 'inbox', title: 'Atendimento', sub: 'centralizado' },
    { id: 'pipeline', title: 'Pipeline', sub: 'de vendas' },
    { id: 'tasks', title: 'Tarefas', sub: 'com responsável' },
    { id: 'automation', title: 'Automação', sub: 'de rotinas' },
    { id: 'agenda', title: 'Agenda', sub: 'integrada' },
    { id: 'ai', title: 'IA', sub: 'que classifica' },
  ],
  flow: ['Mensagem', 'IA identifica', 'Lead registrado', 'Tarefa criada', 'Responsável notificado'],
  verbs: ['Organize', 'Automatize', 'Evolua'],
  concept: 'EXEMPLO CONCEITUAL · SISTEMA SOB MEDIDA',
  claim: ['Menos improviso', 'Mais sistema'],
  services: 'SISTEMAS PERSONALIZADOS · AUTOMAÇÃO · INTELIGÊNCIA ARTIFICIAL',
  url: 'thierrystudio.com.br',
  handle: '@thierrystudio.co',
  title: 'FROM CHAOS TO CONTROL',
  coords: '02°49′N 60°40′W',
}

export type FormatId = 'vertical' | 'horizontal'
export const FORMATS: Record<FormatId, { w: number; h: number }> = {
  vertical: { w: 1080, h: 1920 },
  horizontal: { w: 1920, h: 1080 },
}

/** Janelas com motion blur por acúmulo de subquadros (sub = nº de amostras). */
export const MOTION_BLUR = [
  { a: 0.0, b: 2.2, sub: 2 },
  { a: 11.95, b: 13.4, sub: 3 },
  { a: 17.8, b: 18.3, sub: 4 },
  { a: 19.9, b: 20.4, sub: 3 },
  { a: 21.9, b: 22.5, sub: 2 },
]
export const SHUTTER = 0.5   // 180°
