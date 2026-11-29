# RAC · Proposta de produto · Memórias

**Estado:** ideia aprovada para planejamento; ainda não priorizada para implementação.  
**Registro:** 29/11/2026  
**Ambiente sugerido:** Minha Vida  
**Nome de trabalho:** RAC Memórias

## 1. Visão

Criar um diário visual privado para registrar acontecimentos e experiências pessoais e familiares: jantares, passeios, festas, viagens, datas marcantes, refeições, conquistas e momentos cotidianos que mereçam ser preservados.

Não é uma rede social. Não terá seguidores, curtidas, comentários públicos ou obrigação de publicação. O propósito é guardar fotografias, vídeos e o contexto escrito de cada momento, permitindo revisitar a história ao longo dos anos.

## 2. Modelo de uma memória

Cada memória poderá conter:
- título e descrição livre;
- data/hora do acontecimento, independente da data de cadastro;
- uma ou várias fotos;
- vídeos;
- local (texto, cidade ou coordenadas, conforme decisão posterior);
- categoria (família, gastronomia, viagem, passeio, comemoração, cotidiano etc.);
- pessoas relacionadas;
- favoritos e álbuns;
- nível de compartilhamento (privado ou compartilhado com membros autorizados).

A data do acontecimento deve ser distinta de created_at/updated_at, permitindo registrar retrospectivamente eventos antigos sem distorcer a cronologia.

## 3. Experiência desejada

- Timeline cronológica, agrupada por mês/ano.
- Página detalhada para cada memória.
- Galeria e álbuns temáticos.
- Calendário visual com dias que possuem registros.
- Mapa de memórias, se a localização for informada.
- Busca por texto, período, categoria, pessoa e local.
- Retrospectivas mensais/anuais.
- Recurso futuro “Neste mesmo dia”, mostrando memórias de anos anteriores.

## 4. Arquitetura e armazenamento — proposta, não decisão de implementação

Reaproveitar inicialmente a infraestrutura existente do RAC:
- PostgreSQL/Supabase para metadados e relações;
- Supabase Storage para arquivos de mídia;
- buckets privados, RLS e URLs assinadas/temporárias;
- miniaturas e versões otimizadas para listagens;
- originais preservados conforme política de retenção definida;
- carregamento sob demanda e paginação; nunca baixar a biblioteca inteira ao abrir a página.

Não armazenar binários de fotos ou vídeos em colunas do PostgreSQL. O banco guarda metadados e referências aos objetos.

Não contratar servidor ou serviço adicional na primeira versão sem medição. Cloudflare R2 ou serviço especializado de vídeo são alternativas futuras, condicionadas a volume, custo, tráfego e necessidade comprovada.

## 5. Desempenho, custo e operação

Antes de implementar, auditar:
- plano atual do Supabase;
- armazenamento e tráfego já consumidos;
- limites de upload e download;
- custo marginal de fotos, vídeos, miniaturas e backups;
- estratégia de exportação e restauração.

Requisitos:
- redimensionamento/compressão de imagens no fluxo de upload;
- miniaturas para timeline e galeria;
- limites configuráveis de tamanho, duração e formatos;
- vídeos carregados/reproduzidos apenas sob demanda;
- indicador de consumo e alertas de capacidade/custo;
- backup independente do banco e dos objetos do Storage;
- exportação das memórias e mídias em formato portátil.

Estimativas preliminares devem ser tratadas como cenários, não como previsão de uso. Vídeos são o principal vetor de crescimento e precisam de política própria.

## 6. Privacidade e segurança

- Conteúdo privado por padrão.
- Nenhum bucket público para fotos e vídeos pessoais.
- RLS e autorização por espaço/membro, respeitando o modelo de identidade vigente.
- URLs assinadas com validade curta para acesso à mídia.
- Compartilhamento familiar explícito e granular; não presumir que todos os membros veem tudo.
- Exclusão com confirmação e política clara de recuperação.
- Não expor arquivos, nomes ou metadados pessoais no repositório.
- Considerar EXIF/GPS: definir se metadados de localização são preservados, removidos ou usados apenas para preencher o local com confirmação.
- Backup de Storage separado do backup do PostgreSQL.

## 7. Fases sugeridas

1. **Descoberta e arquitetura:** inventário da infraestrutura e custos atuais; modelo de dados; política de privacidade, compartilhamento, backup e exportação; protótipo de experiência.
2. **MVP fotográfico:** cadastro/edição de memória, upload privado de fotos, miniaturas, timeline paginada, detalhe e busca básica.
3. **Organização:** categorias, pessoas, favoritos, álbuns, calendário e filtros.
4. **Vídeos:** upload e reprodução sob demanda, limites e avaliação de processamento/entrega especializada.
5. **Família e retrospectivas:** compartilhamento com Fernanda e outros membros autorizados, mapa, retrospectivas e “Neste mesmo dia”.

Cada fase depende de planejamento e autorização de início próprios. Não iniciar automaticamente após o encerramento da etapa Metis.

## 8. Critérios de sucesso

- Registrar uma memória pelo celular em poucos passos.
- Timeline rápida mesmo com milhares de registros.
- Nenhum download em massa de mídias ao abrir o ambiente.
- Arquivos inacessíveis sem autorização.
- Backup e restauração de banco e mídia demonstráveis.
- Custo e consumo visíveis e controláveis.
- Exportação independente do RAC.
- Experiência da Fernanda preservada até decisão explícita sobre compartilhamento e interface.

## 9. Decisões ainda abertas

- Memórias exclusivamente do proprietário no MVP ou já com compartilhamento familiar?
- Quais membros poderão criar, editar, visualizar e excluir?
- Manter os originais sempre ou permitir política de otimização/arquivamento?
- Limites iniciais para fotos e vídeos.
- Localização manual, GPS/EXIF com confirmação, ou ambos?
- Quais álbuns e categorias iniciais?
- Qual é a política de backup e retenção?

## 10. Relação com o roadmap

Memórias é uma nova frente funcional proposta, não um lote antigo nem uma extensão do encerramento Metis. A proposta deve ser considerada na próxima revisão geral do planejamento, comparada com as pendências e melhorias existentes e priorizada pelo proprietário. A implementação não está autorizada por este registro.
