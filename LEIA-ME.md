# FJK – Gestão Piscicultura

Sistema de gestão da piscicultura da Fazenda Paraíso: tanques, lotes, manejos, estoque, vendas e financeiro. Ele copia a estrutura do Meu Pescado no padrão visual dos sistemas FJK (cor azul). Funciona no computador, no celular e no tablet.

## Arquivos

| Arquivo | Para que serve |
|---|---|
| `index.html` | O sistema inteiro (telas, cálculos e gravação no banco) |
| `config.js` | Endereço e chave do Supabase, nome da fazenda e senha da gestão |
| `supabase/schema.sql` | Cria o banco de dados no Supabase (rodar uma única vez) |
| `importar.html` | Leva o backup do Meu Pescado para o Supabase (rodar uma única vez) |
| `dados_simulacao.js` | Usado só no modo simulação. **Não publicar no GitHub.** |
| `mapeamento_meupescado.md` | Mapeamento das telas e dados do Meu Pescado |
| `logo_fjk.png` | Logotipo FJK (já embutido no `index.html`; o arquivo fica só como referência) |
| `ROTEIRO_PARA_O_CLAUDE.md` | Roteiro para o Claude publicar tudo automaticamente (Supabase e GitHub) |

## Como publicar (passo a passo)

### 1. Criar o banco no Supabase
1. Entrar em https://supabase.com e criar um projeto novo, por exemplo **fjk-piscicultura** (região São Paulo).
2. Abrir **SQL Editor → New query**, colar todo o conteúdo de `supabase/schema.sql` e clicar em **Run**.
3. Em **Project Settings → API**, copiar a **Project URL** e a chave **anon public**.

### 2. Configurar o sistema
Abrir `config.js` e preencher:
```js
SUPABASE_URL: 'https://xxxxxxxx.supabase.co',
SUPABASE_ANON_KEY: 'eyJ...',
SENHA_GESTAO: '0000'   // trocar se quiser
```

### 3. Publicar no GitHub
1. Na conta do GitHub de quem vai publicar, criar o repositório **gestao-piscicultura** (público).
2. Enviar `index.html`, `config.js` e `importar.html`. **Não enviar** `dados_simulacao.js`.
3. Em **Settings → Pages**, escolher *Deploy from a branch*, branch `main`, pasta `/ (root)`.
4. O sistema fica em: `https://USUARIO.github.io/gestao-piscicultura/` (USUARIO = nome de usuário do GitHub).

### 4. Importar os dados do Meu Pescado
1. Abrir `https://USUARIO.github.io/gestao-piscicultura/importar.html`.
2. Informar a URL e a chave pública do Supabase, o e-mail e a senha de um usuário do sistema.
3. Escolher o arquivo `backup_meupescado_fazenda_paraiso.json.gz`, que está na pasta Downloads do MacBook.
4. Clicar em **Importar**. No fim, a tela mostra a conferência por tabela (no banco × no backup).

Ficam fora da importação só os registros internos do Meu Pescado: logs de uso, histórico de relatórios e auditoria. Os recibos e pedidos não vieram no backup e serão lançados de novo.

## Acesso (login)

- O banco só responde a usuários logados (Supabase Auth, e-mail e senha). A chave pública, que fica visível no `config.js`, sozinha não lê nem grava nada.
- **Criar usuário:** Supabase → Authentication → Users → *Add user* → *Create new user*, com e-mail e senha, marcando *Auto Confirm User*.
- **Cadastro público desativado:** Authentication → Sign In / Providers → *Allow new users to sign up* deve ficar **desligado**. Se for ligado, qualquer pessoa consegue criar uma conta e ver os dados.
- **Remover acesso:** apagar ou bloquear o usuário em Authentication → Users.
- **Esqueceu a senha:** redefinir pelo painel (Users → … → *Reset password* ou criar nova senha).
- No aparelho, o login fica salvo; o botão *Sair* está em Cadastros → Configurações.
- A senha da gestão (`SENHA_GESTAO`) continua bloqueando as telas de Cadastros e Configurações para quem já está logado.
- Exclusões são lógicas (`excluido = true`); o banco não permite apagar linhas pelo aplicativo.

## Como o sistema funciona

- **Banco:** uma tabela `registros` guarda tudo, com os mesmos nomes de tabela e de campo do Meu Pescado (por exemplo `lote`, `viveiros`, `pesagem`, `nutri__o`, `fluxocaixa`). Assim a importação é direta e nada se perde.
- **Vale a última informação:** um aparelho com dado mais antigo não sobrescreve o que já está no banco. Toda alteração fica guardada em `registros_historico`.
- **Sem internet:** os lançamentos ficam guardados no aparelho e são enviados quando a conexão volta. O indicador no canto da barra mostra *On-line*, *Enviando* ou *Off-line (n)*.
- **Tempo real:** o que um aparelho lança aparece nos outros sem precisar atualizar.
- **Histórico pesado:** nutrição e movimentação de estoque carregam os últimos 120 dias. O botão *Buscar período anterior* traz datas mais antigas.
- **Simulação:** com `config.js` vazio, o sistema abre em modo simulação com os dados de exemplo e não grava nada.

## Telas

- **Painel:** indicadores (tanques povoados, biomassa, população, ração, custo, faturamento e resultado esperados, FCA), mapa de tanques por linha, contas que vencem em até 7 dias e estoque baixo.
- **Manejos:**
  - Nutrição: em lote para todos os tanques, repetindo o último trato, dividindo por igual ou pela biomassa.
  - Biometria, Mortalidade, Transferência e Despesca.
  - Fertilização e calagem e Análise de água (com faixas aceitáveis).
- **Lotes:** lotes por tanque, ficha do lote, lote completo (resultado do lote pai) e novo lote (povoamento distribuído em vários tanques).
- **Tanques:** mapa e lista; cadastro de tanques e linhas.
- **Estoque:** produtos, nova entrada (com contas a pagar e parcelas), ajuste de estoque e movimentações.
- **Comercial:** lotes vendidos, fluxo de caixa (entradas, saídas e baixas), contas bancárias e recibos.
- **Previsão de despesca:** por mês e por tanque, a partir do GMD de cada lote ou de um GMD padrão.
- **Cadastros (com senha):** parceiros, colaboradores, tanques e linhas, produtos, parâmetros da água e configurações.

## Venda direta (pasta `venda-direta/`)

App da venda direta do peixe (despesca na fazenda com bruto/tara, vendas com pesadas, recebimentos, clientes/extrato, cobrança, despesas, doações, fechamento da despesca, acerto e relatórios). Abre pelo menu **Venda direta** (entre Previsão de despesca e Minha fazenda) e também funciona sozinho em `venda-direta/index.html` (celular, sem internet).

- **Banco:** a mesma tabela `registros` do Supabase, com tipos `vd_*` (ex.: `vd_vendas`, `vd_bags`, `vd_cad`). Por enquanto **não há ligação** com os dados do sistema de gestão (lotes, despescas, comercial).
- **Login:** usa a sessão do sistema de gestão (mesmo navegador). Sem login, grava só no aparelho e envia depois.
- **Número das vendas:** rodar uma vez `supabase/venda_direta.sql` (cria a sequência `vd_titulo_seq`).
- **Alterar o app:** mexer em `venda-direta/fontes/`, rodar `python3 venda-direta/fontes/build.py` e testar. Ao publicar, aumentar a versão em `VERSAO` (fontes/js1_nucleo.js), `venda-direta/versao.json` e `CACHE` em `venda-direta/sw.js`.

## Rascunho automático (`rascunho.js`)

Em todo o sistema (gestão e venda direta), o que é digitado em telas e janelas fica guardado no aparelho enquanto se digita. Se a janela fechar sem salvar, a página recarregar, a internet cair ou o celular desligar, ao abrir de novo a mesma tela ou janela os campos voltam preenchidos com o aviso **📝 Rascunho recuperado** (botão **Descartar** para limpar). O rascunho é apagado sozinho quando o lançamento é salvo. Campos de filtro, busca e senha não entram no rascunho. Rascunhos com mais de 30 dias são apagados.

## Despesas recebidas da FJK Agropecuária

As despesas do centro de custo Piscicultura lançadas no sistema da FJK chegam em **Comercial › Despesas a aprovar** e só viram custo quando o Administrador aprova.

- **Banco:** `supabase/despesas_fjk.sql` (rodar uma vez; só acrescenta). As despesas ficam em `registros`, tipo `desp_ext`. O site não grava esse tipo direto; a decisão passa pela função `fjk_decidir_despesa`.
- **Entrada:** Edge Function `receber-despesas-fjk`, publicada com a verificação de JWT desligada e protegida pela chave `FJK_CHAVE_RECEBIMENTO` (Edge Functions › Secrets, 32 caracteres ou mais). Sem a chave, ela recusa tudo.
- **Lançamento criado:** Pago, na data de emissão, na conta "Pago pela FJK Agropecuária", que não mexe no saldo das outras contas.

## Próxima etapa

Integrar com o app **Piscicultura** comercial (retirada da água, venda ao atravessador e ao consumidor final, controle de vendas cliente a cliente).
