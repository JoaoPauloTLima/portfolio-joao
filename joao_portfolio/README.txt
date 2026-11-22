# Portfólio João P. + área de mensagens

## Arquivos
- `index.html`: portfólio.
- `style.css`: visual do portfólio.
- `login.html` e `auth.css`: login e cadastro.
- `chat.html` e `chat.css`: chat privado.
- `app.js`: autenticação e mensagens Firebase.
- `firestore.rules`: regras de acesso ao banco.
- `img/joao.jpg`: sua foto de perfil.

## 1. Criar o projeto Firebase
1. Entre em https://console.firebase.google.com/ e crie um projeto.
2. Adicione um aplicativo Web e copie o objeto de configuração.
3. Em Authentication > Sign-in method, ative **E-mail/senha**.
4. Em Authentication > Settings, configure os domínios autorizados onde o site será publicado.
5. Em Firestore Database, crie um banco de dados.
6. Copie os valores do Firebase para `firebaseConfig` no começo de `app.js`.

## 2. Criar a conta administradora
1. Publique/rode o site e abra `login.html`.
2. Crie sua conta usando seu e-mail.
3. Confirme o e-mail recebido.
4. No Firebase Console > Authentication > Users, copie o UID da sua conta.
5. Cole esse UID em `ADMIN_UID` no `app.js`.
6. Cole o mesmo UID no lugar de `COLOQUE_AQUI_SEU_UID` em `firestore.rules`.
7. Publique as regras no Firestore (Firestore Database > Rules).

A conta cujo UID estiver nas regras poderá visualizar a lista de conversas e responder. Os demais usuários só podem ler e enviar mensagens na própria conversa.

## 3. Publicar
Você pode hospedar o projeto em Firebase Hosting, GitHub Pages (com o Firebase configurado) ou outro serviço de hospedagem estática. Como o JavaScript usa módulos e Firebase, abra por um servidor local ou hospedagem HTTPS; não use o endereço `file://`.
Uma opção simples para testar localmente é a extensão **Live Server** do VS Code.

## Importante sobre segurança
- Nunca coloque senha de usuário no código.
- Não publique o UID administrativo em locais desnecessários; a proteção real é feita pelas regras do Firestore, não pelo botão/visual da página.
- Use senha exclusiva e ative a verificação de e-mail.
- O chat deste projeto é uma conversa entre cada visitante e a conta administradora. Não é um chat público entre todos os visitantes.
- Antes de divulgar o site, teste com uma conta comum separada e confira se ela não consegue acessar conversas de outras pessoas.
- Para uso mais avançado, configure App Check, limites contra abuso e política de privacidade.
