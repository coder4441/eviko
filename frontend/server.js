#!/usr/bin/env node
// EVIKO POS — Lokal server (production mode)
// Ishga tushirish: node server.js

const path = require('path');
const fs = require('fs');

// ── 1. Muhit o'zgaruvchilarini yuklash ──────────────────────
// Lokal .env faylidan o'qiymiz (eviko.uz .env.production ni EMAS)
function loadEnv(filePath) {
    if (!fs.existsSync(filePath)) return;
    const lines = fs.readFileSync(filePath, 'utf8').split('\n');
    for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) continue;
        const eqIdx = trimmed.indexOf('=');
        if (eqIdx === -1) continue;
        const key = trimmed.slice(0, eqIdx).trim();
        let val = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, '');
        if (!process.env[key]) process.env[key] = val;
    }
}

// Avval .env ni yukla (lokal DB manzili)
loadEnv(path.join(__dirname, '.env'));

// NODE_ENV ni production ga majburan o'rnat
process.env.NODE_ENV = 'production';

// Lokal DB manzilini kafolatlash
if (!process.env.DATABASE_URL || process.env.DATABASE_URL.includes('evikouz_')) {
    process.env.DATABASE_URL = 'postgresql://postgres:password@127.0.0.1:5432/eviko';
}

// Port ni majburan 3000 ga o'rnat
process.env.PORT = '3000';
process.env.HOSTNAME = '0.0.0.0';

// ── 2. Standalone server static fayllarini sinxronlash ──────
const standaloneDir = path.join(__dirname, '.next', 'standalone');
const standaloneStatic = path.join(standaloneDir, '.next', 'static');
const buildStatic = path.join(__dirname, '.next', 'static');
const standalonePublic = path.join(standaloneDir, 'public');
const buildPublic = path.join(__dirname, 'public');

function copyDirSync(src, dest) {
    if (!fs.existsSync(src)) return;
    if (!fs.existsSync(dest)) fs.mkdirSync(dest, { recursive: true });
    for (const item of fs.readdirSync(src)) {
        const srcPath = path.join(src, item);
        const destPath = path.join(dest, item);
        if (fs.statSync(srcPath).isDirectory()) {
            copyDirSync(srcPath, destPath);
        } else {
            fs.copyFileSync(srcPath, destPath);
        }
    }
}

// Har doim static va public fayllarni yangilab turish
copyDirSync(buildStatic, standaloneStatic);
copyDirSync(buildPublic, standalonePublic);

// ── 3. Standalone serverni ishga tushirish ───────────────────
const standaloneServer = path.join(standaloneDir, 'server.js');

if (!fs.existsSync(standaloneServer)) {
    console.error('❌ .next/standalone/server.js topilmadi!');
    console.error('   "npm run build" ni ishga tushiring va qayta urinib ko\'ring.');
    process.exit(1);
}

console.log('> EVIKO POS server ishga tushmoqda...');
console.log(`> Database: ${process.env.DATABASE_URL}`);
require(standaloneServer);
