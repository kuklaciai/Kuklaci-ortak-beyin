// Kuklaci Ortak Beyin: birden fazla yapay zeka ajanının paylaştığı yerel hafıza.
// Tek dosya, ek paket yok. Node.js 22.13 veya üstü gerekir.
import { DatabaseSync } from 'node:sqlite';
import { createHash } from 'node:crypto';
import { mkdirSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const home = dirname(fileURLToPath(import.meta.url));
const [action, ...args] = process.argv.slice(2);
const usage = 'Komutlar: baslangic [proje] | oku <proje> [arama] | ara <kelime> | kaydet <proje> "metin" | duzelt <no> "yeni metin" | sil <no> | durum';
const actions = ['baslangic', 'oku', 'ara', 'kaydet', 'duzelt', 'sil', 'durum'];

const sha = text => createHash('sha256').update(text).digest('hex');
const small = text => text.toLocaleLowerCase('tr');

function projectName(value) {
  if (!/^[a-z0-9][a-z0-9-]{0,39}$/.test(value || '')) {
    throw Error('Proje adı gerekli: küçük harf, rakam ve tire (ör. blog-sitem).');
  }
  return value;
}

function checkBody(raw) {
  const body = (raw || '').replace(/\r\n/g, '\n').trim();
  if (!body || body.length > 1000) throw Error('Not 1-1000 karakter olmalı.');
  if (body.includes('�')) throw Error('Türkçe harfler bozulmuş. Metni tırnak içinde argüman olarak ver.');
  if (/-----BEGIN |(?:password|secret|token|api.?key|şifre|parola)\s*[:=]|\b(?:sk-|ghp_|github_pat_|hf_|AIza)[\w-]{12,}/i.test(body)) {
    throw Error('Bu notta şifre veya anahtar olabilir. Kaydedilmedi.');
  }
  return body;
}

function open() {
  const root = resolve(process.env.ORTAK_BEYIN_DATA || join(home, 'veri'));
  const file = join(root, 'ortak.sqlite');
  // Okuma komutları dosyayı salt okunur açar; kısıtlı ajanlar da okuyabilir.
  const readOnly = ['oku', 'ara', 'baslangic', 'durum'].includes(action) && existsSync(file);
  mkdirSync(root, { recursive: true });
  const db = new DatabaseSync(file, { readOnly });
  db.exec('PRAGMA busy_timeout=10000;');
  if (!readOnly) db.exec(`
    CREATE TABLE IF NOT EXISTS notes (
      id INTEGER PRIMARY KEY AUTOINCREMENT, fingerprint TEXT UNIQUE NOT NULL,
      project TEXT NOT NULL, body TEXT NOT NULL, created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
    CREATE TABLE IF NOT EXISTS silinen (
      id INTEGER, project TEXT NOT NULL, body TEXT NOT NULL, created TEXT,
      islem TEXT NOT NULL, zaman TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);`);
  return db;
}

function noteById(db, value) {
  const id = Number(String(value || '').replace(/^#/, ''));
  if (!Number.isInteger(id) || id < 1) throw Error('Not numarası gerekli (ör. 42).');
  const row = db.prepare('SELECT * FROM notes WHERE id=?').get(id);
  if (!row) throw Error(`${id} numaralı not yok.`);
  return row;
}

// Eski metin kaybolmaz, "silinen" tablosuna taşınır.
function change(db, row, kind, run) {
  db.exec('BEGIN IMMEDIATE');
  try {
    db.prepare('INSERT INTO silinen(id,project,body,created,islem) VALUES(?,?,?,?,?)')
      .run(row.id, row.project, row.body, row.created, kind);
    run();
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

const commands = {
  kaydet(db) {
    const project = projectName(args[0]);
    const body = checkBody(args.slice(1).join(' '));
    const result = db.prepare('INSERT OR IGNORE INTO notes(fingerprint,project,body) VALUES(?,?,?)')
      .run(sha(project + '\0' + body), project, body);
    return result.changes ? `Kaydedildi (#${result.lastInsertRowid}).` : 'Zaten kayıtlı.';
  },
  duzelt(db) {
    const row = noteById(db, args[0]);
    const body = checkBody(args.slice(1).join(' '));
    change(db, row, 'duzelt', () => db.prepare('UPDATE notes SET body=?, fingerprint=? WHERE id=?')
      .run(body, sha(row.project + '\0' + body), row.id));
    return `Düzeltildi (#${row.id}).`;
  },
  sil(db) {
    const row = noteById(db, args[0]);
    change(db, row, 'sil', () => db.prepare('DELETE FROM notes WHERE id=?').run(row.id));
    return `Silindi (#${row.id}).`;
  },
  oku(db) {
    const project = projectName(args[0]);
    const needle = small(args.slice(1).join(' ').trim());
    const rows = db.prepare('SELECT id,body FROM notes WHERE project=? ORDER BY id DESC').all(project)
      .filter(row => small(row.body).includes(needle)).slice(0, 5);
    return rows.map(row => `#${row.id} ${row.body}`).join('\n\n') || 'Kayıt yok.';
  },
  ara(db) {
    const needle = small(args.join(' ').trim());
    if (needle.length < 2) throw Error('Arama en az 2 karakter olmalı.');
    const rows = db.prepare('SELECT id,project,body FROM notes ORDER BY id DESC').all()
      .filter(row => small(row.body).includes(needle)).slice(0, 5);
    return rows.map(row => `#${row.id} [${row.project}] ${row.body.slice(0, 300)}`).join('\n\n') || 'Kayıt yok.';
  },
  baslangic(db) {
    const project = args[0] ? projectName(args[0]) : null;
    const pick = (name, count) => db.prepare('SELECT id,body FROM notes WHERE project=? ORDER BY id DESC LIMIT ?')
      .all(name, count).map(row => `- #${row.id} ${row.body.split('\n')[0].slice(0, 220)}`);
    const lines = ['# Ortak Beyin', '## genel', ...pick('genel', 6)];
    if (project && project !== 'genel') lines.push(`## ${project}`, ...pick(project, 8));
    return lines.join('\n');
  },
  durum(db) {
    return JSON.stringify({
      saglam: db.prepare('PRAGMA quick_check').get().quick_check === 'ok',
      not: db.prepare('SELECT count(*) AS n FROM notes').get().n,
      silinen: db.prepare('SELECT count(*) AS n FROM silinen').get().n,
    });
  },
};

let db;
try {
  if (!actions.includes(action)) throw Error(usage);
  db = open();
  console.log(commands[action](db));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  db?.close();
}
