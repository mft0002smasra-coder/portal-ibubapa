/* Kandungan lalai Portal Ibu Bapa.
 * Dipakai bila pelayan belum disambung (mod demo) atau bila sesuatu halaman belum pernah disimpan oleh admin.
 * Selepas admin menyimpan sesuatu halaman di portal admin, versi dalam Google Sheet digunakan. */
window.LALAI = (function () {
  const K = (label, tajuk, isi, warna, pautan, lebar) => ({ label, tajuk, isi, warna: warna || "biru", pautan: pautan || "", lebar: lebar || 1 });
  const halaman = {
    utama: {
      tajuk: "Portal Ibu Bapa", tema: "biru", eyebrow: "SM Arab (JAIM) Al-Asyraf", h1a: "Semua tentang sekolah", h1b: "Di satu tempat",
      ringkasan: "Pengumuman, jadual aktiviti dan urusan koperasi untuk ibu bapa. Tiada log masuk diperlukan.",
      gambar: "assets/img/senja.jpg", butang: { label: "Buat tempahan", pautan: "#/koperasi" },
      navTambahan: [{ label: "Profil sekolah", pautan: "#/profil" }],
      pautanHero: [{ label: "Lihat pengumuman", pautan: "#/pengumuman" }, { label: "Jadual aktiviti", pautan: "#/jadual" }],
      bahagian: [
        { id: "sorotan", jenis: "sorotan", tajuk: "Sorotan", pautan: "#/pengumuman", teksPautan: "Semua berita", item: [
          { label: "Kampus", tajuk: "Kenali kampus kami", gambar: "assets/img/kampus.jpg", pautan: "#/hubungi", teksPautan: "Lokasi & hubungi" },
          { label: "Koperasi", tajuk: "Set sekolah, ditempah dari rumah", warna: "koperasi", pautan: "#/koperasi", teksPautan: "Buat tempahan" },
          { label: "Pengumuman", tajuk: "Berita sekolah, setiap hari", gambar: "assets/img/senja.jpg", pautan: "#/pengumuman", teksPautan: "Baca pengumuman" },
          { label: "Jadual aktiviti", tajuk: "Peperiksaan dan program, tersusun", warna: "emas", pautan: "#/jadual", teksPautan: "Lihat jadual" }] },
        { id: "terokai", jenis: "kad", tajuk: "Terokai portal", subtajuk: "Ringkas untuk setiap ibu bapa", kolum: 3, item: [
          Object.assign(K("KOPERASI SEKOLAH", "Tempah set sekolah dari rumah", "Pilih barang, bayar dalam talian, muat naik bukti, kemudian ambil di koperasi", "koperasi", "#/koperasi", 2), { teksPautan: "Buat tempahan", teksPautan2: "Cari invois" }),
          Object.assign(K("Jadual aktiviti", "Sebulan, sekali pandang", "", "emas", "#/jadual"), { hiasan: "kalendar" }),
          K("Pengumuman", "Notis rasmi, terus kepada anda", "", "merah", "#/pengumuman"),
          K("Akademik", "Takwim peperiksaan & dokumen", "", "biru", "#/akademik"),
          K("Hubungi", "Setiap unit, satu nombor", "", "cyan", "#/hubungi")] },
        { id: "pengumuman", jenis: "pengumuman", tajuk: "Pengumuman terkini", had: 3, mod: "ringkas", pautan: "#/pengumuman", teksPautan: "Lihat semua" }
      ]
    },
    profil: {
      tajuk: "Profil sekolah", tema: "emas", eyebrow: "", h1a: "SM ARAB (JAIM) AL-ASYRAF", h1b: "", logoHero: true,
      ringkasan: "Sejarah, visi, misi dan maklumat ringkas sekolah", butang: { label: "Hubungi kami", pautan: "#/hubungi" },
      bahagian: [
        { id: "pengenalan", jenis: "teks", tajuk: "Pengenalan", isi: "[PENGENALAN RINGKAS: SEJARAH PENUBUHAN DAN LATAR BELAKANG SEKOLAH]" },
        { id: "fakta", jenis: "kad", tajuk: "Sekilas pandang", kolum: 4, item: [K("Ditubuhkan", "[TAHUN]", "", "biru"), K("Pengetua", "[NAMA PENGETUA]", "", "emas"), K("Bilangan murid", "[JUMLAH MURID]", "", "cyan"), K("Lokasi", "[BANDAR, NEGERI]", "", "merah")] },
        { id: "visi", jenis: "kad", tajuk: "Visi, misi & moto", kolum: 3, item: [K("VISI", "", "[VISI SEKOLAH]", "biru"), K("MISI", "", "[MISI SEKOLAH]", "biru"), K("MOTO", "", "[MOTO SEKOLAH]", "biru")] }
      ]
    },
    pengumuman: {
      tajuk: "Pengumuman", tema: "biru", eyebrow: "Portal Ibu Bapa", h1a: "Pengumuman", h1b: "Notis rasmi, terus kepada anda",
      ringkasan: "Berita sekolah, aktiviti dan perubahan jadual untuk ibu bapa.", butang: { label: "Jadual aktiviti", pautan: "#/jadual" },
      bahagian: [{ id: "senarai", jenis: "pengumuman", tajuk: "Terkini", mod: "penuh", had: 12 }]
    },
    akademik: {
      tajuk: "Akademik", tema: "hijau", eyebrow: "Portal Ibu Bapa", h1a: "Akademik", h1b: "Rujukan untuk setiap peringkat",
      ringkasan: "Mata pelajaran, takwim peperiksaan dan dokumen akademik untuk ibu bapa.", butang: { label: "Jadual aktiviti", pautan: "#/jadual" },
      bahagian: [
        { id: "subjek", jenis: "kad", tajuk: "Mata pelajaran", subtajuk: "Mengikut peringkat", kolum: 3, item: [
          K("MENENGAH RENDAH", "Tingkatan 1 – 3", "[SENARAI MATA PELAJARAN TERAS DAN BAHASA ARAB / AGAMA]", "biru"),
          K("MENENGAH ATAS", "Tingkatan 4 – 5", "[ALIRAN DAN MATA PELAJARAN ELEKTIF]", "merah"),
          K("PRA-UNIVERSITI", "Tingkatan 6", "[MATA PELAJARAN STAM / STPM, JIKA ADA]", "emas")] },
        { id: "takwim", jenis: "senarai", tajuk: "Takwim peperiksaan", pautan: "#/jadual", teksPautan: "Jadual aktiviti penuh", item: [
          { tajuk: "[UJIAN PERTAMA]", isi: "T1 – T5 · [TARIKH]", label: "Selesai", warna: "hijau" },
          { tajuk: "[PEPERIKSAAN PERTENGAHAN TAHUN]", isi: "T1 – T5 · [TARIKH]", label: "Akan datang", warna: "emas" },
          { tajuk: "[PEPERIKSAAN PERCUBAAN]", isi: "T5 · [TARIKH]", label: "Akan datang", warna: "emas" }] },
        { id: "dokumen", jenis: "dokumen", tajuk: "Dokumen", item: [
          { tajuk: "Takwim sekolah [TAHUN]", label: "PDF", pautan: "" }, { tajuk: "Senarai buku teks", label: "PDF", pautan: "" }, { tajuk: "Peraturan sekolah", label: "PDF", pautan: "" }] }
      ]
    },
    keputusan: {
      tajuk: "Semak keputusan", tema: "teal", eyebrow: "Portal Ibu Bapa", h1a: "Semak keputusan", h1b: "Peperiksaan anak anda",
      ringkasan: "Semak keputusan peperiksaan sekolah melalui sistem markah sekolah.", butang: { label: "Akademik", pautan: "#/akademik" },
      bahagian: [
        { id: "semak", jenis: "semak", label: "SEMAKAN", tajuk: "Semak keputusan anak anda", isi: "Masukkan No. Kad Pengenalan / MyKid murid. Keputusan dibaca terus daripada sistem markah sekolah.", warna: "cyan" },
        { id: "panduan", jenis: "kad", tajuk: "Cara menyemak", subtajuk: "Tiga langkah mudah", kolum: 3, item: [
          K("LANGKAH 1", "Masukkan No. KP anak", "No. Kad Pengenalan / MyKid murid, tanpa sengkang", "cyan"),
          K("LANGKAH 2", "Tekan Semak", "Semua peperiksaan yang telah diterbitkan sekolah dipaparkan", "cyan"),
          K("LANGKAH 3", "Lihat dan simpan", "Lihat markah, gred, GPI dan kedudukan. Tekan Cetak untuk simpan PDF", "cyan")] },
        { id: "bantuan", jenis: "panggilan", label: "BANTUAN", tajuk: "Ada masalah menyemak keputusan?", isi: "Hubungi pejabat sekolah pada waktu pejabat.", pautan: "#/hubungi", teksPautan: "Hubungi pejabat" }
      ]
    },
    hem: {
      tajuk: "HEM", tema: "ungu", eyebrow: "Portal Ibu Bapa", h1a: "Hal Ehwal Murid", h1b: "Disiplin, kebajikan, asrama",
      ringkasan: "Maklumat unit HEM, peraturan sekolah dan borang untuk ibu bapa.", butang: { label: "Hubungi HEM", pautan: "#/hubungi" },
      bahagian: [
        { id: "unit", jenis: "kad", tajuk: "Unit HEM", subtajuk: "Siapa yang boleh membantu", kolum: 3, item: [
          K("DISIPLIN", "Unit Disiplin", "[PERANAN UNIT DAN GURU BERTANGGUNGJAWAB]", "merah"),
          K("KAUNSELING", "Bimbingan & Kaunseling", "[PERKHIDMATAN KAUNSELING DAN WAKTU TEMU JANJI]", "ungu"),
          K("ASRAMA", "Asrama", "[MAKLUMAT ASRAMA, WARDEN DAN WAKTU LAWATAN]", "biru"),
          K("KEBAJIKAN", "Kebajikan & Biasiswa", "[BANTUAN, BIASISWA DAN CARA MEMOHON]", "emas"),
          K("KESIHATAN", "Kesihatan murid", "[RAWATAN, VAKSINASI DAN PROSEDUR SAKIT]", "hijau"),
          K("KEHADIRAN", "Kehadiran", "[PROSEDUR CUTI DAN KETIDAKHADIRAN MURID]", "cyan")] },
        { id: "peraturan", jenis: "senarai", tajuk: "Peraturan sekolah", subtajuk: "Ringkasan untuk ibu bapa", item: [
          { tajuk: "[PERATURAN 1]" }, { tajuk: "[PERATURAN 2]" }, { tajuk: "[PERATURAN 3]" }, { tajuk: "[PERATURAN 4]" }] },
        { id: "borang", jenis: "dokumen", tajuk: "Borang", subtajuk: "Muat turun dan isi", item: [
          { tajuk: "Borang permohonan cuti", label: "PDF" }, { tajuk: "Borang keluar asrama", label: "PDF" }, { tajuk: "Borang permohonan biasiswa", label: "PDF" }] },
        { id: "pk-hem", jenis: "panggilan", label: "Penolong Kanan HEM", tajuk: "[NAMA PENOLONG KANAN HEM]", isi: "Telefon: [NO. TELEFON] · E-mel: [E-MEL UNIT]", pautan: "#/hubungi", teksPautan: "Semua nombor unit", warna: "ungu" }
      ]
    },
    kokurikulum: {
      tajuk: "Kokurikulum", tema: "jingga", eyebrow: "Portal Ibu Bapa", h1a: "Kokurikulum", h1b: "Bakat di luar kelas",
      ringkasan: "Kelab, persatuan, badan beruniform dan sukan untuk setiap murid.", butang: { label: "Jadual aktiviti", pautan: "#/jadual" },
      bahagian: [
        { id: "teras", jenis: "kad", tajuk: "Tiga teras", subtajuk: "Setiap murid menyertai satu", kolum: 3, item: [
          K("KELAB & PERSATUAN", "Kelab & Persatuan", "[SENARAI KELAB DAN PERSATUAN]", "biru"),
          K("BADAN BERUNIFORM", "Badan Beruniform", "[SENARAI PASUKAN BERUNIFORM]", "hijau"),
          K("SUKAN & PERMAINAN", "Sukan & Permainan", "[SENARAI SUKAN DAN RUMAH SUKAN]", "jingga")] },
        { id: "aktiviti", jenis: "garis-masa", tajuk: "Aktiviti & pencapaian", subtajuk: "Terkini", item: [
          { label: "[TARIKH]", tajuk: "[NAMA AKTIVITI]", isi: "[RINGKASAN AKTIVITI ATAU PENCAPAIAN]" },
          { label: "[TARIKH]", tajuk: "[NAMA AKTIVITI]", isi: "[RINGKASAN AKTIVITI ATAU PENCAPAIAN]" },
          { label: "[TARIKH]", tajuk: "[NAMA AKTIVITI]", isi: "[RINGKASAN AKTIVITI ATAU PENCAPAIAN]" }] },
        { id: "koperasi", jenis: "kad", tajuk: "Koperasi sekolah", subtajuk: "Di bawah unit kokurikulum", kolum: 1, item: [
          K("KOPERASI", "Tempah set sekolah dari rumah", "Tempahan, bayaran dalam talian dan invois.", "koperasi", "#/koperasi")] },
        { id: "pk-ko", jenis: "panggilan", label: "Penolong Kanan Kokurikulum", tajuk: "[NAMA PENOLONG KANAN KOKURIKULUM]", isi: "Telefon: [NO. TELEFON] · E-mel: [E-MEL UNIT]", pautan: "#/hubungi", teksPautan: "Semua nombor unit", warna: "jingga" }
      ]
    },
    koperasi: {
      tajuk: "Koperasi", tema: "merah", eyebrow: "Koperasi sekolah", h1a: "Tempah dari rumah", h1b: "Ambil di koperasi",
      ringkasan: "Tempahan set sekolah, bayaran dalam talian dan invois.", butang: { label: "Buat tempahan", pautan: "@koperasi" },
      bahagian: [
        { id: "urusan", jenis: "kad", kolum: 3, item: [
          K("BUAT TEMPAHAN", "Pilih set sekolah mengikut tingkatan anak", "", "koperasi", "@koperasi", 3),
          K("Bayar & muat naik bukti", "Masukkan No. invois, amaun dan no. rujukan bayaran", "", "merah", "@koperasi", 2),
          K("Invois & resit", "Cari dengan No. KP murid atau No. invois", "", "hijau", "@koperasi")] },
        { id: "maklumat", jenis: "kad", tajuk: "Maklumat koperasi", kolum: 2, item: [
          K("", "Harga set mengikut tingkatan", "[JADUAL HARGA SET T1 – T6 · ASRAMA / LUAR ASRAMA]", "biru"),
          K("", "Waktu operasi koperasi", "[HARI DAN MASA KAUNTER DIBUKA]", "emas"),
          K("", "Cara bayaran", "[QR AKAUN KOPERASI · NO. AKAUN · LANGKAH MUAT NAIK BUKTI]", "hijau"),
          K("", "Soalan lazim", "[PERTUKARAN SAIZ, PEMBELIAN TAMBAHAN, PEMULANGAN]", "cyan")] }
      ]
    },
    pibg: {
      tajuk: "PIBG", tema: "indigo", eyebrow: "Portal Ibu Bapa", h1a: "PIBG SMASRA", h1b: "Ibu bapa dan guru, bersama",
      ringkasan: "Persatuan Ibu Bapa dan Guru SM Arab (JAIM) Al-Asyraf.", butang: { label: "Bayar yuran", pautan: "#yuran" },
      bahagian: [
        { id: "tentang", jenis: "teks", tajuk: "Tentang PIBG", subtajuk: "Peranan dan objektif", isi: "[PENGENALAN RINGKAS PIBG: PERANAN, OBJEKTIF DAN SUMBANGAN KEPADA SEKOLAH]" },
        { id: "ajk", jenis: "orang", tajuk: "Ahli Jawatankuasa", subtajuk: "Sesi [TAHUN]", isi: "Senarai penuh AJK: [SENARAI AHLI JAWATANKUASA LAIN]", item: [
          { label: "YANG DIPERTUA", tajuk: "[NAMA]", gambar: "" }, { label: "NAIB YANG DIPERTUA", tajuk: "[NAMA]", gambar: "" },
          { label: "SETIAUSAHA", tajuk: "[NAMA]", gambar: "" }, { label: "BENDAHARI", tajuk: "[NAMA]", gambar: "" }] },
        { id: "yuran", jenis: "kad", tajuk: "Yuran PIBG", subtajuk: "Sumbangan untuk murid", kolum: 2, item: [
          K("YURAN TAHUNAN", "RM [AMAUN]", "Satu bayaran bagi setiap keluarga · [TARIKH AKHIR BAYARAN]", "indigo"),
          K("CARA BAYARAN", "Pindahan bank", "Bank: [NAMA BANK]\nNo. akaun: [NO. AKAUN]\nRujukan: [NAMA MURID & KELAS]", "biru")] },
        { id: "aktiviti-pibg", jenis: "garis-masa", tajuk: "Aktiviti PIBG", subtajuk: "Akan datang", item: [
          { label: "[TARIKH]", tajuk: "Mesyuarat Agung Tahunan", isi: "[TEMPAT DAN MASA]" },
          { label: "[TARIKH]", tajuk: "[NAMA AKTIVITI]", isi: "[RINGKASAN AKTIVITI]" },
          { label: "[TARIKH]", tajuk: "[NAMA AKTIVITI]", isi: "[RINGKASAN AKTIVITI]" }] },
        { id: "galeri-pibg", jenis: "galeri", tajuk: "Galeri", subtajuk: "Kenangan aktiviti", item: [] },
        { id: "dokumen-pibg", jenis: "dokumen", tajuk: "Dokumen", subtajuk: "Untuk ahli", item: [
          { tajuk: "Minit mesyuarat agung", label: "PDF" }, { tajuk: "Laporan kewangan [TAHUN]", label: "PDF" }, { tajuk: "Perlembagaan PIBG", label: "PDF" }] },
        { id: "setiausaha", jenis: "panggilan", label: "Setiausaha PIBG", tajuk: "[NAMA SETIAUSAHA]", isi: "Telefon: [NO. TELEFON] · E-mel: [E-MEL PIBG]", pautan: "#/hubungi", teksPautan: "Hubungi sekolah", warna: "indigo" }
      ]
    },
    jadual: {
      tajuk: "Jadual aktiviti", tema: "cyan", eyebrow: "Portal Ibu Bapa", h1a: "Jadual aktiviti", h1b: "Sebulan, sekali pandang",
      ringkasan: "Peperiksaan, program dan cuti sekolah. Tekan kategori untuk menapis.", butang: { label: "Takwim peperiksaan", pautan: "#/akademik" },
      bahagian: [{ id: "kalendar", jenis: "kalendar", tajuk: "Kalendar" }]
    },
    hubungi: {
      tajuk: "Hubungi", tema: "pink", eyebrow: "Portal Ibu Bapa", h1a: "Hubungi kami", h1b: "Setiap unit, satu nombor",
      ringkasan: "Alamat, nombor telefon setiap unit dan waktu operasi pejabat.", butang: { label: "Arah ke sekolah", pautan: "#lokasi" },
      bahagian: [
        { id: "pejabat", jenis: "kad", kolum: 3, item: [
          K("Pejabat am", "[ALAMAT PENUH SEKOLAH]", "Telefon: [NO. TELEFON]\nE-mel: [E-MEL SEKOLAH]", "biru", "", 2),
          K("Waktu operasi", "Isnin – Khamis: [MASA]", "Jumaat: [MASA]\nSabtu, Ahad & cuti umum: Tutup", "emas")] },
        { id: "unit", jenis: "senarai", tajuk: "Nombor unit", item: [
          { tajuk: "Hal ehwal murid", isi: "[NO. TELEFON]" }, { tajuk: "Asrama", isi: "[NO. TELEFON]" }, { tajuk: "Koperasi", isi: "[NO. TELEFON]" }, { tajuk: "Kaunseling", isi: "[NO. TELEFON]" }] },
        { id: "lokasi", jenis: "gambar", tajuk: "Lokasi", gambar: "assets/img/kampus.jpg", isi: "[ALAMAT SEKOLAH]", pautan: "", teksPautan: "Buka di Google Maps" }
      ]
    }
  };
  const laman = {
    nama: "SM Arab (JAIM) Al-Asyraf", singkatan: "SA", namaPortal: "Portal Ibu Bapa", logo: "assets/img/logo.jpg",
    alamat: "[ALAMAT SEKOLAH]", telefon: "[NO. TELEFON]", emel: "[E-MEL SEKOLAH]",
    sosial: { telegram: "", facebook: "", youtube: "", tiktok: "" },
    pautan: { koperasi: "", keputusan: "", apiKeputusan: "https://script.google.com/macros/s/AKfycbx2MHUcmS5bGmJkPr_XNL2Sq85gpCnqL2TCkZydWVkZeEMS68PPEGCY5B7vn3Zse4P7/exec" },
    menu: [
      { id: "pengumuman", label: "Pengumuman", induk: "", tunjuk: true },
      { id: "akademik", label: "Akademik", induk: "", tunjuk: true },
      { id: "keputusan", label: "Semak Keputusan", induk: "akademik", tunjuk: true },
      { id: "hem", label: "HEM", induk: "", tunjuk: true },
      { id: "kokurikulum", label: "Kokurikulum", induk: "", tunjuk: true },
      { id: "koperasi", label: "Koperasi", induk: "kokurikulum", tunjuk: true },
      { id: "pibg", label: "PIBG", induk: "", tunjuk: true },
      { id: "jadual", label: "Jadual", induk: "", tunjuk: true },
      { id: "hubungi", label: "Hubungi", induk: "", tunjuk: true },
      { id: "profil", label: "Profil sekolah", induk: "", tunjuk: false }
    ],
    kaki: "SM Arab (JAIM) Al-Asyraf · Portal Ibu Bapa"
  };
  const t = new Date(), ym = (d) => `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  const demoUmum = [
    { id: "d1", tajuk: "[TAJUK PENGUMUMAN PENTING]", kategori: "Penting", tarikh: ym(1), ringkasan: "[RINGKASAN PENGUMUMAN, DUA ATAU TIGA AYAT]", isi: "", gambar: "assets/img/senja.jpg", lampiran: "", semat: 1 },
    { id: "d2", tajuk: "[TAJUK PENGUMUMAN]", kategori: "Akademik", tarikh: ym(2), ringkasan: "[RINGKASAN SATU AYAT]", isi: "", gambar: "", lampiran: "", semat: 0 },
    { id: "d3", tajuk: "[TAJUK PENGUMUMAN]", kategori: "Aktiviti", tarikh: ym(3), ringkasan: "[RINGKASAN SATU AYAT]", isi: "", gambar: "", lampiran: "", semat: 0 },
    { id: "d4", tajuk: "[TAJUK PENGUMUMAN]", kategori: "Koperasi", tarikh: ym(4), ringkasan: "[RINGKASAN SATU AYAT]", isi: "", gambar: "", lampiran: "", semat: 0 }
  ];
  const demoJadual = [
    { id: "j1", tarikh: ym(3), tajuk: "[PROGRAM]", kategori: "Program" }, { id: "j2", tarikh: ym(8), tamat: ym(9), tajuk: "[PEPERIKSAAN]", kategori: "Peperiksaan" },
    { id: "j3", tarikh: ym(15), tajuk: "[PROGRAM]", kategori: "Program" }, { id: "j4", tarikh: ym(21), tajuk: "[CUTI]", kategori: "Cuti" }, { id: "j5", tarikh: ym(26), tajuk: "[MESYUARAT PIBG]", kategori: "PIBG" }
  ];
  return { halaman, laman, demoUmum, demoJadual, TEMA: ["biru", "hijau", "teal", "cyan", "ungu", "indigo", "merah", "pink", "jingga", "emas"],
    WARNA: ["biru", "merah", "emas", "cyan", "hijau", "ungu", "indigo", "jingga", "koperasi"],
    JENIS: { teks: "Teks", kad: "Kad / jubin", senarai: "Senarai baris", dokumen: "Dokumen / fail", orang: "Orang (AJK / guru)", galeri: "Galeri gambar", "garis-masa": "Garis masa / aktiviti", sorotan: "Sorotan (karusel)", gambar: "Gambar besar", panggilan: "Kotak hubungan / butang", pengumuman: "Pengumuman (automatik)", kalendar: "Kalendar jadual (automatik)", semak: "Semakan keputusan (No. KP)" } };
})();
