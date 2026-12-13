// Minhas Finanças · contrato da função (docs/minhas-financas.md): códigos de erro, o formato NORMALIZADO que todo provedor entrega e a interface do provedor.
// A camada de abstração: o serviço (servico.ts) só conhece estes tipos; trocar a Pluggy por outro agregador = escrever outro adaptador com a mesma interface.
export const VERSAO_FUNCAO = "mf-1";

/* código → status HTTP (a resposta nunca traz o texto do provedor nem dado bancário: só o código) */
export const ERROS: Record<string, number> = {
  metodo: 405, corpo_invalido: 400, muito_grande: 413, operacao_invalida: 400, entrada_invalida: 400,
  sem_login: 401, mfa: 401, so_dono: 403, nao_configurado: 503,
  provedor_auth: 502, provedor_indisponivel: 502, limite_provedor: 429, item_inexistente: 404, consentimento_expirado: 409, login_erro: 409,
  conexao_inexistente: 404, conexao_desconectada: 409, ja_existe: 409, ja_sincronizando: 409, cedo_demais: 429, tempo_esgotado: 504,
  banco: 500, interno: 500,
};
export class ErroMf extends Error { codigo: string; constructor(codigo: string) { super(codigo); this.codigo = codigo; } }

export type ItemN = {
  externo_id: string; instituicao: string; instituicao_codigo: string | null;
  situacao: "ok" | "atualizando" | "consentimento" | "login" | "erro";   // o que o serviço precisa saber do item, sem o vocabulário do provedor
  produtos: string[]; consentimento_em: string | null; consentimento_expira_em: string | null;
};
export type ContaN = {
  externo_id: string; tipo: "conta" | "cartao"; subtipo: "corrente" | "poupanca" | "pagamento" | "investimento" | "outra" | "credito";
  nome: string; numero_final: string | null; moeda: string;
  saldo: number | null;              // centavos (conta); cartão: limite usado
  saldo_disponivel: number | null;   // centavos
  limite_total: number | null; limite_disponivel: number | null;   // centavos (cartão)
  bandeira: string | null; titular: string | null; tipo_titular: "titular" | "adicional" | null;
  dia_fechamento: number | null; dia_vencimento: number | null;
};
export type FaturaN = { externo_id: string; vencimento: string; fechamento: string | null; valor_total: number; valor_minimo: number | null; encargos: number | null };
export type TransacaoN = {
  externo_id: string; provedor_ref: string | null; data: string; data_compra: string | null; descricao: string; descricao_original: string | null;
  valor: number;   // centavos, sempre positivo
  sentido: "entrada" | "saida"; situacao: "pendente" | "efetivada"; categoria: string; provedor_categoria: string | null;
  parcela_numero: number | null; parcela_total: number | null; fatura_externo: string | null;
};
export interface Provedor {
  nome: string;                                   // "pluggy": vai para mf_conexoes.provedor
  configurado(): boolean;
  verificar(): Promise<void>;                     // autentica no provedor (sem trazer dado)
  item(externo: string): Promise<ItemN>;
  contas(externo: string): Promise<ContaN[]>;
  faturas(contaExterna: string): Promise<FaturaN[]>;
  transacoes(contaExterna: string, opc: { desde?: string; criadasDesde?: string }): Promise<TransacaoN[]>;
  revogar(externo: string): Promise<void>;        // apaga o item no provedor (revoga o consentimento quando o provedor permite)
}
