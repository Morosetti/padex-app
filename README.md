# Padex - PWA com login Google/Facebook

> 🧪 **Versão Beta `v0.1.0-beta.1`** - em teste, pode ter bugs e mudar sem aviso.
> Teste ao vivo (sem instalar nada): **https://padex-app.vercel.app**

Código-fonte completo de um app web instalável (PWA) para organizar ligas e torneios de
duplas, com dois formatos:

Nos dois formatos os participantes são **atletas individuais**: os parceiros são
sorteados a cada dia de jogo e a pontuação é individual, corrida (vitória vale X pontos,
derrota vale Y, como numa tabela de futebol). Os dois aceitam divisão em grupos - ou
nenhum grupo, e aí todo mundo joga num pote único.

- **Liga tradicional**: pensada para temporada longa, com acesso e rebaixamento entre os
  grupos.
- **Americano**: mesmo rodízio de parceiros, sem acesso e rebaixamento.

Formato Mexicano entra depois.

Convite por link, com controle de admin (edita) e visualização (só acompanha), e login
real com Google e Facebook.

Funciona no Android e no PC pelo navegador, e pode ser "instalado" como app em ambos,
sem passar por loja de aplicativos.


## Rodando com Docker

A imagem é construída em duas etapas: a primeira compila o app com Vite, a segunda
serve apenas os arquivos estáticos com nginx. O resultado final não carrega
`node_modules` nem o código fonte.

As variáveis `VITE_*` são embutidas no bundle em tempo de build, não lidas em runtime.
Por isso entram como argumentos de build, e as credenciais reais ficam no `.env` local,
fora do repositório e fora da imagem.

```bash
cp .env.example .env    # preencha com os dados do seu projeto Supabase
docker compose up --build
```

O app fica em http://localhost:8080.

Sem o compose:

```bash
docker build \
  --build-arg VITE_SUPABASE_URL="https://seu-projeto.supabase.co" \
  --build-arg VITE_SUPABASE_ANON_KEY="sua-chave-anon" \
  -t padex .

docker run --rm -p 8080:80 padex
```

A configuração do nginx (`nginx.conf`) trata três pontos que quebram um PWA servido
como site estático:

- rotas do react-router caem no `index.html`, senão um F5 em `/liga/<id>` devolve 404;
- `/assets/` tem hash no nome e recebe cache longo;
- `sw.js` e `index.html` ficam fora do cache, senão o service worker continua servindo
  a versão anterior depois de um deploy.

## Integração contínua

O workflow em `.github/workflows/ci.yml` roda a cada push e pull request na `main`:

1. instala as dependências com `npm ci`;
2. compila o app;
3. constrói a imagem Docker;
4. sobe o container e faz smoke test da raiz e de uma rota do SPA, para provar que o
   fallback do nginx funciona de verdade e não só que a imagem compilou.
