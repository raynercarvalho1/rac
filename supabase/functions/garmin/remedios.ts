// Remédios em casa no resumo da manhã (090; docs/remedios.md): o texto do aviso de validade. A janela do aviso é a da agendaServidor (7 dias atrás a 3 à frente).
const QUEM: Record<string, string> = { rayner: "Rayner", fernanda: "Fernanda", olivia: "Olivia", eddie: "Eddie" };
/* "Validade do remédio Amoxicilina (Olivia)": no resumo vira "📅 Hoje: Validade do remédio …" ou "⏰ 1 item atrasado: …"; o de uso geral vai sem nome de pessoa */
export const remedioTexto = (m: { nome: string; quem?: string | null }) => `Validade do remédio ${String(m.nome).slice(0, 120)}${m.quem && QUEM[m.quem] ? " (" + QUEM[m.quem] + ")" : ""}`;
