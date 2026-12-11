// Férias em janeiro — script do Google Apps Script
// Cole este código em script.google.com (novo projeto). Ele já aponta para a sua planilha.
// Ele mostra a página (arquivo Index) e grava as inscrições na aba "Inscrições".

const TZ = 'America/Sao_Paulo';
const PRIMEIRA = 6, ULTIMA = 105;   // linhas de inscrição (a linha 5 é o exemplo)

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

// Usado quando a página está publicada fora do Google (GitHub Pages)
function doPost(e) {
  try {
    submit(JSON.parse(e.postData.contents));
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: err.message });
  }
}

function doGet(e) {
  if (e && e.parameter && e.parameter.action === 'data') return json_(getData());
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('Férias em janeiro')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function iso_(d) { return Utilities.formatDate(d, TZ, 'yyyy-MM-dd'); }

// Dados que a página mostra: noites, vagas e famílias (sem telefone nem observações)
function getData() {
  const ss = SpreadsheetApp.openById('1J2T-tLmagbZ6ka1vTjg3HkJxea9rCiYshoS59X-00c4');
  const cfg = ss.getSheetByName('Configuração');
  const adultosCasa = Number(cfg.getRange('B19').getValue()) || 0;
  const extrasMax = Number(cfg.getRange('B14').getValue()) || 0;
  const oc = ss.getSheetByName('Ocupação').getRange('A10:L27').getValues();
  const ins = ss.getSheetByName('Inscrições').getRange(PRIMEIRA, 1, ULTIMA - PRIMEIRA + 1, 16).getValues()
    .filter(r => r[0] !== '' && r[15] === 1 && r[2] instanceof Date && r[3] instanceof Date);

  const agenda = ss.getSheetByName('Agenda').getRange('A5:E22').getValues();
  const days = oc.map((r, idx) => {
    const data = r[0], key = iso_(data);
    // r: A noite, C agenda, D adultos, E 6+, F 4-5, J capacidade garantida, L extras usados
    const livres = Math.max(0, Number(r[9]) - Number(r[3]) - Number(r[4]) - Number(r[5]) - adultosCasa);
    const familias = ins.filter(i => iso_(i[2]) <= key && iso_(i[3]) > key).map(i => String(i[0]));
    const nomesLib = String(agenda[idx][4] || '').split(',').map(norm_).map(x => x.trim()).filter(Boolean);
    return { date: key, fechado: r[2] === 'Fechado', guardado: /guardado/i.test(String(agenda[idx][3] || '')), reservado: r[2] === 'Reservado', liberados: r[2] === 'Reservado' ? nomesLib : [], livres: livres, extras: Math.max(0, extrasMax - Number(r[11])), familias: familias };
  });
  const exc = cfg.getRange('A26:B35').getValues()
    .filter(r => String(r[0]).trim() !== '' && Number(r[1]) > 0)
    .map(r => ({ nome: String(r[0]).trim(), max: Number(r[1]) }));
  const livres = String(cfg.getRange('B37').getValue() || '').split(',').map(x => norm_(x).trim()).filter(Boolean);
  return { days: days, livres: livres, limites: { padrao: Number(cfg.getRange('B23').getValue()) || 2, excecoes: exc } };
}

function norm_(t) { return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
function limite_(cfg, nome) {
  const n = norm_(nome);
  const exc = cfg.getRange('A26:B35').getValues().find(r => String(r[0]).trim() !== '' && n.indexOf(norm_(r[0])) >= 0);
  return exc ? Number(exc[1]) : (Number(cfg.getRange('B23').getValue()) || 2);
}

function txt_(v, max) {
  let s = String(v == null ? '' : v).trim().slice(0, max);
  if (/^[=+\-@]/.test(s)) s = "'" + s;          // evita virar fórmula na planilha
  return s;
}
function num_(v) { const n = Math.floor(Number(v)); return n >= 0 && n <= 20 ? n : 0; }
function data_(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s));
  if (!m) throw new Error('Data inválida.');
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

// Recebe a inscrição da página e grava na primeira linha livre
function submit(f) {
  const nome = txt_(f.nome, 80);
  if (!nome) throw new Error('Informe o nome da família.');
  const ini = data_(f.chegada), fim = data_(f.saida);
  if (fim <= ini) throw new Error('A saída precisa ser depois da chegada.');
  const pessoas = num_(f.adultos) + num_(f.c6) + num_(f.c45) + num_(f.c3);
  if (!pessoas) throw new Error('Informe quantas pessoas vão.');
  const colchao = ['Não', 'Solteiro', 'Casal'].indexOf(f.colchao) >= 0 ? f.colchao : 'Não';

  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const ss = SpreadsheetApp.openById('1J2T-tLmagbZ6ka1vTjg3HkJxea9rCiYshoS59X-00c4');
    const noites = Math.round((fim - ini) / 86400000);
    const max = limite_(ss.getSheetByName('Configuração'), nome);
    if (noites > max) throw new Error('O máximo é ' + max + (max === 1 ? ' noite' : ' noites') + ' por família.');
    // não deixa reservar noite fechada
    // e noite reservada só para os nomes liberados (coluna E da Agenda)
    const ag = ss.getSheetByName('Agenda').getRange('A5:E22').getValues();
    const n = norm_(nome);
    const liberado = r => String(r[4] || '').split(',').map(x => norm_(x).trim()).filter(Boolean).some(x => n.indexOf(x) >= 0);
    const temReserva = ag.some(r => r[2] === 'Reservado' && liberado(r));   // quem está numa lista só pode as noites dela
    const livre = String(ss.getSheetByName('Configuração').getRange('B37').getValue() || '').split(',').map(x => norm_(x).trim()).filter(Boolean).some(x => n.indexOf(x) >= 0);
    const fechadoPara = r => r[2] === 'Fechado' && !(livre && !/guardado/i.test(String(r[3] || '')));
    const fechada = ag.find(r => r[0] >= ini && r[0] < fim && (fechadoPara(r) || (temReserva ? !(r[2] === 'Reservado' && liberado(r)) : r[2] === 'Reservado')));
    if (fechada) throw new Error('A noite de ' + Utilities.formatDate(fechada[0], TZ, 'dd/MM') + ' está indisponível.');

    const sh = ss.getSheetByName('Inscrições');
    const nomes = sh.getRange(PRIMEIRA, 1, ULTIMA - PRIMEIRA + 1, 1).getValues();
    const i = nomes.findIndex(r => r[0] === '');
    if (i < 0) throw new Error('A lista está cheia. Fale direto com a anfitriã.');
    sh.getRange(PRIMEIRA + i, 1, 1, 11).setValues([[
      nome, txt_(f.tel, 30), ini, fim,
      num_(f.adultos), num_(f.c6), num_(f.c45), num_(f.c3),
      colchao, txt_(f.obs, 500), 'Pendente'
    ]]);
    sh.getRange(PRIMEIRA + i, 18).setValue(txt_(f.maisDias, 200));   // coluna R: pedido de mais dias
    SpreadsheetApp.flush();
    return { ok: true };
  } finally {
    lock.releaseLock();
  }
}
