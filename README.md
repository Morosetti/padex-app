# Padex — PWA com login Google/Facebook

> 🧪 **Versão Beta `v0.1.0-beta.1`** — em teste, pode ter bugs e mudar sem aviso.
> Teste ao vivo (sem instalar nada): **https://padex-app.vercel.app**

Código-fonte completo de um app web instalável (PWA) para organizar ligas e torneios de
duplas, com dois formatos:

Nos dois formatos os participantes são **atletas individuais**: os parceiros são
sorteados a cada dia de jogo e a pontuação é individual, corrida (vitória vale X pontos,
derrota vale Y, como numa tabela de futebol). Os dois aceitam divisão em grupos — ou
nenhum grupo, e aí todo mundo joga num pote único.

- **Liga tradicional**: pensada para temporada longa, com acesso e rebaixamento entre os
  grupos.
- **Americano**: mesmo rodízio de parceiros, sem acesso e rebaixamento.

Formato Mexicano entra depois.

Convite por link, com controle de admin (edita) e visualização (só acompanha), e login
real com Google e Facebook.

Funciona no Android e no PC pelo navegador, e pode ser "instalado" como app em ambos,
sem passar por loja de aplicativos.

## Como entrar no app

Três formas, todas na mesma tela: **e-mail e senha**, **Google** ou **Facebook**. Quem
usa e-mail tem também "Esqueci minha senha", que manda um link e leva pra tela de
definir uma senha nova (rota `/reset`).

Dois pontos de configuração no Supabase que valem atenção:

- Em **Authentication > URL Configuration**, a URL publicada precisa estar na lista de
  "Redirect URLs" — inclua também `SUA-URL/reset`, senão o link de recuperação não volta
  pro app.
- Em **Authentication > Providers > Email**, a opção "Confirm email" vem ligada: quem se
  cadastra recebe um e-mail antes de conseguir entrar. Pra testar rápido com amigos, dá
  pra desligar; pra uso real, deixe ligada.
- O servidor de e-mail que o Supabase oferece de graça é limitado a poucos envios por
  hora e serve só pra teste. Se a recuperação de senha for algo que vocês vão usar de
  verdade, configure um SMTP próprio em **Project Settings > Auth > SMTP Settings**
  (Resend, Brevo e SendGrid têm plano gratuito).

## Como a liga é organizada na tela

Nos dois formatos, três abas:

- **Jogos** — todos os confrontos organizados por data, com uma faixa de datas no topo.
  Ao abrir, cai automaticamente no dia de hoje (ou no próximo dia com jogo, se hoje não
  tem nenhum). As datas anteriores continuam clicáveis, pra consultar resultados
  passados. Admins lançam os placares aqui mesmo.
- **Grupos** — quem está em cada grupo. É onde os admins adicionam, renomeiam e removem
  duplas e grupos.
- **Tabela** — a classificação de cada grupo, com pontos, vitórias e saldo.

No formato **Americano**, também três abas:

- **Rodada** — a rodada atual em destaque, com as rodadas anteriores recolhidas num
  "ver rodadas anteriores". É aqui que fica o botão de sorteio (veja abaixo).
- **Jogadores** — cadastro de quem está participando.
- **Tabela** — a classificação individual.

### Os dias de jogo e o sorteio

As duplas não são sorteadas todas de uma vez no começo. Cada dia de jogo é sorteado
separadamente pelo admin, no botão **"Sortear dia N"**, e o Padex monta as duplas
levando em conta tudo que já foi jogado — quem já foi parceiro de quem, quem já
enfrentou quem, e quem jogou menos até aqui.

A liga não tem um número fixo de dias: o admin vai sorteando enquanto quiser, e a faixa
de datas mostra os dias já jogados mais o próximo.

**Jogos por atleta em cada dia** é quantas partidas cada pessoa faz naquele dia, não o
total de partidas. Com 8 atletas num grupo e 3 jogos por atleta, saem 12 partidas no dia
(8 × 3 ÷ 4). Quando a conta não fecha redonda, alguém joga um a menos naquele dia, e o
sorteio dos dias seguintes compensa.

Com a opção **"Liberar os dias um por um"** marcada (padrão), o dia seguinte fica
trancado até todos os placares do dia atual serem lançados. Desmarcada, o admin sorteia
qualquer dia quando quiser.

### Repetição de parceiro

Escolhido na criação da liga, em três modos:

- **Nunca repetir** — só forma uma dupla que já jogou junta quando não existe nenhuma
  combinação nova possível.
- **Evitar ao máximo** (padrão) — prioriza duplas novas, mas aceita repetir quando isso
  equilibra melhor a quantidade de jogos entre os atletas.
- **Pode repetir** — sorteio livre, sem olhar o histórico de parcerias.

Num grupo de 8 existem só 28 duplas possíveis, e cada dia com 3 jogos por atleta consome
12 parcerias. A partir da terceira semana, repetir alguma dupla é matematicamente
inevitável em qualquer modo.

### Ajustar a tabela à mão

Na aba Tabela, o admin tem **"ajustar pontos manualmente"**. Serve para entrar no meio de
um campeonato que já estava rolando fora do app: você lança os pontos, vitórias e saldo
que cada atleta já tinha, e o Padex soma isso ao que for calculado das partidas lançadas
daqui pra frente. Não substitui nada — é um valor de partida.

Os placares das partidas continuam editáveis pelo admin a qualquer momento, na aba Jogos.

### A final do dia

Opcional, ativada na criação da liga. É um jogo extra, sorteado **depois** que os jogos
normais do dia terminam — precisa dos resultados pra saber quem se classificou.

A final coloca **a melhor dupla do dia de cada grupo** frente a frente, mantendo os
parceiros com quem jogaram nos jogos normais. "Melhor dupla" é a que teve mais vitórias
jogando junta naquele dia, com saldo de pontos como desempate. Com mais de dois grupos,
vão as duas melhores entre as campeãs de cada grupo. Sem grupos (pote único), são as
duas melhores duplas do dia, sem atleta repetido entre elas.

A final não entra na conta de jogos por atleta: se a liga tem 3 jogos por atleta e final
ativada, o dia tem 3 jogos pra todos e um quarto só pra quem se classificou.

### Excluir uma liga

Só quem criou a liga vê o botão **"Excluir esta liga"**, dentro do painel de membros.
Ele abre um aviso em destaque deixando claro que a ação é permanente, pede uma primeira
confirmação e depois exige digitar `EXCLUIR` pra liberar o botão final. Não existe
desfazer: apaga grupos, duplas, jogadores, rodadas, placares e a lista de participantes.

### Acesso e rebaixamento (opcional)

Ao criar uma liga no formato Liga, tem uma caixa **"Usar acesso e rebaixamento entre os
grupos"**. Se você deixar desmarcada, a tabela é só a classificação limpa, sem zonas. Se
marcar, você define quantas duplas sobem e quantas caem (podem ser números diferentes —
dá pra ter 2 subindo e 3 caindo, ou só acesso sem rebaixamento, colocando 0 num dos
campos). A opção só fica disponível com 2 grupos ou mais.

Com a opção ligada, as duplas nas zonas ficam marcadas com uma faixa colorida (verde
sobe, vermelha cai) e a legenda abaixo diz pra qual grupo:

- Do primeiro grupo (divisão principal) ninguém sobe; os últimos caem.
- Nos grupos do meio, os primeiros sobem e os últimos caem.
- Do último grupo ninguém cai; os primeiros sobem.

Isso é só indicação visual — o app marca as zonas, mas mover as duplas de grupo entre
temporadas continua sendo feito à mão na aba Grupos.

## Limitações desta versão

- As configurações da liga (pontos, jogos por atleta, quadras, dias da semana, acesso e
  rebaixamento) só são definidas na criação — ainda não tem uma tela pra alterar depois.
  Dá pra evoluir isso editando
  a linha da liga direto na tabela `leagues`, pelo Table Editor do Supabase, se precisar
  ajustar algo.
- No Americano, não dá pra voltar atrás numa rodada já encerrada: pra refazer o
  sorteio dela, seria preciso apagar os placares primeiro.
- O algoritmo do Americano é um heurístico (testa várias combinações e fica com a
  melhor): com poucos jogadores e muitas rodadas, ou vice-versa, alguma repetição de
  parceiro/adversário pode ser inevitável — isso é normal nesse tipo de formato.

## O que você vai precisar

- Node.js instalado (v18 ou mais recente) — rode `node -v` pra conferir
- Uma conta no [supabase.com](https://supabase.com) (tem plano gratuito)
- Pra login com Facebook: uma conta no Meta for Developers (gratuita)

---

## 1. Criar o projeto no Supabase

1. Acesse [supabase.com/dashboard](https://supabase.com/dashboard) e clique em **New project**
2. Dê um nome (ex.: `padex`), defina uma senha de banco (guarde num lugar seguro) e
   escolha a região mais próxima de você
3. Espere alguns minutos até o projeto ficar pronto

## 2. Criar as tabelas e as regras de segurança

1. No painel do projeto, abra **SQL Editor > New query**
2. Abra o arquivo `supabase/schema.sql` desta pasta, copie o conteúdo inteiro, cole no
   editor e clique em **Run**
3. Isso cria as tabelas (`leagues` e `league_members`), as políticas de segurança (RLS)
   e a função que cria uma liga inteira de uma vez

> **Já tinha rodado o schema numa versão anterior?** Rode também
> `supabase/migration-promocao.sql`, que adiciona as colunas de acesso e rebaixamento
> configuráveis. Quem está criando o projeto do zero agora não precisa: o `schema.sql`
> já inclui tudo.

## 3. Ativar o login com Google e Facebook

1. No painel: **Authentication > Providers**
2. Ative o provedor **Google** — o próprio Supabase te dá um "Client ID" e "Client
   Secret" de teste pra começar rápido, mas pra produção o ideal é criar os seus no
   [Google Cloud Console](https://console.cloud.google.com/apis/credentials) (tela de
   consentimento OAuth + credenciais do tipo "Web application") e colar aqui
3. Ative o provedor **Facebook**. Nesse você precisa criar o app no Meta for
   Developers — próximo passo
4. Em ambos, o Supabase mostra uma **Callback URL** parecida com
   `https://SEU-PROJETO.supabase.co/auth/v1/callback` — é essa URL que vai nas
   configurações do Google/Facebook

## 4. Criar o app no Meta for Developers (login com Facebook)

1. Acesse [developers.facebook.com/apps](https://developers.facebook.com/apps) e crie um app do tipo **Consumidor**
2. No painel do app, adicione o produto **Facebook Login > Configurações**
3. Em **Valid OAuth Redirect URIs**, cole a Callback URL que o Supabase mostrou no
   passo anterior
4. Copie o **ID do aplicativo** e a **Chave secreta** e cole nos campos do provedor
   Facebook, dentro do Supabase
5. **Importante:** enquanto o app estiver em modo "Em desenvolvimento" no Meta, só quem
   você adicionar como testador consegue logar. Pra liberar pra qualquer participante,
   é preciso colocar o app em modo "Ativo" — o Meta pode pedir uma política de
   privacidade e, dependendo das permissões usadas, revisão do app. Pra um grupo
   fechado de amigos, adicionar todo mundo como testador já resolve, sem revisão.

## 5. Conectar o app ao seu projeto Supabase

1. No painel: **Project Settings > API**
2. Copie a **Project URL** e a chave **anon public**
3. Nesta pasta, duplique `.env.example`, renomeie para `.env`, e cole os valores:

```
VITE_SUPABASE_URL=...
VITE_SUPABASE_ANON_KEY=...
```

## 6. Rodar localmente

No terminal, dentro desta pasta:

```
npm install
npm run dev
```

Abra o endereço mostrado no terminal (geralmente `http://localhost:5173`).

## 7. Colocar o app no ar

Esse projeto já vem pronto pra qualquer um dos dois (escolha um):

**Vercel** (tem `vercel.json` incluso)
```
npm install -g vercel
vercel
```
Siga as perguntas do terminal. Quando perguntar sobre variáveis de ambiente, cole as
mesmas do seu `.env`. Depois, sempre que quiser atualizar o site publicado, rode
`vercel --prod`.

**Netlify** (tem `public/_redirects` incluso)
```
npm run build
npm install -g netlify-cli
netlify deploy --prod
```
Aponte a pasta publicada para `dist` quando for perguntado, e cole as variáveis de
ambiente no painel da Netlify (**Site configuration > Environment variables**).

Qualquer um dos dois te dá uma URL pública (tipo `https://padex.vercel.app`).

## 8. Instalar como app

- **Android:** abra o link no Chrome, toque no menu (⋮) e em "Adicionar à tela inicial"
  (ou vai aparecer um aviso automático de instalação)
- **PC:** abra no Chrome ou Edge, clique no ícone de instalar que aparece na barra de endereço

---

## Como funciona o convite

Dentro de uma liga, quem é admin vê a seção **Membros**, com um botão **Copiar link**.
Qualquer pessoa que abrir esse link e entrar com Google ou Facebook passa a ver a liga
automaticamente, no modo visualização (sem conseguir editar nada). Um admin pode
promover qualquer participante a admin, ou remover alguém, na mesma seção. A pessoa que
criou a liga não pode ser removida nem rebaixada, pra sempre sobrar pelo menos um
administrador.

## Sobre segurança

As políticas de Row Level Security em `supabase/schema.sql` garantem que só
administradores conseguem alterar dados (placares, duplas, grupos) e que a lista de
membros só é visível pra quem já participa da liga. A criação de liga roda inteira
dentro de uma função no banco (`create_league`), então não tem risco de ficar uma liga
"pela metade" se a conexão cair no meio do processo. Antes de usar com um grupo grande,
vale abrir o **Table Editor** e o **Authentication > Policies** no painel do Supabase
pra conferir se as regras estão como esperado.

## Caminho para virar app nativo na Play Store, mais pra frente

Como esse projeto já é um PWA completo (com manifesto e ícones), o caminho mais direto
pra Play Store é empacotá-lo com o **Bubblewrap** (ferramenta oficial do Google) ou o
**PWABuilder** ([pwabuilder.com](https://www.pwabuilder.com)) — eles geram um pacote
Android a partir da URL já publicada, sem reescrever o app do zero. Depois disso, basta
criar a conta de desenvolvedor Google Play (taxa única de US$25) e enviar para revisão.

## Estrutura do projeto

```
supabase/
  schema.sql                 tabelas, políticas de segurança e a função create_league
  migration-promocao.sql     só pra quem já rodou o schema numa versão anterior
src/
  supabase.js                 inicialização do cliente Supabase
  App.jsx                     rotas: "/" (minhas ligas) e "/l/:leagueId" (uma liga)
  lib/
    leagueLogic.js             funções puras: confrontos, pontos corridos, calendário
                                e o sorteio de cada rodada do Americano
    leagueActions.js           chamadas ao Supabase (criar liga, entrar, salvar, membros)
  hooks/
    useAuth.js                  login/logout
    useLeagueList.js            lista de ligas do usuário
    useLeague.js                 dados de uma liga, membros, papel do usuário
  components/
    Login.jsx                      e-mail/senha, criar conta, esqueci a senha, Google/Facebook
    ResetPassword.jsx              tela de nova senha (rota /reset)
    Home.jsx, CreateLeagueForm.jsx (com o seletor de formato)
    LeagueView.jsx                 cabeçalho, membros/convite, despacha pro quadro certo
    LigaBoard.jsx                   as três abas do formato Liga
    MatchesTab.jsx                   aba Jogos: confrontos por data, abrindo no dia atual
    GroupsTab.jsx                    aba Grupos: participantes de cada grupo
    StandingsTab.jsx                 aba Tabela: classificação + zonas de acesso/queda
    AmericanoBoard.jsx              as três abas do Americano + botão de sorteio
    AmericanoPlayersManager.jsx, AmericanoRounds.jsx
    DeleteLeagueBox.jsx            exclusão permanente, com dupla confirmação
    EditableText.jsx, StandingsTable.jsx
    MembersPanel.jsx, InviteBox.jsx
```

## Se algo travar na configuração

Isso aqui envolve várias contas externas (Supabase, Google Cloud, Meta), então é normal
esbarrar num passo confuso. Volte nesta conversa com o erro exato que apareceu (print ou
texto) que a gente resolve junto.
