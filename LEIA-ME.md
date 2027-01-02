# Revolution Fit

- **Aplicativo** (iPhone e Android): aluno e personal.
- **Site**: só o dono, para acompanhar dinheiro, alunos e relatórios.
- **Banco de dados**: Supabase, projeto "Revolution Fit", em São Paulo. Já está instalado.

## 1. Repositório no GitHub

O GitHub monta o aplicativo e hospeda o site, sem custo, porque o projeto é público. O código fica visível. Os dados dos alunos não: ficam no Supabase, atrás de login.

1. Crie o repositório público `revolution-fit` e envie o projeto para o ramo `main`.
2. Em **Settings > Pages**, escolha **GitHub Actions** em Source.
3. Em **Actions** aparecem três montagens: site do dono, aplicativo Android e aplicativo iPhone.

O site fica em `https://SEU-USUARIO.github.io/revolution-fit/`. Se o endereço for outro, troque `site` em `public/config.js`.

## 2. E-mails (obrigatório antes de chamar os alunos)

O envio que vem no Supabase só funciona para os membros do próprio projeto.

1. Em um Gmail da academia, ative a verificação em duas etapas e crie uma **senha de app** em https://myaccount.google.com/apppasswords
2. No Supabase, em **Authentication > Emails > SMTP Settings**, ative o SMTP próprio: servidor `smtp.gmail.com`, porta `465`, usuário e remetente o Gmail da academia, senha a senha de app.
3. Em **Authentication > Sign In / Providers > Email**, deixe **Confirm email** LIGADO e o tamanho mínimo da senha em 8. O aplicativo reconhece cada pessoa pelo e-mail confirmado.
4. Em **Authentication > URL Configuration**, coloque o endereço do site em **Site URL** e em **Redirect URLs**.

## 3. Primeiro acesso

1. Abra o site, toque em **Criar conta**, confirme pelo e-mail, toque em **Sou dono de academia** e crie a Revolution Fit. Faça isso logo: só a primeira academia pode ser criada.
2. Em **Usuários**, cadastre os personais e os alunos.
3. Aluno e personal baixam o aplicativo, tocam em **Criar conta** e usam o e-mail cadastrado.

## 4. Android

- **Agora:** na página do projeto no GitHub, em **Releases**, baixe `RevolutionFit.apk` no celular e toque para instalar. Entra com e-mail e senha.
- **Loja:** exige conta no Google Play Console. Conta pessoal nova precisa de um teste com 12 pessoas por 14 dias antes de publicar.

## Entrar com Google

O botão **Continuar com Google** aparece sozinho quando o login está ligado no Supabase. Quem entra por ele não precisa confirmar e-mail.

1. Em https://console.cloud.google.com crie um projeto, abra **Google Auth Platform**, preencha o nome do aplicativo e o e-mail, com público **Externo**, e publique.
2. Em **Clients > Create client**, tipo **Web application**. Em **Authorized redirect URIs** coloque `https://gktvcsasfvefcyuqeaym.supabase.co/auth/v1/callback`. Guarde o Client ID e o Client Secret.
3. No Supabase, em **Authentication > Sign In / Providers > Google**, ligue e cole os dois.
4. Em **Authentication > URL Configuration**, deixe em **Redirect URLs**: `https://lizard9016.github.io/revolution-fit/` e `revolutionfit://entrar` (este é o caminho de volta para o aplicativo).

## 5. iPhone

**Enquanto não houver App Store:** a pessoa abre o endereço do site no Safari e usa **Adicionar à Tela de Início**. Aberto pelo ícone, o site funciona como aplicativo para aluno e personal; no navegador, ele atende só o dono.

A Apple só deixa instalar aplicativo de quem tem a conta **Apple Developer Program**, paga por ano. Com ela:

1. Em https://appstoreconnect.apple.com, crie o aplicativo com o identificador `br.com.revolutionfit.app`.
2. Em **Users and Access > Integrations**, crie uma chave da App Store Connect API com acesso **Admin** e baixe o arquivo `.p8`.
3. No GitHub, em **Settings > Secrets and variables > Actions**, crie quatro segredos: `ASC_KEY_ID`, `ASC_ISSUER_ID`, `ASC_KEY_P8` (o conteúdo do arquivo) e `APPLE_TEAM_ID`. Nunca cole esses dados em outro lugar.
4. Em **Actions > Aplicativo iPhone > Run workflow**, escolha **real**. O aplicativo vai para o TestFlight e, de lá, para a revisão da loja.

A cada envio o GitHub também abre o aplicativo em um iPhone simulado e guarda fotos das telas no ramo **telas-iphone** do projeto.

## Bom saber

- **Links das lojas:** quando existirem, cole em `lojas` em `public/config.js`. Eles entram no convite e no site.
- **Logo:** o do aplicativo foi redesenhado a partir de uma foto pequena, com laranja no lugar do amarelo. Está em `assets/logo-completo.png`. Se tiver o arquivo original, vale trocar: `videos3d/icone.png` (quadrado), depois `python3 videos3d/icone.py videos3d/icone.png` e `npx capacitor-assets generate`. Confira depois os arquivos `ic_launcher.xml`.
- **Outras academias:** para liberar, rode no SQL Editor `update app.config set novas_academias = true;`
- **Plano grátis do Supabase:** o projeto pausa se ficar uma semana quase sem uso, há 1 GB para arquivos e não há backup automático. Confira em https://supabase.com/pricing
- **Dados pessoais (LGPD):** o aplicativo guarda telefone, endereço, medidas, foto de perfil e respostas de saúde. Avise os alunos.
- **Segurança:** a senha digitada é misturada no banco com uma chave do cofre (Vault) antes de virar a senha da conta (`temperar`, `src/senha.js`). Por isso criar ou trocar senha pelo painel do Supabase também funciona: na primeira entrada ela é convertida. As respostas de saúde ficam cifradas em `saude.cifrado`. **Não apague os segredos `rf_senha` e `rf_saude` do cofre**: sem eles ninguém entra com senha e as respostas de saúde não abrem mais.
- **Termos e privacidade:** `public/termos.html`, `public/privacidade.html` e `public/excluir-conta.html`. Mudou algo importante? Aumente `TERMOS` em `src/seguranca.jsx` e todos aceitam de novo.
- **Avisos com o aplicativo fechado:** funcionam para o fim do descanso e o lembrete de treino. O Android pode atrasar um pouco. Mensagem do personal e avisos da academia aparecem ao abrir o aplicativo.

## Para quem for programar

React, Vite, Tailwind, Supabase e Capacitor. Node 24 ou mais novo para o Capacitor.

- `npm install`, `npm run dev`
- `bash compilar.sh` faz o site; `bash compilar-app.sh teste` ou `real`, seguido de `npx cap sync`, faz o conteúdo do aplicativo
- Banco: `supabase/esquema.sql` e a biblioteca em `supabase/exercicios.mjs`, juntados em `instalar.sql`
- Vídeos: `videos3d/gerar.sh`. O corpo 3D vem do MakeHuman (domínio livre, CC0); `molde.py` monta o personagem, `relevo.py` esculpe músculos e dobras da roupa, `cena.mjs` traz os movimentos, `mova.py` a pose e os aparelhos, `luz.c` a iluminação
- Personagem mulher: mesmos nomes na pasta `mulher` de `public/exercicios` e `public/corpo`. O aplicativo escolhe pelo que o aluno confirmou ou pelo nome (`src/calculo.js`)
- Calorias, cardápio de exemplo e sugestão de treino: `src/calculo.js`, contas feitas no aparelho, sem serviço pago
- Mapa do corpo: `public/corpo` (uma camada por músculo) e `src/musculos.json` (o que cada exercício trabalha)
- Testes em `testes`: usam Postgres e PostgREST locais e APAGAM o banco local chamado `rf`
- `android/app/teste.keystore` assina só a versão de teste. A chave da loja nunca entra no projeto
