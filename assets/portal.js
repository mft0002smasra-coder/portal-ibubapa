/* Portal Ibu Bapa SMASRA: laman awam (tiada log masuk).
 * Semua kandungan datang daripada pelayan Apps Script (lihat config.js). Jika pelayan belum disambung,
 * kandungan lalai (lalai.js) dipaparkan dalam "mod demo". */
(function () {
  "use strict";
  const API = String((window.PORTAL && window.PORTAL.API) || "").trim();
  const L = window.LALAI;
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const BULAN = ["Jan", "Feb", "Mac", "Apr", "Mei", "Jun", "Jul", "Ogo", "Sep", "Okt", "Nov", "Dis"];
  const BULAN_P = ["Januari", "Februari", "Mac", "April", "Mei", "Jun", "Julai", "Ogos", "September", "Oktober", "November", "Disember"];
  const D = { laman: null, halaman: {}, pengumuman: [], jadual: [], demo: !API, ralat: "" };
  const S = { umumQ: "", umumKat: "Semua", umumHad: 0, kalY: 0, kalM: 0, kalKat: "Semua", sorot: {}, timers: [] };

  /* ---------- alat ---------- */
  const lamanSemasa = () => {
    const a = L.laman, b = D.laman || {};
    return Object.assign({}, a, b, { sosial: Object.assign({}, a.sosial, b.sosial || {}), pautan: Object.assign({}, a.pautan, b.pautan || {}), menu: (b.menu && b.menu.length) ? b.menu : a.menu });
  };
  const halaman = (id) => D.halaman[id] || L.halaman[id] || null;
  function urlSah(u) {
    u = String(u || "").trim();
    if (!u) return "";
    if (u.charAt(0) === "@") { const p = lamanSemasa().pautan || {}; return urlSah(p[u.slice(1)] || ""); }
    if (/^(https?:\/\/|mailto:|tel:|#|assets\/)/i.test(u)) return u;
    return "";
  }
  const luar = (u) => /^https?:\/\//i.test(u);
  const href = (u) => { const x = urlSah(u); return x ? `href="${esc(x)}"${luar(x) ? ' target="_blank" rel="noopener"' : ""}` : ""; };
  const tkh = (s) => { const m = String(s || "").match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? `${+m[3]} ${BULAN[+m[2] - 1]} ${m[1]}` : esc(s); };
  const hariIni = () => { const t = new Date(); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`; };
  const gambarSah = (u) => { u = urlSah(u); return u && !/^(mailto|tel|#)/i.test(u) ? u : ""; };
  // markdown ringkas: perenggan, senarai "- ", **tebal**, *condong*, [teks](pautan)
  function md(t) {
    const inline = (s) => esc(s)
      .replace(/\*\*(.+?)\*\*/g, "<b>$1</b>")
      .replace(/(^|[^*])\*([^*\n]+?)\*/g, "$1<i>$2</i>")
      .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, a, u) => { const x = urlSah(u.replace(/&amp;/g, "&")); return x ? `<a href="${esc(x)}"${luar(x) ? ' target="_blank" rel="noopener"' : ""}>${a}</a>` : a; });
    const out = [];
    String(t || "").replace(/\r/g, "").split(/\n{2,}/).forEach((blok) => {
      const baris = blok.split("\n").filter((x) => x.trim() !== "");
      if (!baris.length) return;
      if (baris.every((x) => /^\s*[-•]\s+/.test(x))) out.push("<ul>" + baris.map((x) => "<li>" + inline(x.replace(/^\s*[-•]\s+/, "")) + "</li>").join("") + "</ul>");
      else out.push("<p>" + baris.map(inline).join("<br>") + "</p>");
    });
    return out.join("");
  }
  const IKON = {
    telegram: '<path d="M22 2L11 13"></path><path d="M22 2l-7 20-4-9-9-4z"></path>',
    facebook: '<circle cx="9" cy="8" r="3.5"></circle><path d="M2.5 20a6.5 6.5 0 0 1 13 0"></path><path d="M16 4.5a3.5 3.5 0 0 1 0 7"></path><path d="M18 14.5a6.5 6.5 0 0 1 3.5 5.5"></path>',
    youtube: '<rect x="2.5" y="5" width="19" height="14" rx="4"></rect><path d="M10 9.5v5l4.5-2.5z"></path>',
    tiktok: '<path d="M9 18V5l11-2v13"></path><circle cx="6" cy="18" r="3"></circle><circle cx="17" cy="16" r="3"></circle>',
    instagram: '<rect x="3" y="3" width="18" height="18" rx="5"></rect><circle cx="12" cy="12" r="4"></circle><circle cx="17.5" cy="6.5" r="1"></circle>'
  };
  const svg = (d, w) => `<svg width="${w || 17}" height="${w || 17}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;

  /* ---------- data ---------- */
  function guna(j) {
    D.laman = j.laman || null; D.halaman = j.halaman || {}; D.pengumuman = j.pengumuman || []; D.jadual = j.jadual || [];
  }
  async function muat() {
    if (!API) { D.pengumuman = L.demoUmum; D.jadual = L.demoJadual; render(); return; }
    let ada = false;
    try { const c = JSON.parse(localStorage.getItem("pp_kand") || "null"); if (c && c.success) { guna(c); ada = true; render(); } } catch (e) {}
    try {
      const r = await fetch(API + (API.includes("?") ? "&" : "?") + "action=kandungan", { cache: "no-store" });
      const j = await r.json();
      if (!j.success) throw new Error(j.message || "Gagal");
      const lama = ada ? localStorage.getItem("pp_kand") : "";
      const baru = JSON.stringify(j);
      try { localStorage.setItem("pp_kand", baru); } catch (e) {}
      D.ralat = "";
      if (!ada || stripMasa(lama) !== stripMasa(baru)) { guna(j); render(true); }
    } catch (e) {
      D.ralat = "Tidak dapat menghubungi pelayan. " + (ada ? "Memaparkan salinan terakhir." : "Memaparkan kandungan lalai.");
      if (!ada) { D.pengumuman = []; D.jadual = []; }
      render(true);
    }
  }
  const stripMasa = (s) => String(s || "").replace(/"dijana":"[^"]*"/, "");

  /* ---------- laluan ---------- */
  function laluan() {
    const h = location.hash.replace(/^#\/?/, "");
    const [id, sub] = h.split("/");
    return { id: (id || "utama").toLowerCase(), sub: sub ? decodeURIComponent(sub) : "" };
  }

  /* ---------- kepala & kaki ---------- */
  function kepala(cur) {
    const lm = lamanSemasa(), m = (lm.menu || []).filter((x) => x.tunjuk !== false && x.id);
    const top = m.filter((x) => !x.induk || !m.some((p) => p.id === x.induk));
    const aktif = (id) => (id === cur ? ' aria-current="page"' : "");
    const nav = top.map((t) => {
      const anak = m.filter((k) => k.induk === t.id);
      const a = `<a href="#/${esc(t.id)}"${aktif(t.id)}${anak.length ? ' aria-haspopup="true"' : ""}>${esc(t.label)}${anak.length ? svg('<path d="M6 9l6 6 6-6"></path>', 10) : ""}</a>`;
      return anak.length ? `<div class="sub">${a}<div class="sub-menu"><div>${anak.map((k) => `<a href="#/${esc(k.id)}"${aktif(k.id)}>${esc(k.label)}</a>`).join("")}</div></div></div>` : a;
    }).join("");
    // Telegram, Facebook, YouTube dan TikTok sentiasa dipaparkan (seperti reka bentuk); Instagram hanya jika pautan diisi
    const sos = Object.keys(IKON).filter((k) => k !== "instagram" || luar(urlSah((lm.sosial || {})[k]))).map((k) => {
      const u = urlSah((lm.sosial || {})[k]), nm = k === "youtube" ? "YouTube" : k === "tiktok" ? "TikTok" : k.charAt(0).toUpperCase() + k.slice(1);
      return luar(u) ? `<a href="${esc(u)}" target="_blank" rel="noopener" aria-label="${nm} sekolah" title="${nm}">${svg(IKON[k])}</a>`
        : `<a href="#" data-a="tiada" aria-label="${nm} sekolah (pautan belum ditetapkan)" title="${nm}">${svg(IKON[k])}</a>`;
    }).join("");
    // butang Portal Admin sentiasa dipaparkan di bar navigasi (urus kandungan)
    const admin = `<a class="lencana-admin" href="admin.html" aria-label="Portal admin: urus kandungan" title="Portal admin: urus kandungan"><span>${svg('<path d="M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5z"></path>', 12)}</span>Admin${svg('<circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"></path>', 13)}</a>`;
    const logo = gambarSah(lm.logo) ? `<img src="${esc(gambarSah(lm.logo))}" alt="">` : esc(lm.singkatan || "SA");
    return `<header class="gnav-bar kaca"><div class="gnav-in">
      <a class="logo-kecil" href="#/" aria-label="Laman utama ${esc(lm.nama)}">${logo}</a>
      <nav class="gnav" id="gnav" aria-label="Menu utama">${nav}</nav>
      ${sos ? `<div class="sosial" role="group" aria-label="Media sosial sekolah">${sos}</div>` : ""}${admin}
      <button class="menu-btn" type="button" data-a="menu" aria-label="Buka menu" aria-expanded="false" aria-controls="gnav">${svg('<path d="M4 7h16M4 12h16M4 17h16"></path>', 22)}</button>
    </div></header>`;
  }
  const adaSesi = () => { try { return !!localStorage.getItem("pp_admin_token"); } catch (e) { return false; } };
  function navTempatan(p, id) {
    const lb = (p.navTambahan || []).filter((x) => x.label && urlSah(x.pautan)).map((x) => ({ tajuk: x.label, url: x.pautan }))
      .concat((p.bahagian || []).filter((b) => b.tajuk && b.id && b.jenis !== "panggilan").map((b) => ({ tajuk: b.tajuk, url: "#" + b.id }))).slice(0, 5);
    const bt = p.butang && p.butang.label && urlSah(p.butang.pautan) ? `<a class="pil-biru" ${href(p.butang.pautan)}>${esc(p.butang.label)}</a>` : "";
    return `<div class="lnav-bar"><div class="lnav-in"><b>${esc(p.tajuk || "")}</b>
      <nav aria-label="Dalam halaman ini">${lb.map((b) => `<a ${href(b.url)}>${esc(b.tajuk)}</a>`).join("")}</nav>${bt}${id === "pibg" ? butangPibg() : ""}</div></div>`;
  }
  const KUNCI = '<rect x="5" y="11" width="14" height="10" rx="2"></rect><path d="M8 11V7a4 4 0 0 1 8 0v4"></path>';
  function butangPibg() {
    return adaSesi() ? `<a class="btn-ajk" href="admin.html">${svg('<path d="M12 20h9"></path><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"></path>', 13)}Sunting halaman PIBG</a>`
      : `<button type="button" class="btn-ajk" data-a="loginPibg">${svg(KUNCI, 13)}Log masuk AJK PIBG</button>`;
  }
  function modalPibg() {
    return `<div class="modal" id="modalPibg"><button type="button" class="modal-lapis" data-a="tutupLogin" aria-label="Tutup"></button>
      <form class="modal-kad" data-f="loginPibg" role="dialog" aria-modal="true" aria-labelledby="ttlPibg">
        <span class="modal-ikon">${svg(KUNCI, 22)}</span><h2 id="ttlPibg">Log masuk AJK PIBG</h2>
        <p>Akses ini untuk menyunting halaman PIBG. Gunakan e-mel dan kata laluan yang diberikan oleh Admin App.</p>
        <label>E-mel<input type="email" name="emel" autocomplete="username" placeholder="nama@contoh.com" required></label>
        <label>Kata laluan<input type="password" name="kata" autocomplete="current-password" required></label>
        <div class="modal-ralat" role="alert" hidden></div>
        <div class="modal-btn"><button type="submit" class="butang-putih">Log masuk</button><button type="button" class="btn-batal" data-a="tutupLogin">Batal</button></div>
      </form></div>`;
  }
  function kaki() {
    const lm = lamanSemasa();
    const pt = (lm.menu || []).filter((m) => m.tunjuk !== false && ["jadual", "koperasi", "pengumuman"].includes(m.id));
    return `<footer class="kaki"><div class="kaki-in"><div class="kaki-grid">
      <div><b>Sekolah</b><span>${esc(lm.alamat || "")}</span></div>
      <div><b>Hubungi</b>${lm.telefon ? `<span>Telefon: ${esc(lm.telefon)}</span>` : ""}${lm.emel ? `<span>E-mel: ${esc(lm.emel)}</span>` : ""}</div>
      <div><b>Pautan</b>${(pt.length ? pt : [{ id: "jadual", label: "Jadual aktiviti" }, { id: "koperasi", label: "Koperasi" }, { id: "pengumuman", label: "Pengumuman" }]).map((m) => `<a href="#/${esc(m.id)}">${esc(m.id === "jadual" ? "Jadual aktiviti" : m.label)}</a>`).join("")}</div></div>
      <div class="kaki-bawah"><span>${esc(lm.kaki || (lm.nama + " · " + (lm.namaPortal || "Portal Ibu Bapa")))}</span><a href="admin.html">Log masuk admin</a></div></div></footer>`;
  }
  function hero(p, id) {
    const lm = lamanSemasa(), tema = L.TEMA.includes(p.tema) ? p.tema : "biru", utama = id === "utama";
    const logo = p.logoHero ? `<span class="logo-hero masuk" role="img" aria-label="Logo ${esc(lm.nama)}">${gambarSah(lm.logo) ? `<img src="${esc(gambarSah(lm.logo))}" alt="">` : esc(lm.singkatan || "SA")}</span>` : "";
    const h1 = [p.h1a ? `<span class="grad">${esc(p.h1a)}</span>` : "", p.h1b ? (utama ? esc(p.h1b) : `<span class="grad">${esc(p.h1b)}</span>`) : ""].filter(Boolean).join("<br>");
    const pautan = (p.pautanHero || []).filter((x) => x.label && urlSah(x.pautan)).map((x) => `<a ${href(x.pautan)}>${esc(x.label)} ›</a>`).join("");
    const g = gambarSah(p.gambar);
    if (utama) return `<section class="hero-utama tema-${tema}"><div class="hu-in"><div class="hu-teks">
      ${p.eyebrow ? `<span class="hu-eyebrow masuk"><span>${esc(p.eyebrow)}</span></span>` : ""}
      ${h1 ? `<h1 class="masuk2">${h1}</h1>` : ""}${p.ringkasan ? `<p class="masuk3">${esc(p.ringkasan)}</p>` : ""}
      ${pautan ? `<div class="pautan-hero masuk3">${pautan}</div>` : ""}</div>
      ${g ? `<div class="hu-gambar"><img class="zum" src="${esc(g)}" alt="${esc(p.altGambar || "Bangunan " + lm.nama)}"></div>` : ""}</div></section>`;
    return `<section class="hero tema-${tema}">${logo}
      ${p.eyebrow ? `<span class="eyebrow masuk">${esc(p.eyebrow)}</span>` : ""}
      ${h1 ? `<h1 class="masuk2">${h1}</h1>` : ""}
      ${p.ringkasan ? `<p class="ringkas masuk3">${esc(p.ringkasan)}</p>` : ""}
      ${pautan ? `<div class="pautan-hero masuk3">${pautan}</div>` : ""}
      ${g ? `<div class="gambar-hero"><img class="zum" src="${esc(g)}" alt="${esc(p.altGambar || lm.nama)}"></div>` : ""}
    </section>`;
  }

  /* ---------- bahagian ---------- */
  const kepalaBhg = (b) => (b.tajuk || b.subtajuk || (b.pautan && b.teksPautan)) ? `<div class="bhg-kepala muncul"><h2>${esc(b.tajuk || "")}${b.subtajuk ? `<span class="sub2">${esc(b.subtajuk)}</span>` : ""}</h2>${b.pautan && b.teksPautan && urlSah(b.pautan) ? `<a class="pautan-besar" ${href(b.pautan)}>${esc(b.teksPautan)} ›</a>` : ""}</div>` : "";
  const warna = (w) => (L.WARNA.includes(w) ? w : "biru");
  const R = {
    teks(b) {
      const g = gambarSah(b.gambar);
      const isi = `<div class="prosa muncul">${md(b.isi)}</div>`;
      return kepalaBhg(b) + (g ? `<div class="prosa-gambar">${isi}<img class="muncul" src="${esc(g)}" alt="${esc(b.tajuk || "")}"></div>` : isi);
    },
    kad(b) {
      const k = Math.min(4, Math.max(1, +b.kolum || 3));
      const it = (b.item || []).map((x) => {
        const w = warna(x.warna), lebar = Math.min(k, Math.max(1, +x.lebar || 1)), u = urlSah(x.pautan);
        const tag = u ? "a" : "div", besar = lebar >= 2 || k === 1;
        const g = gambarSah(x.gambar);
        const kal = x.hiasan === "kalendar" ? `<span class="mini-kal" aria-hidden="true">${Array.from({ length: 21 }, (_, n) => `<span class="${n === 2 ? "b" : n === 8 || n === 9 ? "m" : n === 18 ? "e" : ""}"></span>`).join("")}</span>` : "";
        const dua = w === "koperasi" && u ? `<span class="dua-btn"><span class="butang-emas">${esc(x.teksPautan || "Buka")}</span>${x.teksPautan2 ? `<span class="butang-garis">${esc(x.teksPautan2)}</span>` : ""}</span>` : "";
        return `<${tag} class="jubin w-${w} muncul${lebar > 1 ? " l" + lebar : ""}${besar ? " besar" : ""}${kal ? " atas-glow" : ""}" ${u ? href(x.pautan) : ""}>
          ${g ? `<img src="${esc(g)}" alt="" style="width:100%;height:180px;object-fit:cover;border-radius:18px;margin-bottom:6px">` : ""}
          ${x.label ? `<span class="lbl">${esc(x.label)}</span>` : ""}${x.tajuk ? `<span class="ttl">${esc(x.tajuk)}</span>` : ""}
          ${x.isi ? `<span class="txt">${esc(x.isi)}</span>` : ""}
          ${kal}${dua}${u && w !== "koperasi" && !kal && x.teksPautan ? `<span class="ke">${esc(x.teksPautan)} ›</span>` : ""}</${tag}>`;
      }).join("");
      return kepalaBhg(b) + `<div class="grid k${k}">${it}</div>`;
    },
    senarai(b) {
      const it = (b.item || []).map((x) => `<div class="baris"><div class="kiri"><span>${esc(x.tajuk)}</span></div><div class="kanan">${x.isi ? (urlSah(x.pautan) ? `<a class="isi2" ${href(x.pautan)}>${esc(x.isi)}</a>` : `<span class="isi2">${esc(x.isi)}</span>`) : ""}${x.label ? `<span class="pil ${esc(warna(x.warna))}">${esc(x.label)}</span>` : ""}</div></div>`).join("");
      return kepalaBhg(b) + `<div class="senarai muncul">${it || '<div class="baris"><span class="lemah">Tiada maklumat.</span></div>'}</div>`;
    },
    dokumen(b) {
      const it = (b.item || []).map((x) => { const u = urlSah(x.pautan); return `<${u ? "a" : "div"} class="dok muncul${u ? "" : " kosong"}" ${u ? href(x.pautan) : ""}><span class="ikon">${esc((x.label || "FAIL").slice(0, 4))}</span><span><b>${esc(x.tajuk)}</b><small>${u ? "Tekan untuk buka" : "Belum dimuat naik"}</small></span></${u ? "a" : "div"}>`; }).join("");
      return kepalaBhg(b) + `<div class="grid k3">${it}</div>`;
    },
    orang(b) {
      const it = (b.item || []).map((x) => { const g = gambarSah(x.gambar); return `<div class="orang muncul"><span class="foto">${g ? `<img src="${esc(g)}" alt="${esc(x.tajuk)}">` : "FOTO"}</span><span class="jaw">${esc(x.label)}</span><b>${esc(x.tajuk)}</b>${x.isi ? `<span class="nota-bawah">${esc(x.isi)}</span>` : ""}</div>`; }).join("");
      return kepalaBhg(b) + `<div class="grid k4">${it}</div>` + (b.isi ? `<div class="prosa muncul" style="font-size:16px;color:#A1A1A6">${md(b.isi)}</div>` : "");
    },
    galeri(b) {
      const it = (b.item || []).filter((x) => gambarSah(x.gambar)).map((x) => `<figure class="muncul"><img src="${esc(gambarSah(x.gambar))}" alt="${esc(x.tajuk || b.tajuk || "")}" loading="lazy">${x.tajuk ? `<figcaption>${esc(x.tajuk)}</figcaption>` : ""}</figure>`).join("");
      return kepalaBhg(b) + (it ? `<div class="galeri">${it}</div>` : '<div class="kosong-mesej">Belum ada gambar.</div>');
    },
    "garis-masa"(b) {
      const it = (b.item || []).map((x) => `<div class="item muncul"><span class="tkh">${esc(x.label)}</span><div><h3>${esc(x.tajuk)}</h3>${x.isi ? `<p>${esc(x.isi)}</p>` : ""}${urlSah(x.pautan) ? `<a ${href(x.pautan)}>Butiran ›</a>` : ""}</div></div>`).join("");
      return kepalaBhg(b) + `<div class="garis">${it || '<div class="kosong-mesej">Tiada aktiviti.</div>'}</div>`;
    },
    sorotan(b) {
      const it = b.item || [], i = (S.sorot[b.id] || 0) % Math.max(1, it.length);
      const sl = it.map((x, k) => { const g = gambarSah(x.gambar); return `<article class="slaid w-${esc(warna(x.warna))}${k === i ? " aktif" : ""}">${g ? `<img src="${esc(g)}" alt="${esc(x.tajuk)}"><div class="gelap"></div>` : ""}<div class="tks"><span>${esc(x.label)}</span><h3>${esc(x.tajuk)}</h3>${urlSah(x.pautan) ? `<a ${href(x.pautan)}>${esc(x.teksPautan || "Lihat")} ›</a>` : ""}</div></article>`; }).join("");
      const tt = it.map((x, k) => `<button type="button" class="${k === i ? "aktif" : ""}" data-a="sorot" data-b="${esc(b.id)}" data-k="${k}" aria-label="Slaid ${k + 1}: ${esc(x.label || x.tajuk)}"></button>`).join("");
      return kepalaBhg(b) + `<div class="trek-luar"><div class="trek" style="transform:translateX(calc(${-i} * (min(980px, 86vw) + 20px)))">${sl}</div></div>
        ${it.length > 1 ? `<div class="kawalan"><div class="titik" role="group" aria-label="Pilih slaid">${tt}</div><button class="bulat" type="button" data-a="sorotJeda" data-b="${esc(b.id)}" aria-label="${S.sorot[b.id + "_jeda"] ? "Main galeri" : "Jeda galeri"}">${S.sorot[b.id + "_jeda"] ? svg('<path d="M7 4v16l13-8z"></path>', 14) : svg('<path d="M8 4v16M16 4v16"></path>', 14)}</button></div>` : ""}`;
    },
    gambar(b) {
      const g = gambarSah(b.gambar);
      return kepalaBhg(Object.assign({}, b, { pautan: "", teksPautan: "" })) + `<div class="gambar-besar muncul">${g ? `<img class="zum" src="${esc(g)}" alt="${esc(b.tajuk || "")}">` : ""}<div class="tindih"><span>${esc(b.isi || "")}</span>${urlSah(b.pautan) ? `<a class="butang-putih" ${href(b.pautan)}>${esc(b.teksPautan || "Buka")}</a>` : ""}</div></div>`;
    },
    panggilan(b) {
      return `<div class="panggilan w-${esc(warna(b.warna))} muncul"><div><span class="lbl">${esc(b.label || "")}</span><b>${esc(b.tajuk || "")}</b>${b.isi ? `<p>${esc(b.isi)}</p>` : ""}</div>${urlSah(b.pautan) ? `<a class="butang-putih" ${href(b.pautan)}>${esc(b.teksPautan || "Buka")} ›</a>` : (b.pautan ? `<span class="butang-putih mati" aria-disabled="true" title="Pautan belum ditetapkan oleh admin">${esc(b.teksPautan || "Buka")} · akan datang</span>` : "")}</div>`;
    },
    semak(b) {
      const api = urlSah(lamanSemasa().pautan.apiKeputusan || ""), id = esc(b.id || "s");
      if (api) setTimeout(isiPilihanSemak, 0);
      return `<form class="kad-semak w-${esc(warna(b.warna))} muncul" data-f="semak" autocomplete="off" novalidate>
        <div><span class="lbl">${esc(b.label || "SEMAKAN")}</span><h3>${esc(b.tajuk || "Maklumat murid")}</h3>${b.isi ? `<p>${esc(b.isi)}</p>` : ""}</div>
        <div class="semak-grid">
          <label class="penuh">No. Kad Pengenalan murid<input name="kp" inputmode="numeric" maxlength="20" placeholder="cth. 100101-04-1234" required ${api ? "" : "disabled"}></label>
          <label>Tahun<select name="tahun" disabled><option>Memuatkan…</option></select></label>
          <label>Peperiksaan<span class="nota-pep"></span><select name="ujian" disabled><option>Memuatkan…</option></select></label>
        </div>
        <div class="semak-aksi"><button class="btn-semak" type="submit" disabled>${api ? "Semak keputusan" : "Semakan · akan datang"}</button><span class="nota-sulit"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>Maklumat disemak secara sulit dan hanya dipaparkan kepada anda</span></div>
      </form><div class="hasil-semak" id="hasil-${id}" aria-live="polite"></div>`;
    },
    pengumuman(b) {
      const L2 = D.pengumuman.filter((x) => !b.kategori || x.kategori === b.kategori);
      if (b.mod !== "penuh") {
        const it = L2.slice(0, Math.max(1, +b.had || 3)).map((x) => `<a href="#/pengumuman/${encodeURIComponent(x.id)}"><span class="tkh">${tkh(x.tarikh)}</span><span class="tj">${esc(x.tajuk)}</span><span class="kat k-${pilKat(x.kategori) || "biru"}">${esc(x.kategori)}</span></a>`).join("");
        return kepalaBhg(b) + `<div class="umum-ringkas muncul">${it || '<div class="kosong-mesej">Tiada pengumuman buat masa ini.</div>'}</div>`;
      }
      const kats = ["Semua"].concat([...new Set(D.pengumuman.map((x) => x.kategori))]);
      const q = S.umumQ.trim().toLowerCase();
      const tapis = L2.filter((x) => (S.umumKat === "Semua" || x.kategori === S.umumKat) && (!q || (x.tajuk + " " + x.ringkasan + " " + x.isi).toLowerCase().includes(q)));
      const had = S.umumHad || +b.had || 12;
      const semat = tapis.find((x) => x.semat), lain = tapis.filter((x) => x !== semat).slice(0, had);
      const kad = (x) => `<a class="umum-kad muncul" href="#/pengumuman/${encodeURIComponent(x.id)}"><div class="meta"><span class="pil ${pilKat(x.kategori)}">${esc(x.kategori)}</span><span>${tkh(x.tarikh)}</span></div><h3>${esc(x.tajuk)}</h3>${x.ringkasan ? `<p>${esc(x.ringkasan)}</p>` : ""}<span style="margin-top:auto;color:#2997FF">Baca ›</span></a>`;
      const g = semat && gambarSah(semat.gambar);
      return `<div class="carian muncul"><label><span class="sr">Cari pengumuman</span>${svg('<circle cx="11" cy="11" r="7"></circle><path d="M20 20l-3.5-3.5"></path>', 18).replace("<svg", '<svg stroke="#86868B"')}<input type="search" data-i="umumQ" value="${esc(S.umumQ)}" placeholder="Cari tajuk atau kata kunci"></label>
        <div class="tapis" role="group" aria-label="Tapis kategori">${kats.map((k) => `<button type="button" data-a="umumKat" data-k="${esc(k)}" aria-pressed="${S.umumKat === k}">${esc(k)}</button>`).join("")}</div></div>
        ${semat ? `<a class="umum-semat muncul" href="#/pengumuman/${encodeURIComponent(semat.id)}" style="color:inherit;text-decoration:none"><div class="tks"><div class="meta"><span class="pil merah">${esc(semat.kategori)} · disematkan</span><span>${tkh(semat.tarikh)}</span></div><h3>${esc(semat.tajuk)}</h3>${semat.ringkasan ? `<p style="margin:0;color:#A1A1A6;font-size:17px">${esc(semat.ringkasan)}</p>` : ""}<span style="margin-top:auto;color:#2997FF;font-size:17px">Baca penuh ›</span></div>${g ? `<img src="${esc(g)}" alt="">` : ""}</a>` : ""}
        ${b.tajuk ? `<div class="bhg-kepala"><h2>${esc(b.tajuk)}</h2></div>` : ""}
        ${lain.length ? `<div class="grid k2">${lain.map(kad).join("")}</div>` : (semat ? "" : '<div class="kosong-mesej">Tiada pengumuman sepadan.</div>')}
        ${tapis.length - (semat ? 1 : 0) > had ? `<div style="display:flex;justify-content:center"><button type="button" class="butang-putih" data-a="umumLagi" style="border:0;cursor:pointer">Muat lagi</button></div>` : ""}`;
    },
    kalendar(b) {
      const t = new Date(); if (!S.kalY) { S.kalY = t.getFullYear(); S.kalM = t.getMonth(); }
      const y = S.kalY, m = S.kalM, mula = new Date(y, m, 1), bil = new Date(y, m + 1, 0).getDate(), off = (mula.getDay() + 6) % 7;
      const ymd = (d) => `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      const ev = D.jadual.filter((e) => S.kalKat === "Semua" || e.kategori === S.kalKat);
      const pada = (d) => ev.filter((e) => e.tarikh <= d && (e.tamat || e.tarikh) >= d);
      const hi = hariIni();
      let sel = "";
      for (let i = 0; i < 42; i++) {
        const d = i - off + 1;
        if (i >= 35 && d > bil) break;
        if (d < 1 || d > bil) { sel += '<div class="sel luar" aria-hidden="true"></div>'; continue; }
        const e = pada(ymd(d)), hujung = i % 7 >= 5;
        sel += `<div class="sel${hujung ? " hujung" : ""}${ymd(d) === hi ? " hari-ini" : ""}"><span class="no">${d}</span>${e.map((x) => `<span class="ev ${esc(x.kategori)}" title="${esc(x.tajuk + (x.tempat ? " · " + x.tempat : ""))}">${esc(x.tajuk)}</span>`).join("")}</div>`;
      }
      const kats = ["Semua"].concat([...new Set(D.jadual.map((x) => x.kategori))]);
      const akan = ev.filter((e) => (e.tamat || e.tarikh) >= hi).slice(0, 6);
      return `<div class="kal muncul"><div class="kal-atas"><button type="button" class="bulat" data-a="kal" data-k="-1" aria-label="Bulan sebelum">‹</button><h2>${BULAN_P[m]} ${y}</h2><button type="button" class="bulat" data-a="kal" data-k="1" aria-label="Bulan seterusnya">›</button>
        <div class="tapis" role="group" aria-label="Tapis kategori" style="margin-left:auto">${kats.map((k) => `<button type="button" data-a="kalKat" data-k="${esc(k)}" aria-pressed="${S.kalKat === k}">${esc(k)}</button>`).join("")}</div></div>
        <div class="kal-hari"><span>Isn</span><span>Sel</span><span>Rab</span><span>Kha</span><span>Jum</span><span>Sab</span><span>Ahd</span></div><div class="kal-grid">${sel}</div></div>
        <div class="bhg-kepala" style="margin-top:40px"><h2>Akan datang</h2></div>
        <div class="akan">${akan.map((e) => { const p = e.tarikh.split("-"); return `<div class="item muncul"><span class="tkh"><b>${+p[2]}</b><span>${BULAN[+p[1] - 1]}</span></span><span style="display:flex;flex-direction:column;gap:6px;min-width:0"><b>${esc(e.tajuk)}</b><span style="font-size:13px;color:#A1A1A6">${esc(e.kategori)}${e.tamat && e.tamat !== e.tarikh ? " · hingga " + tkh(e.tamat) : ""}${e.tempat ? " · " + esc(e.tempat) : ""}</span></span></div>`; }).join("") || '<div class="kosong-mesej">Tiada aktiviti akan datang.</div>'}</div>`;
    }
  };
  const pilKat = (k) => ({ Penting: "merah", Akademik: "", Aktiviti: "emas", HEM: "ungu", Kokurikulum: "jingga", Koperasi: "hijau", PIBG: "indigo" }[k] || "");

  function bahagian(b) {
    const f = R[b.jenis]; if (!f) return "";
    return `<section class="bhg" id="${esc(b.id || "")}" data-bhg="${esc(b.id || "")}">${f(b)}</section>`;
  }

  /* ---------- halaman pengumuman tunggal ---------- */
  function artikel(id) {
    const x = D.pengumuman.find((p) => String(p.id) === id);
    if (!x) return `<main class="isi"><div class="artikel"><h1>Pengumuman tidak dijumpai</h1><a href="#/pengumuman">‹ Semua pengumuman</a></div></main>`;
    const g = gambarSah(x.gambar), lp = urlSah(x.lampiran);
    return `<main class="isi" style="padding-top:110px"><article class="artikel">
      <a href="#/pengumuman">‹ Semua pengumuman</a>
      <div class="meta"><span class="pil ${pilKat(x.kategori)}">${esc(x.kategori)}</span><span>${tkh(x.tarikh)}</span></div>
      <h1>${esc(x.tajuk)}</h1>${x.ringkasan ? `<p class="prosa" style="color:#A1A1A6;margin:0">${esc(x.ringkasan)}</p>` : ""}
      ${g ? `<img class="utama" src="${esc(g)}" alt="">` : ""}<div class="prosa">${md(x.isi)}</div>
      ${lp ? `<a class="butang-putih" style="align-self:flex-start" ${href(x.lampiran)}>Buka lampiran ›</a>` : ""}</article></main>`;
  }

  /* ---------- render ---------- */
  function render(senyap) {
    S.timers.forEach(clearInterval); S.timers = [];
    const r = laluan(), lm = lamanSemasa();
    let p = halaman(r.id), id = r.id;
    if (!p) { id = "utama"; p = halaman("utama"); }
    let isi;
    if (id === "pengumuman" && r.sub) isi = kepala("pengumuman") + artikel(r.sub);
    else isi = kepala(id) + navTempatan(p, id) + hero(p, id) + `<main class="isi">${(p.bahagian || []).map(bahagian).join("")}</main>`;
    const app = $("#app");
    app.innerHTML = isi + kaki() + (D.demo ? '<div class="demo">Mod demo: pelayan belum disambung (isi API dalam config.js). Kandungan contoh dipaparkan.</div>' : D.ralat ? `<div class="demo">${esc(D.ralat)}</div>` : "");
    document.title = (r.id === "utama" ? "" : (p.tajuk || "") + " · ") + (lm.namaPortal || "Portal Ibu Bapa") + " " + (lm.nama || "");
    if (!senyap) window.scrollTo(0, 0);
    pasangAnimasi();
    (p.bahagian || []).filter((b) => b.jenis === "sorotan" && (b.item || []).length > 1).forEach((b) => {
      S.timers.push(setInterval(() => { if (S.sorot[b.id + "_jeda"] || document.hidden) return; S.sorot[b.id] = ((S.sorot[b.id] || 0) + 1) % b.item.length; semulaBhg(b.id); }, 5500));
    });
  }
  function semulaBhg(id) {
    const r = laluan(), p = halaman(r.id) || halaman("utama"), b = (p.bahagian || []).find((x) => x.id === id), el = document.querySelector(`[data-bhg="${CSS.escape(id)}"]`);
    if (!b || !el) return;
    const fokus = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.i : "";
    const pos = fokus && document.activeElement.selectionStart;
    el.outerHTML = bahagian(b);
    const baru = document.querySelector(`[data-bhg="${CSS.escape(id)}"]`);
    baru.querySelectorAll(".muncul,.zum").forEach((x) => x.classList.add("nampak"));
    if (fokus) { const i = baru.querySelector(`[data-i="${fokus}"]`); if (i) { i.focus(); try { i.setSelectionRange(pos, pos); } catch (e) {} } }
  }
  let IO = null;
  function pasangAnimasi() {
    if (IO) IO.disconnect();
    if (typeof IntersectionObserver === "undefined" || (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches)) return;
    document.documentElement.classList.add("sedia");
    IO = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("nampak"); IO.unobserve(e.target); } }), { threshold: 0.1, rootMargin: "0px 0px -5% 0px" });
    document.querySelectorAll(".muncul,.zum").forEach((el) => IO.observe(el));
  }

  /* ---------- peristiwa ---------- */
  const bhgDari = (el) => { const s = el.closest("[data-bhg]"); return s ? s.dataset.bhg : ""; };
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[href^='#']");
    if (a && a.getAttribute("href") === "#") { e.preventDefault(); return; }
    if (a && !a.getAttribute("href").startsWith("#/")) {
      const t = document.getElementById(a.getAttribute("href").slice(1));
      if (t) { e.preventDefault(); t.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }
      return;
    }
    if (a) { const g = $("#gnav"); if (g) g.classList.remove("buka"); }
    const b = e.target.closest("[data-a]"); if (!b) return;
    const k = b.dataset.k;
    if (b.dataset.a === "loginPibg") {
      if (!API) { alertDemo(); return; }
      document.body.insertAdjacentHTML("beforeend", modalPibg()); const i = $("#modalPibg input"); if (i) i.focus(); return;
    }
    if (b.dataset.a === "tutupLogin") { const m = $("#modalPibg"); if (m) m.remove(); return; }
    if (b.dataset.a === "menu") { const g = $("#gnav"); const buka = g.classList.toggle("buka"); b.setAttribute("aria-expanded", buka); }
    if (b.dataset.a === "sorot") { S.sorot[b.dataset.b] = +k; S.sorot[b.dataset.b + "_jeda"] = true; semulaBhg(b.dataset.b); }
    if (b.dataset.a === "sorotJeda") { S.sorot[b.dataset.b + "_jeda"] = !S.sorot[b.dataset.b + "_jeda"]; semulaBhg(b.dataset.b); }
    if (b.dataset.a === "umumKat") { S.umumKat = k; S.umumHad = 0; semulaBhg(bhgDari(b)); }
    if (b.dataset.a === "umumLagi") { S.umumHad = (S.umumHad || 12) + 12; semulaBhg(bhgDari(b)); }
    if (b.dataset.a === "kal") { S.kalM += +k; if (S.kalM < 0) { S.kalM = 11; S.kalY--; } if (S.kalM > 11) { S.kalM = 0; S.kalY++; } semulaBhg(bhgDari(b)); }
    if (b.dataset.a === "cetakSemak") { cetakSlip(); return; }
    if (b.dataset.a === "pdfSemak") { simpanPdf(b); return; }
    if (b.dataset.a === "kalKat") { S.kalKat = k; semulaBhg(bhgDari(b)); }
  });
  function alertDemo() { const d = document.createElement("div"); d.className = "demo"; d.textContent = "Mod demo: pelayan belum disambung, log masuk tidak tersedia."; document.body.appendChild(d); setTimeout(() => d.remove(), 4000); }
  let senaraiUjian = null;
  function apiSemak(q) { const api = urlSah(lamanSemasa().pautan.apiKeputusan || ""); return api + (api.includes("?") ? "&" : "?") + new URLSearchParams(Object.assign(q, { _: Date.now() })); }
  function isiTahun(f) {
    const U = senaraiUjian || [], th = f.tahun.value, L = U.filter((u) => String(u.tahun) === th);
    f.ujian.innerHTML = L.length > 1 ? `<option value="">Semua peperiksaan (${L.length})</option>` + L.map((u) => `<option value="${esc(u.id)}">${esc(u.nama)}</option>`).join("") : L.map((u) => `<option value="${esc(u.id)}">${esc(u.nama)}</option>`).join("");
    f.querySelector(".nota-pep").textContent = L.length + " peperiksaan diterbitkan pada " + th;
  }
  async function isiPilihanSemak() {
    const F = [...document.querySelectorAll("form[data-f='semak']")]; if (!F.length) return;
    try {
      if (!senaraiUjian) { const j = await (await fetch(apiSemak({ action: "senaraiUjianTerbit" }), { cache: "no-store" })).json(); if (!j.ok) throw new Error(j.message); senaraiUjian = j.ujian || []; }
    } catch (x) { F.forEach((f) => { f.tahun.innerHTML = f.ujian.innerHTML = "<option>Tiada sambungan</option>"; f.nextElementSibling.innerHTML = `<div class="ralat-semak">Tiada sambungan ke sistem markah sekolah. Muat semula halaman atau cuba sebentar lagi.</div>`; }); return; }
    const T = [...new Set(senaraiUjian.map((u) => String(u.tahun)))].sort().reverse();
    F.forEach((f) => {
      if (!T.length) { f.tahun.innerHTML = "<option>–</option>"; f.ujian.innerHTML = "<option>Belum ada</option>"; f.querySelector(".nota-pep").textContent = ""; f.nextElementSibling.innerHTML = `<div class="kosong-mesej">Belum ada keputusan peperiksaan yang diterbitkan oleh sekolah. Sila semak semula kemudian.</div>`; return; }
      f.tahun.innerHTML = T.map((t) => `<option>${esc(t)}</option>`).join(""); isiTahun(f);
      f.tahun.disabled = f.ujian.disabled = false; f.querySelector(".btn-semak").disabled = false;
    });
  }
  document.addEventListener("change", (e) => { if (e.target.name === "tahun" && e.target.form && e.target.form.dataset.f === "semak") isiTahun(e.target.form); });
  /* ---- Slip: cetak & PDF ---- */
  function slipHtml(j) {
    const L = lamanSemasa(), m = j.murid || {}, t = new Date().toLocaleString("ms-MY", { dateStyle: "long", timeStyle: "short" });
    const muka = (u) => `<section class="hal"><header><img src="${esc(new URL(L.logo || "assets/img/logo.jpg", location.href).href)}" alt="" onerror="this.remove()"><div><b>${esc(L.nama || "")}</b><span>${esc(L.alamat || "")}</span></div></header>
      <h1>SLIP KEPUTUSAN PEPERIKSAAN</h1><h2>${esc(u.nama)} ${esc(u.tahun)}</h2>
      <table class="id"><tr><th>Nama</th><td>${esc(m.nama || "-")}</td></tr><tr><th>Kelas</th><td>${esc(u.kelas)}</td></tr></table>
      <table class="mp"><thead><tr><th>Bil</th><th>Mata pelajaran</th><th>Markah</th><th>Gred</th></tr></thead><tbody>${u.subjek.filter((r) => r.markah !== "").map((r, i) => `<tr><td>${i + 1}</td><td>${esc(r.nama)}${r.kira ? "" : " *"}</td><td>${esc(r.markah)}</td><td>${esc(r.gred || "-")}</td></tr>`).join("")}</tbody></table>
      <table class="rk"><tr><th>Jumlah markah</th><th>Mata pelajaran dikira</th><th>Peratus</th><th>GPI</th><th>Gred</th><th>Keputusan</th></tr><tr><td>${u.jumlah == null ? "–" : esc(u.jumlah)}</td><td>${esc(u.bil)}</td><td>${f2(u.peratus)}%</td><td>${f2(u.gpi)}</td><td>${u.gred.map((g) => g.bil + g.g).join(", ") || "–"}</td><td>${u.lulus === null ? "–" : u.lulus ? "LULUS" : "GAGAL"}</td></tr></table>
      ${u.subjek.some((r) => !r.kira && r.markah !== "") ? "<p class='n'>* Tidak dikira dalam GPI.</p>" : ""}${u.gagalWajib.length ? `<p class="n">Gagal subjek wajib: ${esc(u.gagalWajib.join(", "))}</p>` : ""}
      ${u.ulasan ? `<div class="ul"><b>Ulasan guru kelas</b><p>${esc(u.ulasan)}</p></div>` : ""}
      <footer>Dijana daripada Portal Ibu Bapa pada ${esc(t)}. Slip ini dijana oleh komputer dan tidak memerlukan tandatangan.</footer></section>`;
    return `<!doctype html><html lang="ms"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Keputusan ${esc(m.nama || "")}</title><style>
      @page{size:A4;margin:14mm}*{box-sizing:border-box}body{margin:0;font:12px/1.45 Arial,Helvetica,sans-serif;color:#111;background:#fff}
      .hal{width:182mm;max-width:100%;margin:0 auto;padding:6mm 0;page-break-after:always}.hal:last-child{page-break-after:auto}
      header{display:flex;gap:12px;align-items:center;border-bottom:2px solid #1E3A8A;padding-bottom:8px}header img{width:54px;height:54px;object-fit:contain}header b{display:block;font-size:15px}header span{color:#444;font-size:11px}
      h1{font-size:15px;text-align:center;margin:14px 0 2px;letter-spacing:.04em}h2{font-size:13px;text-align:center;margin:0 0 12px;font-weight:normal;text-transform:uppercase}
      table{width:100%;border-collapse:collapse;margin-bottom:10px}th,td{border:1px solid #999;padding:5px 8px;text-align:left}th{background:#EEF2FA}
      .id th{width:90px}.mp td:nth-child(1),.mp td:nth-child(3),.mp td:nth-child(4),.mp th:nth-child(1),.mp th:nth-child(3),.mp th:nth-child(4){text-align:center;width:70px}
      .rk th,.rk td{text-align:center;font-size:11px}.rk td{font-weight:bold;font-size:13px}
      .n{margin:2px 0;font-size:11px}.ul{border:1px solid #999;padding:6px 10px;margin-top:8px}.ul p{margin:4px 0 0}
      footer{margin-top:18px;font-size:10px;color:#555;border-top:1px solid #ccc;padding-top:6px}
      @media screen{body{background:#e5e7eb}.hal{background:#fff;margin:12px auto;padding:14mm;box-shadow:0 2px 10px rgba(0,0,0,.15)}}
    </style></head><body>${(j.keputusan || []).map(muka).join("")}</body></html>`;
  }
  function cetakSlip() {
    if (!S.slip) return;
    const ifr = document.createElement("iframe");
    ifr.setAttribute("aria-hidden", "true"); ifr.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0";
    document.body.appendChild(ifr);
    const d = ifr.contentDocument; d.open(); d.write(slipHtml(S.slip)); d.close();
    const go = () => { try { ifr.contentWindow.focus(); ifr.contentWindow.print(); } catch (x) { window.print(); } setTimeout(() => ifr.remove(), 60000); };
    const im = d.images[0]; if (im && !im.complete) { im.onload = im.onerror = go; setTimeout(go, 2500); } else setTimeout(go, 100);
  }
  const muatSkrip = (src) => new Promise((ok, no) => { if (document.querySelector(`script[src="${src}"]`)) return ok(); const x = document.createElement("script"); x.src = src; x.onload = ok; x.onerror = no; document.head.appendChild(x); });
  async function simpanPdf(btn) {
    if (!S.slip) return;
    const asal = btn.innerHTML; btn.disabled = true; btn.textContent = "Menjana PDF…";
    try {
      await muatSkrip("assets/lib/html2pdf.bundle.min.js");
      const box = document.createElement("div"); box.style.cssText = "width:680px;background:#fff;color:#111;padding:0 2px";
      const doc = new DOMParser().parseFromString(slipHtml(S.slip), "text/html");
      box.innerHTML = `<style>${doc.querySelector("style").textContent.split("@media screen")[0].replace("@page{size:A4;margin:14mm}", "")}</style>` + doc.body.innerHTML;
      box.querySelectorAll(".hal").forEach((h) => { h.style.width = "100%"; h.style.padding = "0 4px"; });
      const m = S.slip.murid || {}, nama = ("Keputusan " + (m.nama || "murid") + (S.slip.keputusan.length === 1 ? " " + S.slip.keputusan[0].nama + " " + S.slip.keputusan[0].tahun : "")).replace(/[^\w\- ]+/g, "").replace(/\s+/g, "-");
      await html2pdf().set({ margin: [12, 12, 12, 12], filename: nama + ".pdf", image: { type: "jpeg", quality: 0.95 }, html2canvas: { scale: 2, useCORS: true, backgroundColor: "#ffffff", scrollX: 0, scrollY: 0 }, jsPDF: { unit: "mm", format: "a4", orientation: "portrait" }, pagebreak: { mode: ["css"], after: ".hal" } }).from(box).save();
    } catch (x) { cetakSlip(); }
    btn.disabled = false; btn.innerHTML = asal;
  }
  const f2 = (x) => (x === null || x === undefined || isNaN(x) ? "–" : Number(x).toFixed(2));
  function hasilHtml(j, tiada) {
    const m = j.murid || {}, K = j.keputusan || [];
    const kepala = `<div class="semak-murid"><div><span class="lbl">Murid</span><b>${esc(m.nama || "-")}</b></div><div><span class="lbl">Kelas</span><b>${esc(m.kelas || "-")}</b></div>${K.length ? `<div class="slip-aksi"><button type="button" class="butang-garis" data-a="cetakSemak"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>Cetak</button><button type="button" class="butang-garis utama" data-a="pdfSemak"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M7 10l5 5 5-5"/><path d="M12 15V3"/></svg>Simpan PDF</button></div>` : ""}</div>`;
    if (!K.length) return kepala + `<div class="kosong-mesej">${esc(tiada || "Tiada keputusan untuk murid ini.")}</div>`;
    return kepala + K.map((u) => {
      const st = u.lulus === null ? "–" : u.lulus ? "LULUS" : "GAGAL";
      const sub = u.subjek.filter((r) => r.markah !== "").map((r) => `<tr class="${r.gagal ? "gagal" : ""}"><td>${esc(r.nama)}${r.kira ? "" : " <small>*</small>"}</td><td>${esc(r.markah)}</td><td>${esc(r.gred || "-")}</td></tr>`).join("");
      return `<article class="kad-keputusan">
        <header><div><span class="lbl">${esc(u.tahun)}</span><h3>${esc(u.nama)}</h3><small>${esc(u.kelas)}</small></div><span class="status ${u.lulus === false ? "gagal" : u.lulus ? "lulus" : ""}">${st}</span></header>
        <div class="statistik"><div><small>GPI</small><b>${f2(u.gpi)}</b></div><div><small>Peratus</small><b>${f2(u.peratus)}%</b></div><div><small>Jumlah markah</small><b>${u.jumlah == null ? "–" : esc(u.jumlah)}</b><em>${esc(u.bil)} mata pelajaran dikira</em></div><div><small>Gred</small><b class="gred-ringkas">${u.gred.length ? u.gred.map((g) => g.bil + g.g).join(", ") : "–"}</b></div></div>
        <div class="jadual-balut"><table><thead><tr><th>Mata pelajaran</th><th>Markah</th><th>Gred</th></tr></thead><tbody>${sub || '<tr><td colspan="3">Tiada markah.</td></tr>'}</tbody></table></div>
        ${u.gagalWajib.length ? `<p class="kecil merah">Gagal subjek wajib: ${esc(u.gagalWajib.join(", "))}</p>` : ""}
        ${u.subjek.some((r) => !r.kira && r.markah !== "") ? '<p class="kecil">* Tidak dikira dalam GPI.</p>' : ""}
        ${u.ulasan ? `<blockquote><small>Ulasan guru kelas</small>${esc(u.ulasan)}</blockquote>` : ""}</article>`;
    }).join("");
  }
  document.addEventListener("submit", async (e) => {
    const fs = e.target.closest("form[data-f='semak']");
    if (fs) {
      e.preventDefault();
      const out = fs.nextElementSibling, bt = fs.querySelector(".btn-semak"), kp = fs.kp.value.replace(/[^0-9A-Za-z]/g, "");
      if (kp.length < 6) { out.innerHTML = `<div class="ralat-semak">Masukkan No. Kad Pengenalan / MyKid murid yang sah.</div>`; fs.kp.focus(); return; }
      const th = fs.tahun.value, uj = fs.ujian.value;
      bt.disabled = true; bt.textContent = "Menyemak…"; out.innerHTML = `<div class="kosong-mesej">Menyemak keputusan…</div>`;
      try {
        const j = await (await fetch(apiSemak({ action: "semakKeputusan", kp, ujian: uj }), { cache: "no-store" })).json();
        if (!j.ok) throw new Error(j.message || "Semakan gagal.");
        if (!uj) j.keputusan = (j.keputusan || []).filter((u) => String(u.tahun) === th);
        S.slip = j; out.innerHTML = hasilHtml(j, uj ? "Tiada markah direkodkan untuk murid ini bagi peperiksaan yang dipilih." : "Tiada markah direkodkan untuk murid ini bagi tahun " + th + ".");
        out.scrollIntoView({ behavior: "smooth", block: "start" });
      } catch (x) { out.innerHTML = `<div class="ralat-semak">${esc(x.message && !/fetch|JSON|token/i.test(x.message) ? x.message : "Tiada sambungan ke sistem markah. Cuba lagi sebentar.")}</div>`; }
      bt.disabled = false; bt.textContent = "Semak keputusan";
      return;
    }
    const f = e.target.closest("form[data-f='loginPibg']"); if (!f) return;
    e.preventDefault();
    const r = f.querySelector(".modal-ralat"), b = f.querySelector("button[type=submit]");
    b.disabled = true; b.textContent = "Menyemak…"; r.hidden = true;
    try {
      const res = await fetch(API, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ action: "login", emel: f.emel.value, kata: f.kata.value }) });
      const j = await res.json();
      if (!j.success) throw new Error(j.message || "Log masuk gagal.");
      localStorage.setItem("pp_admin_token", j.token); localStorage.setItem("pp_admin_user", JSON.stringify(j.pengguna));
      location.href = "admin.html";
    } catch (x) { r.textContent = x.message || "Tiada sambungan ke pelayan."; r.hidden = false; b.disabled = false; b.textContent = "Log masuk"; }
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") { const m = $("#modalPibg"); if (m) m.remove(); } });
  let tq = null;
  document.addEventListener("input", (e) => {
    if (e.target.dataset.i === "umumQ") { S.umumQ = e.target.value; const id = bhgDari(e.target); clearTimeout(tq); tq = setTimeout(() => semulaBhg(id), 200); }
  });
  window.addEventListener("hashchange", () => { if (location.hash === "" || location.hash.startsWith("#/")) render(); });

  muat();
})();
