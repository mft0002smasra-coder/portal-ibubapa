/* Portal Admin: Portal Ibu Bapa SMASRA
 * Admin App  : semua kandungan, tetapan laman & menu, pengguna, log.
 * Admin PIBG : halaman PIBG, pengumuman PIBG, aktiviti (jadual) PIBG. */
(function () {
  "use strict";
  const API = String((window.PORTAL && window.PORTAL.API) || "").trim();
  const L = window.LALAI;
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const klon = (o) => JSON.parse(JSON.stringify(o == null ? null : o));
  const APP = "Admin App", PIBG = "Admin PIBG";
  const TERAS = ["utama", "profil", "pengumuman", "akademik", "keputusan", "hem", "kokurikulum", "koperasi", "pibg", "jadual", "hubungi"];
  const A = { token: "", user: null, laman: null, halaman: {}, view: "", pageId: "", draf: null, kotor: false, umum: [], katUmum: [], jad: [], katJad: [], users: [], log: [],
    pilih: null, tapis: "Semua", sah: "", buka: {}, mesej: "", ralat: "", sibuk: false, kredensial: null };
  try { A.token = localStorage.getItem("pp_admin_token") || ""; A.user = JSON.parse(localStorage.getItem("pp_admin_user") || "null"); } catch (e) {}

  /* ---------- pelayan ---------- */
  async function api(action, data) {
    const r = await fetch(API, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(Object.assign({ action, token: A.token }, data || {})) });
    const j = await r.json();
    if (j.auth === false) { keluarTempatan(j.message); throw new Error(j.message); }
    if (j.wajibTukar) { A.user = Object.assign({}, A.user, { wajibTukar: 1 }); simpanSesi(); A.view = "kata"; draw(); }
    if (!j.success) throw new Error(j.message || "Gagal.");
    return j;
  }
  async function cuba(fn, ok) {
    if (A.sibuk) return; A.sibuk = true; draw();
    try { const r = await fn(); if (ok) toast(ok); return r; }
    catch (e) { toast(e.message || "Tiada sambungan ke pelayan.", true); }
    finally { A.sibuk = false; draw(); }
  }
  const simpanSesi = () => { try { localStorage.setItem("pp_admin_token", A.token); localStorage.setItem("pp_admin_user", JSON.stringify(A.user)); } catch (e) {} };
  function keluarTempatan(m) {
    A.token = ""; A.user = null; A.view = ""; A.draf = null; A.kotor = false;
    try { localStorage.removeItem("pp_admin_token"); localStorage.removeItem("pp_admin_user"); } catch (e) {}
    A.ralat = m || ""; draw();
  }
  let tt = null;
  function toast(m, ralat) {
    let t = $(".toast"); if (!t) { t = document.createElement("div"); document.body.appendChild(t); }
    t.className = "toast" + (ralat ? " ralat" : ""); t.textContent = m; t.setAttribute("role", ralat ? "alert" : "status");
    clearTimeout(tt); tt = setTimeout(() => t.remove(), ralat ? 6000 : 3200);
  }
  const isApp = () => A.user && A.user.peranan === APP;

  /* ---------- data ---------- */
  async function muatData() {
    const j = await api("dataAdmin");
    A.laman = j.laman; A.halaman = j.halaman || {};
  }
  const lamanSemasa = () => { const a = L.laman, b = A.laman || {}; return Object.assign(klon(a), klon(b), { sosial: Object.assign({}, a.sosial, b.sosial || {}), pautan: Object.assign({}, a.pautan, b.pautan || {}), menu: (b.menu && b.menu.length) ? klon(b.menu) : klon(a.menu) }); };
  const halamanSemasa = (id) => klon(A.halaman[id] || L.halaman[id] || { tajuk: "Halaman baharu", tema: "biru", eyebrow: "Portal Ibu Bapa", h1a: "Halaman baharu", h1b: "", ringkasan: "", bahagian: [] });
  const senaraiHalaman = () => {
    const s = new Set([...TERAS, ...Object.keys(A.halaman), ...lamanSemasa().menu.map((m) => m.id)]);
    return [...s].filter(Boolean);
  };

  /* ---------- muat naik ---------- */
  function bacaB64(blob) { return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(",")[1]); r.onerror = rej; r.readAsDataURL(blob); }); }
  async function kecilkan(file) {
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return file;
    const url = URL.createObjectURL(file);
    try {
      const im = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
      const k = Math.min(1, 1920 / Math.max(im.naturalWidth, im.naturalHeight));
      if (k === 1 && file.size < 900 * 1024) return file;
      const c = document.createElement("canvas"); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
      const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
      const b = await new Promise((res) => c.toBlob(res, "image/jpeg", 0.85));
      return b || file;
    } catch (e) { return file; } finally { URL.revokeObjectURL(url); }
  }
  async function muatNaik(file) {
    if (!/\.(jpe?g|png|gif|webp|pdf)$/i.test(file.name) && !/^(image\/(jpeg|png|gif|webp)|application\/pdf)$/.test(file.type)) throw new Error("Jenis fail mesti JPG, PNG, GIF, WEBP atau PDF.");
    const f = await kecilkan(file);
    if (f.size > 10 * 1024 * 1024) throw new Error("Saiz fail mesti kurang daripada 10 MB.");
    const j = await api("muatNaik", { nama: file.name, data: await bacaB64(f) });
    if (j.amaran) toast(j.amaran, true);
    return j.url;
  }

  /* ---------- laluan ke medan (bahagian.2.item.0.tajuk) ---------- */
  function setPath(o, path, v) {
    const k = path.split("."); let x = o;
    for (let i = 0; i < k.length - 1; i++) { const kk = /^\d+$/.test(k[i]) ? +k[i] : k[i]; if (x[kk] == null) x[kk] = /^\d+$/.test(k[i + 1]) ? [] : {}; x = x[kk]; }
    x[/^\d+$/.test(k[k.length - 1]) ? +k[k.length - 1] : k[k.length - 1]] = v;
  }
  const getPath = (o, path) => path.split(".").reduce((x, k) => (x == null ? undefined : x[/^\d+$/.test(k) ? +k : k]), o);

  /* ---------- komponen medan ---------- */
  const F = {
    tajuk: ["Tajuk", "text"], subtajuk: ["Subtajuk (baris kelabu)", "text"], isi: ["Isi / teks", "area", "Boleh guna **tebal**, *condong*, [teks pautan](https://...), dan baris \"- \" untuk senarai."],
    gambar: ["Gambar", "img"], pautan: ["Pautan", "link", "URL penuh (https://...), halaman portal (#/pibg), bahagian (#yuran) atau @koperasi / @keputusan."], teksPautan: ["Teks butang / pautan", "text"],
    label: ["Label kecil", "text"], warna: ["Warna", "warna"], lebar: ["Lebar (bil. lajur)", "lebar"], kolum: ["Bilangan lajur", "kolum"], mod: ["Paparan", "mod"], had: ["Bilangan dipaparkan", "num"],
    kategori: ["Tapis kategori", "katUmum"]
  };
  const JENIS = {
    teks: { m: ["tajuk", "subtajuk", "isi", "gambar"] },
    kad: { m: ["tajuk", "subtajuk", "kolum", "pautan", "teksPautan"], i: ["label", "tajuk", "isi", "gambar", "warna", "lebar", "pautan", "teksPautan"], ni: "kad" },
    senarai: { m: ["tajuk", "subtajuk", "pautan", "teksPautan"], i: ["tajuk", "isi", "label", "warna", "pautan"], ni: "baris" },
    dokumen: { m: ["tajuk", "subtajuk"], i: ["tajuk", "label", "pautan"], ni: "dokumen", lbl: { label: "Jenis (cth. PDF)", pautan: "Fail / pautan (muat naik PDF di sini)" } },
    orang: { m: ["tajuk", "subtajuk", "isi"], i: ["gambar", "label", "tajuk", "isi"], ni: "orang", lbl: { label: "Jawatan", tajuk: "Nama", isi: "Catatan (pilihan)", gambar: "Foto" } },
    galeri: { m: ["tajuk", "subtajuk"], i: ["gambar", "tajuk"], ni: "gambar", lbl: { tajuk: "Kapsyen" } },
    "garis-masa": { m: ["tajuk", "subtajuk"], i: ["label", "tajuk", "isi", "pautan"], ni: "aktiviti", lbl: { label: "Tarikh / masa" } },
    sorotan: { m: ["tajuk", "pautan", "teksPautan"], i: ["gambar", "label", "tajuk", "warna", "pautan", "teksPautan"], ni: "slaid" },
    gambar: { m: ["tajuk", "gambar", "isi", "pautan", "teksPautan"], lblM: { isi: "Kapsyen" } },
    panggilan: { m: ["label", "tajuk", "isi", "warna", "pautan", "teksPautan"] },
    pengumuman: { m: ["tajuk", "subtajuk", "mod", "had", "kategori", "pautan", "teksPautan"] },
    kalendar: { m: ["tajuk"] },
    semak: { m: ["label", "tajuk", "isi", "warna"] }
  };
  function medan(key, path, val, lbl) {
    const d = F[key] || [key, "text"], label = lbl || d[0], t = d[1], id = "m_" + path.replace(/\W/g, "_");
    const bantu = d[2] ? `<span class="bantu">${esc(d[2])}</span>` : "";
    const attr = `id="${id}" data-p="${esc(path)}"`;
    if (t === "area") return `<label class="medan" for="${id}">${esc(label)}<textarea ${attr} rows="4">${esc(val || "")}</textarea>${bantu}</label>`;
    if (t === "img") return medanGambar(path, val, label, id);
    if (t === "link") return `<div class="medan gbr"><label for="${id}">${esc(label)}</label><div class="baris"><input type="text" ${attr} value="${esc(val || "")}" placeholder="https://… atau #/halaman"><label class="btn kecil" style="cursor:pointer">Muat naik fail<input type="file" class="sr" data-up="${esc(path)}" accept=".pdf,image/*"></label></div>${bantu}</div>`;
    if (t === "warna") return `<label class="medan" for="${id}">${esc(label)}<select ${attr}>${L.WARNA.map((w) => `<option ${w === (val || "biru") ? "selected" : ""} value="${w}">${w === "koperasi" ? "koperasi (biru tua + emas)" : w}</option>`).join("")}</select></label>`;
    if (t === "lebar" || t === "kolum") return `<label class="medan" for="${id}">${esc(label)}<select ${attr} data-n="1">${[1, 2, 3, 4].map((n) => `<option ${n === (+val || (t === "kolum" ? 3 : 1)) ? "selected" : ""}>${n}</option>`).join("")}</select></label>`;
    if (t === "mod") return `<label class="medan" for="${id}">${esc(label)}<select ${attr}><option value="ringkas" ${val !== "penuh" ? "selected" : ""}>Ringkas (senarai pendek)</option><option value="penuh" ${val === "penuh" ? "selected" : ""}>Penuh (carian &amp; tapisan)</option></select></label>`;
    if (t === "num") return `<label class="medan" for="${id}">${esc(label)}<input type="number" min="1" max="50" ${attr} data-n="1" value="${esc(val || "")}"></label>`;
    if (t === "katUmum") return `<label class="medan" for="${id}">${esc(label)}<select ${attr}><option value="">Semua kategori</option>${["Penting", "Akademik", "Aktiviti", "HEM", "Kokurikulum", "Koperasi", "PIBG"].map((k) => `<option ${k === val ? "selected" : ""}>${k}</option>`).join("")}</select></label>`;
    return `<label class="medan" for="${id}">${esc(label)}<input type="text" ${attr} value="${esc(val || "")}">${bantu}</label>`;
  }
  function medanGambar(path, val, label, id) {
    const u = String(val || "");
    const pratonton = /^(https:\/\/|assets\/)/.test(u) ? `<img src="${esc(u)}" alt="">` : "";
    return `<div class="medan gbr"><label for="${id}">${esc(label)}</label>${pratonton}<div class="baris"><input type="text" id="${id}" data-p="${esc(path)}" value="${esc(u)}" placeholder="Muat naik atau tampal URL gambar"><label class="btn kecil" style="cursor:pointer">Muat naik<input type="file" class="sr" data-up="${esc(path)}" data-img="1" accept="image/*"></label>${u ? `<button type="button" class="ikon-btn" data-a="kosongkan" data-p="${esc(path)}" aria-label="Buang gambar">✕</button>` : ""}</div></div>`;
  }

  /* ---------- paparan: log masuk & kata laluan ---------- */
  function vLogin() {
    return `<div class="masuk-wrap"><form class="masuk-kad" data-f="login" autocomplete="on"><span class="logo" style="width:44px;height:44px;font-size:14px">SA</span>
      <h1>Log masuk admin</h1><p class="nota" style="margin:0">Portal Ibu Bapa SM Arab (JAIM) Al-Asyraf. Untuk Admin App dan Admin PIBG.</p>
      ${A.ralat ? `<div class="ralat-kotak" role="alert">${esc(A.ralat)}</div>` : ""}
      <label class="medan" for="l_emel">E-mel / ID<input type="email" id="l_emel" name="emel" autocomplete="username" required></label>
      <label class="medan" for="l_kata">Kata laluan<input type="password" id="l_kata" name="kata" autocomplete="current-password" required></label>
      <button class="btn utama" type="submit" ${A.sibuk ? "disabled" : ""}>${A.sibuk ? "Menyemak…" : "Log masuk"}</button>
      <a href="index.html" style="text-align:center;font-size:14px">‹ Kembali ke portal</a></form></div>`;
  }
  function vKata() {
    const wajib = A.user && A.user.wajibTukar;
    return `<div class="kepala"><h1>Tukar kata laluan</h1></div>
      ${wajib ? `<div class="ralat-kotak" style="margin-bottom:16px;max-width:520px">Anda sedang menggunakan kata laluan sementara. Sila tetapkan kata laluan anda sendiri sebelum meneruskan.</div>` : ""}
      <form class="panel" data-f="kata" style="max-width:520px;display:flex;flex-direction:column;gap:14px">
        <label class="medan" for="k_lama">Kata laluan semasa<input type="password" id="k_lama" name="lama" autocomplete="current-password" required></label>
        <label class="medan" for="k_baru">Kata laluan baharu<input type="password" id="k_baru" name="baru" autocomplete="new-password" required minlength="8"><span class="bantu">Sekurang-kurangnya 8 aksara, mengandungi huruf dan nombor.</span></label>
        <label class="medan" for="k_baru2">Ulang kata laluan baharu<input type="password" id="k_baru2" name="baru2" autocomplete="new-password" required></label>
        <button class="btn utama" type="submit" style="align-self:flex-start" ${A.sibuk ? "disabled" : ""}>Simpan kata laluan</button></form>`;
  }

  /* ---------- paparan: kerangka ---------- */
  function menuSisi() {
    const v = A.view, b = (k, l) => `<button type="button" data-a="view" data-k="${k}" ${v === k ? 'aria-current="page"' : ""}>${l}</button>`;
    if (A.user.wajibTukar) return b("kata", "Tukar kata laluan");
    if (!isApp()) return `<span class="tjk">PIBG</span>${b("halaman:pibg", "Halaman PIBG")}${b("pengumuman", "Pengumuman PIBG")}${b("jadual", "Aktiviti PIBG")}<span class="tjk">Akaun</span>${b("kata", "Tukar kata laluan")}`;
    return `${b("papan", "Papan pemuka")}<span class="tjk">Kandungan</span>${b("halaman", "Halaman")}${b("pengumuman", "Pengumuman")}${b("jadual", "Jadual aktiviti")}
      <span class="tjk">Tetapan</span>${b("laman", "Tetapan laman & menu")}${b("pengguna", "Pengguna admin")}${b("log", "Log aktiviti")}<span class="tjk">Akaun</span>${b("kata", "Tukar kata laluan")}`;
  }
  function kerangka(isi) {
    const lm = lamanSemasa();
    return `<header class="atas kaca"><div class="atas-in"><span class="logo">${esc(lm.singkatan || "SA")}</span><b>Admin Portal Ibu Bapa</b>
      <span class="siapa">${esc(A.user.nama)} · ${esc(A.user.peranan)}</span>
      <a class="pil-btn" href="index.html${A.view.startsWith("halaman:") ? "#/" + esc(A.view.slice(8)) : ""}" target="_blank" rel="noopener">Lihat laman</a>
      <button type="button" class="keluar" data-a="keluar">Log keluar</button></div></header>
      <div class="badan"><nav class="sisi" aria-label="Menu admin">${menuSisi()}</nav><main class="kandungan">${isi}</main></div>`;
  }

  /* ---------- paparan: papan pemuka ---------- */
  function vPapan() {
    const pub = A.umum.filter((x) => x.status === "Disiarkan").length;
    return `<div class="kepala"><h1>Papan pemuka</h1></div>
      <div class="statistik"><div class="s"><b>${senaraiHalaman().length}</b><span>Halaman</span></div><div class="s"><b>${pub}</b><span>Pengumuman disiarkan</span></div>
      <div class="s"><b>${A.umum.length - pub}</b><span>Draf pengumuman</span></div><div class="s"><b>${A.jad.length}</b><span>Aktiviti dalam jadual</span></div></div>
      <div class="panel"><h2>Mula di sini</h2><div class="tambah-bhg">
        <button class="btn" data-a="view" data-k="pengumuman">+ Pengumuman</button><button class="btn" data-a="view" data-k="jadual">+ Aktiviti jadual</button>
        <button class="btn" data-a="view" data-k="halaman">Sunting halaman</button><button class="btn" data-a="view" data-k="laman">Tetapan laman</button><button class="btn" data-a="view" data-k="pengguna">Urus pengguna</button></div></div>
      <div class="panel"><h2>Cara kandungan dipaparkan</h2><p class="nota" style="margin:0">Setiap perubahan yang disimpan terus dipaparkan kepada ibu bapa (cache pelayan dikosongkan setiap kali disimpan). Ibu bapa yang sedang membuka portal akan melihat versi terkini apabila halaman dimuat semula.</p></div>`;
  }

  /* ---------- paparan: senarai halaman ---------- */
  function vHalaman() {
    const lm = lamanSemasa(), ids = senaraiHalaman();
    const lbl = (id) => (lm.menu.find((m) => m.id === id) || {}).label || (halamanSemasa(id).tajuk || id);
    return `<div class="kepala"><h1>Halaman</h1></div>
      <p class="nota">Pilih halaman untuk menyunting tajuk, gambar dan semua bahagian kandungannya. Susunan dan paparan dalam menu diurus di <a href="#" data-a="view" data-k="laman">Tetapan laman & menu</a>.</p>
      <div class="balut"><table class="jadual"><thead><tr><th>Halaman</th><th>Alamat</th><th>Dalam menu</th><th>Status</th><th><span class="sr">Tindakan</span></th></tr></thead><tbody>
      ${ids.map((id) => { const m = lm.menu.find((x) => x.id === id); return `<tr><td><b>${esc(lbl(id))}</b></td><td><code>#/${esc(id)}</code></td><td>${m ? (m.tunjuk === false ? '<span class="pil">Tersembunyi</span>' : '<span class="pil hijau">Ya</span>') : '<span class="pil">Tidak</span>'}</td><td>${A.halaman[id] ? '<span class="pil biru">Disimpan</span>' : '<span class="pil">Kandungan lalai</span>'}</td><td><button class="btn kecil" data-a="view" data-k="halaman:${esc(id)}">Sunting</button></td></tr>`; }).join("")}
      </tbody></table></div>
      <form class="panel" data-f="halamanBaru" style="margin-top:18px"><h2>Halaman baharu</h2><div class="grid3">
        <label class="medan" for="hb_id">ID halaman<input type="text" id="hb_id" name="id" placeholder="cth. asrama" pattern="[a-z0-9][a-z0-9-]{0,39}" required><span class="bantu">Huruf kecil, nombor dan "-". Alamatnya menjadi #/id.</span></label>
        <label class="medan" for="hb_lbl">Nama dalam menu<input type="text" id="hb_lbl" name="label" placeholder="cth. Asrama" required></label>
        <label class="medan" for="hb_induk">Letak di bawah menu<select id="hb_induk" name="induk"><option value="">(menu utama)</option>${lm.menu.filter((m) => !m.induk).map((m) => `<option value="${esc(m.id)}">${esc(m.label)}</option>`).join("")}</select></label></div>
        <button class="btn utama" type="submit" style="margin-top:14px">Cipta halaman</button></form>`;
  }

  /* ---------- paparan: penyunting halaman ---------- */
  function vEditor() {
    const id = A.pageId, p = A.draf, bole = isApp() || id === "pibg";
    if (!bole) return `<div class="ralat-kotak">Anda tidak dibenarkan menyunting halaman ini.</div>`;
    const tema = L.TEMA.map((t) => `<option ${t === p.tema ? "selected" : ""}>${t}</option>`).join("");
    const ph = p.pautanHero || [];
    const bhg = (p.bahagian || []).map((b, i) => edBhg(b, i, p.bahagian.length)).join("");
    return `<div class="kepala"><h1>${esc(p.tajuk || id)}</h1><span class="pil">#/${esc(id)}</span><div class="kanan">${isApp() ? '<button class="btn kecil" data-a="view" data-k="halaman">‹ Semua halaman</button>' : ""}</div></div>
      <div class="panel"><h2>Kepala halaman (hero)</h2><div class="grid2">
        ${medan("tajuk", "tajuk", p.tajuk, "Nama halaman (bar atas)")}
        <label class="medan" for="m_tema">Tema warna hero<select id="m_tema" data-p="tema">${tema}</select></label>
        ${medan("label", "eyebrow", p.eyebrow, "Teks kecil di atas tajuk")}
        ${medan("tajuk", "h1a", p.h1a, "Tajuk besar baris 1")}
        ${medan("tajuk", "h1b", p.h1b, "Tajuk besar baris 2")}
        ${medan("tajuk", "ringkasan", p.ringkasan, "Ayat ringkas")}
        ${medan("teksPautan", "butang.label", (p.butang || {}).label, "Butang biru (bar atas): teks")}
        ${medan("pautan", "butang.pautan", (p.butang || {}).pautan, "Butang biru: pautan")}
        ${medan("teksPautan", "pautanHero.0.label", (ph[0] || {}).label, "Pautan hero 1: teks")}${medan("pautan", "pautanHero.0.pautan", (ph[0] || {}).pautan, "Pautan hero 1: alamat")}
        ${medan("teksPautan", "pautanHero.1.label", (ph[1] || {}).label, "Pautan hero 2: teks")}${medan("pautan", "pautanHero.1.pautan", (ph[1] || {}).pautan, "Pautan hero 2: alamat")}
        ${medan("gambar", "gambar", p.gambar, "Gambar besar bawah tajuk (pilihan)")}
        <label class="cek" style="align-self:end"><input type="checkbox" data-p="logoHero" data-b="1" ${p.logoHero ? "checked" : ""}>Papar logo sekolah di atas tajuk</label>
      </div></div>
      <h2 style="font-size:21px;margin:26px 0 12px">Bahagian kandungan</h2>
      ${bhg || '<div class="panel kosong">Belum ada bahagian. Tambah bahagian di bawah.</div>'}
      <div class="panel"><h2>Tambah bahagian</h2><div class="tambah-bhg"><select id="jenisBaru" aria-label="Jenis bahagian">${Object.keys(L.JENIS).map((k) => `<option value="${k}">${esc(L.JENIS[k])}</option>`).join("")}</select><button class="btn" data-a="tambahBhg">+ Tambah</button></div></div>
      <div class="lekat kaca"><button class="btn utama" data-a="simpanHalaman" ${A.sibuk ? "disabled" : ""}>${A.sibuk ? "Menyimpan…" : "Simpan & siarkan"}</button>
        <a class="btn" href="index.html#/${esc(id)}" target="_blank" rel="noopener">Lihat halaman</a>
        ${A.halaman[id] ? `<button class="btn" data-a="lalaiHalaman" title="Buang suntingan dan guna kandungan lalai">${A.sah === "lalai" ? "Sahkan: kembali ke lalai?" : "Kembali ke lalai"}</button>` : ""}
        ${isApp() && !TERAS.includes(id) ? `<button class="btn bahaya" data-a="buangHalaman">${A.sah === "buangHalaman" ? "Sahkan buang halaman?" : "Buang halaman"}</button>` : ""}
        <span class="st ${A.kotor ? "kotor" : ""}">${A.kotor ? "Ada perubahan belum disimpan" : "Semua perubahan disimpan"}</span></div>`;
  }
  function edBhg(b, i, n) {
    const j = JENIS[b.jenis] || { m: ["tajuk"] }, buka = A.buka[i] !== false && A.buka[i] !== undefined ? true : !!A.buka[i];
    const lbl = (k) => (j.lbl && j.lbl[k]) || undefined, lblM = (k) => (j.lblM && j.lblM[k]) || undefined;
    const tajuk = b.tajuk || b.label || (b.item && b.item[0] && b.item[0].tajuk) || "(tanpa tajuk)";
    let isi = "";
    if (buka) {
      isi = `<div class="grid2">${medan("tajuk", `bahagian.${i}.id`, b.id, "ID bahagian (untuk pautan #id)")}${j.m.map((k) => medan(k, `bahagian.${i}.${k}`, b[k], lblM(k))).join("")}</div>`;
      if (j.i) {
        const it = (b.item || []).map((x, k) => `<div class="item-ed"><div class="kp"><span>${esc(j.ni || "item")} ${k + 1}</span>
          <button class="ikon-btn" data-a="itemNaik" data-b="${i}" data-k="${k}" ${k === 0 ? "disabled" : ""} aria-label="Naik">↑</button><button class="ikon-btn" data-a="itemTurun" data-b="${i}" data-k="${k}" ${k === b.item.length - 1 ? "disabled" : ""} aria-label="Turun">↓</button>
          <button class="ikon-btn" data-a="itemBuang" data-b="${i}" data-k="${k}" aria-label="Buang ${esc(j.ni || "item")} ${k + 1}">✕</button></div>
          <div class="grid2">${j.i.map((f) => medan(f, `bahagian.${i}.item.${k}.${f}`, x[f], lbl(f))).join("")}</div></div>`).join("");
        isi += `<div style="display:flex;flex-direction:column;gap:10px">${it}<button class="btn kecil" style="align-self:flex-start" data-a="itemTambah" data-b="${i}">+ Tambah ${esc(j.ni || "item")}</button></div>`;
      }
      if (b.jenis === "pengumuman") isi += `<p class="nota" style="margin:0">Senarai ini diisi automatik daripada menu <b>Pengumuman</b>.</p>`;
      if (b.jenis === "kalendar") isi += `<p class="nota" style="margin:0">Kalendar diisi automatik daripada menu <b>Jadual aktiviti</b>.</p>`;
    }
    return `<div class="bhg-ed"><div class="kp" data-a="lipat" data-b="${i}"><span class="pil">${esc(L.JENIS[b.jenis] || b.jenis)}</span><b>${esc(tajuk)}</b>
      <button class="ikon-btn" data-a="bhgNaik" data-b="${i}" ${i === 0 ? "disabled" : ""} aria-label="Naikkan bahagian">↑</button><button class="ikon-btn" data-a="bhgTurun" data-b="${i}" ${i === n - 1 ? "disabled" : ""} aria-label="Turunkan bahagian">↓</button>
      <button class="ikon-btn" data-a="bhgBuang" data-b="${i}" aria-label="Buang bahagian">${A.sah === "bhg" + i ? "?" : "✕"}</button><span aria-hidden="true">${buka ? "▾" : "▸"}</span></div>
      ${buka ? `<div class="isi">${isi}</div>` : ""}</div>`;
  }

  /* ---------- paparan: tetapan laman ---------- */
  function vLaman() {
    const lm = A.draf, m = lm.menu || [];
    const induk = (cur, self) => `<option value="">(menu utama)</option>` + m.filter((x) => !x.induk && x.id !== self).map((x) => `<option value="${esc(x.id)}" ${x.id === cur ? "selected" : ""}>${esc(x.label)}</option>`).join("");
    return `<div class="kepala"><h1>Tetapan laman & menu</h1></div>
      <div class="panel"><h2>Identiti sekolah</h2><div class="grid2">
        ${medan("tajuk", "nama", lm.nama, "Nama sekolah")}${medan("label", "singkatan", lm.singkatan, "Singkatan logo (jika tiada logo)")}
        ${medan("tajuk", "namaPortal", lm.namaPortal, "Nama portal")}${medan("gambar", "logo", lm.logo, "Logo sekolah (bulat)")}
        ${medan("tajuk", "kaki", lm.kaki, "Teks kaki halaman")}</div></div>
      <div class="panel"><h2>Maklumat hubungan (kaki halaman)</h2><div class="grid3">${medan("tajuk", "alamat", lm.alamat, "Alamat")}${medan("tajuk", "telefon", lm.telefon, "Telefon")}${medan("tajuk", "emel", lm.emel, "E-mel")}</div></div>
      <div class="panel" id="sosial"><h2>Pautan media sosial</h2><p class="nota">Dipaparkan sebagai ikon di bar menu atas. Biarkan kosong untuk menyembunyikan ikon.</p><div class="grid2">
        ${["telegram", "facebook", "youtube", "tiktok", "instagram"].map((k) => medan("pautan", "sosial." + k, (lm.sosial || {})[k], k.charAt(0).toUpperCase() + k.slice(1))).join("")}</div></div>
      <div class="panel"><h2>Pautan sistem lain</h2><p class="nota">Digunakan oleh butang bertanda <code>@koperasi</code> dan <code>@keputusan</code> dalam halaman.</p><div class="grid2">
        ${medan("pautan", "pautan.koperasi", (lm.pautan || {}).koperasi, "Borang tempahan koperasi (@koperasi)")}${medan("pautan", "pautan.keputusan", (lm.pautan || {}).keputusan, "Sistem semak keputusan (@keputusan)")}</div>
        <div class="grid2">${medan("pautan", "pautan.apiKeputusan", (lm.pautan || {}).apiKeputusan, "URL pelayan Markah app-smasra (untuk bahagian Semakan keputusan)")}</div>
        <p class="nota">Bahagian <b>Semakan keputusan</b> membaca markah terus daripada app-smasra menggunakan No. KP murid. Hanya ujian yang ditanda <b>Terbit</b> dalam Tetapan Markah dipaparkan.</p></div>
      <div class="panel"><h2>Menu</h2><p class="nota">Susun, namakan dan sembunyikan menu. Item yang diletakkan "di bawah" menu lain muncul sebagai submenu.</p>
        <div class="balut" style="background:transparent;border:0"><table class="jadual"><thead><tr><th>Nama dalam menu</th><th>Halaman</th><th>Di bawah</th><th>Papar</th><th><span class="sr">Susun</span></th></tr></thead><tbody>
        ${m.map((x, i) => `<tr><td><input type="text" data-p="menu.${i}.label" value="${esc(x.label)}" aria-label="Nama menu ${i + 1}"></td>
          <td><select data-p="menu.${i}.id" aria-label="Halaman menu ${i + 1}">${senaraiHalaman().map((id) => `<option ${id === x.id ? "selected" : ""}>${esc(id)}</option>`).join("")}</select></td>
          <td><select data-p="menu.${i}.induk" aria-label="Induk menu ${i + 1}">${induk(x.induk, x.id)}</select></td>
          <td><input type="checkbox" data-p="menu.${i}.tunjuk" data-b="1" ${x.tunjuk !== false ? "checked" : ""} aria-label="Papar menu ${i + 1}" style="width:18px;height:18px"></td>
          <td style="white-space:nowrap"><button class="ikon-btn" data-a="menuNaik" data-k="${i}" ${i === 0 ? "disabled" : ""} aria-label="Naik">↑</button> <button class="ikon-btn" data-a="menuTurun" data-k="${i}" ${i === m.length - 1 ? "disabled" : ""} aria-label="Turun">↓</button> <button class="ikon-btn" data-a="menuBuang" data-k="${i}" aria-label="Buang dari menu">✕</button></td></tr>`).join("")}
        </tbody></table></div><button class="btn kecil" data-a="menuTambah" style="margin-top:10px">+ Tambah item menu</button></div>
      <div class="lekat kaca"><button class="btn utama" data-a="simpanLaman" ${A.sibuk ? "disabled" : ""}>${A.sibuk ? "Menyimpan…" : "Simpan tetapan"}</button><span class="st ${A.kotor ? "kotor" : ""}">${A.kotor ? "Ada perubahan belum disimpan" : "Semua perubahan disimpan"}</span></div>`;
  }

  /* ---------- paparan: pengumuman ---------- */
  function vUmum() {
    const kat = A.katUmum.length ? A.katUmum : ["PIBG"];
    const L2 = A.umum.filter((x) => A.tapis === "Semua" || x.status === A.tapis);
    const x = A.pilih || { tajuk: "", kategori: kat[0], tarikh: hariIni(), status: "Draf", semat: 0, ringkasan: "", isi: "", gambar: "", lampiran: "" };
    const st = (s) => s === "Disiarkan" ? (x2) => x2.tarikh > hariIni() ? '<span class="pil biru">Dijadualkan</span>' : '<span class="pil hijau">Disiarkan</span>' : () => '<span class="pil">Draf</span>';
    return `<div class="kepala"><h1>${isApp() ? "Pengumuman" : "Pengumuman PIBG"}</h1><div class="kanan"><button class="btn utama" data-a="umumBaru">+ Pengumuman baharu</button></div></div>
      <div class="dua"><div class="utama2"><div class="tapis" role="group" aria-label="Tapis status">${["Semua", "Disiarkan", "Draf"].map((k) => `<button type="button" data-a="tapis" data-k="${k}" aria-pressed="${A.tapis === k}">${k}</button>`).join("")}</div>
        <div class="balut"><table class="jadual"><thead><tr><th>Tajuk</th><th>Kategori</th><th>Tarikh siar</th><th>Status</th><th><span class="sr">Tindakan</span></th></tr></thead><tbody>
        ${L2.map((u) => `<tr class="${A.pilih && A.pilih.id === u.id ? "pilih" : ""}"><td><b>${esc(u.tajuk)}</b> ${u.semat ? '<span class="pil merah">Disematkan</span>' : ""}</td><td>${esc(u.kategori)}</td><td>${esc(u.tarikh)}</td><td>${st(u.status)(u)}</td><td><button class="btn kecil" data-a="umumSunting" data-k="${esc(u.id)}">Sunting</button></td></tr>`).join("") || '<tr><td colspan="5" class="kosong">Tiada pengumuman.</td></tr>'}
        </tbody></table></div></div>
      <form class="sisi2 panel" data-f="umum" style="display:flex;flex-direction:column;gap:14px"><h2>${x.id ? "Sunting pengumuman" : "Pengumuman baharu"}</h2>
        <label class="medan" for="u_tajuk">Tajuk<input type="text" id="u_tajuk" name="tajuk" value="${esc(x.tajuk)}" required maxlength="200"></label>
        <div class="grid2"><label class="medan" for="u_kat">Kategori<select id="u_kat" name="kategori">${kat.map((k) => `<option ${k === x.kategori ? "selected" : ""}>${esc(k)}</option>`).join("")}</select></label>
        <label class="medan" for="u_tkh">Tarikh siar<input type="date" id="u_tkh" name="tarikh" value="${esc(x.tarikh)}" required></label></div>
        <label class="medan" for="u_ring">Ringkasan (1 hingga 2 ayat)<textarea id="u_ring" name="ringkasan" rows="2" maxlength="600">${esc(x.ringkasan)}</textarea></label>
        <label class="medan" for="u_isi">Isi penuh<textarea id="u_isi" name="isi" rows="7">${esc(x.isi)}</textarea><span class="bantu">Boleh guna **tebal**, [pautan](https://...) dan "- " untuk senarai.</span></label>
        ${medanBorang("gambar", x.gambar, "Gambar (pilihan)", true)}${medanBorang("lampiran", x.lampiran, "Lampiran PDF (pilihan)", false)}
        <label class="cek"><input type="checkbox" name="semat" ${x.semat ? "checked" : ""}>Sematkan di atas sebagai pengumuman penting</label>
        <label class="medan" for="u_st">Status<select id="u_st" name="status"><option ${x.status !== "Disiarkan" ? "selected" : ""}>Draf</option><option ${x.status === "Disiarkan" ? "selected" : ""}>Disiarkan</option></select><span class="bantu">Pengumuman disiarkan dengan tarikh akan datang hanya muncul pada tarikh itu.</span></label>
        <div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn utama" type="submit" ${A.sibuk ? "disabled" : ""}>Simpan</button>${x.id ? `<button class="btn bahaya" type="button" data-a="umumBuang">${A.sah === "umum" ? "Sahkan buang?" : "Buang"}</button>` : ""}<button class="btn" type="button" data-a="umumBaru">Kosongkan</button></div></form></div>`;
  }
  function medanBorang(nama, val, label, img) {
    const u = String(val || "");
    return `<div class="medan gbr"><label for="b_${nama}">${esc(label)}</label>${img && /^(https:\/\/|assets\/)/.test(u) ? `<img src="${esc(u)}" alt="">` : ""}<div class="baris"><input type="text" id="b_${nama}" name="${nama}" value="${esc(u)}" placeholder="Muat naik atau tampal URL"><label class="btn kecil" style="cursor:pointer">Muat naik<input type="file" class="sr" data-upf="${nama}" accept="${img ? "image/*" : ".pdf,image/*"}"></label></div></div>`;
  }

  /* ---------- paparan: jadual ---------- */
  function vJadual() {
    const kat = A.katJad.length ? A.katJad : ["PIBG"];
    const x = A.pilih || { tajuk: "", kategori: kat[0], tarikh: hariIni(), tamat: "", tempat: "", catatan: "" };
    return `<div class="kepala"><h1>${isApp() ? "Jadual aktiviti" : "Aktiviti PIBG"}</h1><div class="kanan"><button class="btn utama" data-a="jadBaru">+ Aktiviti baharu</button></div></div>
      <p class="nota">Aktiviti di sini dipaparkan dalam kalendar halaman Jadual aktiviti.${isApp() ? "" : " Aktiviti anda direkodkan dengan kategori PIBG."}</p>
      <div class="dua"><div class="utama2"><div class="balut"><table class="jadual"><thead><tr><th>Tarikh</th><th>Aktiviti</th><th>Kategori</th><th>Tempat</th><th><span class="sr">Tindakan</span></th></tr></thead><tbody>
        ${A.jad.map((j) => `<tr class="${A.pilih && A.pilih.id === j.id ? "pilih" : ""}"><td style="white-space:nowrap">${esc(j.tarikh)}${j.tamat && j.tamat !== j.tarikh ? " – " + esc(j.tamat) : ""}</td><td><b>${esc(j.tajuk)}</b></td><td>${esc(j.kategori)}</td><td>${esc(j.tempat)}</td><td><button class="btn kecil" data-a="jadSunting" data-k="${esc(j.id)}">Sunting</button></td></tr>`).join("") || '<tr><td colspan="5" class="kosong">Tiada aktiviti.</td></tr>'}
        </tbody></table></div></div>
      <form class="sisi2 panel" data-f="jad" style="display:flex;flex-direction:column;gap:14px"><h2>${x.id ? "Sunting aktiviti" : "Aktiviti baharu"}</h2>
        <label class="medan" for="j_tajuk">Nama aktiviti<input type="text" id="j_tajuk" name="tajuk" value="${esc(x.tajuk)}" required maxlength="160"></label>
        <label class="medan" for="j_kat">Kategori<select id="j_kat" name="kategori">${kat.map((k) => `<option ${k === x.kategori ? "selected" : ""}>${esc(k)}</option>`).join("")}</select></label>
        <div class="grid2"><label class="medan" for="j_t">Tarikh mula<input type="date" id="j_t" name="tarikh" value="${esc(x.tarikh)}" required></label><label class="medan" for="j_tm">Tarikh tamat (pilihan)<input type="date" id="j_tm" name="tamat" value="${esc(x.tamat)}"></label></div>
        <label class="medan" for="j_tp">Tempat / masa<input type="text" id="j_tp" name="tempat" value="${esc(x.tempat)}" maxlength="200"></label>
        <label class="medan" for="j_ct">Catatan<textarea id="j_ct" name="catatan" rows="3" maxlength="1000">${esc(x.catatan)}</textarea></label>
        <div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn utama" type="submit" ${A.sibuk ? "disabled" : ""}>Simpan</button>${x.id ? `<button class="btn bahaya" type="button" data-a="jadBuang">${A.sah === "jad" ? "Sahkan buang?" : "Buang"}</button>` : ""}<button class="btn" type="button" data-a="jadBaru">Kosongkan</button></div></form></div>`;
  }

  /* ---------- paparan: pengguna ---------- */
  function vPengguna() {
    const x = A.pilih || { emel: "", nama: "", peranan: PIBG, aktif: 1 };
    const kred = A.kredensial;
    return `<div class="kepala"><h1>Pengguna admin</h1><div class="kanan"><button class="btn utama" data-a="userBaru">+ Pengguna baharu</button></div></div>
      <p class="nota"><b>Admin App</b> boleh mengubah semua kandungan, tetapan dan pengguna. <b>Admin PIBG</b> hanya boleh mengubah halaman PIBG (teks dan gambar), pengumuman PIBG dan aktiviti PIBG.</p>
      ${kred ? `<div class="ok-kotak" style="margin-bottom:18px" role="status"><b>Akaun disimpan.</b> Berikan maklumat ini kepada ${esc(kred.nama)} secara peribadi. Kata laluan ini tidak akan dipaparkan lagi, dan wajib ditukar semasa log masuk pertama.<br><br>Alamat: <code>${esc(location.href.replace(/[#?].*$/, ""))}</code><br>E-mel / ID: <code>${esc(kred.emel)}</code><br>Kata laluan sementara: <code>${esc(kred.kata)}</code><br><br><button class="btn kecil" data-a="salinKred">Salin maklumat</button> <button class="btn kecil" data-a="tutupKred">Tutup</button></div>` : ""}
      <div class="dua"><div class="utama2"><div class="balut"><table class="jadual"><thead><tr><th>Nama</th><th>E-mel / ID</th><th>Peranan</th><th>Status</th><th>Log masuk terakhir</th><th><span class="sr">Tindakan</span></th></tr></thead><tbody>
        ${A.users.map((u) => `<tr class="${A.pilih && A.pilih.emel === u.emel ? "pilih" : ""}"><td><b>${esc(u.nama)}</b>${u.emel === A.user.emel ? ' <span class="pil biru">Anda</span>' : ""}</td><td>${esc(u.emel)}</td><td><span class="pil ${u.peranan === APP ? "emas" : "indigo"}">${esc(u.peranan)}</span></td><td>${u.aktif ? (u.wajibTukar ? '<span class="pil">Belum log masuk</span>' : '<span class="pil hijau">Aktif</span>') : '<span class="pil merah">Tidak aktif</span>'}</td><td>${esc(u.logTerakhir || "-")}</td><td><button class="btn kecil" data-a="userSunting" data-k="${esc(u.emel)}">Sunting</button></td></tr>`).join("")}
        </tbody></table></div></div>
      <form class="sisi2 panel" data-f="user" style="display:flex;flex-direction:column;gap:14px"><h2>${x.emel ? "Sunting pengguna" : "Pengguna baharu"}</h2>
        <label class="medan" for="p_emel">E-mel / ID log masuk<input type="email" id="p_emel" name="emel" value="${esc(x.emel)}" ${x.emel ? "readonly" : ""} required autocomplete="off"><span class="bantu">Gunakan e-mel sebenar pengguna. Ia menjadi ID log masuk.</span></label>
        <label class="medan" for="p_nama">Nama<input type="text" id="p_nama" name="nama" value="${esc(x.nama)}" required maxlength="80"></label>
        <label class="medan" for="p_per">Peranan<select id="p_per" name="peranan"><option ${x.peranan === PIBG ? "selected" : ""}>${PIBG}</option><option ${x.peranan === APP ? "selected" : ""}>${APP}</option></select></label>
        <label class="medan" for="p_kata">${x.emel ? "Tetapkan semula kata laluan (pilihan)" : "Kata laluan sementara"}<div class="gbr"><div class="baris"><input type="text" id="p_kata" name="kata" autocomplete="new-password" ${x.emel ? "" : "required"} minlength="8" placeholder="${x.emel ? "Biarkan kosong untuk kekal" : "Min. 8 aksara, huruf dan nombor"}"><button type="button" class="btn kecil" data-a="janaKata">Jana</button></div></div><span class="bantu">Pengguna wajib menukar kata laluan ini semasa log masuk pertama.</span></label>
        <label class="cek"><input type="checkbox" name="aktif" ${x.aktif ? "checked" : ""}>Akaun aktif</label>
        <div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn utama" type="submit" ${A.sibuk ? "disabled" : ""}>Simpan</button>${x.emel && x.emel !== A.user.emel ? `<button class="btn bahaya" type="button" data-a="userBuang">${A.sah === "user" ? "Sahkan buang?" : "Buang"}</button>` : ""}<button class="btn" type="button" data-a="userBaru">Kosongkan</button></div></form></div>`;
  }
  function vLog() {
    return `<div class="kepala"><h1>Log aktiviti</h1><div class="kanan"><button class="btn kecil" data-a="muatLog">↻ Muat semula</button></div></div>
      <div class="balut"><table class="jadual"><thead><tr><th>Masa</th><th>Pengguna</th><th>Tindakan</th><th>Butiran</th></tr></thead><tbody>
      ${A.log.map((l) => `<tr><td style="white-space:nowrap">${esc(l.tarikh)}</td><td>${esc(l.emel)}</td><td>${esc(l.tindakan)}</td><td>${esc(l.butiran)}</td></tr>`).join("") || '<tr><td colspan="4" class="kosong">Tiada rekod.</td></tr>'}</tbody></table></div>`;
  }

  /* ---------- lukis ---------- */
  const hariIni = () => { const t = new Date(); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`; };
  function draw() {
    const app = $("#app");
    if (!API) { app.innerHTML = `<div class="masuk-wrap"><div class="masuk-kad"><h1>Pelayan belum disambung</h1><p class="nota" style="margin:0">Isi <code>API</code> dalam fail <code>config.js</code> dengan URL Web App Apps Script, kemudian muat semula halaman ini. Lihat README.md untuk langkah pemasangan.</p><a href="index.html">‹ Kembali ke portal</a></div></div>`; return; }
    if (!A.token || !A.user) { app.innerHTML = vLogin(); return; }
    if (A.user.wajibTukar) A.view = "kata";
    const y = window.scrollY, f = document.activeElement && document.activeElement.id;
    const v = A.view;
    const isi = v === "kata" ? vKata() : v === "papan" ? vPapan() : v === "halaman" ? vHalaman() : v.startsWith("halaman:") ? (A.draf ? vEditor() : '<div class="kosong">Memuatkan…</div>')
      : v === "laman" ? (A.draf ? vLaman() : "") : v === "pengumuman" ? vUmum() : v === "jadual" ? vJadual() : v === "pengguna" ? vPengguna() : v === "log" ? vLog() : '<div class="kosong">Memuatkan…</div>';
    app.innerHTML = kerangka(isi);
    window.scrollTo(0, y);
    if (f) { const e = document.getElementById(f); if (e) e.focus(); }
  }

  /* ---------- navigasi paparan ---------- */
  async function buka(v) {
    if (A.kotor && A.view !== v && A.sah !== "tinggal:" + v) { A.sah = "tinggal:" + v; toast("Ada perubahan belum disimpan. Tekan sekali lagi untuk tinggalkan tanpa menyimpan.", true); return; }
    A.view = v; A.pilih = null; A.sah = ""; A.kotor = false; A.draf = null; A.buka = {}; A.tapis = "Semua"; A.kredensial = null;
    window.scrollTo(0, 0); draw();
    if (v === "kata") return;
    await cuba(async () => {
      if (!A.laman && !Object.keys(A.halaman).length) await muatData();
      if (v.startsWith("halaman:")) { await muatData(); A.pageId = v.slice(8); A.draf = halamanSemasa(A.pageId); if (!A.draf.bahagian) A.draf.bahagian = []; }
      if (v === "laman") { await muatData(); A.draf = lamanSemasa(); }
      if (v === "pengumuman" || v === "papan") { const j = await api("senaraiPengumuman"); A.umum = j.senarai; A.katUmum = j.kategori; }
      if (v === "jadual" || v === "papan") { const j = await api("senaraiJadual"); A.jad = j.senarai; A.katJad = j.kategori; }
      if (v === "pengguna") { const j = await api("senaraiPengguna"); A.users = j.senarai; }
      if (v === "log") { const j = await api("log"); A.log = j.senarai; }
    });
  }
  const mula = () => buka(A.user && A.user.wajibTukar ? "kata" : isApp() ? "papan" : "halaman:pibg");

  /* ---------- tindakan klik ---------- */
  const tukar = (arr, i, j) => { if (j < 0 || j >= arr.length) return; const t = arr[i]; arr[i] = arr[j]; arr[j] = t; };
  const kotor = () => { A.kotor = true; const s = $(".lekat .st"); if (s) { s.textContent = "Ada perubahan belum disimpan"; s.classList.add("kotor"); } };
  const ACT = {
    view: (b) => buka(b.dataset.k),
    keluar: async () => { try { await api("keluar"); } catch (e) {} keluarTempatan(""); },
    lipat: (b, e) => { if (e.target.closest("button")) return; const i = +b.dataset.b; A.buka[i] = !A.buka[i]; draw(); },
    bhgNaik: (b) => { tukar(A.draf.bahagian, +b.dataset.b, +b.dataset.b - 1); A.buka = {}; kotor(); draw(); },
    bhgTurun: (b) => { tukar(A.draf.bahagian, +b.dataset.b, +b.dataset.b + 1); A.buka = {}; kotor(); draw(); },
    bhgBuang: (b) => { const k = "bhg" + b.dataset.b; if (A.sah !== k) { A.sah = k; toast("Tekan ✕ sekali lagi untuk buang bahagian ini."); draw(); return; } A.draf.bahagian.splice(+b.dataset.b, 1); A.sah = ""; A.buka = {}; kotor(); draw(); },
    tambahBhg: () => { const j = $("#jenisBaru").value, n = { id: j + "-" + Date.now().toString(36).slice(-4), jenis: j, tajuk: L.JENIS[j].replace(/ \(.*\)$/, "") }; if (JENIS[j] && JENIS[j].i) n.item = [{}]; if (j === "kad") n.kolum = 3; A.draf.bahagian.push(n); A.buka = {}; A.buka[A.draf.bahagian.length - 1] = true; kotor(); draw(); },
    itemTambah: (b) => { const s = A.draf.bahagian[+b.dataset.b]; (s.item = s.item || []).push({}); kotor(); draw(); },
    itemBuang: (b) => { A.draf.bahagian[+b.dataset.b].item.splice(+b.dataset.k, 1); kotor(); draw(); },
    itemNaik: (b) => { tukar(A.draf.bahagian[+b.dataset.b].item, +b.dataset.k, +b.dataset.k - 1); kotor(); draw(); },
    itemTurun: (b) => { tukar(A.draf.bahagian[+b.dataset.b].item, +b.dataset.k, +b.dataset.k + 1); kotor(); draw(); },
    kosongkan: (b) => { setPath(A.draf, b.dataset.p, ""); kotor(); draw(); },
    simpanHalaman: () => cuba(async () => { const d = bersih(A.draf); await api("simpanHalaman", { id: A.pageId, data: d }); A.halaman[A.pageId] = d; A.kotor = false; }, "Halaman disimpan dan disiarkan."),
    lalaiHalaman: () => { if (A.sah !== "lalai") { A.sah = "lalai"; draw(); return; } A.sah = ""; A.draf = klon(L.halaman[A.pageId] || A.draf); kotor(); toast("Kandungan lalai dimuatkan. Tekan Simpan untuk menggunakannya."); draw(); },
    buangHalaman: () => { if (A.sah !== "buangHalaman") { A.sah = "buangHalaman"; draw(); return; } cuba(async () => { await api("buangHalaman", { id: A.pageId }); delete A.halaman[A.pageId]; A.kotor = false; }, "Halaman dibuang.").then(() => buka("halaman")); },
    menuNaik: (b) => { tukar(A.draf.menu, +b.dataset.k, +b.dataset.k - 1); kotor(); draw(); },
    menuTurun: (b) => { tukar(A.draf.menu, +b.dataset.k, +b.dataset.k + 1); kotor(); draw(); },
    menuBuang: (b) => { A.draf.menu.splice(+b.dataset.k, 1); kotor(); draw(); },
    menuTambah: () => { A.draf.menu.push({ id: senaraiHalaman()[0], label: "Menu baharu", induk: "", tunjuk: true }); kotor(); draw(); },
    simpanLaman: () => cuba(async () => { const d = bersih(A.draf); await api("simpanLaman", { laman: d }); A.laman = d; A.kotor = false; }, "Tetapan laman disimpan."),
    tapis: (b) => { A.tapis = b.dataset.k; draw(); },
    umumBaru: () => { A.pilih = null; A.sah = ""; draw(); $("#u_tajuk") && $("#u_tajuk").focus(); },
    umumSunting: (b) => { A.pilih = klon(A.umum.find((x) => x.id === b.dataset.k)); A.sah = ""; draw(); },
    umumBuang: () => { if (A.sah !== "umum") { A.sah = "umum"; draw(); return; } cuba(async () => { await api("buangPengumuman", { id: A.pilih.id }); A.umum = A.umum.filter((x) => x.id !== A.pilih.id); A.pilih = null; A.sah = ""; }, "Pengumuman dibuang."); },
    jadBaru: () => { A.pilih = null; A.sah = ""; draw(); },
    jadSunting: (b) => { A.pilih = klon(A.jad.find((x) => x.id === b.dataset.k)); A.sah = ""; draw(); },
    jadBuang: () => { if (A.sah !== "jad") { A.sah = "jad"; draw(); return; } cuba(async () => { await api("buangJadual", { id: A.pilih.id }); A.jad = A.jad.filter((x) => x.id !== A.pilih.id); A.pilih = null; A.sah = ""; }, "Aktiviti dibuang."); },
    userBaru: () => { A.pilih = null; A.sah = ""; A.kredensial = null; draw(); },
    userSunting: (b) => { A.pilih = klon(A.users.find((x) => x.emel === b.dataset.k)); A.sah = ""; A.kredensial = null; draw(); },
    userBuang: () => { if (A.sah !== "user") { A.sah = "user"; draw(); return; } cuba(async () => { await api("buangPengguna", { emel: A.pilih.emel }); A.users = A.users.filter((x) => x.emel !== A.pilih.emel); A.pilih = null; A.sah = ""; }, "Pengguna dibuang."); },
    janaKata: () => { const A2 = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz", N = "23456789", r = new Uint32Array(11); crypto.getRandomValues(r); let s = ""; for (let i = 0; i < 8; i++) s += A2[r[i] % A2.length]; for (let i = 8; i < 11; i++) s += N[r[i] % N.length]; $("#p_kata").value = s; },
    salinKred: async () => { const k = A.kredensial, t = `Portal Ibu Bapa (admin)\nAlamat: ${location.href.replace(/[#?].*$/, "")}\nE-mel / ID: ${k.emel}\nKata laluan sementara: ${k.kata}\n(Wajib ditukar semasa log masuk pertama)`; try { await navigator.clipboard.writeText(t); toast("Disalin."); } catch (e) { toast("Tidak dapat menyalin. Sila salin secara manual.", true); } },
    tutupKred: () => { A.kredensial = null; draw(); },
    muatLog: () => buka("log")
  };
  // buang item kosong dan ruang kosong sebelum disimpan
  function bersih(o) {
    const d = klon(o);
    if (d.bahagian) d.bahagian.forEach((b) => { if (b.item) b.item = b.item.filter((x) => Object.keys(x).some((k) => String(x[k] || "").trim() !== "")); });
    if (d.pautanHero) d.pautanHero = d.pautanHero.filter((x) => x && x.label && x.pautan);
    if (d.menu) d.menu = d.menu.filter((m) => m.id && m.label);
    return d;
  }

  /* ---------- borang ---------- */
  const FORM = {
    login: (f) => cuba(async () => {
      const r = await fetch(API, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ action: "login", emel: f.emel.value, kata: f.kata.value }) });
      const j = await r.json(); if (!j.success) { A.ralat = j.message; throw new Error(j.message); }
      A.token = j.token; A.user = j.pengguna; A.ralat = ""; simpanSesi(); setTimeout(mula, 0);
    }),
    kata: (f) => {
      if (f.baru.value !== f.baru2.value) { toast("Kata laluan baharu tidak sama.", true); return; }
      cuba(async () => { const j = await api("tukarKata", { lama: f.lama.value, baru: f.baru.value }); A.user = j.pengguna; simpanSesi(); setTimeout(mula, 0); }, "Kata laluan ditukar.");
    },
    halamanBaru: (f) => {
      const id = f.id.value.trim().toLowerCase(), label = f.label.value.trim();
      if (!/^[a-z0-9][a-z0-9-]{0,39}$/.test(id)) { toast("ID halaman tidak sah.", true); return; }
      if (senaraiHalaman().includes(id)) { toast("ID halaman sudah wujud.", true); return; }
      cuba(async () => {
        const p = { tajuk: label, tema: "biru", eyebrow: "Portal Ibu Bapa", h1a: label, h1b: "", ringkasan: "", bahagian: [{ id: "pengenalan", jenis: "teks", tajuk: "Pengenalan", isi: "Tulis kandungan halaman di sini." }] };
        await api("simpanHalaman", { id, data: p }); A.halaman[id] = p;
        const lm = lamanSemasa(); lm.menu.push({ id, label, induk: f.induk.value, tunjuk: true });
        await api("simpanLaman", { laman: lm }); A.laman = lm;
      }, "Halaman dicipta dan ditambah ke menu.").then(() => buka("halaman:" + id));
    },
    umum: (f) => cuba(async () => {
      const item = { id: A.pilih && A.pilih.id, tajuk: f.tajuk.value, kategori: f.kategori.value, tarikh: f.tarikh.value, ringkasan: f.ringkasan.value, isi: f.isi.value, gambar: f.gambar.value, lampiran: f.lampiran.value, semat: f.semat.checked, status: f.status.value };
      const j = await api("simpanPengumuman", { item });
      const i = A.umum.findIndex((x) => x.id === j.item.id); if (i >= 0) A.umum[i] = j.item; else A.umum.unshift(j.item);
      A.pilih = j.item;
    }, "Pengumuman disimpan."),
    jad: (f) => cuba(async () => {
      const item = { id: A.pilih && A.pilih.id, tajuk: f.tajuk.value, kategori: f.kategori.value, tarikh: f.tarikh.value, tamat: f.tamat.value, tempat: f.tempat.value, catatan: f.catatan.value };
      const j = await api("simpanJadual", { item });
      const i = A.jad.findIndex((x) => x.id === j.item.id); if (i >= 0) A.jad[i] = j.item; else A.jad.unshift(j.item);
      A.jad.sort((a, b) => (a.tarikh < b.tarikh ? 1 : -1)); A.pilih = j.item;
    }, "Aktiviti disimpan."),
    user: (f) => cuba(async () => {
      const baru = !(A.pilih && A.pilih.emel), kata = f.kata.value.trim();
      const j = await api("simpanPengguna", { baru, emel: f.emel.value, nama: f.nama.value, peranan: f.peranan.value, aktif: f.aktif.checked, kata });
      const i = A.users.findIndex((x) => x.emel === j.pengguna.emel); if (i >= 0) A.users[i] = j.pengguna; else A.users.push(j.pengguna);
      A.kredensial = kata ? { emel: j.pengguna.emel, nama: j.pengguna.nama, kata } : null;
      A.pilih = j.pengguna;
    }, "Pengguna disimpan.")
  };

  /* ---------- peristiwa ---------- */
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-a]"); if (!b) return;
    if (b.tagName === "A" || b.closest("a[href]")) { if (b.dataset.a !== "view") return; e.preventDefault(); }
    const f = ACT[b.dataset.a]; if (f) { if (b.tagName === "BUTTON") e.preventDefault(); f(b, e); }
  });
  document.addEventListener("submit", (e) => { const f = e.target.closest("form[data-f]"); if (!f) return; e.preventDefault(); FORM[f.dataset.f] && FORM[f.dataset.f](f); });
  const kemaskiniMedan = (t) => {
    if (!t.dataset.p || !A.draf) return;
    let v = t.dataset.b ? t.checked : t.value;
    if (t.dataset.n) v = v === "" ? "" : +v;
    setPath(A.draf, t.dataset.p, v); kotor();
  };
  document.addEventListener("input", (e) => { const t = e.target; if (t.dataset.p && t.type !== "checkbox" && t.tagName !== "SELECT") kemaskiniMedan(t); });
  document.addEventListener("change", async (e) => {
    const t = e.target;
    if (t.dataset.p && (t.type === "checkbox" || t.tagName === "SELECT")) { kemaskiniMedan(t); if (/\.jenis$|^tema$/.test(t.dataset.p)) draw(); return; }
    if (t.type === "file" && t.files && t.files[0]) {
      const file = t.files[0];
      await cuba(async () => {
        const url = await muatNaik(file);
        if (t.dataset.up) { setPath(A.draf, t.dataset.up, url); kotor(); if (!getPath(A.draf, t.dataset.up.replace(/\.pautan$/, ".label")) && /\.pdf$/i.test(file.name) && /\.pautan$/.test(t.dataset.up)) setPath(A.draf, t.dataset.up.replace(/\.pautan$/, ".label"), "PDF"); }
        if (t.dataset.upf && t.form) { A.pilih = Object.assign(A.pilih || {}, simpanBorangSementara(t.form), { [t.dataset.upf]: url }); }
      }, "Fail dimuat naik.");
    }
  });
  // simpan nilai borang yang sedang ditaip supaya tidak hilang semasa paparan dilukis semula selepas muat naik
  function simpanBorangSementara(f) {
    const o = {}; Array.from(f.elements).forEach((el) => { if (!el.name) return; o[el.name] = el.type === "checkbox" ? el.checked : el.value; });
    return o;
  }
  window.addEventListener("beforeunload", (e) => { if (A.kotor) { e.preventDefault(); e.returnValue = ""; } });

  draw();
  if (API && A.token && A.user) {
    api("saya").then((j) => { A.user = j.pengguna; simpanSesi(); mula(); }).catch(() => {});
  }
})();
