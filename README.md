# Férias em janeiro · site de inscrições

Site para os convidados escolherem as noites (11 a 29/jan/2027) e se inscreverem.
As inscrições vão para a planilha Google "Férias em janeiro · Ocupação da casa".

## Como funciona

- `apps-script/` é o "servidor" gratuito do Google: lê a planilha e grava as inscrições.
- `index.html` é a página que fica no GitHub Pages e conversa com o Apps Script.

## Publicar (no computador, uns 15 minutos)

### 1. Apps Script (Google)
1. Entre em https://script.google.com com a conta Google dona da planilha e clique em **Novo projeto**.
2. Cole `apps-script/Codigo.gs` no arquivo `Código.gs`.
3. Crie um arquivo HTML chamado **Index** e cole `apps-script/Index.html`.
4. **Implantar → Nova implantação → App da Web**. Executar como: **Eu**. Quem pode acessar: **Qualquer pessoa**.
5. Autorize (Avançado → Acessar) e copie o link que termina em `/exec`.

Esse link `/exec` já é um site funcionando. Se quiser usar o GitHub Pages também, siga o passo 2.

### 2. GitHub Pages
1. Em `index.html`, procure `const API_URL = '';` e cole o link `/exec` entre as aspas.
2. Faça o commit.
3. No repositório: **Settings → Pages → Source: Deploy from a branch → main / (root)** → Save.
4. Em 1 ou 2 minutos o site aparece em `https://SEU-USUARIO.github.io/NOME-DO-REPOSITORIO/`.

## Ajustes do dia a dia (na planilha, sem mexer no código)
- **Agenda:** marque "Fechado" nos dias sem visitas (no site aparece "Indisponível").
- **Configuração:** camas, colchões, limite de noites e exceções por nome.
- **Inscrições:** coluna "Aprovação" (Pendente / Confirmado / Recusado).

Se mudar o código do Apps Script, faça **Implantar → Gerenciar implantações → Editar → Nova versão** para o link continuar o mesmo.
