# Simulado · 2º ano

Simulado de 40 questões de múltipla escolha (Python, aprendizado de máquina, o filme
Matrix e realidade aumentada e virtual). O aluno preenche nome e turma, marca uma
alternativa por questão e envia. As respostas ficam salvas no aparelho enquanto ele
responde, então recarregar a página não apaga nada.

- **A página** fica no GitHub Pages (`index.html` + `config.js`).
- **As respostas** vão para o Google Drive do professor pelo Google Apps Script
  (`apps-script/Code.gs`): a planilha **Simulado 2º ano · respostas**, com uma linha
  por aluno (data, nome, turma, acertos, questões em branco e a letra de cada questão).

```
index.html            página dos alunos (as questões ficam no bloco <script id="dados">)
config.js             link do servidor (Apps Script)
apps-script/Code.gs   servidor: anota as respostas na planilha
apps-script/appsscript.json
```

Enquanto `config.js` estiver sem link, a página funciona em **modo de teste**: mostra
"Versão de teste" no topo e não envia nada.

## Ligar o servidor (uma vez)

1. Abra https://script.google.com › **Novo projeto** e renomeie para **Simulado 2º ano**.
2. No arquivo `Código.gs`, apague tudo e cole o conteúdo de `apps-script/Code.gs`.
3. Se quiser a correção automática, preencha `GABARITO` com as 40 letras, **só no editor
   do Apps Script**. Não coloque o gabarito no GitHub: o repositório é público. Salve.
4. No topo, escolha a função **configurar** › **Executar** › **Revisar permissões**.
   Quando aparecer "O Google não verificou este app": **Avançado** ›
   **Acessar Simulado 2º ano (não seguro)** › **Permitir**. É normal, porque o app é seu.
   O link da planilha aparece no registro de execução.
5. **Implantar** › **Nova implantação** › engrenagem › **App da Web**.
   Executar como: **Eu**. Quem pode acessar: **Qualquer pessoa**. **Implantar**.
6. Copie o **URL do app da Web** (termina em `/exec`) e cole em `config.js`, entre as aspas de `servidor`.

Para conferir: abrir o link `/exec` no navegador mostra `{"ok":true,...}`. Depois, faça um
envio de teste pela página e veja a linha aparecer na planilha.

## Mudanças depois

- **Mudou o Code.gs?** Implantar › Gerenciar implantações › lápis › Versão: **Nova versão** › Implantar.
  O link `/exec` continua o mesmo.
- **Preencheu ou corrigiu o gabarito depois que chegaram respostas?** Salve e rode a função
  **recalcularAcertos**. Não precisa implantar de novo para isso, mas precisa para que os
  próximos envios já cheguem corrigidos.
- **Trocar as questões:** edite o bloco `<script id="dados">` no `index.html`. Se mudar a
  quantidade, troque também o `40` no topo da página e `TOTAL` no `Code.gs`.
- Se o aluno tocar em Enviar duas vezes, a planilha anota uma só.
- Qualquer pessoa com o link consegue enviar. Divulgue só para as turmas.
