/* =========================================================
   DAFTAR ISI (urut sesuai kemunculan di halaman)
   1. Latar bintang          6. Teks ketikan
   2. Ganti tema             7. Kartu ID gantung (fisika tali)
   3. Intro (layar pembuka)  8. Angka statistik naik
   4. Navbar (pil geser)     9. Film geser bolak-balik
   5. Section
   ========================================================= */


/* =========================================================
   1. LATAR BINTANG
   Menggambar titik-titik putih yang turun pelan di <canvas id="stars">.
   Canvas = kertas gambar digital yang digambar pakai kode.
   ========================================================= */
(function () {
  const canvas = document.getElementById("stars");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");   // "pena" untuk menggambar 2D
  let stars = [];

    // warna bintang diambil dari variabel CSS --bintang (kalau kosong: putih)
  let warna = "#fff";
  function ambilWarna() {
    warna = getComputedStyle(document.documentElement).getPropertyValue("--bintang").trim() || "#fff";
  }
  // tiap atribut data-theme berubah, ambil ulang warnanya
  new MutationObserver(ambilWarna).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });
  ambilWarna();

  // bikin 120 bintang dengan posisi, ukuran, dan kecepatan acak
  function initStars() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    stars = Array.from({ length: 120 }, () => ({
      x: Math.random() * canvas.width,     // posisi kiri-kanan
      y: Math.random() * canvas.height,    // posisi atas-bawah
      r: Math.random() * 1.5 + 0.3,        // jari-jari (ukuran)
      speed: Math.random() * 0.3 + 0.05,   // kecepatan jatuh
    }));
  }

  // dipanggil terus-menerus: hapus layar, gambar ulang, geser sedikit
  function drawStars() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = warna;
    for (const s of stars) {
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);   // lingkaran penuh
      ctx.fill();
      s.y += s.speed;                           // turun
      if (s.y > canvas.height) s.y = 0;         // sampai bawah? balik ke atas
    }
    requestAnimationFrame(drawStars);           // minta browser panggil lagi di frame berikutnya
  }

  window.addEventListener("resize", initStars); // ukuran jendela berubah? bikin ulang
  initStars();
  drawStars();
})();


/* =========================================================
   2. GANTI TEMA TERANG / GELAP
   Tombol ☀️/🌙 memasang atribut data-theme="light" di <html>.
   CSS bagian 11 yang mengubah warnanya.
   Pilihan disimpan di localStorage (memori kecil milik browser),
   jadi pas dibuka lagi tema terakhir tetap dipakai.
   ========================================================= */
(function () {
  const root = document.documentElement;   // tag <html>
  const btn = document.getElementById("temaBtn");
  if (!btn) return;

  const URUTAN = ["dark", "light", "hacker"];                 // urutan muter tombolnya
  const IKON = { dark: "🌙", light: "☀️", hacker: "💻" };      // ikon = tema BERIKUTNYA

  let tema = "dark";
  try {
    const s = localStorage.getItem("tema");
    if (URUTAN.includes(s)) tema = s;                         // cuma terima nilai yang valid
  } catch (err) {}

  function pasang(t) {
    tema = t;
    if (t === "dark") root.removeAttribute("data-theme");    // gelap = tanpa atribut
    else root.setAttribute("data-theme", t);                  // "light" atau "hacker"
    btn.textContent = IKON[t];
    try { localStorage.setItem("tema", t); } catch (err) {}
  }

  // klik: maju ke tema berikutnya; % bikin habis hacker balik lagi ke dark
  btn.addEventListener("click", () => {
    pasang(URUTAN[(URUTAN.indexOf(tema) + 1) % URUTAN.length]);
  });
  pasang(tema);
})();


/* =========================================================
   3. INTRO (blur + loading, lalu jernih)
   Layar pembuka ditahan minimal 2,2 detik, lalu diberi class
   "selesai" (CSS yang bikin dia memudar), lalu dibuang dari halaman.
   ========================================================= */
(function () {
  const intro = document.getElementById("intro");
  if (!intro) return;

  // sudah pernah lihat intro di sesi ini? langsung buang tanpa animasi.
  // sessionStorage = memori browser yang hilang pas tab ditutup (beda sama localStorage).
  let sudahLihat = false;
  try { sudahLihat = sessionStorage.getItem("introSudah") === "1"; } catch (err) {}

  if (sudahLihat) {
    intro.remove();
    document.documentElement.classList.add("tanpa-intro");   // penanda buat CSS (lihat bawah)
    return;                                                  // sisa kode di bawah nggak dijalanin
  }

  const TAHAN = 2200;   // minimal intro tampil (ms)
  const MAKS = 6000;    // pengaman: paling lama 6 detik apa pun yang terjadi
  const mulai = performance.now();
  let sudah = false;

  document.body.style.overflow = "hidden";   // kunci scroll selama intro

  // langsung = true: lewatin sisa waktu tunggu (dipakai pas intro diklik)
  function tutup(langsung) {
    if (sudah) return;       // jangan jalan dua kali
    sudah = true;
    try { sessionStorage.setItem("introSudah", "1"); } catch (err) {}   // catat: intro udah ditonton

    const sisa = langsung ? 0 : Math.max(0, TAHAN - (performance.now() - mulai));
    setTimeout(() => {
      intro.classList.add("selesai");
      document.body.style.overflow = "";       // buka kunci scroll
      setTimeout(() => intro.remove(), 1400);  // tunggu animasi memudar, lalu hapus
    }, sisa);
  }

  // tunggu semua gambar selesai dimuat, atau paksa tutup di 6 detik
  if (document.readyState === "complete") tutup();
  else window.addEventListener("load", () => tutup());
  setTimeout(() => tutup(), MAKS);

  // klik di mana aja = lewati
  intro.addEventListener("click", () => tutup(true));
})();


/* =========================================================
   4. NAVBAR: PIL BIRU GESER KE MENU AKTIF
   - Klik menu     : pil meluncur ke menu itu.
   - Scroll        : menu aktif ikut section yang sedang di tengah layar.
   offsetLeft/offsetWidth = posisi dan lebar menu, dipakai buat
   mengatur posisi dan lebar pil.
   ========================================================= */
(function () {
  const links = document.querySelectorAll(".navbar a");
  const pill = document.querySelector(".nav-pill");
  const sections = document.querySelectorAll("section[id]");
  if (!pill || !links.length) return;

  function moveTo(link) {
    if (!link) return;
    links.forEach((l) => l.classList.toggle("active", l === link));
    pill.style.width = link.offsetWidth + "px";
    pill.style.transform = "translateX(" + link.offsetLeft + "px)";
  }
  const aktif = () => document.querySelector(".navbar a.active");

  // klik menu: pil langsung meluncur
  links.forEach((l) => l.addEventListener("click", () => moveTo(l)));

  // scroll: pantau section mana yang melewati garis tengah layar
  const obs = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        moveTo(document.querySelector('.navbar a[href="#' + e.target.id + '"]'));
      }
    });
  }, { rootMargin: "-50% 0px -50% 0px" });   // area pantau = garis tipis di tengah layar
  sections.forEach((s) => obs.observe(s));

  // posisi awal: matikan animasi sebentar biar pil nggak meluncur dari kiri
  pill.style.transition = "none";
  moveTo(aktif());
  requestAnimationFrame(() => (pill.style.transition = ""));

  // ukur ulang setelah font selesai dimuat dan saat jendela berubah ukuran
  window.addEventListener("load", () => moveTo(aktif()));
  window.addEventListener("resize", () => moveTo(aktif()));
})();


/* =========================================================
   5. SECTION MUNCUL PELAN PAS DI-SCROLL
   IntersectionObserver = "satpam" yang ngabarin kalau elemen
   masuk ke layar. Begitu masuk, elemen dikasih class "show",
   dan CSS (.reveal.show) yang bikin dia muncul halus.
   ========================================================= */
(function () {
  const reveals = document.querySelectorAll(".reveal");
  const obs = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) e.target.classList.add("show");
    });
  }, { threshold: 0.2 });   // 0.2 = aktif kalau 20% elemen sudah kelihatan
  reveals.forEach((el) => obs.observe(el));
})();


/* =========================================================
   6. TEKS KETIKAN BERGANTIAN
   Alurnya: ketik huruf per huruf -> tahan -> hapus huruf per huruf
   -> teks berikutnya -> ulang dari teks pertama.
   "async/await" = jalankan baris demi baris dan TUNGGU di baris
   "await wait(...)" sebelum lanjut. Tanpa itu semua huruf muncul sekaligus.
   ========================================================= */
(function () {
  const el = document.getElementById("typing-text");
  if (!el) return;

  const texts = [
    "Web Developer Pemula",
    "Suka Ngoding Sampai Subuh",
  ];
  const TYPE_SPEED = 90;     // ms per huruf saat mengetik
  const DELETE_SPEED = 45;   // ms per huruf saat menghapus
  const HOLD = 1400;         // jeda setelah selesai diketik
  const GAP = 400;           // jeda setelah habis dihapus

  // wait(500) = "tunggu 500 milidetik"
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  async function run() {
    let i = 0;
    while (true) {                       // ulang selamanya
      const text = texts[i];

      for (let n = 1; n <= text.length; n++) {        // ketik
        el.textContent = text.slice(0, n);            // ambil n huruf pertama
        await wait(TYPE_SPEED);
      }
      await wait(HOLD);

      for (let n = text.length - 1; n >= 0; n--) {    // hapus
        el.textContent = text.slice(0, n);
        await wait(DELETE_SPEED);
      }
      await wait(GAP);

      i = (i + 1) % texts.length;   // teks berikutnya; setelah yang terakhir balik ke 0
    }
  }
  run();
})();


/* =========================================================
   7. KARTU ID GANTUNG + TALI (fisika "verlet")
   Ini blok paling rumit, jangan dipaksa paham sekaligus.
   Ide dasarnya:
   - Tali dan kartu = kumpulan TITIK yang saling terhubung.
   - Tiap frame: titik jatuh kena gravitasi, lalu "jarak antar
     titik yang terhubung" dikembalikan ke panjang aslinya.
     Itu yang bikin tali nggak putus dan kartu ngayun natural.
   - Titik paling atas tali di-"pin" (dikunci) = paku gantungan.
   - Kartu digambar mengikuti posisi 4 titik sudutnya.
   Angka yang aman diutak-atik: CW, CH, SEG, GRAVITY, DAMP.
   ========================================================= */
(function () {
  const area = document.getElementById("card-area");
  if (!area) return;
  const cv = document.createElement("canvas");   // bikin kanvas baru lewat kode
  area.appendChild(cv);                          // masukkan ke #card-area
  const c = cv.getContext("2d");

  // ---------- Pengaturan ----------
  const CW = 220, CH = 320;      // lebar & tinggi kartu
  const SEG = 8, SEGLEN = 22;    // jumlah ruas tali & panjang tiap ruas
  const GRAVITY = 0.55;          // makin besar makin berat
  const DAMP = 0.995;            // makin dekat 1 makin lama goyangnya
    // ---------- Sisi belakang kartu (GANTI isinya pakai kontak asli lu) ----------
  const KONTAK = [
    ["EMAIL", "doniharpala@gmail.com"],
    ["INSTAGRAM", "@d0nnzzz_"],
    ["TIKTOK", "@apasaja1028"],
    ["GITHUB", "github.com/doniharpala"],
    ["LOKASI", "Pasaman Timur"],
  ];

  // ---------- Status balik kartu ----------
  let flipTarget = 0;   // 0 = sisi depan, 1 = sisi belakang
  let flipAngle = 0;    // sudut putar sekarang, 0 sampai 3.14 (Math.PI)
  let tap = null;       // catatan awal klik, buat bedain "klik" dari "tarik"

  let W, H, dpr, pts, cons, rope, card, drag = null;
  //  pts  = semua titik     cons = semua "ikatan" antar titik
  //  rope = titik-titik tali  card = 4 sudut kartu
  //  drag = titik yang sedang ditarik mouse (null = tidak ada)

  // ---------- Foto di kartu ----------
  const photo = new Image();
  let photoOK = false;                 // true kalau foto sudah selesai dimuat
  photo.onload = () => (photoOK = true);
  photo.src = "assets/doni1.jpeg";     // ganti kalau nama fotonya beda

  // ---------- Pembuat titik & ikatan ----------
  // titik punya posisi sekarang (x,y) dan posisi sebelumnya (px,py)
  const mk = (x, y, pin = false) => ({ x, y, px: x, py: y, pin });
  // ikatan: simpan jarak awal dua titik supaya bisa dijaga tetap
  const link = (a, b) => cons.push({ a, b, len: Math.hypot(a.x - b.x, a.y - b.y) });

  // ---------- Susun tali + kartu ----------
  function build() {
    pts = []; cons = []; rope = [];
    const ax = W / 2;   // posisi gantungan = tengah kanvas

    for (let i = 0; i <= SEG; i++) {
      const p = mk(ax, i * SEGLEN, i === 0);   // titik pertama (i === 0) dikunci
      rope.push(p); pts.push(p);
    }

    const end = rope[SEG];   // ujung bawah tali
    const ty = end.y + 4;
    const A = mk(ax - CW / 2, ty), B = mk(ax + CW / 2, ty);                // sudut atas kiri/kanan
    const C = mk(ax + CW / 2, ty + CH), D = mk(ax - CW / 2, ty + CH);      // sudut bawah kanan/kiri
    card = [A, B, C, D];
    pts.push(...card);

    for (let i = 0; i < SEG; i++) link(rope[i], rope[i + 1]);   // sambung ruas tali
    link(end, A); link(end, B);                                  // ujung tali nyangkut ke kartu
    link(A, B); link(B, C); link(C, D); link(D, A);              // 4 sisi kartu
    link(A, C); link(B, D);                                      // 2 diagonal biar kartu kaku

    card.forEach((p) => (p.px -= 6));   // dorongan awal supaya langsung goyang
  }

  function resize() {
    dpr = window.devicePixelRatio || 1;   // layar HP/retina butuh kanvas lebih rapat biar tajam
    const r = area.getBoundingClientRect();
    W = r.width; H = r.height;
    cv.width = W * dpr; cv.height = H * dpr;
    cv.style.width = W + "px"; cv.style.height = H + "px";
    build();
  }

  // ---------- Satu langkah simulasi ----------
  function step() {
    // 1) gerakkan tiap titik: lanjutkan lajunya + tambah gravitasi
    for (const p of pts) {
      if (p.pin) continue;   // titik terkunci nggak bergerak
      const vx = (p.x - p.px) * DAMP, vy = (p.y - p.py) * DAMP;   // laju = selisih posisi
      p.px = p.x; p.py = p.y;
      p.x += vx; p.y += vy + GRAVITY;
    }

    // 2) kalau lagi ditarik mouse, titik itu nempel ke kursor
    if (drag) {
      drag.p.x = drag.p.px = drag.x;
      drag.p.y = drag.p.py = drag.y;
    }

    // 3) luruskan semua ikatan; diulang 14x supaya hasilnya kaku & stabil
    for (let k = 0; k < 14; k++) {
      for (const { a, b, len } of cons) {
        const dx = b.x - a.x, dy = b.y - a.y;
        const d = Math.hypot(dx, dy) || 0.0001;   // jarak sekarang
        const diff = (d - len) / d / 2;           // seberapa melenceng dari jarak asli
        const ox = dx * diff, oy = dy * diff;
        const aFixed = a.pin || (drag && drag.p === a);
        const bFixed = b.pin || (drag && drag.p === b);
        if (!aFixed && !bFixed) { a.x += ox; a.y += oy; b.x -= ox; b.y -= oy; }
        else if (!aFixed) { a.x += ox * 2; a.y += oy * 2; }
        else if (!bFixed) { b.x -= ox * 2; b.y -= oy * 2; }
      }
    }
  }

  // ---------- Isi kartu (digambar di koordinat kartu: 0,0 = pojok kiri atas kartu) ----------
  function drawCardContent() {
    c.fillStyle = "#f5f1e6";                                      // badan kartu
    c.beginPath(); c.roundRect(0, 0, CW, CH, 14); c.fill();

    c.fillStyle = "#050816";                                      // lubang gantungan
    c.beginPath(); c.roundRect(CW / 2 - 22, 12, 44, 9, 5); c.fill();

    const fx = 16, fy = 40, fw = CW - 32, fh = 170;               // kotak foto
    c.save();
    c.beginPath(); c.roundRect(fx, fy, fw, fh, 10); c.clip();     // potong gambar sesuai kotak
    if (photoOK) {
      // "cover": foto diperbesar sampai menutup kotak, lalu dipusatkan
      const s = Math.max(fw / photo.width, fh / photo.height);
      const w = photo.width * s, h = photo.height * s;
      c.drawImage(photo, fx + (fw - w) / 2, fy + (fh - h) / 2, w, h);
    } else {
      // foto belum ketemu: tampilkan kotak abu-abu + petunjuk
      c.fillStyle = "#cbd5e1"; c.fillRect(fx, fy, fw, fh);
      c.fillStyle = "#64748b"; c.font = "14px sans-serif"; c.textAlign = "center";
      c.fillText("taruh assets/doni1.jpeg", CW / 2, fy + fh / 2);
          c.fillStyle = "#94a3b8";
    c.font = "10px sans-serif";
    c.fillText("klik kartu untuk balik", CW / 2, 308);
    }
    c.restore();

    c.textAlign = "center";                                       // teks di bawah foto
    c.fillStyle = "#111827";
    c.font = "bold 24px sans-serif";
    c.fillText("DEVELOPER", CW / 2, 245);
    c.font = "bold 15px sans-serif";
    c.fillText("DONI HARPALA", CW / 2, 270);
    c.fillStyle = "#475569";
    c.font = "12px sans-serif";
    c.fillText("Teknik Informatika", CW / 2, 290);
  }

  // ---------- Gambar semuanya tiap frame ----------
  function draw() {
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, W, H);

    // -- Tali: satu garis lewat semua titik, digambar 5 kali dengan gaya beda --
    c.lineCap = "round"; c.lineJoin = "round";
    c.beginPath();
    rope.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)));
    const mid = { x: (card[0].x + card[1].x) / 2, y: (card[0].y + card[1].y) / 2 };
    c.lineTo(mid.x, mid.y);

    // (a) glow biru di sekeliling
    c.save();
    c.shadowColor = "rgba(59, 130, 246, 0.8)";
    c.shadowBlur = 18;
    c.strokeStyle = "#1e3a8a";
    c.lineWidth = 11;
    c.stroke();
    c.restore();

    // (b) badan tali: gradasi biru tua ke biru terang
    const g = c.createLinearGradient(0, 0, 0, mid.y);
    g.addColorStop(0, "#1e3a8a");
    g.addColorStop(0.5, "#2563eb");
    g.addColorStop(1, "#60a5fa");
    c.strokeStyle = g;
    c.lineWidth = 8;
    c.stroke();

    // (c) tekstur anyaman: garis putus-putus tipis
    c.strokeStyle = "rgba(255, 255, 255, 0.25)";
    c.lineWidth = 8;
    c.setLineDash([2, 6]);
    c.stroke();
    c.setLineDash([]);

    // (d) highlight tipis di tengah biar mengkilap
    c.strokeStyle = "rgba(191, 219, 254, 0.55)";
    c.lineWidth = 1.5;
    c.stroke();

    // -- Kartu: "kertas gambar" diputar & digeser mengikuti 4 sudutnya,
    //    lalu isi kartu digambar di atasnya --
    const [A, B, , D] = card;
    const ux = { x: (B.x - A.x) / CW, y: (B.y - A.y) / CW };   // arah "kanan" kartu
    const uy = { x: (D.x - A.x) / CH, y: (D.y - A.y) / CH };   // arah "bawah" kartu
    c.setTransform(dpr * ux.x, dpr * ux.y, dpr * uy.x, dpr * uy.y, dpr * A.x, dpr * A.y);
        // efek balik: lebar kartu mengecil ke hampir 0, lalu membesar lagi
    // cos(0) = 1 (penuh), cos(90°) = 0 (tipis), cos(180°) = -1 (penuh lagi)
    const s = Math.cos(flipAngle);
    c.translate(CW / 2, 0);                              // pindah titik poros ke tengah kartu
    c.scale(Math.max(Math.abs(s), 0.001), 1);            // kecilin lebar, abs() biar nggak kebalik
    c.translate(-CW / 2, 0);

    c.shadowColor = "rgba(0,0,0,0.5)"; c.shadowBlur = 25; c.shadowOffsetY = 10;
    if (s >= 0) drawCardContent();                       // separuh pertama: sisi depan
    else drawCardBack();                                 // separuh kedua: sisi belakang
    c.shadowColor = "transparent";
      // ---------- Sisi belakang kartu ----------
  function drawCardBack() {
    c.fillStyle = "#f5f1e6";                                      // badan kartu
    c.beginPath(); c.roundRect(0, 0, CW, CH, 14); c.fill();

    c.fillStyle = "#050816";                                      // lubang gantungan
    c.beginPath(); c.roundRect(CW / 2 - 22, 12, 44, 9, 5); c.fill();

    c.textAlign = "center";                                       // judul + garis pemisah
    c.fillStyle = "#111827";
    c.font = "bold 20px sans-serif";
    c.fillText("HUBUNGI SAYA", CW / 2, 56);
    c.fillStyle = "#cbd5e1";
    c.fillRect(30, 68, CW - 60, 2);

    c.textAlign = "left";                                         // daftar kontak dari KONTAK
    let y = 100;
    for (const [label, nilai] of KONTAK) {
      c.fillStyle = "#64748b";
      c.font = "bold 10px sans-serif";
      c.fillText(label, 24, y);
      c.fillStyle = "#111827";
      c.font = "13px sans-serif";
      c.fillText(nilai, 24, y + 17);
      y += 40;                                                    // jarak antar baris
    }

    c.textAlign = "center";
    c.fillStyle = "#94a3b8";
    c.font = "10px sans-serif";
    c.fillText("klik kartu untuk balik", CW / 2, CH - 16);
  }
    c.shadowColor = "transparent";
  }

    function loop() {
    // sudut ngejar target pelan-pelan (pola yang sama kayak cahaya kursor)
    const target = flipTarget * Math.PI;
    flipAngle += (target - flipAngle) * 0.12;
    if (Math.abs(target - flipAngle) < 0.001) flipAngle = target;   // dekat banget? pas-in

    step(); draw(); requestAnimationFrame(loop);
  }

  // ---------- Tarik pakai mouse / jari ----------
  // posisi kursor dihitung relatif ke kanvas
  function pos(e) {
    const r = cv.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }
  // apakah titik m ada di dalam kartu (yang mungkin sedang miring)?
  function insideCard(m) {
    const [A, B, , D] = card;
    const ux = { x: (B.x - A.x) / CW, y: (B.y - A.y) / CW };
    const uy = { x: (D.x - A.x) / CH, y: (D.y - A.y) / CH };
    const dx = m.x - A.x, dy = m.y - A.y;
    const lx = dx * ux.x + dy * ux.y, ly = dx * uy.x + dy * uy.y;   // koordinat di dalam kartu
    return lx >= 0 && lx <= CW && ly >= 0 && ly <= CH;
  }

  cv.addEventListener("pointerdown", (e) => {
    const m = pos(e);
    if (!insideCard(m)) return;
    // pilih sudut kartu yang paling dekat dengan kursor
    let best = card[0], bd = Infinity;
    for (const p of card) {
      const d = Math.hypot(p.x - m.x, p.y - m.y);
      if (d < bd) { bd = d; best = p; }
    }
    drag = { p: best, x: m.x, y: m.y };
    cv.setPointerCapture(e.pointerId);   // tetap "pegang" walau kursor keluar kanvas
    cv.style.cursor = "grabbing";
  });
  cv.addEventListener("pointermove", (e) => {
    if (!drag) return;
    const m = pos(e);
    drag.x = m.x; drag.y = m.y;
        tap = { x: m.x, y: m.y, t: performance.now() };   // catat posisi + waktu awal sentuh
  });
    const release = (e) => {
    // klik = kursor hampir nggak gerak (<6px) dan cepat (<300ms)
    if (tap && e && e.type === "pointerup") {
      const m = pos(e);
      if (Math.hypot(m.x - tap.x, m.y - tap.y) < 6 && performance.now() - tap.t < 300) {
        flipTarget = flipTarget ? 0 : 1;               // bolak-balik 0 <-> 1
        card.forEach((p) => (p.px -= 4));              // dorongan kecil biar kartu ikut goyang
      }
    }
    tap = null;
    drag = null;
    cv.style.cursor = "grab";
  };
  cv.addEventListener("pointerup", release);
  cv.addEventListener("pointercancel", release);

  window.addEventListener("resize", resize);
  resize();
  loop();
})();


/* =========================================================
   8. ANGKA STATISTIK MENGHITUNG NAIK
   Pas bagian About kelihatan, angka berjalan dari 0 sampai nilai
   di atribut data-target (di HTML: <b data-target="18">).
   Kuncinya: performance.now() = jam, "t" = progres 0 sampai 1.
   ========================================================= */
(function () {
  const about = document.querySelector(".tentang");
  if (!about) return;
  const nums = about.querySelectorAll(".stat b");
  let done = false;   // supaya animasi cuma jalan sekali

  const obs = new IntersectionObserver((entries) => {
    if (!entries[0].isIntersecting || done) return;
    done = true;
    nums.forEach((el) => {
      const target = +el.dataset.target;   // "+" = ubah teks "18" jadi angka 18
      const start = performance.now();
      const dur = 1500;                    // lama animasi (ms)
      function tick(now) {
        const t = Math.min((now - start) / dur, 1);   // progres, maksimal 1
        el.textContent = Math.round(target * t);
        if (t < 1) requestAnimationFrame(tick);       // belum selesai? lanjut frame berikutnya
      }
      requestAnimationFrame(tick);
    });
  }, { threshold: 0.3 });

  obs.observe(about);
})();


/* =========================================================
   9. FILM: GESER BOLAK-BALIK
   Tiap frame, deretan kartu digeser sedikit lewat translateX.
   Sampai ujung kiri -> berhenti sebentar -> balik ke kanan, dan seterusnya.
   Rumus gerak: posisi baru = posisi lama + arah * kecepatan * waktu.
   ========================================================= */
(function () {
  const wrap = document.getElementById("filmWrap");
  const track = document.getElementById("filmTrack");
  if (!wrap || !track) return;

  const SPEED = 60;   // piksel per detik, makin besar makin cepat
  const PAUSE = 800;  // jeda (ms) pas sampai di ujung

  let x = 0;               // posisi geser sekarang
  let dir = -1;            // -1 = ke kiri, 1 = ke kanan
  let pausedUntil = 0;     // waktu sampai kapan jeda
  let hover = false;       // true saat kursor di atas deretan film
  let last = 0;            // waktu frame sebelumnya

  wrap.addEventListener("mouseenter", () => (hover = true));    // kursor masuk: berhenti
  wrap.addEventListener("mouseleave", () => (hover = false));   // kursor keluar: jalan lagi

  function frame(now) {
    const dt = last ? (now - last) / 1000 : 0;   // selisih waktu (detik) sejak frame lalu
    last = now;

    // jarak geser maksimal = lebar seluruh kartu dikurangi lebar jendela tampilan
    const max = Math.max(0, track.scrollWidth - wrap.clientWidth);

    if (!hover && now > pausedUntil && max > 0) {
      x += dir * SPEED * dt;
      if (x <= -max) { x = -max; dir = 1;  pausedUntil = now + PAUSE; }   // ujung kiri: balik
      if (x >= 0)    { x = 0;    dir = -1; pausedUntil = now + PAUSE; }   // ujung kanan: balik
    }
    track.style.transform = "translateX(" + x + "px)";
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();


/* =========================================================
   10. CONTACT: KIRIM PESAN + KOMENTAR
   Bagian A: form "Kirim Pesan" membuka aplikasi email dengan isi terisi.
   Bagian B: form "Komentar" menyimpan komentar di localStorage
             (HANYA terlihat di browser ini, bukan di semua pengunjung).
   ========================================================= */
(function () {
  const formPesan = document.getElementById("formPesan");
  const formKomentar = document.getElementById("formKomentar");
  if (!formPesan || !formKomentar) return;

  const EMAIL = "doniharpala@gmail.com";   // GANTI pakai email lu

  // ---------- A. Kirim pesan lewat email ----------
  formPesan.addEventListener("submit", (e) => {
    e.preventDefault();   // cegah halaman reload bawaan form
    const nama = document.getElementById("pNama").value;
    const email = document.getElementById("pEmail").value;
    const isi = document.getElementById("pIsi").value;
    // encodeURIComponent = ubah spasi & simbol jadi aman untuk dipakai di link
    const subject = encodeURIComponent("Pesan dari " + nama + " (portfolio)");
    const body = encodeURIComponent(isi + "\n\nEmail: " + email);
    window.location.href = "mailto:" + EMAIL + "?subject=" + subject + "&body=" + body;
  });

  // ---------- B. Komentar ----------
  const KEY = "komentar-portfolio";   // "nama laci" penyimpanan di browser
  const daftar = document.getElementById("daftarKomentar");
  const jumlah = document.getElementById("jumlah");

  let list = [];   // semua komentar
  try { list = JSON.parse(localStorage.getItem(KEY)) || []; } catch (err) {}

  let fotoData = "";   // foto profil yang dipilih, disimpan sebagai teks panjang (base64)

  // saat file foto dipilih: cek ukuran, kecilkan jadi 96x96, simpan
  document.getElementById("kFoto").addEventListener("change", (e) => {
    const file = e.target.files[0];
    fotoData = "";
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      alert("Ukuran file maksimal 5 MB");
      e.target.value = "";
      return;
    }
    const img = new Image();
    img.onload = () => {
      const cv = document.createElement("canvas");   // kanvas sementara untuk mengecilkan foto
      cv.width = cv.height = 96;
      const s = Math.max(96 / img.width, 96 / img.height);
      const w = img.width * s, h = img.height * s;
      cv.getContext("2d").drawImage(img, (96 - w) / 2, (96 - h) / 2, w, h);
      fotoData = cv.toDataURL("image/jpeg", 0.8);    // jadikan teks
    };
    img.src = URL.createObjectURL(file);
  });

  // gambar ulang seluruh daftar komentar (terbaru di atas)
  function render() {
    daftar.innerHTML = "";
    jumlah.textContent = list.length;

    if (!list.length) {
      const kosong = document.createElement("p");
      kosong.className = "kecil";
      kosong.textContent = "Belum ada komentar. Jadi yang pertama!";
      daftar.appendChild(kosong);
      return;
    }

    list.slice().reverse().forEach((k) => {
      const item = document.createElement("div");
      item.className = "komen";

      // avatar: pakai foto kalau ada, kalau nggak pakai huruf pertama nama
      let av;
      if (k.foto) {
        av = document.createElement("img");
        av.src = k.foto;
      } else {
        av = document.createElement("div");
        av.textContent = k.nama.charAt(0).toUpperCase();
      }
      av.className = "avatar";

      const isi = document.createElement("div");
      const nama = document.createElement("b");
      nama.textContent = k.nama;
      const waktu = document.createElement("small");
      waktu.textContent = k.waktu;
      const teks = document.createElement("p");
      teks.textContent = k.teks;   // textContent (bukan innerHTML) = aman dari kode jahat
      isi.append(nama, waktu, teks);

      item.append(av, isi);
      daftar.appendChild(item);
    });
  }

  formKomentar.addEventListener("submit", (e) => {
    e.preventDefault();
    list.push({
      nama: document.getElementById("kNama").value.trim(),
      teks: document.getElementById("kIsi").value.trim(),
      foto: fotoData,
      waktu: new Date().toLocaleDateString("id-ID"),
    });
    try { localStorage.setItem(KEY, JSON.stringify(list)); }
    catch (err) { alert("Penyimpanan penuh"); }
    e.target.reset();   // kosongkan form
    fotoData = "";
    render();
  });

  render();   // tampilkan komentar yang sudah tersimpan saat halaman dibuka
})();


// =========================================
// PROJECT MODAL - MULTI PROJECT
// =========================================
(function () {
  const modal = document.getElementById("projectModal");
  const tutup = document.getElementById("tutupModal");
  const overlay = document.getElementById("tutupOverlay");

  const gambar = document.getElementById("gambarUtama");
  const counter = document.getElementById("galleryCounter");
  const prev = document.getElementById("gambarSebelumnya");
  const next = document.getElementById("gambarBerikutnya");

  const judul = document.getElementById("detailJudul");
  const kategori = document.getElementById("detailKategori");
  const deskripsi = document.getElementById("detailDeskripsi");
  const teknologi = document.getElementById("detailTeknologi");
  const fitur = document.getElementById("detailFitur");

  if (
    !modal || !tutup || !overlay || !gambar || !counter ||
    !prev || !next || !judul || !kategori || !deskripsi ||
    !teknologi || !fitur
  ) return;

  // DATA SETIAP PROJECT
  const projects = {
    lontong: {
      judul: "Website Penjualan LontongBalap",
      kategori: "WEB DEVELOPMENT",
      deskripsi: "LontongBalap merupakan website penjualan makanan yang dibuat untuk menampilkan produk dan membantu proses pemesanan secara online.",
      gambar: [
        "assets/lontong1.png",
        "assets/lontong2.png",
        "assets/lontong3.png"
      ],
      teknologi: ["HTML", "CSS", "JavaScript", "PHP", "MySQL"],
      fitur: [
        "Tampilan halaman utama dan menu makanan.",
        "Pengelolaan data menggunakan database.",
        "Sistem penjualan dan pemesanan."
      ]
    },

    portfolio: {
      judul: "Website Portfolio",
      kategori: "WEB DEVELOPMENT",
      deskripsi: "Wep Fortopolio merupakan website tentang menjelaskan diri sendirr.",
      gambar: [
        "assets/porto2.png",
        "assets/porto1.png",
        "assets/porto3.png"
      ],
      teknologi: ["HTML", "CSS", "JavaScript"],
      fitur: [
        "Fitur Pertama Menampilkan Jumlah Projek",
        "Fitur kedua Menampilkan seberapa masih skill",
        "Fitur ketiga Pemutar musik",
        "Fitur Keempat Kontak yng bisa dihubungi",
        "Fitur Kelima Fitur Tema",
        "Fitur Keenam Menampilkan Film",
        "Fitur Ketujuh Dowload CV"
      ]
    }
  };

  let daftarGambar = [];
  let index = 0;

  function tampilkanGambar() {
    gambar.style.opacity = "0";

    setTimeout(() => {
      gambar.src = daftarGambar[index];
      gambar.style.opacity = "1";
      counter.textContent = `${index + 1} / ${daftarGambar.length}`;
    }, 120);

    // Sembunyikan tombol jika gambar hanya satu
    const banyakGambar = daftarGambar.length > 1;
    prev.style.display = banyakGambar ? "block" : "none";
    next.style.display = banyakGambar ? "block" : "none";
    counter.style.display = banyakGambar ? "block" : "none";
  }

  function bukaModal(namaProject) {
    const project = projects[namaProject];
    if (!project) return;

    daftarGambar = project.gambar;
    index = 0;

    judul.textContent = project.judul;
    kategori.textContent = project.kategori;
    deskripsi.textContent = project.deskripsi;

    teknologi.innerHTML = "";
    project.teknologi.forEach((item) => {
      const span = document.createElement("span");
      span.textContent = item;
      teknologi.appendChild(span);
    });

    fitur.innerHTML = "";
    project.fitur.forEach((item) => {
      const li = document.createElement("li");
      li.textContent = item;
      fitur.appendChild(li);
    });

    modal.classList.add("active");
    document.body.style.overflow = "hidden";

    tampilkanGambar();
  }

  function tutupModal() {
    modal.classList.remove("active");
    document.body.style.overflow = "";
  }

  function berikutnya() {
    index = (index + 1) % daftarGambar.length;
    tampilkanGambar();
  }

  function sebelumnya() {
    index = (index - 1 + daftarGambar.length) % daftarGambar.length;
    tampilkanGambar();
  }

  // Klik kartu project
  document.querySelectorAll(".project-open").forEach((tombol) => {
    tombol.addEventListener("click", () => {
      bukaModal(tombol.dataset.project);
    });
  });

  tutup.addEventListener("click", tutupModal);
  overlay.addEventListener("click", tutupModal);
  next.addEventListener("click", berikutnya);
  prev.addEventListener("click", sebelumnya);

  // Keyboard
  document.addEventListener("keydown", (e) => {
    if (!modal.classList.contains("active")) return;

    if (e.key === "Escape") tutupModal();
    if (e.key === "ArrowRight" && daftarGambar.length > 1) berikutnya();
    if (e.key === "ArrowLeft" && daftarGambar.length > 1) sebelumnya();
  });
})();

// =========================================
// PORTFOLIO: PINDAH TAB
// Pola sama kayak navbar: pil biru digeser pakai
// offsetLeft (posisi tombol) dan offsetWidth (lebar tombol).
// =========================================
(function () {
  const tabs = document.querySelectorAll(".tab-btn");
  const panels = document.querySelectorAll(".tab-panel");
  const pill = document.querySelector(".tab-pill");
  if (!tabs.length || !pill) return;

  function pindah(btn) {
    if (!btn) return;
    // tombol & panel yang cocok dikasih class "active", sisanya dicopot
    tabs.forEach((t) => t.classList.toggle("active", t === btn));
    panels.forEach((p) => p.classList.toggle("active", p.id === "tab-" + btn.dataset.tab));
    // geser pil ke tombol itu
    pill.style.width = btn.offsetWidth + "px";
    pill.style.transform = "translateX(" + btn.offsetLeft + "px)";
  }
  const aktif = () => document.querySelector(".tab-btn.active");

  tabs.forEach((t) => t.addEventListener("click", () => pindah(t)));

  // posisi awal tanpa animasi biar pil nggak meluncur dari kiri
  pill.style.transition = "none";
  pindah(aktif());
  requestAnimationFrame(() => (pill.style.transition = ""));

  window.addEventListener("load", () => pindah(aktif()));
  window.addEventListener("resize", () => pindah(aktif()));
})();

// =========================================
// NAVBAR HP: BUKA / TUTUP MENU HAMBURGER
// classList.toggle("open", true/false) = pasang/copot class "open".
// CSS yang ngurus tampil-sembunyinya.
// =========================================
(function () {
  const btn = document.getElementById("hamburger");
  const nav = document.querySelector(".navbar");
  if (!btn || !nav) return;

  function set(buka) {
    nav.classList.toggle("open", buka);
    btn.classList.toggle("open", buka);
    btn.setAttribute("aria-expanded", buka);
  }

  // klik tombol: buka kalau lagi tutup, tutup kalau lagi buka
  btn.addEventListener("click", () => set(!nav.classList.contains("open")));

  // klik salah satu menu: tutup panelnya
  nav.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => set(false)));

  // klik di luar menu: tutup
  document.addEventListener("click", (e) => {
    if (!nav.contains(e.target) && !btn.contains(e.target)) set(false);
  });

  // tekan Esc: tutup
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") set(false); });

  // layar dilebarin balik ke laptop: reset
  window.addEventListener("resize", () => { if (window.innerWidth > 800) set(false); });
})();

// =========================================
// EFEK CAHAYA NGIKUTIN KURSOR
// Cahaya nggak loncat langsung ke kursor, tapi "ngejar" pelan-pelan.
// Rumusnya: posisi += (target - posisi) * 0.12
// Tiap frame dia nutup 12% dari sisa jarak, makin dekat makin pelan.
// Itu yang bikin geraknya halus (namanya lerp).
// =========================================
(function () {
  // HP (tanpa kursor) dan orang yang matiin animasi: skip semua
  if (window.matchMedia("(hover: none)").matches) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const glow = document.createElement("div");
  glow.className = "cursor-glow";
  document.body.appendChild(glow);

  let tx = window.innerWidth / 2, ty = window.innerHeight / 2;   // target = posisi kursor
  let x = tx, y = ty;                                            // posisi cahaya sekarang

  window.addEventListener("pointermove", (e) => {
    tx = e.clientX;
    ty = e.clientY;
    glow.classList.add("on");          // munculin pas kursor gerak
  });

  // kursor keluar dari jendela: cahaya memudar
  document.documentElement.addEventListener("mouseleave", () => glow.classList.remove("on"));

  function loop() {
    x += (tx - x) * 0.12;
    y += (ty - y) * 0.12;
    glow.style.transform = "translate(" + x + "px," + y + "px)";
    requestAnimationFrame(loop);
  }
  loop();
})();

// =========================================
// SALAM SESUAI JAM
// new Date().getHours() ngasih jam di perangkat pengunjung (0 sampai 23).
// Kondisinya dicek dari yang paling kecil ke besar. Begitu satu cocok,
// sisanya dilewat (itu gunanya "else if").
// =========================================
(function () {
  const el = document.getElementById("salam");
  if (!el) return;

  const jam = new Date().getHours();
  let ikon, salam, catatan = "";

  if (jam < 4)       { ikon = "🌙"; salam = "Selamat malam"; catatan = " – masih melek jam segini?"; }
  else if (jam < 11) { ikon = "🌅"; salam = "Selamat pagi"; }
  else if (jam < 15) { ikon = "☀️"; salam = "Selamat siang"; }
  else if (jam < 18) { ikon = "🌇"; salam = "Selamat sore"; }
  else               { ikon = "🌙"; salam = "Selamat malam"; }

  el.textContent = ikon + " " + salam + catatan;
})();

// =========================================
// MUSIK LATAR + TOMBOL PUTAR/STOP
// Browser melarang suara muncul sebelum pengunjung berinteraksi.
// Jadi: coba putar pas dibuka. Kalau diblok (hampir selalu),
// musik baru mulai di klik / tombol keyboard pertama.
// play() mengembalikan Promise: .then = berhasil, .catch = diblok.
// =========================================
(function () {
  const audio = document.getElementById("bgm");
  const btn = document.getElementById("musikBtn");
  if (!audio || !btn) return;

  const AUTO_MULAI = true;   // false = musik cuma jalan kalau tombolnya dipencet
  audio.volume = 0.4;        // 0 sampai 1, 0.4 = pelan biar nggak ngagetin

  // ingat pilihan pengunjung dari kunjungan sebelumnya ("on" / "off")
  let pilihan = null;
  try { pilihan = localStorage.getItem("musik"); } catch (err) {}
  function simpan(v) { try { localStorage.setItem("musik", v); } catch (err) {} }

  // ikon + label ngikutin keadaan audio sebenarnya
  function tampil() {
    const main = !audio.paused;
    btn.textContent = main ? "🔊" : "🔇";
    btn.classList.toggle("main", main);
    btn.setAttribute("aria-label", main ? "Hentikan musik" : "Putar musik");
  }
  audio.addEventListener("play", tampil);
  audio.addEventListener("pause", tampil);

  // ---------- menunggu interaksi pertama ----------
  const PEMICU = ["pointerup", "keydown"];   // pointerup: tap di HP, keydown: keyboard
  function pertamaKali(e) {
    if (btn.contains(e.target)) return;      // kalau yang diklik tombol musik, biar tombolnya yang urus
    hapusPendengar();
    if (audio.paused) audio.play().catch(() => {});
  }
  function pasangPendengar() { PEMICU.forEach((n) => document.addEventListener(n, pertamaKali)); }
  function hapusPendengar() { PEMICU.forEach((n) => document.removeEventListener(n, pertamaKali)); }

  // ---------- tombol: putar / stop ----------
  btn.addEventListener("click", () => {
    hapusPendengar();
    if (audio.paused) {
      audio.play().catch(() => {});
      simpan("on");
    } else {
      audio.pause();
      simpan("off");
    }
  });

  // ---------- pas halaman dibuka ----------
  tampil();
  if (AUTO_MULAI && pilihan !== "off") {
    audio.play().catch(() => pasangPendengar());   // diblok? tunggu interaksi pertama
  }
})();

// =========================================
// KARTU PROJEK MIRING NGIKUTIN KURSOR
// Posisi kursor di dalam kartu diubah jadi angka 0 sampai 1:
//   px = 0 (kiri) ... 1 (kanan),  py = 0 (atas) ... 1 (bawah)
// (px - 0.5) bikin tengah = 0, kiri = -0.5, kanan = +0.5.
// Dikali 2 * MAKS, jadi sudutnya maksimal +-MAKS derajat.
// =========================================
(function () {
  // HP (tanpa kursor) dan yang matiin animasi: skip
  if (window.matchMedia("(hover: none)").matches) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const MAKS = 8;   // sudut miring maksimal (derajat), naikin kalau mau lebih dramatis

  document.querySelectorAll("#portfolio .project").forEach((card) => {

    card.addEventListener("pointermove", (e) => {
      const r = card.getBoundingClientRect();          // posisi & ukuran kartu di layar
      const px = (e.clientX - r.left) / r.width;       // 0 sampai 1, kiri ke kanan
      const py = (e.clientY - r.top) / r.height;       // 0 sampai 1, atas ke bawah

      card.classList.add("tilt-aktif");
      card.style.setProperty("--ry", (px - 0.5) * 2 * MAKS + "deg");   // kanan = miring ke kanan
      card.style.setProperty("--rx", (0.5 - py) * 2 * MAKS + "deg");   // atas = miring ke atas
      card.style.setProperty("--mx", px * 100 + "%");                  // posisi kilau
      card.style.setProperty("--my", py * 100 + "%");
    });

    // kursor keluar: balik rata pelan-pelan
    card.addEventListener("pointerleave", () => {
      card.classList.remove("tilt-aktif");   // transisi balik ke yang lambat (0.45s)
      card.style.setProperty("--rx", "0deg");
      card.style.setProperty("--ry", "0deg");
    });
  });
})();

// =========================================
// TEKS GLITCH: ISI data-text OTOMATIS
// CSS butuh salinan teks di atribut data-text.
// Daripada ngetik dua kali di HTML (dan bisa beda), salin otomatis
// dari isi elemennya sendiri (textContent).
// =========================================
document.querySelectorAll(".glitch").forEach((el) => {
  el.setAttribute("data-text", el.textContent);
});

// =========================================
// COUNTER: SUDAH BERAPA LAMA NGODING
// Alurnya: selisih = sekarang - tanggal mulai (dalam milidetik),
// lalu dipecah jadi hari, jam, menit, detik pakai pembagian dan sisa bagi (%).
// setInterval(fungsi, 1000) = panggil fungsi itu tiap 1000 ms (1 detik).
// =========================================
(function () {
  const el = document.getElementById("hitungHari");
  if (!el) return;

  // GANTI pakai tanggal lu mulai belajar ngoding (format: TAHUN-BULAN-TANGGAL).
  // Pakai tanggal yang beneran bisa lu pertanggungjawabkan.
  const MULAI = new Date("2026-09-01T00:00:00");   // ← ganti angkanya

  // padStart(2, "0"): angka 5 jadi "05", biar jam/menit/detik selalu 2 digit
  const dua = (n) => String(n).padStart(2, "0");

  function tick() {
    // Math.max(0, ...) biar nggak minus kalau tanggalnya salah (di masa depan)
    const total = Math.max(0, Math.floor((Date.now() - MULAI.getTime()) / 1000));   // total detik

    const hari = Math.floor(total / 86400);          // 86400 detik = 1 hari
    const jam = Math.floor((total % 86400) / 3600);  // sisa setelah hari, bagi 3600
    const menit = Math.floor((total % 3600) / 60);
    const detik = total % 60;

    el.innerHTML =
      "<b>" + hari.toLocaleString("id-ID") + "</b> hari " +
      "<b>" + dua(jam) + "</b> jam " +
      "<b>" + dua(menit) + "</b> menit " +
      "<b>" + dua(detik) + "</b> detik";
  }

  tick();                    // tampil langsung, jangan nunggu 1 detik pertama
  setInterval(tick, 1000);   // lalu perbarui tiap detik
})(); 

// =========================================
// TOMBOL SALIN EMAIL + TOAST
// navigator.clipboard.writeText() = salin teks ke clipboard.
// Dia async (hasilnya janji/Promise), jadi dipakai await di dalam try:
// kalau berhasil lanjut, kalau ditolak browser masuk ke catch.
// =========================================
(function () {
  const btn = document.getElementById("salinEmail");
  if (!btn) return;

  const email = btn.dataset.email;                       // alamat dari atribut data-email
  const teksEmail = btn.querySelector(".salin-email");
  const aksi = btn.querySelector(".salin-aksi");
  teksEmail.textContent = email;                         // tampilkan alamatnya di tombol

  // toast dibikin lewat JS, jadi HTML nggak perlu diubah lagi
  const toast = document.createElement("div");
  toast.className = "toast";
  toast.setAttribute("role", "status");                  // dibacain screen reader
  document.body.appendChild(toast);

  let timer;
  function kabari(pesan) {
    toast.textContent = pesan;
    toast.classList.add("tampil");
    aksi.textContent = pesan.includes("✓") ? "Tersalin ✓" : "Salin";
    clearTimeout(timer);                                 // klik beruntun: reset hitungan mundurnya
    timer = setTimeout(() => {
      toast.classList.remove("tampil");
      aksi.textContent = "Salin";
    }, 2000);
  }

  btn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(email);
      kabari("Tersalin ✓");
    } catch (err) {
      // cadangan buat browser lama: bikin textarea tak terlihat, pilih, lalu copy
      const t = document.createElement("textarea");
      t.value = email;
      t.style.position = "fixed";
      t.style.opacity = "0";
      document.body.appendChild(t);
      t.select();
      let ok = false;
      try { ok = document.execCommand("copy"); } catch (e) {}
      t.remove();
      kabari(ok ? "Tersalin ✓" : "Gagal menyalin, salin manual ya");
    }
  });
})();