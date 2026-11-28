import type { Evento } from "./dominio.ts";
import type { Pagamento } from "./pagamento.ts";

export interface Pessoa {
  nome: string;
  idade: number;
  estudante: boolean;
  pcd: boolean; 
  poltrona: number; 
}

export interface Pedido {
  eventoId: number;
  ingressos: Pessoa[];
}

export type TipoIngresso = "inteira" | "meia";

export interface Ingresso {
  nome: string;
  poltrona: number;
  tipo: TipoIngresso;
  valor: number;
}

export interface Comprovante {
  reservaId: number;
  eventoId: number;
  ingressos: Ingresso[];
  total: number; 
}

export interface EventoInfo {
  id: number;
  nome: string;
  preco: number;
  capacidade: number;
  disponivel: number;
}


export interface ConfigBilheteria {
  eventos: Evento[];
  pagar: Pagamento;
  limitePagamentoMs: number;
}
