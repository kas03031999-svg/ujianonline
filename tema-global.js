/**
 * TEMA-GLOBAL.JS — Sinkronisasi Tema & Background Otomatis
 * SMKS Muhammadiyah 15 Sinunukan
 * Terhubung ke Supabase (web_pengaturan / pengaturan_web)
 */
(function () {
  const SB_URL = 'https://mtovmaxaccfoetqoeitp.supabase.co';
  const SB_KEY = 'sb_publishable_3hfrPtczCsCiRMaFt_IlBg_Qfdnkf0P';
  const TABEL_CANDIDATES = ['web_pengaturan', 'pengaturan_web'];
  const STORAGE_KEY = 'smkm15_web_config';

  const DEFAULT_TEMA = {
    warnaUtama: '#065f46',
    warnaGelap: '#022c22',
    warnaAksen: '#fbbf24',
    bgMode: 'gradasi',
    bgUrl: '',
    updatedAt: 0
  };

  // 1. Suntikkan CSS global agar class warna Tailwind / elemen standar ikut tema
  function suntikCssGlobal() {
    if (document.getElementById('smkm15-tema-style')) return;
    const style = document.createElement('style');
    style.id = 'smkm15-tema-style';
    style.textContent = `
      :root {
        --tema-utama: #065f46;
        --tema-gelap: #022c22;
        --tema-aksen: #fbbf24;
      }
      .bg-tema-utama { background-color: var(--tema-utama) !important; }
      .bg-tema-gelap { background-color: var(--tema-gelap) !important; }
      .bg-tema-aksen { background-color: var(--tema-aksen) !important; }
      .text-tema-utama { color: var(--tema-utama) !important; }
      .text-tema-gelap { color: var(--tema-gelap) !important; }
      .text-tema-aksen { color: var(--tema-aksen) !important; }
      .border-tema-utama { border-color: var(--tema-utama) !important; }
      .border-tema-aksen { border-color: var(--tema-aksen) !important; }
      .gradasi-tema {
        background: linear-gradient(135deg, var(--tema-gelap), var(--tema-utama), var(--tema-gelap)) !important;
      }

      /* Otomatis menyelaraskan warna emerald/hijau default pada cbt.html, kelulusan.html, dll */
      .bg-emerald-700, .bg-emerald-800, .bg-green-700, .bg-green-800 {
        background-color: var(--tema-utama) !important;
      }
      .bg-emerald-900, .bg-emerald-950, .bg-green-900, .bg-green-950 {
        background-color: var(--tema-gelap) !important;
      }
      .text-emerald-700, .text-emerald-800, .text-green-700, .text-green-800 {
        color: var(--tema-utama) !important;
      }
      .border-emerald-600, .border-emerald-700, .border-emerald-800 {
        border-color: var(--tema-utama) !important;
      }
    `;
    document.head.appendChild(style);
  }

  // 2. Terapkan variabel warna & background khusus ke halaman aktif
  function terapkanTemaKeDokumen(rawCfg) {
    const cfg = { ...DEFAULT_TEMA, ...(rawCfg || {}) };
    const root = document.documentElement;
    root.style.setProperty('--tema-utama', cfg.warnaUtama);
    root.style.setProperty('--tema-gelap', cfg.warnaGelap);
    root.style.setProperty('--tema-aksen', cfg.warnaAksen);

    // Terapkan ke elemen dengan atribut data-tema-bg (header/hero/body halaman lain)
    const targetBgList = document.querySelectorAll('[data-tema-bg]');
    targetBgList.forEach(el => {
      if (cfg.bgMode === 'gambar' && cfg.bgUrl) {
        const sep = cfg.bgUrl.includes('?') ? '&' : '?';
        const urlFinal = cfg.bgUrl.startsWith('data:')
          ? cfg.bgUrl
          : `${cfg.bgUrl}${sep}v=${cfg.updatedAt || Date.now()}`;
        el.style.backgroundImage = `linear-gradient(rgba(0,0,0,0.62), rgba(0,0,0,0.75)), url("${urlFinal}")`;
        el.style.backgroundSize = 'cover';
        el.style.backgroundPosition = 'center';
      } else {
        el.style.backgroundImage = `linear-gradient(135deg, ${cfg.warnaGelap}, ${cfg.warnaUtama}, ${cfg.warnaGelap})`;
      }
    });

    // Jika halaman punya #hero-bg-layer (seperti index.html)
    const heroBgLayer = document.getElementById('hero-bg-layer');
    if (heroBgLayer) {
      if (cfg.bgMode === 'gambar' && cfg.bgUrl) {
        const sep = cfg.bgUrl.includes('?') ? '&' : '?';
        const urlFinal = cfg.bgUrl.startsWith('data:')
          ? cfg.bgUrl
          : `${cfg.bgUrl}${sep}v=${cfg.updatedAt || Date.now()}`;
        heroBgLayer.innerHTML = `<img src="${urlFinal}" alt="Background Khusus" class="w-full h-full object-cover opacity-55" onerror="this.remove()">`;
      } else {
        heroBgLayer.innerHTML = `<div class="w-full h-full opacity-15 bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:22px_22px]"></div>`;
      }
    }

    // Sinkronkan juga teks nama sekolah / NPSN jika elemennya ada
    if (cfg.namaSekolah) {
      document.querySelectorAll('[data-nama-sekolah]').forEach(el => {
        el.innerText = cfg.namaSekolah;
      });
    }
    if (cfg.npsn) {
      document.querySelectorAll('[data-npsn-sekolah]').forEach(el => {
        el.innerText = cfg.npsn;
      });
    }
  }

  // Ekspor fungsi agar bisa dipanggil manual dari halaman manapun
  window.terapkanTemaGlobal = terapkanTemaKeDokumen;

  suntikCssGlobal();

  // Muat cepat dari cache browser agar tidak berkedip saat pindah halaman
  try {
    const cached = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (cached) terapkanTemaKeDokumen(cached);
  } catch (e) {}

  function getSupabaseClient() {
    if (!window.supabase) return null;
    if (!window.__smkm15GlobalClient) {
      window.__smkm15GlobalClient = window.supabase.createClient(SB_URL, SB_KEY);
    }
    return window.__smkm15GlobalClient;
  }

  // 3. Tarik pengaturan terbaru dari Supabase
  async function tarikTemaDariSupabase() {
    const client = getSupabaseClient();
    if (!client) return;

    for (const tabel of TABEL_CANDIDATES) {
      try {
        const { data, error } = await client
          .from(tabel)
          .select('data_json')
          .eq('id', 'UTAMA')
          .maybeSingle();

        if (!error && data && data.data_json) {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(data.data_json));
          terapkanTemaKeDokumen(data.data_json);
          break;
        }
      } catch (e) {}
    }
  }

  // 4. Dengarkan perubahan real-time dari Admin Web Login
  function pasangRealtimeListener() {
    const client = getSupabaseClient();
    if (!client) return;

    try {
      client
        .channel('smkm15-tema-global-sync')
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'web_pengaturan', filter: 'id=eq.UTAMA' },
          payload => {
            const baru = payload?.new?.data_json;
            if (baru) {
              localStorage.setItem(STORAGE_KEY, JSON.stringify(baru));
              terapkanTemaKeDokumen(baru);
            }
          }
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'pengaturan_web', filter: 'id=eq.UTAMA' },
          payload => {
            const baru = payload?.new?.data_json;
            if (baru) {
              localStorage.setItem(STORAGE_KEY, JSON.stringify(baru));
              terapkanTemaKeDokumen(baru);
            }
          }
        )
        .subscribe();
    } catch (e) {}

    // Sinkron antar-tab di browser yang sama
    window.addEventListener('storage', e => {
      if (e.key === STORAGE_KEY && e.newValue) {
        try {
          terapkanTemaKeDokumen(JSON.parse(e.newValue));
        } catch (err) {}
      }
    });

    // Tarik ulang saat tab kembali dibuka
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) tarikTemaDariSupabase();
    });
  }

  window.addEventListener('DOMContentLoaded', async () => {
    await tarikTemaDariSupabase();
    pasangRealtimeListener();
  });
})();
