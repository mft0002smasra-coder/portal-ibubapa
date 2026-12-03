/**
 * Portal Ibu Bapa SM Arab (JAIM) Al-Asyraf: pelayan Google Apps Script.
 *
 * Kandungan disimpan dalam Google Sheet (dicipta automatik oleh pasang()).
 * Gambar dan fail disimpan dalam folder Google Drive (juga dicipta automatik).
 *
 * Peranan:
 *  - "Admin App"  : boleh mengubah SEMUA kandungan, tetapan laman, menu dan pengguna.
 *  - "Admin PIBG" : hanya halaman PIBG, pengumuman kategori PIBG dan aktiviti (jadual) kategori PIBG.
 *
 * Cara pasang: lihat README.md (ringkasnya: isi ADMIN_PERTAMA.emel, jalankan pasang(), Deploy > Web app).
 */

var VERSI = "1.0";
var ADMIN_PERTAMA = { emel: "", nama: "Admin App" }; // <-- isi e-mel Admin App pertama, kemudian jalankan pasang()
var TZ = "Asia/Kuala_Lumpur";

var SH = { KAND: "PP_Kandungan", UMUM: "PP_Pengumuman", JAD: "PP_Jadual", USR: "PP_Pengguna", LOG: "PP_Log" };
var HEAD = {};
HEAD[SH.KAND] = ["KUNCI", "NILAI", "DIKEMASKINI", "OLEH"];
HEAD[SH.UMUM] = ["ID", "TAJUK", "KATEGORI", "TARIKH", "RINGKASAN", "ISI", "GAMBAR", "LAMPIRAN", "SEMAT", "STATUS", "DIKEMASKINI", "OLEH"];
HEAD[SH.JAD] = ["ID", "TARIKH", "TAMAT", "TAJUK", "KATEGORI", "TEMPAT", "CATATAN", "DIKEMASKINI", "OLEH"];
HEAD[SH.USR] = ["EMEL", "NAMA", "PERANAN", "SALT", "HASH", "AKTIF", "WAJIBTUKAR", "DICIPTA", "LOG_TERAKHIR"];
HEAD[SH.LOG] = ["TARIKH", "EMEL", "TINDAKAN", "BUTIRAN"];

var APP = "Admin App", PIBG = "Admin PIBG";
var KAT_UMUM = ["Penting", "Akademik", "Aktiviti", "HEM", "Kokurikulum", "Koperasi", "PIBG"];
var KAT_JAD = ["Peperiksaan", "Program", "Cuti", "PIBG"];
var HALAMAN_TERAS = ["utama", "profil", "pengumuman", "akademik", "keputusan", "hem", "kokurikulum", "koperasi", "pibg", "jadual", "hubungi"];
var SESI_SAAT = 21600; // 6 jam tanpa aktiviti

/* ============================ PEMASANGAN ============================ */
function pasang() {
  var P = PropertiesService.getScriptProperties();
  var id = P.getProperty("SHEET_ID"), ss = null;
  if (id) { try { ss = SpreadsheetApp.openById(id); } catch (e) { ss = null; } }
  if (!ss) { ss = SpreadsheetApp.create("Portal Ibu Bapa SMASRA - Data"); P.setProperty("SHEET_ID", ss.getId()); }
  SS_ = ss;
  sediaTab_();
  var f = folder_();
  var emel = s_(ADMIN_PERTAMA.emel).trim().toLowerCase();
  if (!emelSah_(emel)) throw new Error("Isi ADMIN_PERTAMA.emel (baris atas fail ini) dengan e-mel yang sah, kemudian jalankan pasang() semula.");
  var kata = janaKata_(), salt = janaSalt_();
  var u = rows_(SH.USR).filter(function (x) { return s_(x.EMEL).toLowerCase() === emel; })[0];
  var rec = { EMEL: emel, NAMA: s_(ADMIN_PERTAMA.nama) || "Admin App", PERANAN: APP, SALT: salt, HASH: hash_(kata, salt), AKTIF: 1, WAJIBTUKAR: 1, DICIPTA: u ? u.DICIPTA : now_(), LOG_TERAKHIR: u ? u.LOG_TERAKHIR : "" };
  put_(SH.USR, rec, u ? u._r : 0);
  log_(emel, "pasang", "Admin App pertama disediakan");
  Logger.log("Spreadsheet data : " + ss.getUrl());
  Logger.log("Folder gambar    : " + f.getUrl());
  Logger.log("Admin App        : " + emel);
  Logger.log("Kata laluan sementara (wajib ditukar selepas log masuk): " + kata);
}

/* ============================ HTTP ============================ */
function doGet(e) {
  var a = (e && e.parameter && e.parameter.action) || "kandungan";
  try {
    if (a === "kandungan") return out_(kandungan_());
    return out_({ success: true, versi: VERSI });
  } catch (err) { return out_({ success: false, message: "Ralat: " + err.message }); }
}

var AWAM = { login: 1, kandungan: 1 };
var BACA = { saya: 1, senaraiPengumuman: 1, senaraiJadual: 1, senaraiPengguna: 1, log: 1, dataAdmin: 1 };

function doPost(e) {
  var b;
  try { b = JSON.parse(e.postData.contents); } catch (x) { return out_(fail_("Data tidak sah.")); }
  var a = s_(b.action);
  if (a === "kandungan") return out_(kandungan_());
  var tulis = !BACA[a], lock = null;
  if (tulis) {
    lock = LockService.getScriptLock();
    try { lock.waitLock(20000); } catch (x) { return out_(fail_("Sistem sibuk, cuba lagi sebentar.")); }
  }
  try {
    if (a === "login") return out_(login_(b));
    var u = sesi_(b.token);
    if (!u) return out_({ success: false, auth: false, message: "Sesi tamat. Sila log masuk semula." });
    if (u.WAJIBTUKAR && a !== "tukarKata" && a !== "saya" && a !== "keluar") return out_({ success: false, wajibTukar: true, message: "Sila tukar kata laluan sementara dahulu." });
    var f = TINDAKAN[a];
    if (!f) return out_(fail_("Tindakan tidak dikenali: " + a));
    return out_(f(b, u));
  } catch (err) {
    return out_(fail_("Ralat: " + (err && err.message ? err.message : err)));
  } finally {
    if (lock) lock.releaseLock();
  }
}

var TINDAKAN = {
  saya: function (b, u) { return { success: true, pengguna: pubUser_(u) }; },
  keluar: keluar_,
  tukarKata: tukarKata_,
  dataAdmin: dataAdmin_,
  simpanLaman: simpanLaman_,
  simpanHalaman: simpanHalaman_,
  buangHalaman: buangHalaman_,
  senaraiPengumuman: senaraiPengumuman_,
  simpanPengumuman: simpanPengumuman_,
  buangPengumuman: buangPengumuman_,
  senaraiJadual: senaraiJadual_,
  simpanJadual: simpanJadual_,
  buangJadual: buangJadual_,
  muatNaik: muatNaik_,
  senaraiPengguna: senaraiPengguna_,
  simpanPengguna: simpanPengguna_,
  buangPengguna: buangPengguna_,
  log: senaraiLog_
};

/* ============================ AWAM ============================ */
function kandungan_() {
  var c = cacheGet_("kand");
  if (c) return c;
  var laman = null, halaman = {};
  rows_(SH.KAND).forEach(function (r) {
    var k = s_(r.KUNCI), v;
    try { v = JSON.parse(s_(r.NILAI)); } catch (e) { return; }
    if (k === "laman") laman = v;
    else if (k.indexOf("halaman:") === 0) halaman[k.slice(8)] = v;
  });
  var hari = today_();
  var umum = rows_(SH.UMUM).filter(function (x) { return x.STATUS === "Disiarkan" && s_(x.TARIKH) <= hari; }).map(pubUmum_)
    .sort(function (a, b) { return (b.semat - a.semat) || (b.tarikh < a.tarikh ? -1 : b.tarikh > a.tarikh ? 1 : 0); });
  var jad = rows_(SH.JAD).map(pubJad_).sort(function (a, b) { return a.tarikh < b.tarikh ? -1 : a.tarikh > b.tarikh ? 1 : 0; });
  var r = { success: true, versi: VERSI, dijana: now_(), laman: laman, halaman: halaman, pengumuman: umum, jadual: jad };
  cachePut_("kand", r, 600);
  return r;
}
function pubUmum_(x) {
  return { id: s_(x.ID), tajuk: s_(x.TAJUK), kategori: s_(x.KATEGORI), tarikh: s_(x.TARIKH), ringkasan: s_(x.RINGKASAN), isi: s_(x.ISI),
    gambar: s_(x.GAMBAR), lampiran: s_(x.LAMPIRAN), semat: f_(x.SEMAT), status: s_(x.STATUS) || "Draf", dikemaskini: s_(x.DIKEMASKINI), oleh: s_(x.OLEH) };
}
function pubJad_(x) {
  return { id: s_(x.ID), tarikh: s_(x.TARIKH), tamat: s_(x.TAMAT), tajuk: s_(x.TAJUK), kategori: s_(x.KATEGORI), tempat: s_(x.TEMPAT), catatan: s_(x.CATATAN) };
}

/* ============================ SESI & LOG MASUK ============================ */
function login_(b) {
  var emel = s_(b.emel).trim().toLowerCase(), kata = s_(b.kata);
  if (!emelSah_(emel) || !kata) return fail_("Masukkan e-mel dan kata laluan.");
  var c = CacheService.getScriptCache(), kg = "gagal_" + emel, g = n_(c.get(kg));
  if (g >= 5) return fail_("Terlalu banyak cubaan. Cuba lagi selepas 15 minit.");
  var u = rows_(SH.USR).filter(function (x) { return s_(x.EMEL).toLowerCase() === emel; })[0];
  if (!u || !f_(u.AKTIF) || hash_(kata, s_(u.SALT)) !== s_(u.HASH)) {
    c.put(kg, String(g + 1), 900);
    return fail_("E-mel atau kata laluan salah.");
  }
  c.remove(kg);
  var token = Utilities.getUuid().replace(/-/g, "") + Utilities.getUuid().replace(/-/g, "");
  c.put("tok_" + token, emel + "|" + Date.now(), SESI_SAAT);
  u.LOG_TERAKHIR = now_(); put_(SH.USR, u, u._r);
  log_(emel, "login", "");
  return { success: true, token: token, pengguna: pubUser_(u) };
}
function sesi_(token) {
  token = s_(token);
  if (!/^[a-f0-9]{64}$/.test(token)) return null;
  var c = CacheService.getScriptCache(), v = c.get("tok_" + token);
  if (!v) return null;
  var emel = v.split("|")[0], masa = n_(v.split("|")[1]), tamat = n_(c.get("tamat_" + emel));
  if (tamat && tamat >= masa) { c.remove("tok_" + token); return null; }
  var u = rows_(SH.USR).filter(function (x) { return s_(x.EMEL).toLowerCase() === emel; })[0];
  if (!u || !f_(u.AKTIF)) { c.remove("tok_" + token); return null; }
  c.put("tok_" + token, v, SESI_SAAT); // sesi gelongsor
  u._token = token; u.WAJIBTUKAR = f_(u.WAJIBTUKAR);
  return u;
}
function keluar_(b, u) { CacheService.getScriptCache().remove("tok_" + u._token); return { success: true }; }
function tukarKata_(b, u) {
  var lama = s_(b.lama), baru = s_(b.baru);
  if (hash_(lama, s_(u.SALT)) !== s_(u.HASH)) return fail_("Kata laluan semasa salah.");
  var e = kataLemah_(baru); if (e) return fail_(e);
  if (baru === lama) return fail_("Kata laluan baharu mesti berbeza.");
  u.SALT = janaSalt_(); u.HASH = hash_(baru, u.SALT); u.WAJIBTUKAR = 0;
  put_(SH.USR, u, u._r);
  log_(u.EMEL, "tukarKata", "");
  return { success: true, pengguna: pubUser_(u) };
}
function pubUser_(u) { return { emel: s_(u.EMEL), nama: s_(u.NAMA), peranan: s_(u.PERANAN), aktif: f_(u.AKTIF), wajibTukar: f_(u.WAJIBTUKAR), logTerakhir: s_(u.LOG_TERAKHIR), dicipta: s_(u.DICIPTA) }; }
function isApp_(u) { return s_(u.PERANAN) === APP; }
function isPibg_(u) { return s_(u.PERANAN) === PIBG; }

/* ============================ DATA ADMIN ============================ */
function dataAdmin_(b, u) {
  var k = kandungan_();
  if (isApp_(u)) return { success: true, laman: k.laman, halaman: k.halaman };
  return { success: true, laman: k.laman, halaman: { pibg: k.halaman.pibg || null } };
}

/* ============================ KANDUNGAN ============================ */
function simpanLaman_(b, u) {
  if (!isApp_(u)) return fail_("Hanya Admin App boleh mengubah tetapan laman.");
  var v = b.laman; if (!v || typeof v !== "object") return fail_("Data laman tidak sah.");
  return simpanKunci_("laman", v, u);
}
function simpanHalaman_(b, u) {
  var id = s_(b.id).trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9-]{0,39}$/.test(id)) return fail_("ID halaman tidak sah (huruf kecil, nombor dan '-').");
  if (!isApp_(u) && !(isPibg_(u) && id === "pibg")) return fail_("Anda hanya boleh mengubah halaman PIBG.");
  var v = b.data; if (!v || typeof v !== "object") return fail_("Data halaman tidak sah.");
  v.id = id;
  return simpanKunci_("halaman:" + id, v, u);
}
function buangHalaman_(b, u) {
  if (!isApp_(u)) return fail_("Hanya Admin App boleh membuang halaman.");
  var id = s_(b.id).trim().toLowerCase();
  if (HALAMAN_TERAS.indexOf(id) >= 0) return fail_("Halaman teras tidak boleh dibuang. Sembunyikan dari menu sahaja.");
  var r = rows_(SH.KAND).filter(function (x) { return x.KUNCI === "halaman:" + id; })[0];
  if (r) sh_(SH.KAND).deleteRow(r._r);
  cacheClear_("kand"); log_(u.EMEL, "buangHalaman", id);
  return { success: true };
}
function simpanKunci_(kunci, v, u) {
  var json = JSON.stringify(v);
  if (json.length > 48000) return fail_("Kandungan terlalu besar (" + json.length + " aksara, had 48000). Kurangkan teks atau pecahkan kepada halaman lain.");
  var r = rows_(SH.KAND).filter(function (x) { return x.KUNCI === kunci; })[0];
  put_(SH.KAND, { KUNCI: kunci, NILAI: json, DIKEMASKINI: now_(), OLEH: s_(u.EMEL) }, r ? r._r : 0);
  cacheClear_("kand"); log_(u.EMEL, "simpan", kunci);
  return { success: true, dikemaskini: now_() };
}

/* ============================ PENGUMUMAN ============================ */
function senaraiPengumuman_(b, u) {
  var L = rows_(SH.UMUM).map(pubUmum_);
  if (!isApp_(u)) L = L.filter(function (x) { return x.kategori === "PIBG"; });
  L.sort(function (a, c) { return a.tarikh < c.tarikh ? 1 : a.tarikh > c.tarikh ? -1 : 0; });
  return { success: true, senarai: L, kategori: isApp_(u) ? KAT_UMUM : ["PIBG"] };
}
function simpanPengumuman_(b, u) {
  var d = b.item || {}, tajuk = s_(d.tajuk).trim();
  if (tajuk.length < 3 || tajuk.length > 200) return fail_("Tajuk mesti 3 hingga 200 aksara.");
  var kat = isApp_(u) ? s_(d.kategori) : "PIBG";
  if (KAT_UMUM.indexOf(kat) < 0) return fail_("Kategori tidak sah.");
  var tarikh = s_(d.tarikh) || today_();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tarikh)) return fail_("Tarikh siar tidak sah.");
  var status = s_(d.status) === "Disiarkan" ? "Disiarkan" : "Draf";
  var L = rows_(SH.UMUM), lama = d.id ? L.filter(function (x) { return x.ID === s_(d.id); })[0] : null;
  if (d.id && !lama) return fail_("Pengumuman tidak dijumpai.");
  if (lama && !isApp_(u) && lama.KATEGORI !== "PIBG") return fail_("Anda hanya boleh mengubah pengumuman PIBG.");
  var rec = { ID: lama ? lama.ID : idBaru_("U"), TAJUK: tajuk, KATEGORI: kat, TARIKH: tarikh, RINGKASAN: hadkan_(d.ringkasan, 600),
    ISI: hadkan_(d.isi, 40000), GAMBAR: urlSah_(d.gambar), LAMPIRAN: urlSah_(d.lampiran), SEMAT: d.semat ? 1 : 0, STATUS: status, DIKEMASKINI: now_(), OLEH: s_(u.EMEL) };
  put_(SH.UMUM, rec, lama ? lama._r : 0);
  cacheClear_("kand"); log_(u.EMEL, lama ? "kemaskiniPengumuman" : "pengumumanBaru", rec.ID + " " + tajuk);
  return { success: true, item: pubUmum_(rec) };
}
function buangPengumuman_(b, u) {
  var x = rows_(SH.UMUM).filter(function (r) { return r.ID === s_(b.id); })[0];
  if (!x) return fail_("Pengumuman tidak dijumpai.");
  if (!isApp_(u) && x.KATEGORI !== "PIBG") return fail_("Anda hanya boleh membuang pengumuman PIBG.");
  sh_(SH.UMUM).deleteRow(x._r);
  cacheClear_("kand"); log_(u.EMEL, "buangPengumuman", x.ID + " " + x.TAJUK);
  return { success: true };
}

/* ============================ JADUAL AKTIVITI ============================ */
function senaraiJadual_(b, u) {
  var L = rows_(SH.JAD).map(pubJad_);
  if (!isApp_(u)) L = L.filter(function (x) { return x.kategori === "PIBG"; });
  L.sort(function (a, c) { return a.tarikh < c.tarikh ? 1 : a.tarikh > c.tarikh ? -1 : 0; });
  return { success: true, senarai: L, kategori: isApp_(u) ? KAT_JAD : ["PIBG"] };
}
function simpanJadual_(b, u) {
  var d = b.item || {}, tajuk = s_(d.tajuk).trim();
  if (tajuk.length < 2 || tajuk.length > 160) return fail_("Tajuk aktiviti mesti 2 hingga 160 aksara.");
  var kat = isApp_(u) ? s_(d.kategori) : "PIBG";
  if (KAT_JAD.indexOf(kat) < 0) return fail_("Kategori tidak sah.");
  var t = s_(d.tarikh), tm = s_(d.tamat);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(t)) return fail_("Tarikh mula tidak sah.");
  if (tm && (!/^\d{4}-\d{2}-\d{2}$/.test(tm) || tm < t)) return fail_("Tarikh tamat tidak sah.");
  var L = rows_(SH.JAD), lama = d.id ? L.filter(function (x) { return x.ID === s_(d.id); })[0] : null;
  if (d.id && !lama) return fail_("Aktiviti tidak dijumpai.");
  if (lama && !isApp_(u) && lama.KATEGORI !== "PIBG") return fail_("Anda hanya boleh mengubah aktiviti PIBG.");
  var rec = { ID: lama ? lama.ID : idBaru_("J"), TARIKH: t, TAMAT: tm, TAJUK: tajuk, KATEGORI: kat, TEMPAT: hadkan_(d.tempat, 200), CATATAN: hadkan_(d.catatan, 1000), DIKEMASKINI: now_(), OLEH: s_(u.EMEL) };
  put_(SH.JAD, rec, lama ? lama._r : 0);
  cacheClear_("kand"); log_(u.EMEL, lama ? "kemaskiniJadual" : "jadualBaru", rec.ID + " " + tajuk);
  return { success: true, item: pubJad_(rec) };
}
function buangJadual_(b, u) {
  var x = rows_(SH.JAD).filter(function (r) { return r.ID === s_(b.id); })[0];
  if (!x) return fail_("Aktiviti tidak dijumpai.");
  if (!isApp_(u) && x.KATEGORI !== "PIBG") return fail_("Anda hanya boleh membuang aktiviti PIBG.");
  sh_(SH.JAD).deleteRow(x._r);
  cacheClear_("kand"); log_(u.EMEL, "buangJadual", x.ID + " " + x.TAJUK);
  return { success: true };
}

/* ============================ MUAT NAIK ============================ */
// b = {nama, data(base64)} — jenis fail disemak pada byte sebenar: JPEG, PNG, GIF, WEBP atau PDF, maksimum 10 MB
function muatNaik_(b, u) {
  var bytes;
  try { bytes = Utilities.base64Decode(s_(b.data)); } catch (e) { return fail_("Fail tidak sah."); }
  if (!bytes.length) return fail_("Fail kosong.");
  if (bytes.length > 10 * 1024 * 1024) return fail_("Saiz fail mesti kurang daripada 10 MB.");
  var h = [], i; for (i = 0; i < 12 && i < bytes.length; i++) h.push(bytes[i] & 255);
  var mime, ext;
  if (h[0] === 0xFF && h[1] === 0xD8 && h[2] === 0xFF) { mime = "image/jpeg"; ext = "jpg"; }
  else if (h[0] === 0x89 && h[1] === 0x50 && h[2] === 0x4E && h[3] === 0x47) { mime = "image/png"; ext = "png"; }
  else if (h[0] === 0x47 && h[1] === 0x49 && h[2] === 0x46) { mime = "image/gif"; ext = "gif"; }
  else if (h[0] === 0x52 && h[1] === 0x49 && h[2] === 0x46 && h[3] === 0x46 && h[8] === 0x57 && h[9] === 0x45 && h[10] === 0x42 && h[11] === 0x50) { mime = "image/webp"; ext = "webp"; }
  else if (h[0] === 0x25 && h[1] === 0x50 && h[2] === 0x44 && h[3] === 0x46) { mime = "application/pdf"; ext = "pdf"; }
  else return fail_("Jenis fail mesti JPG, PNG, GIF, WEBP atau PDF.");
  var asal = s_(b.nama).replace(/\.[^.]*$/, "").replace(/[^A-Za-z0-9 _-]/g, "").trim().slice(0, 60) || "fail";
  var nama = Utilities.formatDate(new Date(), TZ, "yyyyMMdd-HHmmss") + "_" + asal + "." + ext;
  var f = folder_().createFile(Utilities.newBlob(bytes, mime, nama));
  var awam = true;
  try { f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (e) { awam = false; }
  var id = f.getId();
  var url = mime === "application/pdf" ? "https://drive.google.com/file/d/" + id + "/view" : "https://lh3.googleusercontent.com/d/" + id;
  log_(u.EMEL, "muatNaik", nama);
  return { success: true, url: url, id: id, mime: mime, awam: awam,
    amaran: awam ? "" : "Fail dimuat naik tetapi tidak dapat dikongsi secara awam (tetapan domain Google). Gambar mungkin tidak dipaparkan kepada ibu bapa." };
}

/* ============================ PENGGUNA (Admin App sahaja) ============================ */
function senaraiPengguna_(b, u) {
  if (!isApp_(u)) return fail_("Hanya Admin App.");
  return { success: true, senarai: rows_(SH.USR).map(pubUser_), peranan: [APP, PIBG] };
}
// b = {emel, nama, peranan, aktif, kata (wajib untuk pengguna baharu; pilihan untuk tetapkan semula), baru:true|false}
function simpanPengguna_(b, u) {
  if (!isApp_(u)) return fail_("Hanya Admin App boleh mengurus pengguna.");
  var emel = s_(b.emel).trim().toLowerCase(), nama = s_(b.nama).trim(), per = s_(b.peranan), aktif = b.aktif === false || b.aktif === 0 ? 0 : 1, kata = s_(b.kata);
  if (!emelSah_(emel)) return fail_("E-mel / ID tidak sah.");
  if (nama.length < 2 || nama.length > 80) return fail_("Nama mesti 2 hingga 80 aksara.");
  if (per !== APP && per !== PIBG) return fail_("Peranan tidak sah.");
  var L = rows_(SH.USR), lama = L.filter(function (x) { return s_(x.EMEL).toLowerCase() === emel; })[0];
  if (b.baru && lama) return fail_("E-mel ini sudah didaftarkan.");
  if (!b.baru && !lama) return fail_("Pengguna tidak dijumpai.");
  if (!lama || kata) { var e = kataLemah_(kata); if (e) return fail_(e); }
  if (lama && s_(lama.EMEL).toLowerCase() === s_(u.EMEL).toLowerCase() && (per !== APP || !aktif)) return fail_("Anda tidak boleh membuang peranan Admin App atau menyahaktifkan akaun sendiri.");
  if (lama && lama.PERANAN === APP && (per !== APP || !aktif) && bilApp_(L) <= 1) return fail_("Mesti ada sekurang-kurangnya seorang Admin App yang aktif.");
  var rec = lama || { EMEL: emel, DICIPTA: now_(), LOG_TERAKHIR: "" };
  rec.NAMA = nama; rec.PERANAN = per; rec.AKTIF = aktif;
  if (kata) { rec.SALT = janaSalt_(); rec.HASH = hash_(kata, rec.SALT); rec.WAJIBTUKAR = 1; }
  put_(SH.USR, rec, lama ? lama._r : 0);
  if (lama && (kata || !aktif)) tamatSesiPengguna_(emel);
  log_(u.EMEL, lama ? "kemaskiniPengguna" : "penggunaBaru", emel + " (" + per + (aktif ? "" : ", tidak aktif") + (kata ? ", kata laluan ditetapkan" : "") + ")");
  return { success: true, pengguna: pubUser_(rec) };
}
function buangPengguna_(b, u) {
  if (!isApp_(u)) return fail_("Hanya Admin App.");
  var emel = s_(b.emel).trim().toLowerCase(), L = rows_(SH.USR);
  var x = L.filter(function (r) { return s_(r.EMEL).toLowerCase() === emel; })[0];
  if (!x) return fail_("Pengguna tidak dijumpai.");
  if (emel === s_(u.EMEL).toLowerCase()) return fail_("Anda tidak boleh membuang akaun sendiri.");
  if (x.PERANAN === APP && f_(x.AKTIF) && bilApp_(L) <= 1) return fail_("Mesti ada sekurang-kurangnya seorang Admin App yang aktif.");
  sh_(SH.USR).deleteRow(x._r);
  tamatSesiPengguna_(emel);
  log_(u.EMEL, "buangPengguna", emel);
  return { success: true };
}
function bilApp_(L) { return L.filter(function (x) { return x.PERANAN === APP && f_(x.AKTIF); }).length; }
// Tamatkan semua sesi lama pengguna (selepas kata laluan ditetapkan semula, akaun dinyahaktif atau dibuang).
function tamatSesiPengguna_(emel) { CacheService.getScriptCache().put("tamat_" + emel, String(Date.now()), SESI_SAAT); }
function senaraiLog_(b, u) {
  if (!isApp_(u)) return fail_("Hanya Admin App.");
  var L = rows_(SH.LOG).slice(-300).reverse().map(function (x) { return { tarikh: s_(x.TARIKH), emel: s_(x.EMEL), tindakan: s_(x.TINDAKAN), butiran: s_(x.BUTIRAN) }; });
  return { success: true, senarai: L };
}

/* ============================ SHEET ============================ */
var SS_ = null;
function ss_() {
  if (SS_) return SS_;
  var id = PropertiesService.getScriptProperties().getProperty("SHEET_ID");
  if (!id) throw new Error("Pelayan belum dipasang. Jalankan pasang() dalam editor Apps Script.");
  SS_ = SpreadsheetApp.openById(id);
  return SS_;
}
function sh_(n) { var s = ss_().getSheetByName(n); if (!s) { sediaTab_(); s = ss_().getSheetByName(n); } return s; }
function sediaTab_() {
  var ss = ss_();
  Object.keys(HEAD).forEach(function (n) {
    var sh = ss.getSheetByName(n), h = HEAD[n];
    if (!sh) {
      sh = ss.insertSheet(n);
      sh.getRange(1, 1, 1, h.length).setValues([h]).setFontWeight("bold").setBackground("#DBEAFE");
      sh.setFrozenRows(1);
      sh.getRange(1, 1, sh.getMaxRows(), h.length).setNumberFormat("@");
    } else {
      var cur = sh.getRange(1, 1, 1, Math.max(1, sh.getLastColumn())).getValues()[0].filter(String).length;
      if (cur < h.length) sh.getRange(1, cur + 1, 1, h.length - cur).setValues([h.slice(cur)]).setFontWeight("bold").setBackground("#DBEAFE");
    }
  });
  var d = ss.getSheetByName("Sheet1") || ss.getSheetByName("Helaian1");
  if (d && ss.getSheets().length > 1 && d.getLastRow() === 0) { try { ss.deleteSheet(d); } catch (e) {} }
}
function rows_(n) {
  var v = sh_(n).getDataRange().getValues(), h = v[0], r = [];
  for (var i = 1; i < v.length; i++) {
    if (v[i].join("") === "") continue;
    var o = { _r: i + 1 };
    for (var j = 0; j < h.length; j++) o[h[j]] = v[i][j] instanceof Date ? Utilities.formatDate(v[i][j], TZ, h[j] === "TARIKH" || h[j] === "TAMAT" ? "yyyy-MM-dd" : "yyyy-MM-dd HH:mm:ss") : v[i][j];
    r.push(o);
  }
  return r;
}
function put_(n, o, rowNo) {
  var sh = sh_(n), h = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
  var a = h.map(function (k) { return o[k] == null ? "" : o[k]; });
  var r = rowNo || sh.getLastRow() + 1;
  var rg = sh.getRange(r, 1, 1, a.length);
  rg.setNumberFormat("@");
  rg.setValues([a]);
}
function log_(emel, t, b) { try { put_(SH.LOG, { TARIKH: now_(), EMEL: s_(emel), TINDAKAN: t, BUTIRAN: hadkan_(b, 500) }, 0); } catch (e) {} }

/* ============================ DRIVE ============================ */
function folder_() {
  var P = PropertiesService.getScriptProperties(), id = P.getProperty("FOLDER_ID");
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) {} }
  var f = DriveApp.createFolder("Portal Ibu Bapa SMASRA - Gambar & Fail");
  try { f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (e) {}
  P.setProperty("FOLDER_ID", f.getId());
  return f;
}

/* ============================ CACHE (dipecah, had 100KB setiap kunci) ============================ */
function cacheGet_(k) {
  try {
    var c = CacheService.getScriptCache(), n = n_(c.get(k + "_n"));
    if (!n) return null;
    var keys = []; for (var i = 0; i < n; i++) keys.push(k + "_" + i);
    var m = c.getAll(keys), s = "";
    for (i = 0; i < n; i++) { if (m[k + "_" + i] == null) return null; s += m[k + "_" + i]; }
    return JSON.parse(s);
  } catch (e) { return null; }
}
function cachePut_(k, o, ttl) {
  try {
    var s = JSON.stringify(o), c = CacheService.getScriptCache(), m = {}, n = 0, SZ = 90000;
    for (var i = 0; i < s.length; i += SZ) m[k + "_" + (n++)] = s.slice(i, i + SZ);
    if (n > 20) return;
    m[k + "_n"] = String(n);
    c.putAll(m, ttl);
  } catch (e) {}
}
function cacheClear_(k) { try { CacheService.getScriptCache().remove(k + "_n"); } catch (e) {} }

/* ============================ ALAT ============================ */
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function fail_(m) { return { success: false, message: m }; }
function s_(v) { return v == null ? "" : String(v); }
function n_(v) { var x = parseFloat(v); return isNaN(x) ? 0 : x; }
function f_(v) { return v === true || v === 1 || v === "1" || String(v).toUpperCase() === "TRUE" ? 1 : 0; }
function now_() { return Utilities.formatDate(new Date(), TZ, "yyyy-MM-dd HH:mm:ss"); }
function today_() { return Utilities.formatDate(new Date(), TZ, "yyyy-MM-dd"); }
function hadkan_(v, n) { return s_(v).slice(0, n); }
function emelSah_(e) { return /^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,}$/i.test(e) && e.length <= 254; }
function urlSah_(v) { v = s_(v).trim(); return /^(https:\/\/|assets\/|#\/)/i.test(v) && v.length <= 1000 ? v : ""; }
function kataLemah_(k) {
  if (k.length < 8) return "Kata laluan mesti sekurang-kurangnya 8 aksara.";
  if (k.length > 100) return "Kata laluan terlalu panjang.";
  if (!/[A-Za-z]/.test(k) || !/[0-9]/.test(k)) return "Kata laluan mesti mengandungi huruf dan nombor.";
  return "";
}
function idBaru_(p) { return p + Utilities.formatDate(new Date(), TZ, "yyMMddHHmmss") + Math.floor(Math.random() * 900 + 100); }
function hex_(b) { return b.map(function (x) { return ("0" + (x & 255).toString(16)).slice(-2); }).join(""); }
function janaSalt_() { return hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, Utilities.getUuid() + Math.random() + Date.now())).slice(0, 32); }
// SHA-256 berulang (1000 pusingan) dengan salt unik bagi setiap pengguna. Kata laluan sebenar tidak pernah disimpan.
function hash_(kata, salt) {
  var h = salt + ":" + s_(kata);
  for (var i = 0; i < 1000; i++) h = hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, h + salt, Utilities.Charset.UTF_8));
  return h;
}
function janaKata_() {
  var A = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz", N = "23456789", s = "";
  for (var i = 0; i < 8; i++) s += A.charAt(Math.floor(Math.random() * A.length));
  for (i = 0; i < 3; i++) s += N.charAt(Math.floor(Math.random() * N.length));
  return s;
}
