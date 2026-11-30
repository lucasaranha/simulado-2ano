/**
 * Simulado 2º ano · servidor
 * A página fica no GitHub Pages. Este script recebe as respostas e anota
 * uma linha por aluno na planilha "Simulado 2º ano · respostas", no seu Drive.
 *
 * Primeira vez (e sempre que colar uma versão nova deste arquivo):
 *   1. No topo do editor, escolha a função "configurar" e clique em Executar.
 *      Autorize o acesso quando o Google pedir.
 *   2. Na planilha, aba "Controle": cole o gabarito em B2 (40 letras).
 *   3. Primeira vez: Implantar > Nova implantação > App da Web
 *      (Executar como: Eu · Quem pode acessar: Qualquer pessoa) e cole o link /exec em config.js.
 *      Versão nova do arquivo: Implantar > Gerenciar implantações > lápis > Versão: Nova versão.
 *
 * No dia: na aba "Controle", marque "Aberto" no começo da aula. Fechado, a página
 * não mostra as questões e o servidor recusa envios. Desmarque depois que todos enviarem.
 */

const FUSO = 'America/Sao_Paulo';
const NOME_PLANILHA = 'Simulado 2º ano · respostas';
const NOME_ABA = 'Respostas';
const NOME_CONTROLE = 'Controle';
const TOTAL = 40;
const VERSAO_PLANILHA = '2';

const CABECALHO = ['Enviado em', 'Nome', 'Turma', 'Acertos', 'Em branco',
  'Saídas da página', 'Tempo fora (min)', 'Duração (min)', 'Envio']
  .concat(Array.from({ length: TOTAL }, function (_, i) { return 'Q' + (i + 1); }));
const COL_ACERTOS = 4;
const COL_SAIDAS = 6;
const COLS_NOVAS = 3; // F a H: entraram na versão 2 da planilha
const COL_ENVIO = 9;
const COL_Q1 = 10;
const COL_QN = COL_Q1 + TOTAL - 1;

// Acertos: compara Q1..Q40 da linha com o gabarito conferido (Controle!B3).
// Fica em branco enquanto o gabarito não tiver 40 letras, e se atualiza sozinho quando ele muda.
const FORMULA_ACERTOS = '=IF(REGEXMATCH(' + NOME_CONTROLE + '!R3C2,"^[A-D]{' + TOTAL + '}$"),' +
  'ARRAYFORMULA(SUM(--(RC' + COL_Q1 + ':RC' + COL_QN + '=MID(' + NOME_CONTROLE + '!R3C2,' +
  'COLUMN(RC' + COL_Q1 + ':RC' + COL_QN + ')-' + (COL_Q1 - 1) + ',1)))),"")';

/** Abrir o link /exec no navegador mostra se o servidor está no ar e se o simulado está aberto. */
function doGet() {
  let aberto = null;
  try {
    aberto = estaAberto_(true);
  } catch (err) {
    console.error(err);
  }
  return json_({ ok: true, servico: 'Simulado 2º ano', aberto: aberto });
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
 * Rode pelo editor na primeira vez e depois de colar uma versão nova deste arquivo.
 * Cria a planilha e a aba Controle; numa planilha antiga, abre espaço para as colunas
 * novas sem desalinhar as respostas que já chegaram. Rodar de novo é seguro.
 */
function configurar() {
  comTrava_(function () {
    configurarPlanilha_();
    PropertiesService.getScriptProperties().setProperty('VERSAO_PLANILHA', VERSAO_PLANILHA);
  });
  CacheService.getScriptCache().remove('aberto');
  console.log('Planilha de respostas: ' + planilha_().getUrl());
  console.log('Na aba "Controle": cole o gabarito em B2 e marque "Aberto" quando a aula começar.');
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
  const saidas = inteiro_(x.saidas);
  const foraMin = minutos_(inteiro_(x.foraSeg));
  const duracaoMin = minutos_(inteiro_(x.duracaoSeg));

  return comTrava_(function () {
    preparar_();
    const cache = CacheService.getScriptCache();
    if (cache.get('envio_' + envio)) return { repetido: true }; // já anotado: confirma de novo
    if (!estaAberto_(false)) {
      falha_('O simulado está fechado. Suas respostas continuam salvas neste aparelho: avise o professor.');
    }
    const letras = respostas.split('');
    const brancos = letras.filter(function (c) { return c === '-'; }).length;
    const linha = [new Date(), nome, turma, '', brancos, saidas, foraMin, duracaoMin, envio]
      .concat(letras.map(function (c) { return c === '-' ? '' : c; }));
    const aba = aba_();
    aba.appendRow(linha);
    aba.getRange(aba.getLastRow(), COL_ACERTOS).setFormulaR1C1(FORMULA_ACERTOS);
    cache.put('envio_' + envio, '1', 21600); // 6 horas
    return { repetido: false };
  });
}

/* ---------- abrir e fechar ---------- */

// usarCache: a página pergunta muito (cada aluno, a cada ~30 s); o envio sempre lê a planilha.
function estaAberto_(usarCache) {
  const cache = CacheService.getScriptCache();
  if (usarCache) {
    const guardado = cache.get('aberto');
    if (guardado !== null) return guardado === '1';
  }
  const controle = usarCache ? controleSeExistir_() : abaControle_();
  if (!controle) return null; // ainda não configurado: a página mostra as questões e o envio decide
  const aberto = controle.getRange('B1').getValue() === true;
  cache.put('aberto', aberto ? '1' : '0', 10);
  return aberto;
}

/* ---------- planilha ---------- */

// Na primeira resposta depois de colar uma versão nova, ajusta a planilha (se o configurar não foi rodado).
function preparar_() {
  const props = PropertiesService.getScriptProperties();
  if (props.getProperty('VERSAO_PLANILHA') === VERSAO_PLANILHA) return;
  configurarPlanilha_();
  props.setProperty('VERSAO_PLANILHA', VERSAO_PLANILHA);
}

function configurarPlanilha_() {
  const ss = planilha_();
  if (ss.getName() !== NOME_PLANILHA) ss.rename(NOME_PLANILHA);
  const aba = aba_();
  // A versão 1 tinha "Envio" na coluna F: insere F a H e as respostas antigas andam junto.
  if (String(aba.getRange(1, COL_SAIDAS).getValue()) === 'Envio') {
    aba.insertColumnsAfter(COL_SAIDAS - 1, COLS_NOVAS);
  }
  garantirColunas_(aba);
  aba.getRange(1, 1, 1, CABECALHO.length).setValues([CABECALHO]).setFontWeight('bold');
  formatar_(aba);
  abaControle_(); // antes das fórmulas, que leem o gabarito de lá
  const linhas = aba.getLastRow() - 1;
  if (linhas > 0) aba.getRange(2, COL_ACERTOS, linhas, 1).setFormulaR1C1(FORMULA_ACERTOS);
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
  garantirColunas_(aba);
  aba.getRange(1, 1, 1, CABECALHO.length).setValues([CABECALHO]).setFontWeight('bold');
  formatar_(aba);
  props.setProperty('PLANILHA', ss.getId());
  props.setProperty('VERSAO_PLANILHA', VERSAO_PLANILHA);
  return ss;
}

function aba_() {
  const ss = planilha_();
  return ss.getSheetByName(NOME_ABA) || ss.getSheets()[0];
}

function garantirColunas_(aba) {
  const faltam = CABECALHO.length - aba.getMaxColumns();
  if (faltam > 0) aba.insertColumnsAfter(aba.getMaxColumns(), faltam);
}

function formatar_(aba) {
  aba.setFrozenRows(1);
  aba.setFrozenColumns(3);
  aba.getRange('A:A').setNumberFormat('dd/mm/yyyy hh:mm');
  aba.getRange(2, COL_SAIDAS + 1, aba.getMaxRows() - 1, 2).setNumberFormat('0.0');
  aba.setColumnWidth(1, 130);
  aba.setColumnWidth(2, 240);
  aba.setColumnWidth(3, 80);
  aba.setColumnWidths(COL_ACERTOS, 2, 80);
  aba.setColumnWidths(COL_SAIDAS, COLS_NOVAS, 110);
  aba.showColumns(COL_SAIDAS, COLS_NOVAS);
  aba.hideColumns(COL_ENVIO);
  aba.setColumnWidths(COL_Q1, TOTAL, 36);
}

function abaControle_() {
  const ss = planilha_();
  const existente = ss.getSheetByName(NOME_CONTROLE);
  if (existente) return existente;
  const c = ss.insertSheet(NOME_CONTROLE);
  c.getRange('A1:A4').setValues([['Aberto'], ['Gabarito'], ['Gabarito conferido'], ['Situação']])
    .setFontWeight('bold');
  c.getRange('B1').insertCheckboxes().setValue(false);
  c.getRange('B2').setNumberFormat('@');
  // tira espaços, números e pontuação: "1A 2C 3C..." também funciona
  c.getRange('B3').setFormula('=UPPER(REGEXREPLACE(TO_TEXT(B2),"[\\s\\d.,;:()\\-]",""))');
  c.getRange('B4').setFormula('=IF(B2="","Cole as ' + TOTAL + ' letras do gabarito em B2",' +
    'IF(REGEXMATCH(B3,"^[A-D]{' + TOTAL + '}$"),"Gabarito OK: ' + TOTAL + ' letras",' +
    '"O gabarito precisa ter ' + TOTAL + ' letras de A a D (agora tem "&LEN(B3)&")"))');
  c.getRange('A6:A8').setValues([
    ['Marque "Aberto" no começo da aula: só assim a página mostra as questões e aceita envios.'],
    ['Desmarque depois que todos enviarem.'],
    ['O gabarito fica só aqui. Não coloque no GitHub: o repositório é público.']
  ]);
  c.setColumnWidth(1, 170);
  c.setColumnWidth(2, 420);
  return c;
}

// Só lê: não cria nada (a página pergunta sem trava, muitas vezes ao mesmo tempo).
function controleSeExistir_() {
  const id = PropertiesService.getScriptProperties().getProperty('PLANILHA');
  if (!id) return null;
  try {
    return SpreadsheetApp.openById(id).getSheetByName(NOME_CONTROLE);
  } catch (e) {
    return null;
  }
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

// Números vindos da página (saídas, segundos). Página antiga ou valor estranho: fica em branco.
function inteiro_(v) {
  const n = Math.round(Number(v));
  return v !== undefined && v !== null && v !== '' && isFinite(n) && n >= 0 && n < 1e7 ? n : '';
}

function minutos_(segundos) {
  return segundos === '' ? '' : Math.round(segundos / 6) / 10;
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
