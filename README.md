# Simulado · 2º ano

Simulado de 40 questões de múltipla escolha (Python, aprendizado de máquina, o filme
Matrix e realidade aumentada e virtual). O aluno preenche nome e turma, marca uma
alternativa por questão e envia. As respostas ficam salvas no aparelho enquanto ele
responde, então recarregar a página não apaga nada.

- **A página** fica no GitHub Pages (`index.html` + `config.js`).
- **As respostas** vão para o Google Drive do professor pelo Google Apps Script
  (`apps-script/Code.gs`): a planilha **Simulado 2º ano · respostas**.
  - Aba **Respostas**: uma linha por aluno, com data, nome, turma, acertos, questões em
    branco, saídas da página, tempo fora, duração e a letra de cada questão (Q1 a Q40).
  - Aba **Controle**: a caixinha **Aberto**, o **gabarito** e o horário (**Abre em** e
    **Fecha em**).

```
index.html            página dos alunos (as questões ficam no bloco <script id="dados">)
config.js             link do servidor (Apps Script)
apps-script/Code.gs   servidor: anota as respostas na planilha
apps-script/appsscript.json
```

Enquanto `config.js` estiver sem link, a página funciona em **modo de teste**: mostra
"Versão de teste" no topo e não envia nada.

## Contra cola

- **Ordem embaralhada.** Cada aluno vê as seções, as questões e as alternativas numa ordem
  diferente. A ordem fica fixa para ele (recarregar não muda). A planilha recebe tudo na
  ordem e nas letras originais, então o gabarito é um só.
- **Abrir e fechar.** Com **Aberto** desmarcado, a página mostra "O simulado ainda não foi
  liberado" (e confere de novo a cada ~30 s), e o servidor recusa envios. Quem enviar com o
  simulado fechado recebe um aviso, e as respostas continuam salvas no aparelho.
  - **Na mão:** deixe **Abre em** e **Fecha em** vazios, marque **Aberto** no começo da aula e
    desmarque **depois que todos enviarem**.
  - **Sozinho, num horário:** preencha **Abre em** (B6) e **Fecha em** (B7) no horário de
    Brasília, por exemplo `01/12/2026 07:00` e `02/12/2026 23:59`, e deixe **Aberto** marcado.
    A célula B8 escreve o horário por extenso: confira se o mês saiu certo. Antes de abrir, a
    página mostra "O simulado abre em 01/12 às 07:00" e libera as questões sozinha na hora;
    depois de fechar, mostra "O simulado foi encerrado". Para fechar antes, desmarque **Aberto**.
- **Saídas da página e tempo.** A página conta quantas vezes o aluno saiu dela (trocou de aba
  ou de aplicativo, bloqueou a tela, clicou em outra janela), quanto tempo ficou fora e quanto
  tempo levou do começo ao envio. O aluno é avisado de que isso fica registrado. É indício,
  não prova: uma notificação ou recarregar a página também contam.
- **Limites.** As questões estão no código da página e neste repositório público: quem achar
  o repositório consegue ler antes. Nada impede o aluno de usar outro aparelho.

## Ligar o servidor (uma vez)

1. Abra https://script.google.com › **Novo projeto** e renomeie para **Simulado 2º ano**.
2. No arquivo `Código.gs`, apague tudo e cole o conteúdo de `apps-script/Code.gs`. Salve.
3. No topo, escolha a função **configurar** › **Executar** › **Revisar permissões**.
   Quando aparecer "O Google não verificou este app": **Avançado** ›
   **Acessar Simulado 2º ano (não seguro)** › **Permitir**. É normal, porque o app é seu.
   O link da planilha aparece no registro de execução.
4. Na planilha, aba **Controle**, cole o gabarito em **B2** (40 letras). A célula B4 diz se
   está certo. O gabarito fica só na planilha: não coloque no GitHub, que é público.
5. **Implantar** › **Nova implantação** › engrenagem › **App da Web**.
   Executar como: **Eu**. Quem pode acessar: **Qualquer pessoa**. **Implantar**.
6. Copie o **URL do app da Web** (termina em `/exec`) e cole em `config.js`, entre as aspas de `servidor`.

Para conferir: abrir o link `/exec` no navegador mostra `{"ok":true,...,"aberto":false,...}`,
com a situação (`fechado`, `antes`, `aberto` ou `encerrado`) e o horário lido da planilha.
Uma implantação nova pode levar alguns minutos para responder sem pedir login.

## Mudanças depois

- **Colou uma versão nova do Code.gs?** Rode **configurar** de novo (ajusta a planilha sem
  perder nada) e faça Implantar › Gerenciar implantações › lápis › Versão: **Nova versão** ›
  Implantar. O link `/exec` continua o mesmo.
- **Gabarito:** é só editar a célula B2 da aba Controle. A coluna "Acertos" se atualiza
  sozinha, inclusive nas respostas que já chegaram. Não precisa implantar de novo.
- **Horário:** é só editar B6 e B7 da aba Controle. Também não precisa implantar de novo.
- **Trocar as questões:** edite o bloco `<script id="dados">` no `index.html`. Se mudar a
  quantidade, troque também o `40` no topo da página e `TOTAL` no `Code.gs`.
- Se o aluno tocar em Enviar duas vezes, a planilha anota uma só.
- Qualquer pessoa com o link consegue enviar enquanto o simulado estiver aberto.
