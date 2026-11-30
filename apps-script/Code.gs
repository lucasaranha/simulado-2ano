/**
 * Simulado 2º ano · servidor
 * A página fica no GitHub Pages. Este script recebe as respostas e anota
 * uma linha por aluno na planilha "Simulado 2º ano · respostas", no seu Drive.
 *
 * Primeira vez:
 *   1. No topo do editor, escolha a função "configurar" e clique em Executar.
 *      Autorize o acesso às Planilhas quando o Google pedir.
 *   2. Implantar > Nova implantação > App da Web
 *      Executar como: Eu · Quem pode acessar: Qualquer pessoa
 *   3. Copie o link que termina em /exec e cole em config.js, no repositório.
 */

const FUSO = 'America/Sao_Paulo';
const NOME_PLANILHA = 'Simulado 2º ano · respostas';
const NOME_ABA = 'Respostas';
const TOTAL = 40;

// Gabarito com as 40 letras em ordem (ex.: 'ACCAD...'). Preencha SÓ AQUI, no editor
// do Apps Script: o repositório do GitHub é público e os alunos poderiam ver.
// Vazio, a coluna "Acertos" fica em branco. Depois de preencher, rode recalcularAcertos.
const GABARITO = '';

const CABECALHO = ['Enviado em', 'Nome', 'Turma', 'Acertos', 'Em branco', 'Envio']
  .concat(Array.from({ length: TOTAL }, function (_, i) { return 'Q' + (i + 1); }));
const COL_ACERTOS = 4;
const COL_ENVIO = 6;
const COL_Q1 = 7;

/** Abrir o link /exec no navegador mostra se o servidor está no ar. */
function doGet() {
  return json_({ ok: true, servico: 'Simulado 2º ano' });
}

/** A página manda o pedido como texto JSON: { acao, dados }. */
function doPost(e) {
  let resposta;
  try {
    const pedido = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (pedido.acao !== 'enviarRespostas') falha_('Pedido desconhecido. Recarregue a página e tente de novo.');
    resposta = { ok: true, dados: registrar_(pedido.dados || {}) };
  } catch (err) {
    const m = String((err && err.message) || err);
    const i = m.indexOf('SIM|');
    if (i < 0) console.error(err);
    resposta = { ok: false, erro: i > -1 ? m.slice(i + 4) : null };
  }
  return json_(resposta);
}

/**
 * Rode pelo editor na primeira vez: cria a planilha. Rodar de novo é seguro:
 * nada é duplicado, e o nome e o cabeçalho voltam a ser os definidos aqui.
 */
function configurar() {
  const planilha = planilha_();
  if (planilha.getName() !== NOME_PLANILHA) planilha.rename(NOME_PLANILHA);
  aba_().getRange(1, 1, 1, CABECALHO.length).setValues([CABECALHO]);
  if (GABARITO && !gabaritoValido_()) {
    console.warn('O GABARITO precisa ter exatamente ' + TOTAL + ' letras de A a D.');
  }
  console.log('Planilha de respostas: ' + planilha.getUrl());
}

/** Rode depois de preencher ou corrigir o GABARITO: refaz a coluna "Acertos". */
function recalcularAcertos() {
  if (!gabaritoValido_()) throw new Error('Preencha o GABARITO com ' + TOTAL + ' letras de A a D.');
  const aba = aba_();
  const linhas = aba.getLastRow() - 1;
  if (linhas < 1) return;
  const respostas = aba.getRange(2, COL_Q1, linhas, TOTAL).getValues();
  const acertos = respostas.map(function (linha) {
    return [contarAcertos_(linha.map(function (c) { return String(c || '-'); }).join(''))];
  });
  aba.getRange(2, COL_ACERTOS, linhas, 1).setValues(acertos);
  console.log('Acertos recalculados em ' + linhas + ' linha(s).');
}

function registrar_(x) {
  const envio = String(x.envio || '');
  if (!/^[a-z0-9]{8,32}$/.test(envio)) falha_('Recarregue a página e tente enviar de novo.');
  const nome = celula_(String(x.nome || '').replace(/\s+/g, ' ').trim().slice(0, 100));
  if (nome.length < 2) falha_('Preencha seu nome completo no topo da página.');
  const turma = celula_(String(x.turma || '').replace(/\s+/g, ' ').trim().slice(0, 30));
  if (!turma) falha_('Preencha sua turma no topo da página.');
  const respostas = String(x.respostas || '').toUpperCase();
  if (!new RegExp('^[A-D-]{' + TOTAL + '}$').test(respostas)) {
    falha_('As respostas chegaram incompletas. Recarregue a página e tente de novo.');
  }

  return comTrava_(function () {
    const cache = CacheService.getScriptCache();
    if (cache.get('envio_' + envio)) return { repetido: true };
    const brancos = respostas.split('').filter(function (c) { return c === '-'; }).length;
    const linha = [new Date(), nome, turma, contarAcertos_(respostas), brancos, envio]
      .concat(respostas.split('').map(function (c) { return c === '-' ? '' : c; }));
    aba_().appendRow(linha);
    cache.put('envio_' + envio, '1', 21600); // 6 horas
    return { repetido: false };
  });
}

/* ---------- internos ---------- */

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

// O prefixo "SIM|" avisa a página que a mensagem pode ser mostrada ao aluno.
function falha_(mensagem) {
  throw new Error('SIM|' + mensagem);
}

// Impede que um nome como "=ALGO()" vire fórmula na planilha.
function celula_(texto) {
  return /^[=+\-@]/.test(texto) ? "'" + texto : texto;
}

function gabaritoValido_() {
  return new RegExp('^[A-D]{' + TOTAL + '}$').test(String(GABARITO).toUpperCase());
}

function contarAcertos_(respostas) {
  if (!gabaritoValido_()) return '';
  const g = String(GABARITO).toUpperCase();
  let n = 0;
  for (let i = 0; i < TOTAL; i++) if (respostas[i] === g[i]) n++;
  return n;
}

function comTrava_(fn) {
  const trava = LockService.getScriptLock();
  trava.waitLock(20000);
  try {
    return fn();
  } finally {
    trava.releaseLock();
  }
}

function planilha_() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('PLANILHA');
  if (id) {
    try {
      if (!DriveApp.getFileById(id).isTrashed()) return SpreadsheetApp.openById(id);
    } catch (e) {
      // a planilha foi apagada: cria outra abaixo
    }
  }
  const ss = SpreadsheetApp.create(NOME_PLANILHA);
  ss.setSpreadsheetTimeZone(FUSO);
  const aba = ss.getSheets()[0];
  aba.setName(NOME_ABA);
  if (aba.getMaxColumns() < CABECALHO.length) {
    aba.insertColumnsAfter(aba.getMaxColumns(), CABECALHO.length - aba.getMaxColumns());
  }
  aba.appendRow(CABECALHO);
  aba.setFrozenRows(1);
  aba.setFrozenColumns(3);
  aba.getRange(1, 1, 1, CABECALHO.length).setFontWeight('bold');
  aba.getRange('A:A').setNumberFormat('dd/mm/yyyy hh:mm');
  aba.setColumnWidth(1, 130);
  aba.setColumnWidth(2, 240);
  aba.setColumnWidth(3, 80);
  aba.setColumnWidth(COL_ACERTOS, 70);
  aba.setColumnWidth(5, 80);
  aba.hideColumns(COL_ENVIO);
  aba.setColumnWidths(COL_Q1, TOTAL, 36);
  props.setProperty('PLANILHA', ss.getId());
  return ss;
}

function aba_() {
  const ss = planilha_();
  return ss.getSheetByName(NOME_ABA) || ss.getSheets()[0];
}
