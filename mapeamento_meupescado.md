# Mapeamento do sistema Meu Pescado — Fazenda Paraíso

Levantamento feito em 29/11/2026, a partir do sistema logado (app.meupescado.com.br), para criar o novo sistema **Gestão Piscicultura** (padrão FJK, cor azul).

O Meu Pescado é feito na plataforma Bubble.io e tem uma página única que troca de tela pelo parâmetro `?pagina=`. A estrutura de dados tem 115 tabelas e 118 listas de opções. A maior parte serve aos outros clientes da plataforma (marketplace, nota fiscal, laboratório de camarão, integrações). Abaixo está só o que a Fazenda Paraíso usa.

## 1. Menus e telas

| Menu | Submenu | Tela (`pagina=`) | O que tem |
|---|---|---|---|
| Painel inicial | — | painel_inicial | Clima e fases da lua; indicadores (tanques povoados, custo em cultivo, faturamento esperado, resultado esperado, biomassa, população, ração, FCA médio); Lista / Gráficos / Mapa dos tanques por linha (A, B, C, D, RE); Novo lote, Preparar tanque, Análise comparativa; pagamentos pendentes; estoque baixo; relatório de despescas vendidas por parceiro; recibos; pedidos |
| Manejos | Nutrição | nutricao | Nutrição express, mistura, proporcional e por igual; tabela por tanque (última nutrição, responsável, produto, quantidade, ração acumulada); histórico; gráfico de FCA |
| Manejos | Análise de água | analise_de_agua | Cadastrar análise, configurações (parâmetros mín./máx.), oxigênio, temperatura, data da medição |
| Manejos | Biometria | biometria | Biometria express e por igual; dias de cultivo, última biometria, biomassa atual, sobrevivência estatística; gráfico de crescimento (biometria, GMD, GMM); prevista × realizada |
| Manejos | Despesca | despesca | Despesca parcial/completa por tanque; sobrevivência estatística, última despesca, responsáveis |
| Manejos | Transferência | transferencia | Transferência de tanque (lote atual → tanque novo), última transferência |
| Manejos | Fertilização e calagem | calagem | Express, proporcional e por igual; produtos (cal virgem, calcário, sulfato de amônio, superfosfato) |
| Manejos | Mortalidade | mortalidade | Cadastrar mortalidade; status do lote (povoado/finalizado); última mortalidade, mortalidade total, sobrev. est., população inicial e atual; gráfico de mortes |
| Estoque | — | estoque | Controle de estoque; novo produto; XML de nota fiscal; misturas; ordenação; tipos: calcário, fertilizante, ração, sanitário, nutrição/probiótico, veículo; situação (em estoque/sem estoque/estoque baixo); nova entrada |
| Lotes | Lote por tanque | mobile_lotes | Lotes povoados, custos totais, cadastrar, filtros, custos por lote |
| Lotes | Lote completo | mobile_lote_completo | Lotes completos (povoados): biometria ponderada, população despescada, FCA ponderada, sobrev. rest., custo, % de resultado |
| Tanques | — | mobile_tanques | Nova linha, novo tanque; ocupado/livre; tipo, tamanho (m²), ciclo do tanque |
| Comercial | Lotes vendidos | mobile_lotes_vendidos | Gerenciar; total de despescas no período, biomassa despescada, FCA médio, custo/kg, faturamento, custo total, resultado |
| Comercial | Fluxo de caixa | fluxo_de_caixa | Contas a pagar e a receber, entradas e saídas, categorias, status, parcelas, rateio |
| Comercial | Contas bancárias | conta_bancaria | Nova conta, padrão, nome, banco, tipo da conta, saldo |
| Previsão de despesca | — | previsao_despesca | Taxa ou GMD, taxa de crescimento diário, biometria prevista; previsão mês a mês (biometria mín./máx., biomassa prevista, nº de tanques) |
| WhatsApp | — | — | Avisos automáticos (não será copiado) |
| Minha fazenda | Parceiros | parceiros | Novo parceiro; relatório de vendas e de fornecedores; tipo (cliente, fornecedor de insumos, fornecedor de alevinos etc.); e-mail, telefone, CNPJ, município, UF, Pix, prazo de pagamento |
| Minha fazenda | Colaboradores | colaboradores | Usuários: tipo (gerente, gestor, gestor financeiro, supervisor de campo, visitante), permissões (criar, visualizar, editar, deletar) |
| Minha fazenda | Minha fazenda | — | Dados da empresa e preferências |
| Nota Fiscal / Equipamentos | — | — | Módulos pagos, bloqueados na conta (não serão copiados) |

## 2. Cadastros e lançamentos (tabelas usadas pela Fazenda Paraíso)

Quantidades de registros da Fazenda Paraíso em 29/11/2026:

| Tabela | Registros | Para que serve |
|---|---:|---|
| Tanques (viveiros) | 50 | Tanque, linha, área (m²), tipo, status (livre/ocupado/em preparação), lote atual, ciclo |
| Linhas | 5 | Grupos de tanques (A, B, C, D, RE) |
| Lotes | 79 | Lote, espécie, fase, tanque, fornecedor, datas (recebimento, povoamento, previsão de despesca), população inicial/atual, biometria, biomassa, FCA, sobrevivências, custo, preço/kg, status |
| Controle lote × tanque | 30 | Entrada e saída de cada lote em cada tanque (ciclo) |
| Atividades (manejos) | 26.507 | Registro-mãe de cada manejo (tipo, data, tanque, lote, responsável) |
| Nutrição | 24.589 | Arraçoamento: produtos, quantidades, custos |
| Biometria | 585 | Peso médio, biomassa, GMD, GMM, FCA, sobrevivência, custo/kg, faturamento esperado |
| Análise de água | 284 | Oxigênio, temperatura, pH, amônia, nitrito, alcalinidade etc. |
| Parâmetros da análise | 1 | Mín./máx. de cada parâmetro |
| Calagem/fertilização | 92 | Produto e quantidade por tanque |
| Mortalidade | 48 | Quantidade de mortes, tipo, data |
| Ajustes de lote | 464 | Correções de população, sobrevivência e biomassa |
| Transferências | 241 | Tanque de origem e destino, antes/depois (população, biomassa, biometria, custo, FCA) |
| Despescas | 310 | Parcial/completa, quantidade, biometria, população despescada |
| Lotes vendidos | 310 | Venda da despesca: comprador, data, valor, biomassa, custo, resultado, recibos |
| Estoque (produtos) | 28 | Ração, calcário, fertilizante etc.: unidade, estoque mínimo, preço médio, situação |
| Movimentação de estoque | 25.117 | Entradas, saídas, nutrição, calagem e ajustes |
| Custos | 896 | Custos por lote/tanque (cultivo ou variável), rateio |
| Fluxo de caixa | 1.156 | Contas a pagar/receber, parcelas, categoria, forma de pagamento, conta bancária |
| Contas bancárias | 1 | Nome, banco, tipo, saldo |
| Parceiros | 79 | Clientes, fornecedores, vendedores |
| Usuários | 5 | Colaboradores |
| Relatórios (histórico) | 771 + 3.612 | Fotos de relatório por lote e lote despescado |

Recibos e pedidos não saem pelo canal de dados do Meu Pescado. Vão ser copiados pela tela.

## 3. Listas de opções usadas

- **Fases:** Larva, Alevino, Juvenil, Engorda, Reprodução
- **Espécies:** Tambaqui, Tambacu, Tambatinga, Pirarucu, Tilápia, Pintado, Matrinchã, Curimatá, Piau Açu, Tucunaré, Jatuarana, Pacu e outras
- **Status do lote:** Povoado, Vendido, Lote pai, Não povoado, Inativo
- **Status do tanque:** Livre, Ocupado, Em preparação
- **Tipo de tanque:** Escavado, Rede, Açude, Elevado, Alvenaria, HAPA, Bacia, Sansuy, Raceway, Reprodutor
- **Unidade do tanque:** ha, m², m³
- **Tipo de manejo:** Arraçoamento, Nutrição, Biometria, Despesca, Transferência tanque, Calagem, Mortalidade, Análise da água, Ajuste, Descarte, Coleta, Preparação viveiro
- **Tipo de despesca:** Parcial, Completo
- **Classificação:** P, M, G, GG
- **Tipo de estoque:** Ração, Calcário, Fertilizante, Nutrição (sem FCA), Sanitário, Veículo
- **Unidade de estoque:** kg, g, t, l, ml, un, mg
- **Tipo de ração:** PL, Inicial, Juvenil, Crescimento, Engorda, Acabamento, Funcional, Aditivo
- **Movimento de estoque:** Entrada, Saída, Nutrição, Calagem, Ajustes
- **Fluxo de caixa:** Entrada/Saída; status A pagar, A receber, Pago, Recebido, Atrasado, Recorrente
- **Categorias do fluxo:** Receitas operacionais, Despesas variáveis diretas, Variáveis indiretas, Despesas fixas, Investimentos, Despesas financeiras, Impostos, Entradas e Saídas não operacionais
- **Forma de pagamento:** Dinheiro, Pix, Crédito, Débito, Transferência bancária, Boleto, Cheque
- **Tipo de custo:** Cultivo, Variável
- **Divisão de custos:** igualmente entre tanques, biomassa × dias, população × dias, só por dias, tamanho do tanque × dias, biomassa, população, tamanho do tanque
- **Tipo de parceiro:** Cliente, Vendedor, Fornecedor de insumos, Fornecedor de alevinos, Fornecedor de pós-larva, Técnico, Biólogo, Engenheiro de Pesca, Condutor, Outros
- **Tipo de conta:** Conta-corrente, Poupança, Aplicação, Investimento, Cartão de crédito, Dinheiro, Outro
- **Tipo de usuário:** Gestor, Gerente, Gestor financeiro, Supervisor de campo, Visitante
- **Previsão de crescimento:** taxa ou GMD (diário/semanal)

## 4. Fora do novo sistema

Nota fiscal/MDF-e, marketplace, WhatsApp, equipamentos/manutenção, laboratório de camarão, integrações com sondas e alimentadores, avaliações e alertas internos do Meu Pescado.
