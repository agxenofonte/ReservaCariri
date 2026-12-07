import { useState } from 'react'

const conversations = [
  { client: 'Carlos Melo', time: '21:05', last: 'Reserva confirmada para 21:00', status: 'concluído' },
  { client: 'Fernanda Lima', time: '20:48', last: 'Aguardando confirmação do cliente', status: 'aguardando' },
  { client: 'Roberto Saraiva', time: '20:30', last: 'Solicitou intervenção humana', status: 'intervenção' },
  { client: 'Bianca Torres', time: '19:55', last: 'Reserva confirmada para 20:00', status: 'concluído' },
  { client: 'Henrique Dias', time: '19:20', last: 'Informações sobre o cardápio', status: 'concluído' },
]

const chat = [
  { from: 'client', text: 'Gostaria de reservar uma mesa para 4 pessoas hoje às 20h.', time: '20:30' },
  { from: 'nyx', text: 'Olá! Vou verificar a disponibilidade. Um momento... 🔍', time: '20:30' },
  { from: 'nyx', text: 'Temos disponibilidade às 20h para 4 pessoas. Posso confirmar sua reserva?', time: '20:31' },
  { from: 'client', text: 'Sim, por favor!', time: '20:31' },
  { from: 'nyx', text: 'Perfeito! Reserva confirmada ✅ Esperamos você às 20h no Mesa & Arte!', time: '20:31' },
]

export default function NyxPanel() {
  const [selected, setSelected] = useState(0)
  const statusStyle: Record<string, string> = {
    concluído: 'bg-green-100 text-green-700',
    aguardando: 'bg-amber-100 text-amber-700',
    intervenção: 'bg-red-100 text-red-700',
  }

  return (
    <div className="space-y-6 p-5 sm:p-8">
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {[
          { n: '●  Ativo', label: 'Status do NYX', color: 'text-green-600' },
          { n: '47', label: 'Atendimentos hoje', color: 'text-primary' },
          { n: '18', label: 'Reservas via NYX', color: 'text-accent' },
          { n: '1', label: 'Aguardando intervenção', color: 'text-red-600' },
        ].map((stat) => (
          <div key={stat.label} className="rounded-2xl border border-border bg-card p-5">
            <div className={`mb-1 font-display text-2xl font-semibold ${stat.color}`}>{stat.n}</div>
            <div className="text-sm text-muted-foreground">{stat.label}</div>
          </div>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-5">
        <section className="overflow-hidden rounded-2xl border border-border bg-card xl:col-span-2">
          <div className="border-b border-border px-5 py-4">
            <h2 className="font-display font-semibold text-foreground">Histórico de conversas</h2>
          </div>
          <div className="divide-y divide-border">
            {conversations.map((conversation, index) => (
              <button
                key={conversation.client}
                onClick={() => setSelected(index)}
                className={`w-full px-5 py-4 text-left transition-colors hover:bg-muted/30 ${selected === index ? 'bg-primary/5' : ''}`}
              >
                <div className="mb-1 flex items-center justify-between">
                  <span className="text-sm font-medium text-foreground">{conversation.client}</span>
                  <span className="text-xs text-muted-foreground">{conversation.time}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-xs text-muted-foreground">{conversation.last}</span>
                  <span className={`shrink-0 rounded-md px-2 py-0.5 text-xs font-medium ${statusStyle[conversation.status]}`}>{conversation.status}</span>
                </div>
              </button>
            ))}
          </div>
        </section>

        <section className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card xl:col-span-3">
          <div className="flex items-center gap-3 border-b border-border px-5 py-4">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
              {conversations[selected].client[0]}
            </div>
            <div>
              <div className="text-sm font-semibold text-foreground">{conversations[selected].client}</div>
              <div className="text-xs text-muted-foreground">{conversations[selected].time}</div>
            </div>
            <span className={`ml-auto rounded-lg px-2.5 py-1 text-xs font-medium ${statusStyle[conversations[selected].status]}`}>
              {conversations[selected].status}
            </span>
          </div>
          <div className="min-h-64 flex-1 space-y-3 overflow-y-auto bg-[#ECE5DD] p-5">
            {chat.map((message, index) => (
              <div key={index} className={`flex ${message.from === 'nyx' ? 'justify-start' : 'justify-end'}`}>
                {message.from === 'nyx' && <div className="mr-2 mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-white">N</div>}
                <div className={`max-w-[70%] rounded-2xl px-4 py-2.5 text-sm shadow-sm ${message.from === 'nyx' ? 'rounded-tl-none bg-card text-foreground' : 'rounded-tr-none bg-[#DCF8C6] text-foreground'}`}>
                  <div>{message.text}</div>
                  <div className="mt-1 text-right text-xs text-muted-foreground">{message.time}</div>
                </div>
              </div>
            ))}
          </div>
          <div className="border-t border-border px-5 py-4">
            <button className="w-full rounded-xl bg-primary/10 py-2.5 text-sm font-medium text-primary transition-colors hover:bg-primary/20">
              Assumir atendimento
            </button>
          </div>
        </section>
      </div>
    </div>
  )
}
