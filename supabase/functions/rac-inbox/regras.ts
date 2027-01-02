// RAC Inbox · regras de e-mail (123; docs/inbox.md, "Regras"): a lógica PURA de juntar as regras de uma mensagem e aplicá-las. Testada em tests/inbox_regras.test.mjs.
// Regras que este arquivo garante:
//   - cada ação passa pelo MESMO caminho do botão da tela (organizarPuro): identidade conferida, uma por vez por conta, resposta incerta nunca repetida às cegas, cache só depois da confirmação;
//   - excluir é sempre Lixeira; não existe ação nova no provedor;
//   - marcar como lida, estrela e categoria se somam; o destino é UM só: o da primeira regra na ordem do dono;
//   - o que foi tratado fica registrado por regra e mensagem: a mensagem que o dono devolve à entrada não é movida de novo; o que falhou é tentado no máximo MAX_TENTATIVAS vezes;
//   - antes de cada mensagem as regras são relidas: pausar, editar ou excluir vale na hora;
//   - mensagem que já saiu da entrada (arquivada ou apagada em outro aparelho) não é tocada e sai do cache;
//   - duas rodadas da mesma conta nunca aplicam regras ao mesmo tempo (travamento próprio, separado do da sincronização, que continua livre entre uma mensagem e outra).
import type { Banco, Worker } from "./servico.ts";
import { organizarPuro } from "./organizar.ts";

export interface RegraDaMensagem { id: string; lida: boolean; estrela: boolean; categoria: string | null; destino: "arquivar" | "excluir" | "mover" | null; pasta_id: string | null; pasta_ok: boolean; avisar: boolean; com_erro: boolean }
export interface MensagemComRegras { id: string; pasta_id: string; uid: number; lida: boolean; sinalizada: boolean; chave: string; regras: RegraDaMensagem[] }   // regras já na ordem do dono
export interface FeitoRegra { regra_id: string; categoria: string | null; estado: "feita" | "falhou"; erro: string | null }
export interface BancoRegras {
  esquecerMensagem?(dono: string, conta: string, id: string): Promise<void>;   // tira do cache a linha que o provedor diz não estar mais na pasta
  regrasPendentes(dono: string, conta: string, id?: string): Promise<MensagemComRegras[]>;   // mensagens da entrada que alguma regra ativa ainda não tratou, da mais nova para a mais antiga (com id: só ela)
  registrarRegras(dono: string, conta: string, chave: string, feitos: FeitoRegra[]): Promise<void>;
}
export interface Plano { m: MensagemComRegras; estrela: boolean; lida: boolean; destino: { acao: "arquivar" | "excluir" | "mover"; pasta_id: string | null; regra_id: string } | null; silenciosa: boolean }
export const MAX_TENTATIVAS = 3;

export function planejar(m: MensagemComRegras): Plano {
  const com = m.regras.find((r) => r.destino !== null) ?? null;
  const destino = com ? { acao: com.destino as "arquivar" | "excluir" | "mover", pasta_id: com.destino === "mover" ? com.pasta_id : null, regra_id: com.id } : null;
  const lida = m.regras.some((r) => r.lida), estrela = m.regras.some((r) => r.estrela);
  /* não avisa quando a regra lê ou tira da entrada, a não ser que o dono tenha pedido o aviso. Regra com problema (pasta que sumiu, última tentativa falhou) avisa: a mensagem pode ter ficado parada na entrada */
  const problema = m.regras.some((r) => r.com_erro || (r.destino === "mover" && !r.pasta_ok));
  return { m, estrela, lida, destino, silenciosa: (lida || destino !== null) && !problema && !m.regras.some((r) => r.avisar) };
}

/* param a conta: a próxima rodada continua, sem contar tentativa */
const PARAM = ["credencial_invalida", "canal_recusado", "banco_indisponivel", "acao_em_andamento", "uidvalidity_mudou", "servico_indisponivel"];
export interface ResultadoRegras { tratadas: number; falhas: number; restam: number; parou: string | null }
export async function aplicarRegras(a: {
  dono: string; conta: string; credencial: { usuario: string; senha: string }; worker: Worker; banco: Banco & Partial<BancoRegras>;
  credencialRecusada: () => Promise<void>; agora: () => number; prazo: number;   // prazo: depois dele nenhuma ação nova começa
  conferirPasta?: boolean; pausa?: number;   // Gmail e Outlook: conferir a pasta real antes de agir · respiro entre mensagens, para o toque do dono na mesma conta não esperar a fila toda
}): Promise<ResultadoRegras> {
  const { dono, conta, banco } = a, res: ResultadoRegras = { tratadas: 0, falhas: 0, restam: 0, parou: null };
  if (!banco.regrasPendentes || !banco.registrarRegras) return { ...res, parou: "banco_indisponivel" };
  const chaveTrava = "regras:" + conta;
  try { if (!(await banco.travar(chaveTrava))) return { ...res, parou: "acao_em_andamento" }; } catch (_) { return { ...res, parou: "banco_indisponivel" }; }
  try {
    const lista = await banco.regrasPendentes(dono, conta);
    res.restam = lista.length;
    for (let i = 0; i < lista.length; i++) {
      if (i && a.pausa) await new Promise((ok) => setTimeout(ok, a.pausa));
      if (a.agora() >= a.prazo) { res.parou = "prazo"; break; }
      const m = (await banco.regrasPendentes(dono, conta, lista[i].id))[0];   // o dono pode ter mudado a regra ou a mensagem desde a leitura da fila
      if (!m) { res.restam--; continue; }
      const pl = planejar(m), falhou = new Map<"estrela" | "lida" | "destino", string>();
      const passos: Array<["estrela" | "lida" | "destino", "sinalizar" | "marcar_lida" | "arquivar" | "excluir" | "mover"]> = [];
      if (pl.estrela && !m.sinalizada) passos.push(["estrela", "sinalizar"]);
      if (pl.lida && !m.lida) passos.push(["lida", "marcar_lida"]);
      if (pl.destino) passos.push(["destino", pl.destino.acao]);   // por último: depois de sair da entrada a mensagem tem outro número
      let parar: string | null = null, sumiu = false;
      for (let k = 0; k < passos.length; k++) {
        const [o, acao] = passos[k];
        if (a.agora() >= a.prazo) { parar = "prazo"; break; }
        const r = await organizarPuro({ p: { operacao: "organizar_mensagem", conta_id: conta, pasta_id: m.pasta_id, uid: m.uid, acao, ...(acao === "mover" ? { destino_pasta_id: pl.destino!.pasta_id as string } : {}) },
          dono, conta, credencial: a.credencial, worker: a.worker, banco, marcarAtiva: async () => {}, credencialRecusada: a.credencialRecusada, esperaTrava: a.pausa ? 2000 : 0, conferirPasta: !!a.conferirPasta && k === 0 });
        if (r.tipo === "sucesso") continue;
        if (r.codigo === "mensagem_inexistente") { sumiu = true; break; }   // o dono já mexeu nela em outro lugar: nada a fazer (a sincronização só enxerga as 50 mais novas; por isso a linha sai do cache aqui)
        if (PARAM.includes(r.codigo)) { parar = r.codigo; break; }
        falhou.set(o, r.codigo);
        if (r.codigo === "acao_incerta") { parar = r.codigo; break; }       // a rede falhou no meio: registra a tentativa e espera a próxima rodada
      }
      if (sumiu) { if (banco.esquecerMensagem) await banco.esquecerMensagem(dono, conta, m.id); res.restam--; continue; }
      if (parar && parar !== "acao_incerta") { res.parou = parar; break; }   // nada registrado: o que já foi feito é pulado na volta (o cache sabe)
      const feitos: FeitoRegra[] = m.regras.map((r) => {
        const erro = (r.estrela && falhou.get("estrela")) || (r.lida && falhou.get("lida")) || (pl.destino?.regra_id === r.id && falhou.get("destino")) || null;
        return erro ? { regra_id: r.id, categoria: null, estado: "falhou" as const, erro } : { regra_id: r.id, categoria: r.categoria, estado: "feita" as const, erro: null };
      });
      try { await banco.registrarRegras(dono, conta, m.chave, feitos); } catch (_) { res.parou = "banco_indisponivel"; break; }
      if (falhou.size) res.falhas++; else { res.tratadas++; res.restam--; }
      if (parar) { res.parou = parar; break; }
    }
  } catch (_) { res.parou = "banco_indisponivel"; }
  finally { try { await banco.destravar(chaveTrava); } catch (_) { /* some com a conexão */ } }
  return res;
}
