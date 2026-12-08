# ReservaCariri

Aplicação web de reservas para restaurantes da região do Cariri, com API REST em FastAPI e interface em React/Vite.

O frontend compilado é servido diretamente pelo backend. Frontend, API e documentação ficam disponíveis na mesma porta.

## Estrutura

```text
reserva-cariri-api/
├── main.py                 # Aplicação FastAPI
├── routes/                 # Endpoints por recurso
├── database.py             # Conexão e índices MongoDB
├── schemas.py              # Modelos de entrada e saída
├── services.py             # Regras auxiliares
├── security.py             # Chave de API e sessões dos restaurantes
├── App.tsx                 # Navegação entre telas
├── main.tsx                # Entrada do React
├── pages/                  # Landing, login e painel
├── components/             # Componentes React compartilhados
├── src/api.ts              # Cliente HTTP sem segredos no navegador
├── index.css               # Tema global Tailwind
└── run.py                  # Inicialização local da API
```

## Pré-requisitos

- Python 3.11 ou superior
- Node.js 20 ou superior
- MongoDB local ou MongoDB Atlas

## Configuração do backend

Copie `.env.example` para `.env` e ajuste as configurações:

```env
MONGODB_URI=mongodb://127.0.0.1:27017
MONGODB_DATABASE=reserva_cariri
API_KEY=troque-esta-chave
CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173,http://localhost:8000,http://127.0.0.1:8000
SESSION_COOKIE_SECURE=false
```

Para usar MongoDB Atlas, substitua `MONGODB_URI` pela URI fornecida pelo serviço.
Em produção, sirva a aplicação por HTTPS e configure `SESSION_COOKIE_SECURE=true`.
`API_KEY` protege as rotas administrativas existentes e deve permanecer somente no
ambiente do servidor; se estiver ausente ou com o valor de exemplo, `run.py` gera
uma chave local e a guarda no `.env`. Não configure uma chave `VITE_API_KEY` no
frontend.

### Cadastro e administração dos restaurantes

O responsável pode abrir **Cadastrar restaurante** e criar o perfil e o próprio
acesso em um único fluxo. O restaurante fica ativo e publicado no catálogo
imediatamente; o endereço público (slug) é gerado a partir do nome, com sufixo
automático se já estiver em uso. Use um e-mail válido e uma senha de pelo menos
12 caracteres. O e-mail ainda não é verificado por link; o responsável já entra
no painel após o cadastro.

A conta de gerente fica vinculada ao restaurante, e os dados de cada restaurante
são isolados. As senhas são armazenadas com hash e as sessões usam cookies
`HttpOnly`. A administração central é opcional: configure-a em **Administração**
para editar, ativar ou desativar restaurantes e contas. Desativar um restaurante
também desativa as contas vinculadas e encerra suas sessões, preservando o
histórico; após reativá-lo, o administrador pode reativar as contas necessárias.

Slugs usados no catálogo demonstrativo:
`mesa-arte`,
`tempero-cariri`, `panelinha-serra`, `bistro-ipe`, `cantinho-baiao`,
`massas-nonna`, `quintal-praca`, `brasa-lenha`, `verde-prato`,
`sushi-lua-nova` e `cafe-estacao`. No primeiro login de um restaurante sem
conteúdo salvo, o cardápio e a programação
demonstrativos do catálogo são inicializados no MongoDB para que possam ser
editados pelo gerente.

## Instalação

Na pasta do projeto, instale as dependências:

```powershell
python -m pip install -r requirements.txt
npm.cmd install
```

## Executar a aplicação

Depois de instalar as dependências, inicie tudo com um comando:

```powershell
python run.py
```

Esse comando funciona dentro da pasta do projeto. Se o terminal estiver na
pasta externa do workspace, o `run.py` dessa pasta encaminha a inicialização
para o projeto.

O `run.py` valida a configuração e a conexão MongoDB, recompila o frontend se
estiver desatualizado e inicia o site completo (portal do cliente e área do
restaurante) pelo FastAPI. A inicialização não abre cadastros no terminal.
Os responsáveis podem cadastrar seus restaurantes pelo botão **Cadastrar
restaurante**. A administração central é opcional e pode ser configurada na
seção **Administração**.

Acesse:

- Aplicação: http://127.0.0.1:8000
- Documentação da API: http://127.0.0.1:8000/docs
- Status da API: http://127.0.0.1:8000/api/status

Encerre o servidor com `Ctrl+C`. Alterações no frontend serão compiladas na
próxima execução de `python run.py`.

## Publicar no Vercel

Configure o projeto do Vercel com **Root Directory** igual a
`reserva-cariri-api` (a pasta que contém `main.py`, `requirements.txt` e
`package.json`). O Vercel detecta o FastAPI em `main.py`; o comando definido em
`pyproject.toml` compila o frontend antes da publicação, e a API serve os
arquivos compilados pela mesma origem. Assim, mantenha `VITE_API_URL` vazio para
que chamadas como `POST /auth/register` cheguem ao FastAPI do próprio projeto.

Cadastre nas variáveis de ambiente do projeto Vercel, para os ambientes que
serão publicados:

- `MONGODB_URI`: URI do MongoDB Atlas. Cadastre como segredo no Vercel; não a
  coloque no repositório.
- `MONGODB_DATABASE`: nome do banco (opcional; padrão `reserva_cariri`).
- `SESSION_COOKIE_SECURE=true`: habilita cookies seguros em produção HTTPS.
- `API_KEY`: configure se for usar as rotas CRUD legadas protegidas por chave.
- `CORS_ORIGINS`: informe as origens do frontend somente se ele ficar em outro
  domínio; no deploy de mesma origem, pode permanecer sem configuração.

O deploy de produção usa a branch definida em **Production Branch** nas
configurações do Vercel. Um push para outra branch gera apenas um preview, se
previews estiverem habilitados; para atualizar produção, publique esta versão na
branch de produção ou altere essa configuração.

## Frontend em modo de desenvolvimento

Esse modo é opcional. Durante o desenvolvimento, o frontend pode usar uma porta separada:

```powershell
npm.cmd run dev
```

O Vite estará disponível em `http://127.0.0.1:5173`. Para apontar o frontend para outra API, crie `.env.local` com base em `.env.local.example`.

### Painel do restaurante

O painel pode ser acessado pela landing page em **Sou restaurante** e depois
**Entrar na plataforma**. Use uma conta provisionada acima. O servidor valida
senha com hash scrypt e cria uma sessão em cookie `HttpOnly`; as sessões expiram
em 12 horas. Os dados privados do painel são sempre associados ao restaurante da
sessão, sem aceitar um ID de restaurante enviado pelo navegador.

As telas disponíveis para apresentação são:

- **Portal do cliente:** explorar os restaurantes demonstrativos e o Mesa & Arte, comparar diferenciais (família, happy hour, jogos e encontros), consultar programação de música ao vivo, cardápios por categoria e avaliações demonstrativas. A reserva abre uma etapa própria para escolher data, número de pessoas e horário disponível dentro do funcionamento; ao finalizar, o cliente volta ao restaurante e vê o resumo da solicitação. Também pode consultar ou cancelar solicitações pelo e-mail.
- **Visão Geral e Agenda:** resumo das reservas, navegação por dia/semana e acesso às reservas.
- **Reservas:** criar e editar reservas, filtrar por status, confirmar, cancelar ou reativar; confirmações verificam capacidade e duplicidade do cliente.
- **Clientes:** cadastrar, editar, buscar e consultar o histórico de reservas.
- **Cardápio:** cadastrar e editar itens com descrição, categoria e preço; organizar entradas, pratos principais, porções, bebidas, drinks, sobremesas e outros, e controlar disponibilidade. Os itens ficam no MongoDB por restaurante.
- **Avaliações:** responder às avaliações demonstrativas; as respostas ficam no MongoDB e aparecem no portal público do restaurante.
- **Música ao vivo:** cadastrar e remover atrações por data e horário; a programação fica no MongoDB e aparece no portal público do restaurante.
- **Equipe:** cadastrar e editar membros e ativar/desativar o acesso demonstrativo.
- **Relatórios:** consultar indicadores por período e exportar reservas em CSV.
- **Configurações:** editar os dados do restaurante, capacidade e horários de funcionamento.

O catálogo, as avaliações e os demais dados de apresentação continuam fictícios; as fotos são ilustrativas. Cardápio, respostas e atrações são lidos e gravados pela API no MongoDB, separados por restaurante. O portal do cliente consulta o conteúdo público pelo slug do restaurante; se ainda não houver conta/slug provisionado ou a API estiver indisponível, a tela informa que está mostrando conteúdo demonstrativo. Reservas, clientes, relatórios e outras telas de apresentação continuam no `localStorage` e não são sincronizados entre dispositivos. A consulta do cliente por e-mail é demonstrativa, não é autenticação; não use dados pessoais reais nem espere notificações por e-mail. A tela **NYX** continua sendo apenas uma prévia estática. Para restaurar os dados demonstrativos do painel, abra **Configurações** e escolha **Restaurar dados de exemplo**.

## Regras principais

- Reservas não podem ocorrer em data ou horário passado.
- A capacidade é limitada por restaurante, data e horário.
- Um cliente não pode ter duas reservas confirmadas no mesmo horário.
- Reservas canceladas deixam de ocupar lugares.