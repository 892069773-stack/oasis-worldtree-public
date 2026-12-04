/* ============================================================================
 * 《绿洲工区 · 全地图实录原声配乐引擎 & 庭院联机点歌留声机》 v33.1
 * File: modules/oasis_bgm_engine.js
 *
 * v33.1 Upgrades:
 *   1. Req 4 — Dual Reference Gacha Soundtracks (`?v=33.1`):
 *      - `TRACKS.gacha_hall` (`抽卡圣殿漫步曲`): `media/bgm/bgm_gacha_hall_ref.mp3?v=33.1`
 *        (JJK Phantom Parade · Jazzy Piano & Flute Hall Theme).
 *      - `TRACKS.gacha_summon` (`祈愿召唤界面曲`): `media/bgm/bgm_gacha_summon_ref.mp3?v=33.1`
 *        (JJK Phantom Parade · Gacha Banner & Summon Theme).
 *      - Added `jb_gacha_hall_ref` (`🎹 幻影夜行 · 祈愿大厅爵士钢琴曲`) to `JUKEBOX_GROUPS`.
 *   2. Bug 1 — Single BGM Owner & Zero-Leak Hard Teardown:
 *      - Real overlay detection (`oasis-gacha-hall-overlay`, `oasis-gacha-cinema-overlay`,
 *        `oasis-legendary-pet-forge-overlay`, `OasisModules.GachaCinema.isOpen()`).
 *      - `playGachaHallBgm()`, `playGachaSummonBgm()`, `stopGachaSummonBgm()`, `stopGachaHallBgm()`
 *        with hard `<audio>` DOM teardown & `visibilitychange` auto-stop.
 *   3. Bug 1 — Priority 0 Character Ultimate SFX Channel & Sidechain Ducking:
 *      - `playPriorityUltSfx(sfxSrc, opts)` (`ult-sfx` Priority 0 > `bgm` Priority 2)
 *        never muted by global BGM mute, immediately sidechain-ducks BGM to `25%` (`duckGain = 0.25`),
 *        and smoothly restores `0.25 -> 1.0` in `300ms` when SFX finishes.
 * ============================================================================ */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'oasis_bgm_prefs_v1';
  const OPT_OUT_STORAGE_KEY = 'oasis_jukebox_opt_out_v1';
  const PILL_ID = 'oasis-bgm-pill';
  const JUKEBOX_MODAL_ID = 'oasis-vinyl-jukebox-modal';
  const JUKEBOX_STYLE_ID = 'oasis-vinyl-jukebox-style';
  const BGM_VER = '33.2';
  const ASSET_VER = BGM_VER;
  const CHANNEL_PRIORITY = Object.freeze({
    'ult-sfx': 0,
    'ui-sfx': 1,
    bgm: 2,
  });
  const PRIORITY_SFX_DUCK_GAIN = 0.25;
  const DUCK_RECOVERY_MS = 300;
  const CROSSFADE_SEC = 1.0;
  const TICK_MS = 40;
  const JUKEBOX_POLL_MS = 3500;
  const MAX_SYNC_CLIP_BYTES = 138000; // < 140KB compact broadcast audio clip ceiling
  const MAX_BROADCAST_AGE_MS = 30 * 60 * 1000; // 30 minutes active broadcast window

  // 15 Map & Country-Wing Soundtracks (including Walkable Gacha Hall JJK Summon OST)
  const TRACKS = Object.freeze({
    'studio:cn': {
      src: `media/bgm/bgm_studio_chill.mp3?v=${BGM_VER}`,
      titleZh: '云端茶韵 · 暖调静心 Lo-Fi',
      titleEn: 'Cloud Tea · Warm Study Lo-Fi',
      titleJa: '雲端茶韻・ぬくもり書斎 Lo-Fi',
      refTag: '实录原声: Late Night Radio · 暖调电钢 Lo-Fi',
      refTagEn: 'Studio Recording: Late Night Radio · Warm Chill Keys',
      refTagJa: 'スタジオ生録音: Late Night Radio・暖色エレピ Lo-Fi',
      credit: 'Kevin MacLeod (CC BY 4.0)',
      bpm: 72,
      chords: [[60, 64, 67, 74], [57, 60, 64, 71], [53, 57, 60, 67], [55, 59, 62, 69]],
      melody: [72, null, 74, 76, 79, null, 76, 74, 72, null, 69, 67, 69, null, 72, null],
    },
    'studio:us': {
      src: `media/bgm/bgm_studio_jazz.mp3?v=${BGM_VER}`,
      titleZh: '湾区午后 · 涉谷咖啡爵士',
      titleEn: 'Bay Area Rhodes Café Jazz',
      titleJa: 'ベイエリア午後・渋谷カフェジャズ',
      refTag: '实录原声: Jazz Brunch · Rhodes 电钢与贝斯',
      refTagEn: 'Studio Recording: Jazz Brunch · Rhodes Piano & Upright Bass',
      refTagJa: 'スタジオ生録音: Jazz Brunch・ローズエレピ＆ウッドベース',
      credit: 'Kevin MacLeod (CC BY 4.0)',
      bpm: 100,
      chords: [[62, 65, 69, 72, 76], [55, 59, 65, 69, 74], [60, 64, 67, 71, 74], [57, 61, 67, 71, 74]],
      melody: [74, null, 77, 76, null, 72, 69, null, 71, 74, null, 76, 79, null, 76, null],
    },
    'studio:sg': {
      src: `media/bgm/bgm_studio_chill.mp3?v=${BGM_VER}`,
      titleZh: '狮城晴风 · 绿洲轻享 Lo-Fi',
      titleEn: 'Lion City Relaxing Lo-Fi',
      titleJa: '獅城のそよ風・リラックス Lo-Fi',
      refTag: '实录原声: Late Night Radio · 热带午后自习室',
      refTagEn: 'Studio Recording: Late Night Radio · Cozy Tropical Study',
      refTagJa: 'スタジオ生録音: Late Night Radio・南国アフタヌーン Lo-Fi',
      credit: 'Kevin MacLeod (CC BY 4.0)',
      bpm: 72,
      chords: [[65, 69, 72, 76], [62, 65, 69, 72], [55, 58, 62, 65], [60, 64, 67, 70]],
      melody: [77, null, 76, 72, null, 74, 72, 69, 70, null, 74, 72, null, 69, 67, null],
    },
    'studio:jp': {
      src: `media/bgm/bgm_studio_jazz.mp3?v=${BGM_VER}`,
      titleZh: '原木樱庭 · 东京咖啡爵士',
      titleEn: 'Shibuya Cozy Café Jazz',
      titleJa: '木漏れ日桜庭・東京カフェジャズ',
      refTag: '实录原声: Jazz Brunch · 咖啡馆电钢爵士',
      refTagEn: 'Studio Recording: Jazz Brunch · Tokyo Café Rhodes Jazz',
      refTagJa: 'スタジオ生録音: Jazz Brunch・東京カフェジャズトリオ',
      credit: 'Kevin MacLeod (CC BY 4.0)',
      bpm: 100,
      chords: [[63, 67, 70, 74], [60, 63, 67, 70], [56, 60, 63, 67], [58, 62, 65, 68]],
      melody: [75, null, 74, 70, null, 72, 70, 67, 68, null, 72, 75, null, 74, 70, null],
    },

    // === FOUR SCENIC BACKYARD COURTYARDS ===
    'courtyard:jp': {
      src: `media/bgm/bgm_courtyard_jp.mp3?v=${BGM_VER}`,
      titleZh: '落樱枯山水 · 稻妻禅意',
      titleEn: 'Falling Sakura · Inazuma Zen',
      titleJa: '落桜枯山水・古都の和琴と尺八',
      refTag: '实录原声: Senbazuru 千羽鹤 · 和琴尺八与大提琴',
      refTagEn: 'Studio Recording: Senbazuru · Koto, Shakuhachi & Cello',
      refTagJa: 'スタジオ生録音: 千羽鶴 (Senbazuru)・和琴・尺八・チェロ',
      credit: 'Kevin MacLeod (CC BY 4.0)',
      bpm: 48,
      chords: [[62, 67, 69, 74], [63, 67, 70, 75], [55, 62, 67, 70], [57, 62, 69, 74]],
      melody: [74, null, 75, 74, 69, null, 67, null, 70, null, 69, 67, 62, null, 67, null],
    },
    'courtyard:cn': {
      src: `media/bgm/bgm_courtyard_cn.mp3?v=${BGM_VER}`,
      titleZh: '青绿水墨 · 璃月山水咏',
      titleEn: 'Ink-Wash Peaks · Liyue Aria',
      titleJa: '青緑水墨・江南二胡と琵琶の調べ',
      refTag: '实录原声: Shenyang · 二胡琵琶与扬琴丝竹',
      refTagEn: 'Studio Recording: Shenyang · Traditional Erhu, Pipa & Yangqin',
      refTagJa: 'スタジオ生録音: Shenyang・二胡・琵琶・揚琴アンサンブル',
      credit: 'Kevin MacLeod (CC BY 4.0)',
      bpm: 130,
      chords: [[62, 69, 74, 76], [59, 66, 71, 74], [55, 62, 67, 71], [57, 64, 69, 74]],
      melody: [74, 76, 79, null, 81, 79, 76, null, 74, 71, 69, null, 71, 74, 76, null],
    },
    'courtyard:sg': {
      src: `media/bgm/bgm_courtyard_sg.mp3?v=${BGM_VER}`,
      titleZh: '翡翠鱼尾狮 · 南洋花园颂',
      titleEn: 'Emerald Merlion · Garden City',
      titleJa: '翡翠マーライオン・南洋ボサノヴァ',
      refTag: '实录原声: Bossa Antigua · 热带尼龙吉他 Bossa',
      refTagEn: 'Studio Recording: Bossa Antigua · Tropical Nylon Bossa Guitar',
      refTagJa: 'スタジオ生録音: Bossa Antigua・南洋ナイロンギターボサ',
      credit: 'Kevin MacLeod (CC BY 4.0)',
      bpm: 70,
      chords: [[60, 64, 67, 74], [57, 60, 64, 72], [53, 57, 60, 69], [55, 59, 62, 67]],
      melody: [76, 79, null, 81, 79, null, 76, 72, 74, null, 76, 74, 72, null, 67, null],
    },
    'courtyard:us': {
      src: `media/bgm/bgm_courtyard_us.mp3?v=${BGM_VER}`,
      titleZh: '太平洋橘子海 · 加州落日吉他',
      titleEn: 'Pacific Golden Hour Acoustic',
      titleJa: '太平洋サンセット・アコースティックギター',
      refTag: '实录原声: Clear Air · 原声木吉他与柔音钢琴',
      refTagEn: 'Studio Recording: Clear Air · Golden-Hour Acoustic Guitar & Piano',
      refTagJa: 'スタジオ生録音: Clear Air・アコースティックギター＆ピアノ',
      credit: 'Kevin MacLeod (CC BY 4.0)',
      bpm: 68,
      chords: [[57, 64, 69, 73], [54, 61, 66, 69], [50, 57, 62, 66], [52, 59, 64, 68]],
      melody: [73, null, 76, 73, 71, null, 69, null, 66, 69, 73, null, 71, null, 68, null],
    },

    // === CORE OASIS LANDMARKS & DUAL GACHA SOUNDTRACKS (v33.1) ===
    gacha_hall: {
      src: `media/bgm/bgm_gacha_hall_ref.mp3?v=${ASSET_VER}`,
      titleZh: '星光心愿馆 · 漫步爵士钢琴与长笛',
      titleEn: 'Starlight Wish Hall · Jazzy Piano & Flute Stroll',
      titleJa: '星光ウィッシュホール・ジャズピアノ＆フルート散策曲',
      refTag: '实录原声: 星光心愿馆 · 轻爵士钢琴与长笛漫步曲',
      refTagEn: 'Studio OST: Starlight Wish Hall · Jazzy Piano & Flute Theme',
      refTagJa: 'スタジオ収録: 星光ウィッシュホール・ジャズピアノ＆フルート曲',
      credit: 'Starlight Wish Hall Studio Ensemble',
      bpm: 118,
      chords: [[57, 60, 64, 69], [53, 57, 60, 65], [55, 59, 62, 67], [52, 56, 59, 64]],
      melody: [69, 72, 76, null, 77, 76, 72, null, 74, 71, 67, null, 69, 72, 76, null],
    },
    gacha_summon: {
      src: `media/bgm/bgm_gacha_summon_ref.mp3?v=${ASSET_VER}`,
      titleZh: '星光心愿馆 · 璀璨星门祈愿曲',
      titleEn: 'Starlight Wish Gate · Celestial Summon Theme',
      titleJa: '星光ウィッシュゲート・星彩召喚テーマ',
      refTag: '实录原声: 星光心愿馆 · 璀璨流星心愿揭晓原声',
      refTagEn: 'Studio OST: Starlight Wish Gate · Celestial Wish Theme',
      refTagJa: 'スタジオ収録: 星光ウィッシュゲート・召喚テーマ原音',
      credit: 'Starlight Wish Hall Studio Ensemble',
      bpm: 142,
      chords: [[57, 60, 64, 69], [53, 57, 60, 65], [55, 59, 62, 67], [52, 56, 59, 64]],
      melody: [76, 79, 81, null, 84, 81, 79, null, 77, 76, 72, null, 74, 76, 81, null],
    },
    plaza: {
      src: `media/bgm/bgm_plaza.mp3?v=${BGM_VER}`,
      titleZh: '绿洲晨光 · 宏阔冒险序曲',
      titleEn: 'Oasis Dawn · Grand Overture',
      titleJa: 'オアシスの朝光・シンフォニック序曲',
      refTag: '实录原声: Adventures in Adventureland · 交响序曲',
      refTagEn: 'Studio Recording: Adventures in Adventureland · Symphonic Overture',
      refTagJa: 'スタジオ生録音: Adventures in Adventureland・交響祝祭序曲',
      credit: 'Kevin MacLeod (CC BY 4.0)',
      bpm: 135,
      chords: [[60, 64, 67, 71], [55, 59, 62, 67], [57, 60, 64, 69], [53, 57, 60, 67]],
      melody: [72, 76, 79, null, 83, 81, 79, null, 76, 74, 72, 74, 76, null, 79, null],
    },
    sanctuary: {
      src: `media/bgm/bgm_sanctuary.mp3?v=${BGM_VER}`,
      titleZh: '世界树微风 · 旷野空灵钢琴',
      titleEn: 'World Tree Breeze · Airy Piano',
      titleJa: '世界樹のそよ風・ジムノペディ独奏ピアノ',
      refTag: '实录原声: Erik Satie · Gymnopédie No. 1 独奏钢琴',
      refTagEn: 'Studio Recording: Erik Satie · Gymnopédie No. 1 Solo Piano',
      refTagJa: 'スタジオ生録音: エリック・サティ『ジムノペディ第1番』独奏ピアノ',
      credit: 'Erik Satie / Kevin MacLeod (CC BY 4.0)',
      bpm: 77,
      chords: [[60, 67, 71, 74], [57, 64, 67, 71], [53, 60, 64, 69], [55, 62, 67, 71]],
      melody: [76, null, null, 79, null, 83, null, null, 81, null, 79, null, 74, null, null, null],
    },
    'sanctuary:withered': {
      src: `media/bgm/bgm_sanctuary_withered.mp3?v=${BGM_VER}`,
      titleZh: '焦枯世界树 · 余烬烈焰回响',
      titleEn: 'Scorched World Tree · Ashen Ember Echoes',
      titleJa: '焦枯の世界樹・余燼の残響',
      refTag: '实录原声: 焦枯世界树专属沉浸配乐',
      refTagEn: 'Original Soundtrack: Scorched World Tree Theme',
      refTagJa: '専用原音: 焦枯世界樹テーマ曲',
      credit: 'Oasis World Tree Special Soundtrack',
      bpm: 84,
      chords: [[57, 60, 64, 69], [53, 57, 60, 65], [50, 53, 57, 62], [52, 56, 59, 64]],
      melody: [69, null, 72, 71, null, 69, 65, null, 64, null, 62, 64, 69, null, null, null],
    },
    'sanctuary:petrified': {
      src: `media/bgm/bgm_sanctuary_frozen.mp3?v=${BGM_VER}`,
      titleZh: '冰封世界树 · 群岛风雪吟 (Ard Skellig)',
      titleEn: 'Frozen World Tree · The Fields of Ard Skellig',
      titleJa: '氷封の世界樹・The Fields of Ard Skellig',
      refTag: '实录原声: Marcin Przybyłowicz · The Fields of Ard Skellig',
      refTagEn: 'Original OST: Marcin Przybyłowicz · The Fields of Ard Skellig',
      refTagJa: '原曲収録: Marcin Przybyłowicz『The Fields of Ard Skellig』',
      credit: 'Marcin Przybyłowicz (The Fields of Ard Skellig)',
      bpm: 66,
      chords: [[57, 64, 69, 72], [53, 60, 65, 69], [55, 62, 67, 71], [52, 59, 64, 67]],
      melody: [69, null, 72, 76, null, 74, 72, null, 71, null, 69, 67, 69, null, null, null],
    },
    workshop: {
      src: `media/bgm/bgm_workshop.mp3?v=${BGM_VER}`,
      titleZh: '工坊匠心 · 轻快牧场协奏',
      titleEn: 'Skill Craft · Stardew Folk',
      titleJa: '工房の匠心・軽やかウクレレ牧場曲',
      refTag: '实录原声: Fretless · 原声木吉他尤克里里与钟琴',
      refTagEn: 'Studio Recording: Fretless · Acoustic Guitar, Ukulele & Bells',
      refTagJa: 'スタジオ生録音: Fretless・ウクレレ＆アコースティックギター',
      credit: 'Kevin MacLeod (CC BY 4.0)',
      bpm: 100,
      chords: [[67, 71, 74, 79], [60, 64, 67, 72], [62, 66, 69, 74], [67, 71, 74, 79]],
      melody: [79, 81, 83, 79, 76, 79, 81, null, 74, 78, 81, 78, 79, null, 74, null],
    },
    neighbor: {
      src: `media/bgm/bgm_workshop.mp3?v=${BGM_VER}`,
      titleZh: '串门寻宝 · 旅人圆舞曲',
      titleEn: 'Neighbor Stroll · Pastoral Folk',
      titleJa: 'お隣さん散策・旅人のパストラル',
      refTag: '实录原声: Fretless · 轻快田园拨弦与八音盒',
      refTagEn: 'Studio Recording: Fretless · Pastoral Strings & Music Box',
      refTagJa: 'スタジオ生録音: Fretless・田園ピチカート＆オルゴール',
      credit: 'Kevin MacLeod (CC BY 4.0)',
      bpm: 100,
      chords: [[65, 69, 72, 77], [60, 64, 67, 72], [62, 65, 69, 74], [60, 64, 67, 70]],
      melody: [77, 81, 79, null, 76, 79, 77, null, 74, 77, 76, 74, 72, null, 76, null],
    },
    gallery: {
      src: `media/bgm/bgm_gallery.mp3?v=${BGM_VER}`,
      titleZh: '星光殿堂 · 新巴洛克室内乐',
      titleEn: 'Hall of Top Skills · Neo-Baroque',
      titleJa: '星光の殿堂・バッハ室内協奏曲',
      refTag: '实录原声: J.S. Bach · 勃兰登堡协奏曲 BWV 1049',
      refTagEn: 'Studio Recording: J.S. Bach · Brandenburg Concerto No. 4',
      refTagJa: 'スタジオ生録音: J.S.バッハ『ブランデンブルク協奏曲第4番』',
      credit: 'J.S. Bach / Kevin MacLeod (CC BY 4.0)',
      bpm: 177,
      chords: [[64, 67, 71, 76], [60, 64, 67, 72], [57, 60, 64, 69], [59, 63, 66, 71]],
      melody: [76, 79, 83, 79, 76, 72, 76, 79, 81, 76, 72, 76, 75, 71, 75, null],
    },
    palace: {
      src: `media/bgm/bgm_palace_p3r.mp3?v=${BGM_VER}`,
      titleZh: '星光兑礼 · Color Your Night（女神异闻录3R）',
      titleEn: 'Starlight Rewards · Color Your Night (Persona 3 Reload)',
      titleJa: '星光交換・Color Your Night（ペルソナ3 リロード）',
      refTag: '实录原声: Persona 3 Reload · Color Your Night (Lotus Juice & 高橋あず美)',
      refTagEn: 'Original OST: Persona 3 Reload · Color Your Night (Lotus Juice & Azumi Takahashi)',
      refTagJa: '原曲収録: ペルソナ3 リロード『Color Your Night』（Lotus Juice & 高橋あず美）',
      credit: 'Lotus Juice & Azumi Takahashi · ATLUS Sound Team (P3R OST)',
      bpm: 95,
      chords: [[60, 63, 67, 70], [56, 60, 63, 67], [58, 62, 65, 69], [55, 58, 62, 67]],
      melody: [72, null, 75, 74, 70, null, 67, 70, 72, null, 74, 75, 79, null, 75, null],
    },
  });

  // 11 Studio & Anime Vinyl Records for the Courtyard Gramophone Jukebox
  const JUKEBOX_GROUPS = Object.freeze([
    {
      groupId: 'courtyard',
      zh: '🌸 四国后花园庭院实录名盘',
      en: '🌸 Four Country Courtyard Originals',
      ja: '🌸 四国庭園オリジナル生演奏レコード',
      items: Object.freeze([
        {
          id: 'jb_courtyard_jp',
          trackKey: 'courtyard:jp',
          icon: '🌸',
          accent: '#DB2777',
          nameZh: '落樱和琴与尺八 · 千羽鹤',
          nameEn: 'Sakura Koto & Shakuhachi',
          nameJa: '落桜の和琴と尺八・千羽鶴',
          subZh: '京都枯山水 · 和琴 / 尺八 / 大提琴',
          subEn: 'Senbazuru · Japanese Koto, Flute & Cello',
          subJa: '和琴・尺八・チェロ生演奏',
        },
        {
          id: 'jb_courtyard_cn',
          trackKey: 'courtyard:cn',
          icon: '🏔️',
          accent: '#0F766E',
          nameZh: '江南二胡与琵琶 · 青绿水墨',
          nameEn: 'Jiangnan Erhu & Pipa',
          nameJa: '江南二胡と琵琶・青緑水墨',
          subZh: '苏州古典园林 · 二胡 / 琵琶 / 扬琴丝竹',
          subEn: 'Shenyang · Traditional Erhu, Pipa & Yangqin',
          subJa: '二胡・琵琶・揚琴アンサンブル',
        },
        {
          id: 'jb_courtyard_sg',
          trackKey: 'courtyard:sg',
          icon: '🦁',
          accent: '#059669',
          nameZh: '狮城南洋波萨吉他 · 翡翠花园',
          nameEn: 'Lion City Bossa Guitar',
          nameJa: '獅城ボサノヴァギター・南洋庭園',
          subZh: '滨海湾午后 · 热带尼龙弦木吉他',
          subEn: 'Bossa Antigua · Warm Tropical Nylon Guitar',
          subJa: 'トロピカル・ナイロンギターボサ',
        },
        {
          id: 'jb_courtyard_us',
          trackKey: 'courtyard:us',
          icon: '🌅',
          accent: '#EA580C',
          nameZh: '加州落日木吉他 · 橘子海岸',
          nameEn: 'California Sunset Guitar',
          nameJa: 'カリフォルニア夕日ギター',
          subZh: '太平洋晚霞露台 · 原声指弹吉他与钢琴',
          subEn: 'Clear Air · Golden-Hour Acoustic Guitar & Piano',
          subJa: 'アコースティックギター＆柔音ピアノ',
        },
      ]),
    },
    {
      groupId: 'cafe',
      zh: '☕ 咖啡馆爵士与静心 Lo-Fi',
      en: '☕ Cozy Café Jazz & Study Lo-Fi',
      ja: '☕ カフェジャズ＆ぬくもり書斎 Lo-Fi',
      items: Object.freeze([
        {
          id: 'jb_studio_jazz',
          trackKey: 'studio:jp',
          icon: '🎷',
          accent: '#B45309',
          nameZh: '涉谷午后 · Rhodes 电钢爵士',
          nameEn: 'Shibuya Rhodes Jazz',
          nameJa: '渋谷ローズピアノ・カフェジャズ',
          subZh: 'Jazz Brunch · 咖啡馆电钢琴与木贝斯',
          subEn: 'Jazz Brunch · Sleek Café Rhodes & Upright Bass',
          subJa: 'ローズエレピ＆ウッドベース・トリオ',
        },
        {
          id: 'jb_studio_chill',
          trackKey: 'studio:cn',
          icon: '🍵',
          accent: '#0284C7',
          nameZh: '暖调深夜自习室 · 静心 Lo-Fi',
          nameEn: 'Cozy Study Lo-Fi',
          nameJa: 'ぬくもり書斎・チル Lo-Fi',
          subZh: 'Late Night Radio · 暖调电钢轻柔伴奏',
          subEn: 'Late Night Radio · Warm Relaxing Study Keys',
          subJa: 'レイトナイトラジオ・リラックス鍵盤',
        },
      ]),
    },
    {
      groupId: 'landmarks',
      zh: '🏛️ 绿洲奇境、咒术召唤与古典名曲',
      en: '🏛️ Oasis Landmarks, JJK Summon & Classical Gems',
      ja: '🏛️ オアシス広場・呪術召喚＆クラシック名盤',
      items: Object.freeze([
        {
          id: 'jb_gacha_hall_ref',
          trackKey: 'gacha_hall',
          icon: '🎹',
          accent: '#0EA5E9',
          nameZh: '🎹 幻影夜行 · 祈愿大厅爵士钢琴曲',
          nameEn: '🎹 JJK Phantom Parade · Jazzy Hall Piano & Flute',
          nameJa: '🎹 呪術廻戦 ファントムパレード・祈願ホールジャズピアノ曲',
          subZh: '抽卡圣殿漫步曲 · 爵士钢琴与长笛原声 (bgm_gacha_hall_ref)',
          subEn: 'Gacha Hall Stroll · Jazzy Piano & Flute OST (bgm_gacha_hall_ref)',
          subJa: '祈願聖殿散策・ジャズピアノ＆フルート原曲 (bgm_gacha_hall_ref)',
        },
        {
          id: 'jb_palace_p3r',
          trackKey: 'palace',
          icon: '🌙',
          accent: '#2563EB',
          nameZh: '🌙 女神异闻录3R · Color Your Night',
          nameEn: '🌙 Persona 3 Reload · Color Your Night',
          nameJa: '🌙 ペルソナ3 リロード『Color Your Night』',
          subZh: '星光兑换专属曲 · Lotus Juice & 高橋あず美 都会夜色爵士说唱',
          subEn: 'Starlight Rewards Theme · Lotus Juice & Azumi Takahashi City-Pop Jazz Rap',
          subJa: '星光交換ホール曲・Lotus Juice & 高橋あず美 ナイトジャズボーカル',
        },
        {
          id: 'jb_gacha_jjk',
          trackKey: 'gacha_summon',
          icon: '🎰',
          accent: '#9333EA',
          nameZh: '呪術廻戦 ファントムパレード · 祈愿召唤原声',
          nameEn: 'JJK Phantom Parade · Gacha Summon OST',
          nameJa: '呪術廻戦 ファントムパレード・祈願召喚BGM',
          subZh: '祈愿召唤界面曲 · 高燃宿命扭蛋原声 (bgm_gacha_summon_ref)',
          subEn: 'Starlight Gacha Summon · High-Energy Summon OST (bgm_gacha_summon_ref)',
          subJa: '星光ガチャ聖殿・高揚感あふれる召喚原曲 (bgm_gacha_summon_ref)',
        },
        {
          id: 'jb_plaza',
          trackKey: 'plaza',
          icon: '🎺',
          accent: '#D97706',
          nameZh: '绿洲晨光 · 交响城镇序曲',
          nameEn: 'Symphonic Town Overture',
          nameJa: 'シンフォニック・タウン序曲',
          subZh: 'Adventures in Adventureland · 管弦交响',
          subEn: 'Uplifting RPG Town Symphonic Orchestra',
          subJa: '祝祭オーケストラ・タウンテーマ',
        },
        {
          id: 'jb_sanctuary',
          trackKey: 'sanctuary',
          icon: '🎹',
          accent: '#6366F1',
          nameZh: '萨蒂《裸体舞曲 No.1》独奏钢琴',
          nameEn: 'Erik Satie Gymnopédie Piano',
          nameJa: 'エリック・サティ『ジムノペディ第1番』',
          subZh: '世界树绿意盎然 · 空灵疗愈钢琴',
          subEn: 'Gymnopédie No. 1 · Ethereal Minimalist Solo Piano',
          subJa: '癒しのミニマル独奏ピアノ',
        },
        {
          id: 'jb_sanctuary_withered',
          trackKey: 'sanctuary:withered',
          icon: '🔥',
          accent: '#DC2626',
          nameZh: '焦枯世界树 · 余烬烈焰回响',
          nameEn: 'Scorched World Tree · Ashen Echoes',
          nameJa: '焦枯の世界樹・余燼の残響',
          subZh: '焦枯灰烬状态 · 史诗余烬沉浸原声',
          subEn: 'Scorched World Tree Special Theme',
          subJa: '焦枯世界樹専用サウンドトラック',
        },
        {
          id: 'jb_sanctuary_frozen',
          trackKey: 'sanctuary:petrified',
          icon: '❄️',
          accent: '#0284C7',
          nameZh: '冰封世界树 · The Fields of Ard Skellig',
          nameEn: 'The Fields of Ard Skellig · Marcin Przybyłowicz',
          nameJa: '氷封の世界樹・The Fields of Ard Skellig',
          subZh: '冰封雪域状态 · 群岛空灵女声与凯尔特竖琴',
          subEn: 'Marcin Przybyłowicz · Ethereal Nordic Vocal & Strings',
          subJa: 'Marcin Przybyłowicz・北欧の風と歌声',
        },
        {
          id: 'jb_workshop',
          trackKey: 'workshop',
          icon: '🎸',
          accent: '#16A34A',
          nameZh: '田园牧歌 · 尤克里里与八音盒',
          nameEn: 'Pastoral Ukulele',
          nameJa: 'パストラル・ウクレレ＆オルゴール',
          subZh: 'Fretless · 轻快牧场拨弦与清脆钟琴',
          subEn: 'Fretless · Upbeat Cozy Ukulele, Guitar & Bells',
          subJa: '軽やかなウクレレ・アコギ・グロッケン',
        },
        {
          id: 'jb_gallery',
          trackKey: 'gallery',
          icon: '🎻',
          accent: '#7C3AED',
          nameZh: '巴赫《勃兰登堡协奏曲》羽管键琴',
          nameEn: 'Bach Harpsichord',
          nameJa: 'バッハ チェンバロ室内協奏曲',
          subZh: 'BWV 1049 · 巴洛克羽管键琴与弦乐合奏',
          subEn: 'Brandenburg Concerto No. 4 · Harpsichord & Strings',
          subJa: 'ブランデンブルク協奏曲第4番',
        },
      ]),
    },
  ]);

  const JUKEBOX_TRACKS = Object.freeze(
    JUKEBOX_GROUPS.reduce((acc, g) => acc.concat(g.items), [])
  );

  function getLang(langOpt) {
    if (langOpt === 'en' || langOpt === 'ja' || langOpt === 'zh') return langOpt;
    if (global.OasisI18n && typeof global.OasisI18n.getLang === 'function') {
      return global.OasisI18n.getLang();
    }
    return 'zh';
  }

  function tr(zh, en, ja, langOpt) {
    const l = getLang(langOpt);
    if (l === 'en') return en;
    if (l === 'ja') return ja;
    return zh;
  }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function normalizeWing(raw) {
    const s = String(raw || '').trim().toLowerCase();
    if (s === 'jp' || s === 'japan' || s === 'ja') return 'jp';
    if (s === 'us' || s === 'usa') return 'us';
    if (s === 'sg' || s === 'singapore') return 'sg';
    return 'cn';
  }

  function getSafeDjAlias() {
    try {
      const raw = global.DioramaState && global.DioramaState.state && global.DioramaState.state.nickname;
      const clean = String(raw || '')
        .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '')
        .trim()
        .slice(0, 22);
      return clean || '绿洲DJ搭子';
    } catch (_) {
      return '绿洲DJ搭子';
    }
  }

  function buildApiUrl(pathStr) {
    if (typeof global.oasisApiUrl === 'function') {
      try {
        return global.oasisApiUrl(pathStr);
      } catch (_) {}
    }
    return pathStr;
  }

  function getTrackTitle(trackOrKey, langOpt) {
    const t = typeof trackOrKey === 'string' ? TRACKS[trackOrKey] : trackOrKey;
    if (!t) return '';
    const l = getLang(langOpt);
    if (l === 'en') return t.titleEn || t.titleZh || '';
    if (l === 'ja') return t.titleJa || t.titleEn || t.titleZh || '';
    return t.titleZh || '';
  }

  function getTrackRefTag(trackOrKey, langOpt) {
    const t = typeof trackOrKey === 'string' ? TRACKS[trackOrKey] : trackOrKey;
    if (!t) return '';
    const l = getLang(langOpt);
    if (l === 'en') return t.refTagEn || t.refTag || '';
    if (l === 'ja') return t.refTagJa || t.refTag || '';
    return t.refTag || '';
  }

  function loadPrefs() {
    try {
      const raw = global.localStorage && global.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          enabled: parsed.enabled !== false,
          volume: Number.isFinite(Number(parsed.volume))
            ? Math.max(0.05, Math.min(0.85, Number(parsed.volume)))
            : 0.36,
        };
      }
    } catch (_) {}
    return { enabled: true, volume: 0.36 };
  }

  function loadOptOutPref() {
    try {
      if (!global.localStorage) return true;
      const raw = String(global.localStorage.getItem(OPT_OUT_STORAGE_KEY) || '').trim().toLowerCase();
      if (raw === '1' || raw === 'true' || raw === 'opt_out' || raw === 'default_only') {
        return false; // opted out -> do NOT listen to shared jukebox
      }
    } catch (_) {}
    return true; // default: listenToSharedJukebox === true
  }

  function saveOptOutPref() {
    try {
      if (global.localStorage) {
        global.localStorage.setItem(OPT_OUT_STORAGE_KEY, listenToSharedJukebox ? '0' : '1');
      }
    } catch (_) {}
  }

  function savePrefs() {
    try {
      if (global.localStorage) {
        global.localStorage.setItem(STORAGE_KEY, JSON.stringify({ enabled, volume }));
      }
    } catch (_) {}
  }

  const initPrefs = loadPrefs();
  let enabled = initPrefs.enabled;
  let volume = initPrefs.volume;
  let listenToSharedJukebox = loadOptOutPref();
  let currentTrackKey = '';
  let manualTrackKey = ''; // Non-empty when user locked a local preset vinyl
  let customLocalPreview = null; // { title, artist, coverUrl, audioUrl, localBlobUrl }
  let activeSharedBroadcast = null; // { wing, trackId, title, artist, coverUrl, audioUrl, presetKey, djAlias, startedAtMs, syncSignature }
  let gachaBgmOverrideUntilMs = 0;
  let gachaBgmOverrideActive = false;
  let gachaActiveMode = ''; // '' | 'hall' | 'summon'
  let bgmSuspendedUntilGesture = false;
  let resumeArmTimer = null;

  let lastAutoMapId = 'studio';
  let lastAutoWingId = 'cn';
  let duckUntilMs = 0;
  let duckGain = 1.0;
  let priorityDuckActive = false;
  let duckRampStartGain = 1.0;
  let duckRampStartMs = 0;
  let duckRampTimer = null;
  let activePrioritySfxEl = null;
  let unlocked = false;
  let everUnlocked = false;
  let hiddenResumeArmed = false;
  let popoverOpen = false;
  let jukeboxModalOpen = false;
  let jukeboxWingContext = 'cn';
  let envelopeTimer = null;
  let jukeboxPollTimer = null;
  let jukeboxPollInFlight = false;
  let jukeboxBcChannel = null;
  let isJukeboxImeComposing = false;

  // Jukebox DJ Search & Upload UI state (preserved across modal updates!)
  let djSearchInputText = '';
  let djSearchLoading = false;
  let djSearchStatusMsg = '';
  let djSearchStatusKind = 'info'; // 'info' | 'ok' | 'warn'
  let djSearchResults = [];
  let djSelectedCandidate = null;

  // Dual <audio preload="auto" loop> decks for silky 1.0s volume crossfading
  let decks = null; // [{ el, src, fade, playPending, pendingSeekOffsetSec }]
  let activeIdx = 0;

  function resolveSanctuaryTreeStateNow() {
    try {
      if (typeof global.getOasisSanctuaryMode === 'function' && global.getOasisSanctuaryMode() === 'bp_healing') {
        return 'thriving';
      }
      let raw = '';
      const ov = global.__oasisTreeVisualOverride;
      if (typeof ov === 'string' && ov.trim() && ov.trim().toLowerCase() !== 'auto') {
        raw = ov;
      } else if (typeof global.getOasisTreeVisualState === 'function') {
        raw = global.getOasisTreeVisualState();
      } else if (global.DioramaScene && typeof global.DioramaScene.getTreeVisualState === 'function') {
        raw = global.DioramaScene.getTreeVisualState();
      } else {
        const st = global.DioramaState && global.DioramaState.state;
        raw = (st && (st.treeState || st.worldTreeState || st.treeMode)) || 'thriving';
      }
      const s = String(raw || '').trim().toLowerCase();
      if (s === 'withered' || s === 'wilted' || s === 'ash' || s === 'burning' || s === 'overtime' || s === 'composite' || s === 'foggy') {
        return 'withered';
      }
      if (s === 'petrified' || s === 'frozen' || s === 'ice' || s === 'dormant') {
        return 'petrified';
      }
    } catch (_) {}
    return 'thriving';
  }

  function resolveTrackKey(mapId, wingId) {
    const m = String(mapId || 'studio').trim().toLowerCase();
    const w = normalizeWing(wingId);
    if (m === 'studio') return `studio:${w}`;
    if (m === 'courtyard') return `courtyard:${w}`;
    if (m === 'gacha_hall' || m === 'gacha') return 'gacha_hall';
    if (m === 'gacha_summon') return 'gacha_summon';
    if (m === 'sanctuary_withered') return 'sanctuary:withered';
    if (m === 'sanctuary_frozen' || m === 'sanctuary_petrified') return 'sanctuary:petrified';
    if (m === 'sanctuary') {
      const treeSt = resolveSanctuaryTreeStateNow();
      if (treeSt === 'withered') return 'sanctuary:withered';
      if (treeSt === 'petrified') return 'sanctuary:petrified';
      return 'sanctuary';
    }
    if (TRACKS[m]) return m;
    if (m.startsWith('gallery')) return 'gallery';
    return 'plaza';
  }

  function isDocumentHidden() {
    try {
      return Boolean(typeof document !== 'undefined' && document.hidden === true);
    } catch (_) {
      return false;
    }
  }

  function isGlobalBgmMuted() {
    if (!enabled) return true;
    try {
      if (global.DioramaState && typeof global.DioramaState.isAudioMuted === 'function' && global.DioramaState.isAudioMuted()) {
        return true;
      }
    } catch (_) {}
    return false;
  }

  function isPriorityUltSfxElement(el) {
    if (!el) return false;
    try {
      if (el === activePrioritySfxEl) return true;
      if (el.classList && typeof el.classList.contains === 'function' && el.classList.contains('oasis-priority-ult-sfx')) {
        return true;
      }
      if (typeof el.getAttribute === 'function' && el.getAttribute('data-oasis-channel') === 'ult-sfx') {
        return true;
      }
      if (String(el.className || '').includes('oasis-priority-ult-sfx')) {
        return true;
      }
    } catch (_) {}
    return false;
  }

  function isGachaOverlayVisible() {
    if (typeof document === 'undefined') return false;
    try {
      if (global.OasisModules?.GachaCinema?.isOpen?.()) {
        return true;
      }
      if (global.OasisGachaCinema && typeof global.OasisGachaCinema.isOpen === 'function' && global.OasisGachaCinema.isOpen()) {
        return true;
      }
      const ids = [
        'oasis-gacha-hall-overlay',
        'oasis-gacha-cinema-overlay',
        'oasis-legendary-pet-forge-overlay',
        'oasis-legendary-pet-forge-modal',
        'oasis-gacha-stage-overlay',
        'oasis-gacha-modal',
        'gacha-cinema-modal',
        'oasis-gacha-cinema-modal',
      ];
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el && el.isConnected !== false && (!el.style || el.style.display !== 'none') && !el.hidden) {
          return true;
        }
      }
    } catch (_) {}
    return false;
  }

  function createAudioElement(idx) {
    if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
      const el = document.createElement('audio');
      el.preload = 'none';
      el.loop = true;
      el.playsInline = true;
      el.volume = 0;
      el.setAttribute('data-oasis-bgm-deck', String(idx));
      el.style.display = 'none';
      if (document.body && typeof document.body.appendChild === 'function') {
        document.body.appendChild(el);
      }
      return el;
    }
    if (typeof global.Audio === 'function') {
      const el = new global.Audio();
      el.preload = 'none';
      el.loop = true;
      el.volume = 0;
      return el;
    }
    return null;
  }

  function tryApplySafeSeek(deck) {
    if (!deck || !deck.el || deck.seekFailed) return false;
    const reqSec = Number(deck.pendingSeekOffsetSec);
    if (!Number.isFinite(reqSec) || reqSec <= 0) {
      deck.pendingSeekOffsetSec = 0;
      return false;
    }
    const dur = Number(deck.el.duration);
    if (!Number.isFinite(dur) || dur <= 1.5) return false;
    const targetT = reqSec % dur;
    deck.pendingSeekOffsetSec = 0;
    // Skip tiny seeks near start or end to avoid unnecessary range requests on static CDNs
    if (targetT < 1.5 || targetT > dur - 2.0) return false;
    try {
      const sk = deck.el.seekable;
      if (!sk || sk.length === 0) return false;
      const skEnd = Number(sk.end(sk.length - 1));
      if (!Number.isFinite(skEnd) || skEnd < targetT + 0.5) return false;
      // Only seek when audio already has playable frames (`readyState >= 3`) or buffered range covers it;
      // otherwise let it play seamlessly from 0s instead of stalling on slow/non-Range CDN responses.
      const buf = deck.el.buffered;
      let bufCovers = false;
      if (buf && buf.length > 0) {
        for (let bi = 0; bi < buf.length; bi++) {
          if (buf.start(bi) <= targetT && buf.end(bi) >= targetT + 0.5) {
            bufCovers = true;
            break;
          }
        }
      }
      if (!bufCovers && deck.el.readyState < 3) return false;
      if (Math.abs((Number(deck.el.currentTime) || 0) - targetT) > 2.5) {
        deck.el.currentTime = targetT;
      }
      return true;
    } catch (_) {
      deck.seekFailed = true;
      return false;
    }
  }

  function attachDeckSeekListener(deck) {
    if (!deck || !deck.el || deck._seekBound || typeof deck.el.addEventListener !== 'function') return;
    deck._seekBound = true;
    deck.el.addEventListener('loadedmetadata', () => {
      deck.errorRetries = 0;
      if (deck.el.readyState >= 3) {
        tryApplySafeSeek(deck);
      }
    });
    deck.el.addEventListener('canplay', () => {
      deck.errorRetries = 0;
      deck.stalledSinceMs = 0;
      tryApplySafeSeek(deck);
      if (decks && decks[activeIdx] === deck && shouldPlayNow() && deck.el.paused) {
        safePlayDeck(deck);
      }
    });
    deck.el.addEventListener('playing', () => {
      deck.playPending = false;
      deck.errorRetries = 0;
      deck.stalledSinceMs = 0;
      deck.stallRecoveries = 0;
      deck.lastProgressMs = Date.now();
      deck.lastObservedTime = Number(deck.el.currentTime) || 0;
    });
    deck.el.addEventListener('stalled', () => {
      if (!deck.stalledSinceMs) deck.stalledSinceMs = Date.now();
    });
    deck.el.addEventListener('waiting', () => {
      if (!deck.stalledSinceMs) deck.stalledSinceMs = Date.now();
    });
    deck.el.addEventListener('error', () => {
      deck.playPending = false;
      if (!deck.src || !decks || decks[activeIdx] !== deck || !shouldPlayNow()) return;
      const retries = Number(deck.errorRetries || 0);
      if (retries >= 3) {
        // If a remote/shared broadcast track fails repeatedly in courtyard, fall back cleanly to default courtyard BGM
        if (isCourtyardMapNow()) {
          const defKey = resolveTrackKey('courtyard', getCurrentWingNow());
          const defTrack = TRACKS[defKey] || TRACKS['courtyard:cn'];
          if (defTrack && deck.src !== defTrack.src) {
            currentTrackKey = defKey;
            cueTrackSrc(defTrack.src, false, 0);
          }
        }
        return;
      }
      deck.errorRetries = retries + 1;
      const retrySrc = deck.src;
      const delayMs = 350 * deck.errorRetries;
      if (typeof global.setTimeout === 'function') {
        global.setTimeout(() => {
          if (!decks || decks[activeIdx] !== deck || deck.src !== retrySrc || !shouldPlayNow()) return;
          deck.pendingSeekOffsetSec = 0;
          deck.seekFailed = true;
          try {
            deck.el.src = retrySrc;
            if (typeof deck.el.load === 'function') deck.el.load();
          } catch (_) {}
          safePlayDeck(deck);
        }, delayMs);
      }
    });
  }

  function ensureDecks() {
    if (decks) {
      if (typeof document !== 'undefined' && document.body) {
        decks.forEach(d => {
          if (d.el && !d.el.parentNode && typeof document.body.appendChild === 'function') {
            try { document.body.appendChild(d.el); } catch (_) {}
          }
        });
      }
      return true;
    }
    const el0 = createAudioElement(0);
    const el1 = createAudioElement(1);
    if (!el0 || !el1) return false;
    decks = [
      { el: el0, src: '', fade: 0, playPending: false, playStartedAtMs: 0, playSeq: 0, errorRetries: 0, pendingSeekOffsetSec: 0, seekFailed: false, stalledSinceMs: 0, stallRecoveries: 0, lastProgressMs: 0, lastObservedTime: 0 },
      { el: el1, src: '', fade: 0, playPending: false, playStartedAtMs: 0, playSeq: 0, errorRetries: 0, pendingSeekOffsetSec: 0, seekFailed: false, stalledSinceMs: 0, stallRecoveries: 0, lastProgressMs: 0, lastObservedTime: 0 },
    ];
    decks.forEach(attachDeckSeekListener);
    if (typeof global.setInterval === 'function' && !envelopeTimer) {
      envelopeTimer = global.setInterval(stepEnvelope, TICK_MS);
    }
    return true;
  }

  function isExternalOfficeJukeboxPlaying() {
    if (global.OASIS_MVP_MODE) return false;
    try {
      if (global.OasisJukebox && typeof global.OasisJukebox.isPlaying === 'function' && global.OasisJukebox.isPlaying()) {
        return true;
      }
      if (global.OasisModules?.OfficeJukebox?.isPlaying?.()) {
        return true;
      }
    } catch (_) {}
    return false;
  }

  function shouldPlayNow() {
    return Boolean(!isGlobalBgmMuted() && unlocked && !bgmSuspendedUntilGesture && !isDocumentHidden() && !isExternalOfficeJukeboxPlaying());
  }

  function clearResumeArmTimer() {
    if (resumeArmTimer && typeof global.clearTimeout === 'function') {
      try { global.clearTimeout(resumeArmTimer); } catch (_) {}
    }
    resumeArmTimer = null;
  }

  function removeLegacyGachaAudioNodes() {
    if (typeof document === 'undefined' || typeof document.getElementById !== 'function') return;
    try {
      const legacy = document.getElementById('oasis-gacha-jjk-bgm-audio');
      if (legacy) {
        try { legacy.pause(); } catch (_) {}
        try { legacy.currentTime = 0; } catch (_) {}
        try { legacy.removeAttribute('src'); if (typeof legacy.load === 'function') legacy.load(); } catch (_) {}
        if (legacy.parentNode) legacy.parentNode.removeChild(legacy);
      }
    } catch (_) {}
  }

  function hardTeardownBgmDecks(opts) {
    const options = opts && typeof opts === 'object' ? opts : {};
    const suspend = options.suspendUntilGesture !== false;
    gachaBgmOverrideActive = false;
    gachaBgmOverrideUntilMs = 0;
    gachaActiveMode = '';

    if (decks) {
      for (let i = 0; i < decks.length; i++) {
        const deck = decks[i];
        if (!deck) continue;
        deck.playPending = false;
        deck.fade = 0;
        deck.src = '';
        deck.pendingSeekOffsetSec = 0;
        const el = deck.el;
        if (el) {
          try { el.pause(); } catch (_) {}
          try { el.currentTime = 0; } catch (_) {}
          try {
            if (typeof el.removeAttribute === 'function') el.removeAttribute('src');
            else el.src = '';
            if (typeof el.load === 'function') el.load();
          } catch (_) {}
          try {
            if (el.parentNode && typeof el.parentNode.removeChild === 'function') {
              el.parentNode.removeChild(el);
            }
          } catch (_) {}
        }
      }
      decks = null;
      activeIdx = 0;
    }

    removeLegacyGachaAudioNodes();

    if (typeof document !== 'undefined' && typeof document.querySelectorAll === 'function') {
      try {
        const allAudios = Array.from(document.querySelectorAll('audio') || []);
        for (const a of allAudios) {
          if (isPriorityUltSfxElement(a)) continue;
          try { a.pause(); } catch (_) {}
          try { a.currentTime = 0; } catch (_) {}
          const isBgmNode = Boolean(
            (typeof a.hasAttribute === 'function' && a.hasAttribute('data-oasis-bgm-deck')) ||
            a.id === 'oasis-gacha-jjk-bgm-audio'
          );
          if (isBgmNode) {
            try {
              if (typeof a.removeAttribute === 'function') a.removeAttribute('src');
              if (typeof a.load === 'function') a.load();
            } catch (_) {}
            try {
              if (a.parentNode && typeof a.parentNode.removeChild === 'function') {
                a.parentNode.removeChild(a);
              }
            } catch (_) {}
          }
        }
      } catch (_) {}
    }

    if (suspend) {
      bgmSuspendedUntilGesture = true;
      unlocked = false;
      disarmUnlockListeners();
      clearResumeArmTimer();
      if (typeof global.setTimeout === 'function') {
        resumeArmTimer = global.setTimeout(() => {
          resumeArmTimer = null;
          armUnlockListeners();
        }, 180);
      } else {
        armUnlockListeners();
      }
    }
  }

  function safePlayDeck(deck) {
    if (!deck || !deck.el || !deck.src) return;
    const now = Date.now();
    // Self-heal stuck `playPending` promises (> 2.8s) so a cancelled/slow CDN load never freezes BGM
    if (deck.playPending && deck.playStartedAtMs > 0 && now - deck.playStartedAtMs > 2800) {
      deck.playPending = false;
    }
    if (!deck.el.paused || deck.playPending) return;
    if (deck.el.error && Number(deck.errorRetries || 0) >= 3) return;
    const seq = (deck.playSeq = Number(deck.playSeq || 0) + 1);
    try {
      if (deck.el.preload === 'none') deck.el.preload = 'auto';
      deck.playPending = true;
      deck.playStartedAtMs = now;
      const p = deck.el.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          if (deck.playSeq === seq) {
            deck.playPending = false;
            deck.errorRetries = 0;
            deck.stalledSinceMs = 0;
            deck.lastProgressMs = Date.now();
            deck.lastObservedTime = Number(deck.el.currentTime) || 0;
            everUnlocked = true;
          }
        }).catch(err => {
          if (deck.playSeq === seq) {
            deck.playPending = false;
          }
          const errStr = String((err && (err.name || err.message)) || err || '');
          if (/NotAllowedError/i.test(errStr)) {
            unlocked = false;
            armUnlockListeners();
          }
        });
      } else {
        deck.playPending = false;
        deck.lastProgressMs = now;
        everUnlocked = true;
      }
    } catch (_) {
      if (deck.playSeq === seq) deck.playPending = false;
    }
  }

  function safePauseDeck(deck) {
    if (!deck || !deck.el) return;
    deck.playSeq = Number(deck.playSeq || 0) + 1;
    deck.playPending = false;
    try {
      if (!deck.el.paused) deck.el.pause();
    } catch (_) {}
  }

  function applySmoothCurve(t) {
    const c = Math.max(0, Math.min(1, t));
    return 0.5 - 0.5 * Math.cos(Math.PI * c);
  }

  function updateDuckGainState() {
    const now = Date.now();
    if (priorityDuckActive) {
      if (now < duckUntilMs) {
        duckGain = PRIORITY_SFX_DUCK_GAIN;
        return;
      }
      priorityDuckActive = false;
      duckUntilMs = 0;
      duckRampStartGain = duckGain;
      duckRampStartMs = now;
    }
    if (now < duckUntilMs) {
      const targetDuck = PRIORITY_SFX_DUCK_GAIN;
      duckGain += (targetDuck - duckGain) * 0.35;
      if (Math.abs(targetDuck - duckGain) < 0.004) duckGain = targetDuck;
      return;
    }
    if (duckRampStartMs > 0) {
      const elapsed = Math.max(0, now - duckRampStartMs);
      if (elapsed >= DUCK_RECOVERY_MS) {
        duckGain = 1.0;
        duckRampStartMs = 0;
      } else {
        const progress = applySmoothCurve(elapsed / DUCK_RECOVERY_MS);
        duckGain = duckRampStartGain + (1.0 - duckRampStartGain) * progress;
      }
      return;
    }
    if (duckGain < 1.0) {
      duckGain = Math.min(1.0, duckGain + (TICK_MS / DUCK_RECOVERY_MS) * 0.75);
      if (1.0 - duckGain < 0.004) duckGain = 1.0;
    }
  }

  function applyDeckVolumesImmediate() {
    if (!decks) return;
    for (let i = 0; i < decks.length; i++) {
      const deck = decks[i];
      if (!deck || !deck.el) continue;
      const shaped = applySmoothCurve(deck.fade);
      const targetVol = Math.max(0, Math.min(1, shaped * volume * duckGain));
      try {
        if (targetVol === 0 ? deck.el.volume !== 0 : Math.abs(deck.el.volume - targetVol) > 0.001) {
          deck.el.volume = targetVol;
        }
      } catch (_) {}
    }
  }

  function ensureDuckRampTimer() {
    if (duckRampTimer || typeof global.setInterval !== 'function') return;
    duckRampTimer = global.setInterval(() => {
      updateDuckGainState();
      applyDeckVolumesImmediate();
      if (!priorityDuckActive && Date.now() >= duckUntilMs && duckRampStartMs === 0 && duckGain >= 0.999) {
        duckGain = 1.0;
        if (typeof global.clearInterval === 'function') {
          try { global.clearInterval(duckRampTimer); } catch (_) {}
        }
        duckRampTimer = null;
      }
    }, 25);
  }

  function stepEnvelope() {
    updateDuckGainState();
    if (!decks) return;
    const dt = TICK_MS / 1000;
    const now = Date.now();
    const playingAllowed = shouldPlayNow();

    for (let i = 0; i < 2; i++) {
      const deck = decks[i];
      const isActive = i === activeIdx && playingAllowed && Boolean(deck.src);
      if (isActive) {
        if (deck.el.paused) {
          safePlayDeck(deck);
        } else {
          // Stall / frozen-playback watchdog: if active deck stops advancing > 3.2s (e.g. slow CDN range seek on courtyard switch),
          // recover seamlessly from t=0 or fall back to crisp local courtyard default BGM.
          const curT = Number(deck.el.currentTime) || 0;
          if (Math.abs(curT - (Number(deck.lastObservedTime) || 0)) > 0.015) {
            deck.lastObservedTime = curT;
            deck.lastProgressMs = now;
            deck.stalledSinceMs = 0;
          } else {
            if (!deck.lastProgressMs) deck.lastProgressMs = now;
            const stalledDurMs = deck.stalledSinceMs > 0 ? (now - deck.stalledSinceMs) : (now - deck.lastProgressMs);
            if (stalledDurMs > 3400 && (deck.el.readyState == null || deck.el.readyState < 3 || deck.stalledSinceMs > 0)) {
              const recCount = Number(deck.stallRecoveries || 0);
              if (recCount < 2) {
                deck.stallRecoveries = recCount + 1;
                deck.stalledSinceMs = 0;
                deck.lastProgressMs = now;
                deck.pendingSeekOffsetSec = 0;
                deck.seekFailed = true;
                deck.playPending = false;
                try {
                  deck.el.pause();
                  deck.el.currentTime = 0;
                  if (recCount === 1) {
                    const reloadSrc = deck.src;
                    deck.el.src = reloadSrc;
                    if (typeof deck.el.load === 'function') deck.el.load();
                  }
                } catch (_) {}
                safePlayDeck(deck);
              } else if (isCourtyardMapNow()) {
                const defKey = resolveTrackKey('courtyard', getCurrentWingNow());
                const defTrack = TRACKS[defKey] || TRACKS['courtyard:cn'];
                if (defTrack && deck.src !== defTrack.src) {
                  deck.stallRecoveries = 0;
                  currentTrackKey = defKey;
                  cueTrackSrc(defTrack.src, false, 0);
                } else {
                  deck.lastProgressMs = now;
                  deck.stalledSinceMs = 0;
                }
              } else {
                deck.lastProgressMs = now;
                deck.stalledSinceMs = 0;
              }
            }
          }
        }
        deck.fade = Math.min(1, deck.fade + dt / CROSSFADE_SEC);
      } else {
        const fadeOutDur = playingAllowed ? CROSSFADE_SEC : 0.18;
        deck.fade = Math.max(0, deck.fade - dt / fadeOutDur);
        if (!playingAllowed || deck.fade <= 0.001) {
          deck.fade = 0;
          safePauseDeck(deck);
        }
      }
      const shaped = applySmoothCurve(deck.fade);
      const targetVol = Math.max(0, Math.min(1, shaped * volume * duckGain));
      try {
        if (targetVol === 0 ? deck.el.volume !== 0 : Math.abs(deck.el.volume - targetVol) > 0.001) {
          deck.el.volume = targetVol;
        }
      } catch (_) {}
    }
  }

  function cueTrackSrc(nextSrc, crossfade, seekOffsetSecOpt) {
    if (!nextSrc || !ensureDecks()) return;
    const seekSec = Number.isFinite(Number(seekOffsetSecOpt)) && Number(seekOffsetSecOpt) > 0
      ? Number(seekOffsetSecOpt)
      : 0;
    const curDeck = decks[activeIdx];

    if (curDeck.src === nextSrc) {
      if (seekSec > 0 && curDeck.el && !curDeck.seekFailed) {
        curDeck.pendingSeekOffsetSec = seekSec;
        tryApplySafeSeek(curDeck);
      }
      if (shouldPlayNow()) safePlayDeck(curDeck);
      return;
    }

    // If current active deck has barely started fading in (rapid double-switch, e.g. Studio -> Courtyard -> Jukebox sync),
    // reuse current deck directly instead of ping-ponging back to the fading-out deck!
    const prevStillStarting = Boolean(curDeck.src && (curDeck.fade < 0.25 || curDeck.el.paused));
    const nextIdx = (curDeck.src && crossfade && !prevStillStarting) ? 1 - activeIdx : activeIdx;
    activeIdx = nextIdx;
    const inDeck = decks[activeIdx];
    inDeck.pendingSeekOffsetSec = seekSec;
    inDeck.seekFailed = false;
    inDeck.stalledSinceMs = 0;
    inDeck.stallRecoveries = 0;
    inDeck.lastProgressMs = Date.now();
    inDeck.lastObservedTime = 0;
    inDeck.playSeq = Number(inDeck.playSeq || 0) + 1;
    inDeck.playPending = false;
    inDeck.playStartedAtMs = 0;
    inDeck.errorRetries = 0;

    if (inDeck.src !== nextSrc) {
      safePauseDeck(inDeck);
      inDeck.src = nextSrc;
      inDeck.fade = 0.08;
      try {
        inDeck.el.volume = 0;
        inDeck.el.preload = 'auto';
        inDeck.el.src = nextSrc;
        if (typeof inDeck.el.load === 'function') inDeck.el.load();
      } catch (_) {}
    } else {
      inDeck.fade = Math.max(0.08, inDeck.fade || 0);
      try {
        inDeck.el.volume = 0;
        const dur = Number(inDeck.el.duration);
        if (seekSec > 0 && Number.isFinite(dur) && dur > 1.5 && inDeck.el.readyState >= 3) {
          tryApplySafeSeek(inDeck);
        } else {
          inDeck.el.currentTime = 0;
          inDeck.pendingSeekOffsetSec = 0;
        }
      } catch (_) {}
    }

    if (shouldPlayNow()) {
      safePlayDeck(inDeck);
    }
  }

  let pendingSceneMapId = '';
  let pendingSceneWingId = '';
  let pendingSceneUntilMs = 0;

  function isCourtyardMapNow() {
    const st = global.DioramaState && global.DioramaState.state;
    const activeTargetMap = (pendingSceneMapId && Date.now() < pendingSceneUntilMs)
      ? pendingSceneMapId
      : ((st && st.currentMap) || lastAutoMapId || '');
    const m = String(activeTargetMap).trim().toLowerCase();
    return m === 'courtyard';
  }

  function getCurrentWingNow() {
    const st = global.DioramaState && global.DioramaState.state;
    const activeTargetWing = (pendingSceneWingId && Date.now() < pendingSceneUntilMs)
      ? pendingSceneWingId
      : ((st && st.countryWing) || lastAutoWingId || jukeboxWingContext || 'cn');
    return normalizeWing(activeTargetWing);
  }

  function hasActiveSharedBroadcastForCurrentCourtyard() {
    if (!listenToSharedJukebox || !activeSharedBroadcast) return false;
    if (!isCourtyardMapNow()) return false;
    return normalizeWing(activeSharedBroadcast.wing) === getCurrentWingNow();
  }

  function resolveBroadcastPlayableSrc(jb) {
    if (!jb || typeof jb !== 'object') return '';
    if (jb.presetKey && TRACKS[jb.presetKey]) {
      return TRACKS[jb.presetKey].src;
    }
    const presetHit = jb.presetKey && JUKEBOX_TRACKS.find(t => t.id === jb.presetKey || t.trackKey === jb.presetKey);
    if (presetHit && TRACKS[presetHit.trackKey]) {
      return TRACKS[presetHit.trackKey].src;
    }
    const rawUrl = String(jb.audioUrl || '').trim();
    if (rawUrl && (/^https?:\/\//i.test(rawUrl) || /^data:audio\//i.test(rawUrl) || /^blob:/i.test(rawUrl) || rawUrl.startsWith('media/'))) {
      return rawUrl;
    }
    return '';
  }

  // ==========================================================================
  // Dual Reference Gacha BGM (`bgm_gacha_hall_ref` & `bgm_gacha_summon_ref`)
  // Single BGM Owner & Zero-Leak Hard Teardown (`Bug 1` + `Req 4`)
  // ==========================================================================
  function playGachaHallBgm() {
    bgmSuspendedUntilGesture = false;
    clearResumeArmTimer();
    removeLegacyGachaAudioNodes();
    gachaActiveMode = 'hall';
    gachaBgmOverrideActive = true;
    gachaBgmOverrideUntilMs = Date.now() + 4500;
    if (!isDocumentHidden() && !isGlobalBgmMuted()) {
      unlocked = true;
      disarmUnlockListeners();
    }
    const hadPrevious = Boolean(currentTrackKey && decks);
    currentTrackKey = 'gacha_hall';
    const track = TRACKS.gacha_hall;
    cueTrackSrc(track.src, hadPrevious, 0);
    if (shouldPlayNow() && decks && decks[activeIdx]) {
      decks[activeIdx].fade = Math.max(decks[activeIdx].fade, 0.35);
      stepEnvelope();
      safePlayDeck(decks[activeIdx]);
    }
    renderPill();
    if (jukeboxModalOpen) updateJukeboxDynamicRegions();
    return true;
  }

  function playGachaSummonBgm() {
    bgmSuspendedUntilGesture = false;
    clearResumeArmTimer();
    removeLegacyGachaAudioNodes();
    gachaActiveMode = 'summon';
    gachaBgmOverrideActive = true;
    gachaBgmOverrideUntilMs = Date.now() + 10 * 60 * 1000;
    if (!isDocumentHidden() && !isGlobalBgmMuted()) {
      unlocked = true;
      disarmUnlockListeners();
    }
    const hadPrevious = Boolean(currentTrackKey && decks);
    currentTrackKey = 'gacha_summon';
    const track = TRACKS.gacha_summon || TRACKS.gacha_hall;
    cueTrackSrc(track.src, hadPrevious, 0);
    if (shouldPlayNow() && decks && decks[activeIdx]) {
      decks[activeIdx].fade = Math.max(decks[activeIdx].fade, 0.35);
      stepEnvelope();
      safePlayDeck(decks[activeIdx]);
    }
    renderPill();
    if (jukeboxModalOpen) updateJukeboxDynamicRegions();
    return true;
  }

  function resumeCurrentMapTrackSmoothly() {
    const st = global.DioramaState && global.DioramaState.state;
    const mapNow = String((st && st.currentMap) || lastAutoMapId || 'studio').trim().toLowerCase();
    const wingNow = normalizeWing((st && st.countryWing) || lastAutoWingId || 'cn');
    lastAutoMapId = mapNow;
    lastAutoWingId = wingNow;
    bgmSuspendedUntilGesture = false;
    clearResumeArmTimer();

    if (customLocalPreview && customLocalPreview.audioUrl) {
      if (unlocked && !isGlobalBgmMuted()) {
        cueTrackSrc(customLocalPreview.audioUrl, true, 0);
      }
      return;
    }
    if (manualTrackKey && TRACKS[manualTrackKey]) {
      currentTrackKey = manualTrackKey;
      if (unlocked && !isGlobalBgmMuted()) {
        cueTrackSrc(TRACKS[manualTrackKey].src, true, 0);
      }
      return;
    }
    if (mapNow === 'gacha_hall') {
      playGachaHallBgm();
      return;
    }
    if (hasActiveSharedBroadcastForCurrentCourtyard()) {
      const sharedSrc = resolveBroadcastPlayableSrc(activeSharedBroadcast);
      if (sharedSrc) {
        const offsetSec = activeSharedBroadcast.startedAtMs > 0
          ? Math.max(0, (Date.now() - activeSharedBroadcast.startedAtMs) / 1000)
          : 0;
        if (unlocked && !isGlobalBgmMuted()) {
          cueTrackSrc(sharedSrc, true, offsetSec);
        }
        return;
      }
    }
    const nextKey = resolveTrackKey(mapNow, wingNow);
    currentTrackKey = nextKey;
    const nextTrack = TRACKS[nextKey] || TRACKS['studio:cn'];
    if (unlocked && !isGlobalBgmMuted()) {
      cueTrackSrc(nextTrack.src, Boolean(decks), 0);
      if (decks && decks[activeIdx]) {
        decks[activeIdx].fade = Math.max(decks[activeIdx].fade, 0.28);
        stepEnvelope();
        safePlayDeck(decks[activeIdx]);
      }
    }
  }

  function pauseMatchingGachaDecksImmediate(pattern) {
    if (!decks) return;
    for (let i = 0; i < decks.length; i++) {
      const d = decks[i];
      if (!d || !d.el) continue;
      const curS = String(d.src || d.el.src || '');
      if (pattern.test(curS)) {
        d.fade = 0;
        d.src = '';
        safePauseDeck(d);
        try {
          d.el.volume = 0;
          if (typeof d.el.removeAttribute === 'function') d.el.removeAttribute('src');
          else d.el.src = '';
          if (typeof d.el.load === 'function') d.el.load();
        } catch (_) {}
      }
    }
  }

  function stopGachaSummonBgm() {
    removeLegacyGachaAudioNodes();
    pauseMatchingGachaDecksImmediate(/bgm_gacha_summon|bgm_gacha_jjk/i);
    gachaBgmOverrideActive = false;
    gachaBgmOverrideUntilMs = 0;
    if (gachaActiveMode === 'summon') gachaActiveMode = '';
    if (isDocumentHidden()) {
      hardTeardownBgmDecks({ suspendUntilGesture: true });
      const st = global.DioramaState && global.DioramaState.state;
      lastAutoMapId = String((st && st.currentMap) || lastAutoMapId || 'studio').trim().toLowerCase();
      lastAutoWingId = normalizeWing((st && st.countryWing) || lastAutoWingId || 'cn');
      currentTrackKey = resolveTrackKey(lastAutoMapId, lastAutoWingId);
      renderPill();
      return true;
    }
    resumeCurrentMapTrackSmoothly();
    renderPill();
    if (jukeboxModalOpen) updateJukeboxDynamicRegions();
    return true;
  }

  function stopGachaHallBgm() {
    removeLegacyGachaAudioNodes();
    pauseMatchingGachaDecksImmediate(/bgm_gacha_hall|bgm_gacha_summon|bgm_gacha_jjk/i);
    gachaBgmOverrideActive = false;
    gachaBgmOverrideUntilMs = 0;
    gachaActiveMode = '';
    if (isDocumentHidden()) {
      hardTeardownBgmDecks({ suspendUntilGesture: true });
      const st = global.DioramaState && global.DioramaState.state;
      lastAutoMapId = String((st && st.currentMap) || lastAutoMapId || 'studio').trim().toLowerCase();
      lastAutoWingId = normalizeWing((st && st.countryWing) || lastAutoWingId || 'cn');
      currentTrackKey = resolveTrackKey(lastAutoMapId, lastAutoWingId);
      renderPill();
      return true;
    }
    resumeCurrentMapTrackSmoothly();
    renderPill();
    if (jukeboxModalOpen) updateJukeboxDynamicRegions();
    return true;
  }

  function syncToCurrentMap() {
    const st = global.DioramaState && global.DioramaState.state;
    const mapNow = (st && st.currentMap) || lastAutoMapId || 'studio';
    const wingNow = (st && st.countryWing) || lastAutoWingId || 'cn';
    setScene(mapNow, wingNow);
    return currentTrackKey;
  }

  function setScene(mapId, wingId) {
    const prevMap = lastAutoMapId;
    const prevWing = lastAutoWingId;
    lastAutoMapId = String(mapId || 'studio').trim().toLowerCase();
    lastAutoWingId = normalizeWing(wingId || 'cn');
    pendingSceneMapId = lastAutoMapId;
    pendingSceneWingId = lastAutoWingId;
    pendingSceneUntilMs = Date.now() + 900;

    if (isDocumentHidden()) {
      hiddenResumeArmed = Boolean((unlocked || everUnlocked) && !isGlobalBgmMuted());
      hardTeardownBgmDecks({ suspendUntilGesture: true });
      currentTrackKey = resolveTrackKey(lastAutoMapId, lastAutoWingId);
      renderPill();
      return;
    }

    // If user entered a courtyard or switched courtyard wing, trigger immediate Jukebox sync check
    if (lastAutoMapId === 'courtyard' && (prevMap !== 'courtyard' || prevWing !== lastAutoWingId)) {
      if (activeSharedBroadcast && normalizeWing(activeSharedBroadcast.wing) !== lastAutoWingId) {
        activeSharedBroadcast = null;
      }
      pollCourtyardJukeboxOnce(lastAutoWingId);
    }

    // Respect local preview or manual Gramophone lock FIRST (never let map/gacha sync kill a user's chosen vinyl!)
    if (customLocalPreview && customLocalPreview.audioUrl) {
      if (unlocked && !isGlobalBgmMuted()) {
        const curSrc = decks && decks[activeIdx] ? decks[activeIdx].src : '';
        if (curSrc !== customLocalPreview.audioUrl) {
          cueTrackSrc(customLocalPreview.audioUrl, false, 0);
        }
      }
      return;
    }
    if (manualTrackKey && TRACKS[manualTrackKey]) {
      currentTrackKey = manualTrackKey;
      if (unlocked && !isGlobalBgmMuted()) {
        const curSrc = decks && decks[activeIdx] ? decks[activeIdx].src : '';
        if (curSrc !== TRACKS[manualTrackKey].src) {
          cueTrackSrc(TRACKS[manualTrackKey].src, false, 0);
        }
      }
      return;
    }

    // Leaving `gacha_hall` or closing Gacha when switching maps -> smoothly transition to new map's BGM!
    const wasPlayingGachaBgm = (
      prevMap === 'gacha_hall' ||
      gachaActiveMode === 'hall' ||
      gachaActiveMode === 'summon'
    );
    if (lastAutoMapId !== 'gacha_hall' && wasPlayingGachaBgm) {
      if (isGachaOverlayVisible()) {
        return;
      }
      removeLegacyGachaAudioNodes();
      gachaActiveMode = '';
      gachaBgmOverrideActive = false;
      gachaBgmOverrideUntilMs = 0;
      bgmSuspendedUntilGesture = false;
    }

    // Entering `gacha_hall` freshly when no summon modal is covering it -> play Gacha Hall Jazzy Piano & Flute BGM
    if (lastAutoMapId === 'gacha_hall') {
      gachaBgmOverrideActive = false;
      if (isGachaOverlayVisible() && currentTrackKey === 'gacha_summon') {
        return;
      }
      if (prevMap !== 'gacha_hall' || currentTrackKey !== 'gacha_hall') {
        playGachaHallBgm();
        return;
      }
    } else if (gachaBgmOverrideActive) {
      if (Date.now() < gachaBgmOverrideUntilMs && isGachaOverlayVisible()) {
        return;
      }
      gachaBgmOverrideActive = false;
      gachaBgmOverrideUntilMs = 0;
      gachaActiveMode = '';
    }

    if (bgmSuspendedUntilGesture) {
      if (everUnlocked && !isGlobalBgmMuted()) {
        bgmSuspendedUntilGesture = false;
        unlocked = true;
      } else {
        const nextSuspendedKey = resolveTrackKey(lastAutoMapId, lastAutoWingId);
        if (currentTrackKey !== nextSuspendedKey) {
          currentTrackKey = nextSuspendedKey;
          renderPill();
          if (jukeboxModalOpen) updateJukeboxDynamicRegions();
        }
        return;
      }
    }

    // Respect active multiplayer Courtyard DJ broadcast while inside that courtyard (unless opted out!)
    if (hasActiveSharedBroadcastForCurrentCourtyard()) {
      const sharedSrc = resolveBroadcastPlayableSrc(activeSharedBroadcast);
      if (sharedSrc) {
        const offsetSec = activeSharedBroadcast.startedAtMs > 0
          ? Math.max(0, (Date.now() - activeSharedBroadcast.startedAtMs) / 1000)
          : 0;
        cueTrackSrc(sharedSrc, Boolean(currentTrackKey), offsetSec);
        currentTrackKey = activeSharedBroadcast.presetKey && TRACKS[activeSharedBroadcast.presetKey]
          ? activeSharedBroadcast.presetKey
          : resolveTrackKey(lastAutoMapId, lastAutoWingId);
        renderPill();
        return;
      }
    }

    const nextKey = resolveTrackKey(lastAutoMapId, lastAutoWingId);
    const curDeckSrc = decks && decks[activeIdx] ? decks[activeIdx].src : '';
    const nextTrack = TRACKS[nextKey] || TRACKS['studio:cn'];
    if (nextKey === currentTrackKey && curDeckSrc === nextTrack.src) return;

    const hadPrevious = Boolean(currentTrackKey && decks);
    currentTrackKey = nextKey;
    if (unlocked && !isGlobalBgmMuted()) {
      cueTrackSrc(nextTrack.src, hadPrevious, 0);
    }
    renderPill();
    if (jukeboxModalOpen) updateJukeboxDynamicRegions();
  }

  function ensureHostAudioUnmutedOnExplicitPlay() {
    try {
      if (global.DioramaState && typeof global.DioramaState.isAudioMuted === 'function' && global.DioramaState.isAudioMuted()) {
        if (typeof global.DioramaState.setAudioMuted === 'function') {
          global.DioramaState.setAudioMuted(false, { silent: true });
        } else if (typeof global.DioramaState.toggleAudioMuted === 'function') {
          global.DioramaState.toggleAudioMuted(false, { silent: true });
        }
      }
    } catch (_) {}
  }

  function selectManualTrack(jukeboxIdOrTrackKey) {
    const raw = String(jukeboxIdOrTrackKey || '').trim();
    if (!raw) return false;
    const jbHit = JUKEBOX_TRACKS.find(item => (
      item.id === raw ||
      item.trackKey === raw ||
      (TRACKS[item.trackKey] && TRACKS[item.trackKey].src.includes(raw))
    ));
    let nextKey = jbHit ? jbHit.trackKey : (TRACKS[raw] ? raw : '');
    if (!nextKey) {
      const matchedTrackEntry = Object.keys(TRACKS).find(k => TRACKS[k].src.includes(raw));
      if (matchedTrackEntry) nextKey = matchedTrackEntry;
    }
    if (!nextKey || !TRACKS[nextKey]) return false;

    bgmSuspendedUntilGesture = false;
    clearResumeArmTimer();
    unlocked = true;
    everUnlocked = true;
    disarmUnlockListeners();
    customLocalPreview = null;
    if (!enabled) {
      enabled = true;
      savePrefs();
    }
    ensureHostAudioUnmutedOnExplicitPlay();
    const hadPrevious = Boolean(currentTrackKey && decks);
    manualTrackKey = nextKey;
    currentTrackKey = nextKey;
    const track = TRACKS[nextKey];
    cueTrackSrc(track.src, hadPrevious, 0);
    if (decks && decks[activeIdx]) {
      decks[activeIdx].fade = Math.max(decks[activeIdx].fade, 0.35);
      stepEnvelope();
      safePlayDeck(decks[activeIdx]);
    }
    renderPill();
    if (jukeboxModalOpen) updateJukeboxDynamicRegions();
    return true;
  }

  function clearManualOverride() {
    manualTrackKey = '';
    customLocalPreview = null;
    const st = global.DioramaState && global.DioramaState.state;
    const mapNow = (st && st.currentMap) || lastAutoMapId || 'studio';
    const wingNow = normalizeWing((st && st.countryWing) || lastAutoWingId || 'cn');

    if (String(mapNow).toLowerCase() === 'courtyard' && listenToSharedJukebox && activeSharedBroadcast && normalizeWing(activeSharedBroadcast.wing) === wingNow) {
      const sharedSrc = resolveBroadcastPlayableSrc(activeSharedBroadcast);
      if (sharedSrc) {
        const offsetSec = activeSharedBroadcast.startedAtMs > 0
          ? Math.max(0, (Date.now() - activeSharedBroadcast.startedAtMs) / 1000)
          : 0;
        cueTrackSrc(sharedSrc, true, offsetSec);
        renderPill();
        if (jukeboxModalOpen) updateJukeboxDynamicRegions();
        return currentTrackKey;
      }
    }

    const nextKey = resolveTrackKey(mapNow, wingNow);
    const hadPrevious = Boolean(currentTrackKey);
    currentTrackKey = nextKey;
    const track = TRACKS[currentTrackKey] || TRACKS['studio:cn'];
    cueTrackSrc(track.src, hadPrevious, 0);
    renderPill();
    if (jukeboxModalOpen) updateJukeboxDynamicRegions();
    return currentTrackKey;
  }

  // ==========================================================================
  // Item 7: Opt-Out Toggle (`📻 跟随庭院同事点歌` ↔ `🛡️ 不听他人点歌 · 只听默认音乐`)
  // ==========================================================================
  function setListenToSharedJukebox(nextVal) {
    listenToSharedJukebox = Boolean(nextVal);
    saveOptOutPref();

    const st = global.DioramaState && global.DioramaState.state;
    const mapNow = (st && st.currentMap) || lastAutoMapId || 'courtyard';
    const wingNow = normalizeWing((st && st.countryWing) || lastAutoWingId || jukeboxWingContext || 'cn');

    if (!listenToSharedJukebox) {
      // Immediately stop remote DJ audio & play the courtyard/map's default BGM!
      customLocalPreview = null;
      manualTrackKey = '';
      const defKey = resolveTrackKey(mapNow, wingNow);
      currentTrackKey = defKey;
      const defTrack = TRACKS[defKey] || TRACKS['courtyard:cn'];
      cueTrackSrc(defTrack.src, true, 0);
    } else {
      // Opted back IN: immediately resume active courtyard broadcast if present, and poll server
      if (String(mapNow).toLowerCase() === 'courtyard') {
        if (activeSharedBroadcast && normalizeWing(activeSharedBroadcast.wing) === wingNow) {
          applyRemoteJukeboxBroadcast(activeSharedBroadcast, { forceReapply: true });
        } else {
          pollCourtyardJukeboxOnce(wingNow);
        }
      }
    }

    renderPill();
    if (jukeboxModalOpen) updateJukeboxDynamicRegions();
    return listenToSharedJukebox;
  }

  function toggleListenToSharedJukebox() {
    return setListenToSharedJukebox(!listenToSharedJukebox);
  }

  // ==========================================================================
  // Item 7: Smart QQ Music Share Parser + iTunes Search + Multiplayer Sync
  // ==========================================================================
  function extractSongQueryFromInput(rawInput) {
    const raw = String(rawInput || '').trim();
    if (!raw) return { kind: 'empty', query: '', directUrl: '' };

    // 1. Direct playable audio stream URL (.mp3/.m4a/.aac/.ogg/.wav) or data:audio/
    if (/^data:audio\//i.test(raw) || /^https?:\/\/[^\s]+\.(mp3|m4a|aac|ogg|wav|webm)(\?[^\s]*)?$/i.test(raw)) {
      const cleanName = decodeURIComponent(raw.split('?')[0].split('/').pop() || '在线直链音频')
        .replace(/\.(mp3|m4a|aac|ogg|wav|webm)$/i, '')
        .slice(0, 48);
      return { kind: 'direct_url', query: cleanName || '在线直链音乐', directUrl: raw };
    }

    // 2. Extract《Song》and surrounding Artist from QQ Music / NetEase / Apple Music share copy
    // e.g. `周杰伦《晴天》 https://c6.y.qq.com/base/fcgi-bin/u?__=abc @QQ音乐`
    // e.g. `分享林俊杰的单曲《江南》(来自@QQ音乐) https://y.qq.com/...`
    let songTitle = '';
    const bracketMatch = raw.match(/《([^》]{1,60})》/) || raw.match(/「([^」]{1,60})」/);
    if (bracketMatch && bracketMatch[1]) {
      songTitle = bracketMatch[1].trim();
    }

    // Try extracting query params if URL contains songname/title/artist
    let urlParamHint = '';
    const urlMatches = raw.match(/https?:\/\/[^\s]+/gi) || [];
    for (const u of urlMatches) {
      try {
        const uo = new URL(u);
        const sn = uo.searchParams.get('songname') || uo.searchParams.get('title') || uo.searchParams.get('keyword') || uo.searchParams.get('w') || '';
        const ar = uo.searchParams.get('singer') || uo.searchParams.get('artist') || '';
        if (sn || ar) urlParamHint = `${ar} ${sn}`.trim();
      } catch (_) {}
    }

    const stripped = raw
      .replace(/https?:\/\/[^\s]+/gi, ' ')
      .replace(/[@＠]\s*(QQ音乐|网易云音乐|汽水音乐|酷狗音乐|酷我音乐|Apple\s*Music)/gi, ' ')
      .replace(/[\(（][^\)）]*(QQ音乐|网易云|分享自|来自)[^\)）]*[\)）]/gi, ' ')
      .replace(/分享\s*([^\s《》「」]{1,24})\s*的\s*(单曲|歌曲|专辑|歌单)/g, '$1 ')
      .replace(/[《》「」【】\[\]]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    if (songTitle) {
      const artistPart = stripped.replace(songTitle, ' ').replace(/\s+/g, ' ').trim();
      const combined = `${songTitle} ${artistPart}`.trim();
      return {
        kind: 'search',
        songHint: songTitle,
        artistHint: artistPart,
        query: combined.slice(0, 72),
        isQqShare: /qq\.com|QQ音乐/i.test(raw),
      };
    }

    const finalQuery = (stripped || urlParamHint).trim();
    if (!finalQuery && /qq\.com/i.test(raw)) {
      return {
        kind: 'qq_bare_url',
        query: '',
        isQqShare: true,
      };
    }

    return {
      kind: 'search',
      query: finalQuery.slice(0, 72),
      isQqShare: /qq\.com|QQ音乐/i.test(raw),
    };
  }

  async function fetchItunesRegion(term, countryCode) {
    if (typeof global.fetch !== 'function') return [];
    const ac = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const tid = ac ? setTimeout(() => { try { ac.abort(); } catch (_) {} }, 5200) : null;
    try {
      const url = `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&country=${countryCode}&entity=song&limit=6`;
      const resp = await global.fetch(url, {
        method: 'GET',
        signal: ac ? ac.signal : undefined,
      });
      if (!resp || !resp.ok) return [];
      const data = await resp.json();
      if (!data || !Array.isArray(data.results)) return [];
      return data.results
        .filter(r => r && r.previewUrl)
        .map(r => ({
          trackId: `itunes_${r.trackId || Math.random().toString(36).slice(2, 8)}`,
          title: String(r.trackName || term).slice(0, 80),
          artist: String(r.artistName || '').slice(0, 60),
          album: String(r.collectionName || '').slice(0, 60),
          coverUrl: String(r.artworkUrl100 || '').replace('100x100bb', '200x200bb'),
          audioUrl: String(r.previewUrl || ''),
          presetKey: '',
          sourceTag: `256kbps AAC · ${countryCode}`,
        }));
    } catch (_) {
      return [];
    } finally {
      if (tid) clearTimeout(tid);
    }
  }

  async function searchCourtyardSongs(rawInput) {
    const parsed = extractSongQueryFromInput(rawInput);
    if (parsed.kind === 'empty') {
      return { ok: false, message: tr('请输入歌名、歌手或粘贴 QQ 音乐分享文本～', 'Enter a song/artist or paste a QQ Music share text~', '曲名・歌手名またはQQ音楽シェア文を入力してください～'), results: [] };
    }
    if (parsed.kind === 'qq_bare_url') {
      return {
        ok: false,
        message: tr(
          '识别到纯短链：请粘贴完整分享文案（如「周杰伦《晴天》 https://c6.y.qq.com/...」）或直接输入歌名歌手即可搜歌！',
          'Bare short link detected: paste full share text (with song title) or type song/artist name directly!',
          'URLのみ検出されました：曲名付きのシェア文を貼るか、曲名・歌手名を直接入力してください！'
        ),
        results: [],
      };
    }
    if (parsed.kind === 'direct_url') {
      const directItem = {
        trackId: `url_${Date.now().toString(36)}`,
        title: parsed.query || '在线音频直链',
        artist: 'URL Direct Stream',
        coverUrl: '',
        audioUrl: parsed.directUrl,
        presetKey: '',
        sourceTag: 'Audio Stream URL',
      };
      return {
        ok: true,
        message: tr('✅ 已识别音频直链，可直接试听或同步广播给全院同事！', '✅ Direct audio stream ready to preview or broadcast!', '✅ 音声URLを認識しました！試聴・全員同期が可能です！'),
        results: [directItem],
      };
    }

    const q = parsed.query;
    const hasKana = /[\u3040-\u30ff]/.test(q);
    const regions = hasKana ? ['JP', 'CN', 'US'] : ['CN', 'US', 'JP'];
    const seenUrls = new Set();
    const merged = [];

    for (const reg of regions) {
      const list = await fetchItunesRegion(q, reg);
      for (const item of list) {
        if (!seenUrls.has(item.audioUrl)) {
          seenUrls.add(item.audioUrl);
          merged.push(item);
        }
        if (merged.length >= 6) break;
      }
      if (merged.length >= 6) break;
    }

    if (merged.length > 0) {
      return {
        ok: true,
        query: q,
        message: parsed.isQqShare
          ? tr(`🎶 已从 QQ 音乐分享提取「${q}」，找到 ${merged.length} 首高清可播音源！`, `🎶 Extracted "${q}" from QQ Music share — ${merged.length} streams ready!`, `🎶 QQ音楽シェアから「${q}」を抽出し、${merged.length}曲見つかりました！`)
          : tr(`🎶 搜索「${q}」找到 ${merged.length} 首 256kbps 高清试听曲目！`, `🎶 Found ${merged.length} playable AAC tracks for "${q}"!`, `🎶 「${q}」で${merged.length}件の高音質プレビューが見つかりました！`),
        results: merged,
      };
    }

    // Graceful offline / intranet fallback matching built-in studio & anime records
    const qLower = q.toLowerCase();
    const localMatches = JUKEBOX_TRACKS.filter(item =>
      item.nameZh.toLowerCase().includes(qLower) ||
      item.nameEn.toLowerCase().includes(qLower) ||
      item.subZh.toLowerCase().includes(qLower)
    ).slice(0, 4);
    const fallbackPool = (localMatches.length > 0 ? localMatches : JUKEBOX_TRACKS.slice(0, 3)).map(item => ({
      trackId: item.id,
      title: item.nameZh,
      artist: item.subZh,
      coverUrl: '',
      audioUrl: TRACKS[item.trackKey].src,
      presetKey: item.trackKey,
      sourceTag: '绿洲内置无损实录',
    }));

    return {
      ok: true,
      offlineFallback: true,
      query: q,
      message: tr(
        `📡 当前网络未连接外网曲库，已为你匹配绿洲内置实录唱片（也可选择本地 .mp3/.m4a 文件点播）`,
        `📡 External music search unreachable — matched Oasis built-in studio records (or pick a local audio file)`,
        `📡 外部検索に接続できないため、内蔵スタジオ音源を表示しています（ローカル音声ファイルも選択可能）`
      ),
      results: fallbackPool,
    };
  }

  function previewCandidateLocally(cand) {
    if (!cand) return false;
    bgmSuspendedUntilGesture = false;
    clearResumeArmTimer();
    unlocked = true;
    everUnlocked = true;
    disarmUnlockListeners();
    if (!enabled) {
      enabled = true;
      savePrefs();
    }
    ensureHostAudioUnmutedOnExplicitPlay();
    djSelectedCandidate = cand;
    const src = cand.localBlobUrl || cand.audioUrl || (cand.presetKey && TRACKS[cand.presetKey] ? TRACKS[cand.presetKey].src : '');
    if (!src) return false;
    customLocalPreview = {
      title: cand.title || '试听曲目',
      artist: cand.artist || '',
      coverUrl: cand.coverUrl || '',
      audioUrl: src,
    };
    cueTrackSrc(src, true, 0);
    if (decks && decks[activeIdx]) {
      safePlayDeck(decks[activeIdx]);
    }
    renderPill();
    if (jukeboxModalOpen) updateJukeboxDynamicRegions();
    return true;
  }

  // Encode local audio file into compact < 138KB Opus/dataURL clip when browser supports WebAudio + MediaRecorder
  function readFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      const fr = new FileReader();
      fr.onload = () => {
        const rawUrl = String(fr.result || '');
        // Normalize MIME params (e.g. `data:audio/webm;codecs=opus;base64,...` -> `data:audio/webm;base64,...`)
        const normalized = rawUrl.replace(/^data:(audio\/[A-Za-z0-9.+_-]+)(?:;[^;,]+)*;base64,/, 'data:$1;base64,');
        resolve(normalized);
      };
      fr.onerror = () => reject(new Error('file_read_error'));
      fr.readAsDataURL(file);
    });
  }

  async function transcodeCompactAudioClip(file) {
    try {
      if (file.size <= MAX_SYNC_CLIP_BYTES) {
        const directDataUrl = await readFileAsDataUrl(file);
        if (directDataUrl.length <= MAX_SYNC_CLIP_BYTES * 1.38) {
          return directDataUrl;
        }
      }
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx || typeof global.MediaRecorder !== 'function') return '';
      const mime = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus'].find(m => {
        try { return global.MediaRecorder.isTypeSupported(m); } catch (_) { return false; }
      });
      if (!mime) return '';

      const arrayBuf = await file.arrayBuffer();
      const ctx = new AudioCtx();
      let decoded = null;
      try {
        decoded = await ctx.decodeAudioData(arrayBuf.slice(0));
      } catch (_) {
        try { ctx.close(); } catch (_) {}
        return '';
      }
      // Capture a crisp ~18s snippet at 24kbps Opus (< 65KB base64!) for fast cloud broadcast
      const clipSec = Math.min(18, Math.max(4, decoded.duration || 12));
      const dest = ctx.createMediaStreamDestination();
      const srcNode = ctx.createBufferSource();
      srcNode.buffer = decoded;
      srcNode.connect(dest);

      const chunks = [];
      const rec = new global.MediaRecorder(dest.stream, {
        mimeType: mime,
        audioBitsPerSecond: 24000,
      });
      const donePromise = new Promise(resolve => {
        rec.ondataavailable = ev => {
          if (ev.data && ev.data.size > 0) chunks.push(ev.data);
        };
        rec.onstop = () => resolve();
      });
      rec.start();
      srcNode.start(0, 0, clipSec);
      await new Promise(r => setTimeout(r, Math.min(2600, Math.round(clipSec * 1000))));
      try {
        if (rec.state !== 'inactive') rec.stop();
        srcNode.stop();
      } catch (_) {}
      await donePromise;
      try { ctx.close(); } catch (_) {}

      if (!chunks.length) return '';
      const outBlob = new Blob(chunks, { type: mime });
      if (outBlob.size > MAX_SYNC_CLIP_BYTES) return '';
      return await readFileAsDataUrl(outBlob);
    } catch (_) {
      return '';
    }
  }

  async function handleLocalAudioFilePicked(file) {
    if (!file) return null;
    const cleanTitle = String(file.name || '本地分享音乐')
      .replace(/\.(mp3|m4a|wav|ogg|aac|webm|flac)$/i, '')
      .slice(0, 64) || '本地音乐';
    const localBlobUrl = (global.URL && typeof global.URL.createObjectURL === 'function')
      ? global.URL.createObjectURL(file)
      : '';

    djSearchLoading = true;
    djSearchStatusKind = 'info';
    djSearchStatusMsg = tr(
      `🎵 正在加载本地音频《${cleanTitle}》并生成轻量联机片段...`,
      `🎵 Loading local file "${cleanTitle}" & preparing compact sync clip...`,
      `🎵 ローカル音声「${cleanTitle}」を読み込み中...`
    );
    if (jukeboxModalOpen) updateJukeboxDynamicRegions();

    let compactDataUrl = '';
    if (file.size <= MAX_SYNC_CLIP_BYTES) {
      try { compactDataUrl = await readFileAsDataUrl(file); } catch (_) {}
    } else {
      compactDataUrl = await transcodeCompactAudioClip(file);
    }

    const fallbackPreset = resolveTrackKey('courtyard', getCurrentWingNow());
    const cand = {
      trackId: `local_${Date.now().toString(36)}`,
      title: cleanTitle,
      artist: tr('本地音频点播', 'Local Audio DJ', 'ローカル音源DJ'),
      coverUrl: '',
      audioUrl: compactDataUrl || (TRACKS[fallbackPreset] ? TRACKS[fallbackPreset].src : ''),
      localBlobUrl: localBlobUrl || compactDataUrl,
      presetKey: compactDataUrl ? '' : fallbackPreset,
      sourceTag: compactDataUrl ? '本地原声联机流' : '本地全曲 + 庭院伴奏同步',
    };

    djSearchLoading = false;
    djSearchResults = [cand].concat(djSearchResults.slice(0, 5));
    previewCandidateLocally(cand);
    djSearchStatusKind = 'ok';
    djSearchStatusMsg = tr(
      `✅ 已载入《${cleanTitle}》！点击右侧「📡 同步点播给全院同事」即可全院广播！`,
      `✅ Loaded "${cleanTitle}"! Click "📡 Broadcast to Courtyard" to share with peers!`,
      `✅ 「${cleanTitle}」を読み込みました！「📡 庭園の仲間に同期放送」で共有できます！`
    );
    if (jukeboxModalOpen) updateJukeboxDynamicRegions();
    return cand;
  }

  function ensureJukeboxBroadcastChannel() {
    if (jukeboxBcChannel || typeof global.BroadcastChannel !== 'function') return jukeboxBcChannel;
    try {
      jukeboxBcChannel = new global.BroadcastChannel('oasis_worldtree_coop_v1');
      jukeboxBcChannel.addEventListener('message', evt => {
        const msg = evt && evt.data;
        if (!msg || msg.type !== 'courtyard_jukebox' || !msg.jukebox) return;
        if (!isCourtyardMapNow()) return;
        if (normalizeWing(msg.jukebox.wing) !== getCurrentWingNow()) return;
        applyRemoteJukeboxBroadcast(msg.jukebox);
      });
    } catch (_) {
      jukeboxBcChannel = null;
    }
    return jukeboxBcChannel;
  }

  async function broadcastCourtyardJukebox(trackInput) {
    if (!trackInput || typeof trackInput !== 'object') return { ok: false };
    const wing = normalizeWing(trackInput.wing || jukeboxWingContext || getCurrentWingNow());
    const presetKey = String(trackInput.presetKey || trackInput.trackKey || '').trim();
    const presetMeta = presetKey && TRACKS[presetKey] ? TRACKS[presetKey] : null;
    const rawAudioUrl = String(trackInput.audioUrl || (presetMeta ? presetMeta.src : '') || '').trim();
    // Never send non-portable `blob:` URLs over the network
    const portableAudioUrl = /^blob:/i.test(rawAudioUrl)
      ? (presetMeta ? presetMeta.src : (TRACKS[`courtyard:${wing}`]?.src || ''))
      : rawAudioUrl;

    const payload = {
      wing,
      trackId: String(trackInput.trackId || trackInput.id || `dj_${Date.now().toString(36)}`).slice(0, 64),
      title: String(trackInput.title || trackInput.nameZh || (presetMeta ? presetMeta.titleZh : '庭院点播曲')).slice(0, 80),
      artist: String(trackInput.artist || trackInput.subZh || '').slice(0, 64),
      coverUrl: String(trackInput.coverUrl || '').slice(0, 320),
      audioUrl: portableAudioUrl,
      presetKey: presetMeta ? presetKey : '',
      djAlias: String(trackInput.djAlias || getSafeDjAlias()).replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '').trim().slice(0, 24) || '绿洲DJ搭子',
      startedAtMs: Number(trackInput.startedAtMs) > 0 ? Number(trackInput.startedAtMs) : Date.now(),
    };

    // Apply immediately locally (respecting localBlobUrl if broadcaster picked a local file)
    bgmSuspendedUntilGesture = false;
    clearResumeArmTimer();
    unlocked = true;
    everUnlocked = true;
    disarmUnlockListeners();
    if (!enabled) {
      enabled = true;
      savePrefs();
    }
    ensureHostAudioUnmutedOnExplicitPlay();
    if (!listenToSharedJukebox) {
      listenToSharedJukebox = true;
      saveOptOutPref();
    }
    manualTrackKey = '';
    if (!trackInput.localBlobUrl) {
      customLocalPreview = null;
    }
    applyRemoteJukeboxBroadcast(
      Object.assign({}, payload, trackInput.localBlobUrl ? { localOverrideUrl: trackInput.localBlobUrl } : {}),
      { forceReapply: true }
    );

    try {
      const bc = ensureJukeboxBroadcastChannel();
      if (bc) bc.postMessage({ type: 'courtyard_jukebox', jukebox: payload });
    } catch (_) {}

    let serverOk = false;
    if (typeof global.fetch === 'function') {
      try {
        const resp = await global.fetch(buildApiUrl('/api/oasis/courtyard_jukebox'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (resp && resp.ok) {
          serverOk = true;
        }
      } catch (_) {}
    }

    djSearchStatusKind = 'ok';
    djSearchStatusMsg = tr(
      `📡 已向本院全体同事同步广播：《${payload.title}》（DJ：${payload.djAlias}）！`,
      `📡 Live broadcasted "${payload.title}" to all courtyard colleagues!`,
      `📡 庭園の仲間全員に『${payload.title}』を同期放送しました！`
    );
    renderPill();
    if (jukeboxModalOpen) updateJukeboxDynamicRegions();
    return { ok: true, serverOk, broadcast: payload };
  }

  function extractBroadcastFromApiData(data, fallbackWing) {
    if (!data || typeof data !== 'object') return null;
    if (data.active === false) return null;
    const raw = data.jukebox || data.broadcast || data.track || data.nowPlaying || (data.title || data.audioUrl || data.presetKey ? data : null);
    if (!raw || typeof raw !== 'object') return null;
    if (raw.active === false) return null;
    const title = String(raw.title || '').trim();
    const audioUrl = String(raw.audioUrl || '').trim();
    const presetKey = String(raw.presetKey || '').trim();
    if (!title && !audioUrl && !presetKey) return null;

    const startedAtMs = Number(raw.startedAtMs || raw.updatedAtMs || (raw.createdAtTs ? Number(raw.createdAtTs) * 1000 : 0) || 0);
    if (startedAtMs > 0 && Date.now() - startedAtMs > MAX_BROADCAST_AGE_MS) {
      return null;
    }

    return {
      wing: normalizeWing(raw.wing || fallbackWing || 'cn'),
      trackId: String(raw.trackId || '').slice(0, 64),
      title: title || (presetKey && TRACKS[presetKey] ? TRACKS[presetKey].titleZh : '庭院共享点歌'),
      artist: String(raw.artist || '').slice(0, 64),
      coverUrl: String(raw.coverUrl || '').slice(0, 320),
      audioUrl,
      localOverrideUrl: String(raw.localOverrideUrl || ''),
      presetKey,
      djAlias: String(raw.djAlias || raw.authorAlias || '绿洲DJ搭子').slice(0, 24),
      startedAtMs: startedAtMs > 0 ? startedAtMs : Date.now(),
    };
  }

  function applyRemoteJukeboxBroadcast(jbObj, opts) {
    const clean = extractBroadcastFromApiData(jbObj, jbObj && jbObj.wing);
    if (!clean) return false;
    const options = opts && typeof opts === 'object' ? opts : {};
    const sig = `${clean.wing}|${clean.trackId}|${clean.title}|${clean.audioUrl}|${clean.presetKey}|${clean.startedAtMs}`;
    const prevSig = activeSharedBroadcast ? activeSharedBroadcast.syncSignature : '';
    clean.syncSignature = sig;
    activeSharedBroadcast = clean;

    if (!listenToSharedJukebox) {
      renderPill();
      if (jukeboxModalOpen) updateJukeboxDynamicRegions();
      return false;
    }

    const st = global.DioramaState && global.DioramaState.state;
    const usePending = Boolean(pendingSceneMapId && Date.now() < pendingSceneUntilMs);
    const mapNow = String(usePending ? pendingSceneMapId : ((st && st.currentMap) || lastAutoMapId || 'courtyard')).toLowerCase();
    const wingNow = normalizeWing(usePending ? pendingSceneWingId : ((st && st.countryWing) || lastAutoWingId || clean.wing));
    if (mapNow !== 'courtyard' || wingNow !== clean.wing) {
      return false;
    }
    if (manualTrackKey && TRACKS[manualTrackKey] && !options.forceReapply) {
      return false;
    }

    const playSrc = clean.localOverrideUrl || resolveBroadcastPlayableSrc(clean);
    if (!playSrc) return false;

    if (sig !== prevSig || options.forceReapply) {
      const elapsedSec = clean.startedAtMs > 0
        ? Math.max(0, (Date.now() - clean.startedAtMs) / 1000)
        : 0;
      cueTrackSrc(playSrc, Boolean(currentTrackKey), elapsedSec);
      if (clean.presetKey && TRACKS[clean.presetKey]) {
        currentTrackKey = clean.presetKey;
      } else if (!currentTrackKey) {
        currentTrackKey = resolveTrackKey('courtyard', clean.wing);
      }
      renderPill();
      if (jukeboxModalOpen) updateJukeboxDynamicRegions();
    }
    return true;
  }

  async function pollCourtyardJukeboxOnce(wingOpt) {
    if (jukeboxPollInFlight || typeof global.fetch !== 'function') return false;
    const st = global.DioramaState && global.DioramaState.state;
    const mapNow = String((st && st.currentMap) || lastAutoMapId || '').toLowerCase();
    if (!wingOpt && mapNow !== 'courtyard') return false;
    const targetWing = normalizeWing(wingOpt || (st && st.countryWing) || lastAutoWingId || 'cn');

    jukeboxPollInFlight = true;
    try {
      const resp = await global.fetch(
        buildApiUrl(`/api/oasis/courtyard_jukebox?wing=${encodeURIComponent(targetWing)}`),
        { method: 'GET', headers: { Accept: 'application/json' } }
      );
      if (!resp || !resp.ok) return false;
      const data = await resp.json();
      const parsed = extractBroadcastFromApiData(data, targetWing);
      if (parsed) {
        return applyRemoteJukeboxBroadcast(parsed);
      }
      if (activeSharedBroadcast && normalizeWing(activeSharedBroadcast.wing) === targetWing && data && data.active === false) {
        activeSharedBroadcast = null;
        if (!manualTrackKey && !customLocalPreview && mapNow === 'courtyard') {
          const defKey = resolveTrackKey('courtyard', targetWing);
          currentTrackKey = defKey;
          cueTrackSrc(TRACKS[defKey].src, true, 0);
        }
        renderPill();
        if (jukeboxModalOpen) updateJukeboxDynamicRegions();
      }
      return false;
    } catch (_) {
      return false;
    } finally {
      jukeboxPollInFlight = false;
    }
  }

  function startMultiplayerJukeboxSync() {
    ensureJukeboxBroadcastChannel();
    if (jukeboxPollTimer || typeof global.setInterval !== 'function') return;
    jukeboxPollTimer = global.setInterval(() => {
      if (isCourtyardMapNow()) {
        pollCourtyardJukeboxOnce(getCurrentWingNow());
      }
    }, JUKEBOX_POLL_MS);
  }

  function setEnabled(nextVal) {
    // Global mute (`enabled === false`) ONLY mutes BGM (Priority 2) — NEVER touches Priority 0 `ult-sfx`!
    enabled = Boolean(nextVal);
    savePrefs();
    if (!currentTrackKey) {
      const st = global.DioramaState && global.DioramaState.state;
      currentTrackKey = resolveTrackKey(st?.currentMap || 'studio', st?.countryWing || 'cn');
    }
    if (enabled) {
      bgmSuspendedUntilGesture = false;
      clearResumeArmTimer();
      unlocked = true;
      everUnlocked = true;
      disarmUnlockListeners();
      ensureHostAudioUnmutedOnExplicitPlay();
      const sharedSrc = hasActiveSharedBroadcastForCurrentCourtyard()
        ? resolveBroadcastPlayableSrc(activeSharedBroadcast)
        : '';
      const track = TRACKS[currentTrackKey] || TRACKS['studio:cn'];
      const targetSrc = (customLocalPreview && customLocalPreview.audioUrl) || sharedSrc || track.src;
      cueTrackSrc(targetSrc, false, 0);
      if (decks && decks[activeIdx] && !isGlobalBgmMuted()) {
        decks[activeIdx].fade = Math.max(decks[activeIdx].fade, 0.35);
        stepEnvelope();
        safePlayDeck(decks[activeIdx]);
      }
    } else if (decks) {
      for (let i = 0; i < decks.length; i++) {
        if (decks[i]) {
          decks[i].fade = 0;
          try { decks[i].el.volume = 0; } catch (_) {}
          safePauseDeck(decks[i]);
        }
      }
    }
    renderPill();
    if (jukeboxModalOpen) updateJukeboxDynamicRegions();
  }

  function setVolume(v) {
    volume = Math.max(0.05, Math.min(0.85, Number(v) || 0.36));
    savePrefs();
    stepEnvelope();
    if (typeof document !== 'undefined') {
      const pct = Math.round(volume * 100);
      const pctEl = document.getElementById('oasis-bgm-vol-pct');
      const sliderEl = document.getElementById('oasis-bgm-vol-slider');
      const jbPctEl = document.getElementById('ovj-vol-pct');
      const jbSliderEl = document.getElementById('ovj-vol-slider');
      if (pctEl) pctEl.textContent = `${pct}%`;
      if (sliderEl && Number(sliderEl.value) !== pct) sliderEl.value = String(pct);
      if (jbPctEl) jbPctEl.textContent = `${pct}%`;
      if (jbSliderEl && Number(jbSliderEl.value) !== pct) jbSliderEl.value = String(pct);
      if (!pctEl && !jbPctEl) renderPill();
    }
  }

  function duckFor(ms) {
    duckUntilMs = Math.max(duckUntilMs, Date.now() + (Number(ms) || 3500));
    ensureDuckRampTimer();
  }

  // ==========================================================================
  // Priority 0 Audio Channel (`ult-sfx`) & BGM Sidechain Ducking (`0.25 -> 1.0` in 300ms)
  // ==========================================================================
  function duckForPrioritySfx(durationMs) {
    const ms = Math.max(250, Number(durationMs) || 8000);
    priorityDuckActive = true;
    duckRampStartMs = 0;
    duckUntilMs = Math.max(duckUntilMs, Date.now() + ms);
    duckGain = PRIORITY_SFX_DUCK_GAIN;
    applyDeckVolumesImmediate();
    ensureDuckRampTimer();
    return duckGain;
  }

  function beginPriorityDuckRecoveryRamp() {
    priorityDuckActive = false;
    duckUntilMs = 0;
    duckRampStartGain = duckGain;
    duckRampStartMs = Date.now();
    ensureDuckRampTimer();
  }

  function cleanupPrioritySfxElement(targetEl, startRecoveryRamp) {
    if (!targetEl || targetEl._oasisCleaned) return;
    targetEl._oasisCleaned = true;
    if (targetEl._oasisSafetyTimer && typeof global.clearTimeout === 'function') {
      try { global.clearTimeout(targetEl._oasisSafetyTimer); } catch (_) {}
      targetEl._oasisSafetyTimer = null;
    }
    try {
      if (typeof targetEl.pause === 'function') targetEl.pause();
    } catch (_) {}
    try {
      if (targetEl.parentNode && typeof targetEl.parentNode.removeChild === 'function') {
        targetEl.parentNode.removeChild(targetEl);
      } else if (typeof targetEl.remove === 'function') {
        targetEl.remove();
      }
    } catch (_) {}
    if (activePrioritySfxEl === targetEl) {
      activePrioritySfxEl = null;
      if (startRecoveryRamp !== false) {
        beginPriorityDuckRecoveryRamp();
      }
    }
  }

  function stopPriorityUltSfx() {
    if (!activePrioritySfxEl) return false;
    cleanupPrioritySfxElement(activePrioritySfxEl, true);
    return true;
  }

  function playPriorityUltSfx(sfxSrc, opts) {
    const cleanSrc = String(sfxSrc || '').trim();
    if (!cleanSrc) return null;
    const options = opts && typeof opts === 'object' ? opts : {};

    // Stop any previous active Priority Ultimate SFX cleanly without releasing ducking prematurely
    if (activePrioritySfxEl) {
      cleanupPrioritySfxElement(activePrioritySfxEl, false);
    }

    let el = null;
    if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
      el = document.createElement('audio');
    } else if (typeof global.Audio === 'function') {
      el = new global.Audio();
    }
    if (!el) return null;

    const cameoId = String(options.cameoId || options.id || '').trim();
    const durationSec = Number(options.durationSec) > 0 ? Number(options.durationSec) : 8;
    const safetyTimeoutMs = Math.max(500, Math.round(durationSec * 1000));

    el.className = 'oasis-priority-ult-sfx';
    if (typeof el.setAttribute === 'function') {
      el.setAttribute('data-oasis-channel', 'ult-sfx');
      el.setAttribute('data-oasis-priority', String(CHANNEL_PRIORITY['ult-sfx']));
      if (cameoId) el.setAttribute('data-cameo-id', cameoId);
    }
    el.preload = 'auto';
    el.loop = false;
    el.playsInline = true;
    // Priority 0 channel MUST NEVER be muted by global BGM mute!
    el.muted = false;
    el.volume = 1.0;
    el.src = cleanSrc;
    if (el.style) el.style.display = 'none';

    if (typeof document !== 'undefined' && document.body && typeof document.body.appendChild === 'function') {
      try { document.body.appendChild(el); } catch (_) {}
    }

    activePrioritySfxEl = el;
    duckForPrioritySfx(safetyTimeoutMs + 250);

    const onDone = () => cleanupPrioritySfxElement(el, true);
    if (typeof el.addEventListener === 'function') {
      el.addEventListener('ended', onDone, { once: true });
      el.addEventListener('error', onDone, { once: true });
    }
    if (typeof global.setTimeout === 'function') {
      el._oasisSafetyTimer = global.setTimeout(onDone, safetyTimeoutMs);
    }

    try {
      el.muted = false;
      el.volume = 1.0;
      const p = typeof el.play === 'function' ? el.play() : null;
      if (p && typeof p.catch === 'function') {
        p.catch(() => {});
      }
    } catch (_) {}

    return el;
  }

  function getActivePrioritySfxElement() {
    return activePrioritySfxEl;
  }

  let unlockArmed = false;
  function unlockOnGesture(evt) {
    if (isDocumentHidden()) return;
    if (evt && evt.type === 'keydown' && evt.key === 'Escape') return;
    if (evt && evt.target && typeof evt.target.closest === 'function') {
      const isCloseAction = evt.target.closest(
        '[data-gacha-close], [data-gacha-act="close"], .oasis-gacha-close, [data-ovj-act="close"]'
      );
      if (isCloseAction) return;
    }
    if (!currentTrackKey) {
      const st = global.DioramaState && global.DioramaState.state;
      currentTrackKey = resolveTrackKey(st?.currentMap || 'studio', st?.countryWing || 'cn');
    }
    bgmSuspendedUntilGesture = false;
    clearResumeArmTimer();
    unlocked = true;
    disarmUnlockListeners();
    if (!isGlobalBgmMuted()) {
      const sharedSrc = hasActiveSharedBroadcastForCurrentCourtyard()
        ? resolveBroadcastPlayableSrc(activeSharedBroadcast)
        : '';
      const track = TRACKS[currentTrackKey] || TRACKS['studio:cn'];
      cueTrackSrc(sharedSrc || track.src, false, 0);
      if (decks && decks[activeIdx]) {
        safePlayDeck(decks[activeIdx]);
      }
    }
    renderPill();
  }

  function armUnlockListeners() {
    if (unlockArmed || typeof global.addEventListener !== 'function') return;
    unlockArmed = true;
    ['pointerdown', 'keydown', 'touchstart', 'click'].forEach(ev => {
      global.addEventListener(ev, unlockOnGesture, { passive: true, capture: true });
    });
  }

  function disarmUnlockListeners() {
    if (!unlockArmed || typeof global.removeEventListener !== 'function') return;
    unlockArmed = false;
    ['pointerdown', 'keydown', 'touchstart', 'click'].forEach(ev => {
      global.removeEventListener(ev, unlockOnGesture, { capture: true });
    });
  }

  function getLiveDisplayLabel(langOpt) {
    const lang = getLang(langOpt);
    if (customLocalPreview && customLocalPreview.title) {
      return tr(
        `🎧 本地试听：《${customLocalPreview.title}》`,
        `🎧 Preview: "${customLocalPreview.title}"`,
        `🎧 試聴中：『${customLocalPreview.title}』`,
        lang
      );
    }
    if (hasActiveSharedBroadcastForCurrentCourtyard()) {
      const dj = activeSharedBroadcast.djAlias || '绿洲DJ搭子';
      const song = activeSharedBroadcast.title || '庭院共享点歌';
      return tr(
        `🎧 全院同步点歌中：${dj} 点播《${song}》`,
        `🎧 Courtyard DJ Live: ${dj} playing "${song}"`,
        `🎧 庭園全体で同期中：${dj} が『${song}』を選曲`,
        lang
      );
    }
    const track = TRACKS[currentTrackKey] || TRACKS['studio:cn'];
    return getTrackTitle(track, lang);
  }

  // ==========================================================================
  // Courtyard Live Multiplayer DJ Jukebox Modal (`#oasis-vinyl-jukebox-modal`)
  // ==========================================================================
  function ensureJukeboxStyles() {
    if (typeof document === 'undefined' || !document.head || document.getElementById(JUKEBOX_STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = JUKEBOX_STYLE_ID;
    style.textContent = `
      @keyframes ovjVinylSpin {
        from { transform: rotate(0deg); }
        to { transform: rotate(360deg); }
      }
      #${JUKEBOX_MODAL_ID} {
        position: fixed;
        inset: 0;
        z-index: 9640;
        background: rgba(20, 16, 12, 0.58);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 14px;
        font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans", sans-serif;
        color: #1E1B18;
      }
      .ovj-shell {
        width: min(820px, 96vw);
        max-height: min(90vh, 840px);
        background: #FFF8EA;
        border: 3px solid #1E1B18;
        border-radius: 22px;
        box-shadow: 0 10px 0 #1E1B18, 0 24px 48px rgba(15, 12, 10, 0.42);
        display: flex;
        flex-direction: column;
        overflow: hidden;
      }
      .ovj-head {
        display: flex;
        align-items: center;
        gap: 15px;
        padding: 13px 18px;
        background: #FAF0DC;
        border-bottom: 2.5px solid #1E1B18;
      }
      .ovj-turntable {
        position: relative;
        width: 78px;
        height: 78px;
        flex: 0 0 78px;
        border-radius: 16px;
        background: #78350F;
        border: 2.5px solid #1E1B18;
        box-shadow: 0 3px 0 #1E1B18, inset 0 2px 0 rgba(255,255,255,0.22);
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .ovj-vinyl-disc {
        width: 62px;
        height: 62px;
        border-radius: 50%;
        border: 2.5px solid #09090B;
        background:
          radial-gradient(circle, #1E1B18 0 10%, #FDE047 11% 27%, #B45309 28% 31%, #18181B 32% 46%, #3F3F46 47% 49%, #18181B 50% 64%, #3F3F46 65% 67%, #09090B 68% 100%);
        position: relative;
        animation: ovjVinylSpin 4.2s linear infinite;
      }
      .ovj-vinyl-disc.paused { animation-play-state: paused; }
      .ovj-vinyl-disc::after {
        content: "♪";
        position: absolute;
        top: 4px;
        left: 50%;
        transform: translateX(-50%);
        font-size: 10px;
        font-weight: 900;
        color: #FDE047;
      }
      .ovj-tonearm {
        position: absolute;
        top: 7px;
        right: 5px;
        width: 24px;
        height: 6px;
        background: #FBBF24;
        border: 1.5px solid #1E1B18;
        border-radius: 4px;
        transform-origin: right center;
        transform: rotate(-32deg);
        transition: transform 0.25s ease;
      }
      .ovj-tonearm.paused { transform: rotate(-8deg); }
      .ovj-head-meta { flex: 1; min-width: 0; }
      .ovj-kicker {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 2px 9px;
        border-radius: 999px;
        font-size: 11px;
        font-weight: 900;
        border: 1.5px solid #1E1B18;
        background: #FEF3C7;
        color: #78350F;
        margin-bottom: 4px;
      }
      .ovj-title { margin: 0; font-size: 18px; font-weight: 900; line-height: 1.25; }
      .ovj-now {
        margin-top: 3px;
        font-size: 12.5px;
        font-weight: 800;
        color: #0F766E;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .ovj-close {
        appearance: none;
        width: 34px;
        height: 34px;
        flex: 0 0 34px;
        border-radius: 11px;
        background: #FEE2E2;
        border: 2px solid #1E1B18;
        box-shadow: 0 2px 0 #1E1B18;
        font-size: 16px;
        font-weight: 900;
        color: #991B1B;
        cursor: pointer;
      }
      .ovj-controls {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 8px;
        padding: 9px 18px;
        background: #FAF5E8;
        border-bottom: 2px solid #1E1B18;
      }
      .ovj-btn {
        appearance: none;
        border: 2px solid #1E1B18;
        border-radius: 11px;
        padding: 6px 11px;
        font-size: 12px;
        font-weight: 900;
        background: #FFFDF7;
        color: #1E1B18;
        box-shadow: 0 2px 0 #1E1B18;
        cursor: pointer;
      }
      .ovj-btn.active-mode { background: #DCFCE7; color: #14532D; }
      .ovj-btn.manual-mode { background: #FEF08A; color: #713F12; }
      .ovj-btn.optout-mode { background: #E0E7FF; color: #312E81; }
      .ovj-btn.broadcast-cta { background: #10B981; color: #FFFFFF; }
      .ovj-dj-panel {
        background: #FFFDF7;
        border: 2px solid #1E1B18;
        border-radius: 16px;
        box-shadow: 0 3px 0 #1E1B18;
        padding: 12px 14px;
        display: flex;
        flex-direction: column;
        gap: 9px;
      }
      .ovj-dj-search-row {
        display: flex;
        gap: 8px;
        flex-wrap: wrap;
      }
      .ovj-dj-input {
        flex: 1 1 280px;
        padding: 8px 12px;
        border-radius: 11px;
        border: 2px solid #1E1B18;
        background: #FFF8EA;
        font-size: 12.5px;
        font-weight: 700;
        color: #1E1B18;
        outline: none;
      }
      .ovj-dj-results {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(340px, 1fr));
        gap: 8px;
      }
      .ovj-dj-card {
        display: flex;
        align-items: center;
        gap: 9px;
        padding: 8px 10px;
        border-radius: 12px;
        border: 2px solid #1E1B18;
        background: #FFF8EA;
        box-shadow: 0 2px 0 #1E1B18;
      }
      .ovj-dj-cover {
        width: 42px;
        height: 42px;
        flex: 0 0 42px;
        border-radius: 9px;
        border: 1.5px solid #1E1B18;
        background: #FEF3C7;
        display: flex;
        align-items: center;
        justify-content: center;
        overflow: hidden;
        font-size: 18px;
      }
      .ovj-dj-cover img { width: 100%; height: 100%; object-fit: cover; }
      .ovj-vol-box {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 12px;
        font-weight: 900;
      }
      .ovj-body {
        flex: 1;
        overflow-y: auto;
        padding: 13px 18px 18px;
        display: flex;
        flex-direction: column;
        gap: 13px;
      }
      .ovj-group-title { font-size: 12.5px; font-weight: 900; color: #57534E; margin: 0 0 7px; }
      .ovj-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(330px, 1fr));
        gap: 9px;
      }
      .ovj-track-card {
        text-align: left;
        display: flex;
        align-items: center;
        gap: 9px;
        padding: 9px 11px;
        border-radius: 14px;
        border: 2px solid #1E1B18;
        background: #FFFDF7;
        box-shadow: 0 3px 0 #1E1B18;
        color: #1E1B18;
      }
      .ovj-track-card.playing { background: #FEF3C7; border-width: 2.5px; }
      .ovj-track-main {
        appearance: none;
        background: transparent;
        border: none;
        padding: 0;
        flex: 1;
        min-width: 0;
        display: flex;
        align-items: center;
        gap: 9px;
        text-align: left;
        cursor: pointer;
        color: inherit;
      }
      .ovj-track-icon {
        width: 36px;
        height: 36px;
        flex: 0 0 36px;
        border-radius: 10px;
        border: 2px solid #1E1B18;
        background: #FAF0DC;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 18px;
      }
      .ovj-track-info { flex: 1; min-width: 0; }
      .ovj-track-name {
        font-size: 12.5px;
        font-weight: 900;
        line-height: 1.3;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .ovj-track-sub {
        font-size: 11px;
        font-weight: 700;
        color: #57534E;
        margin-top: 2px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .ovj-track-badge {
        font-size: 10.5px;
        font-weight: 900;
        padding: 3px 7px;
        border-radius: 999px;
        border: 1.5px solid #1E1B18;
        background: #FFF8EA;
        flex-shrink: 0;
        cursor: pointer;
      }
      .ovj-track-card.playing .ovj-track-badge.state {
        background: #10B981;
        color: #FFFFFF;
      }
    `;
    document.head.appendChild(style);
  }

  function buildDjResultsHtml(lang) {
    const statusHtml = djSearchStatusMsg
      ? `<div style="font-size:11.5px;font-weight:800;padding:6px 10px;border-radius:9px;border:1.5px solid #1E1B18;background:${djSearchStatusKind === 'ok' ? '#DCFCE7' : (djSearchStatusKind === 'warn' ? '#FEF3C7' : '#E0F2FE')};color:#1E1B18;">${esc(djSearchStatusMsg)}</div>`
      : '';
    const cardsHtml = djSearchResults.length > 0
      ? `<div class="ovj-dj-results">
          ${djSearchResults.map((item, idx) => `
            <div class="ovj-dj-card">
              <div class="ovj-dj-cover">
                ${item.coverUrl ? `<img src="${esc(item.coverUrl)}" alt="" />` : '🎵'}
              </div>
              <div style="flex:1;min-width:0;">
                <div style="font-size:12.5px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(item.title)}</div>
                <div style="font-size:11px;color:#57534E;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(item.artist || item.sourceTag || '')}</div>
              </div>
              <button type="button" class="ovj-btn" style="padding:4px 8px;font-size:11px;" data-ovj-preview-idx="${idx}">
                ▶️ ${esc(tr('试听', 'Preview', '試聴', lang))}
              </button>
              <button type="button" class="ovj-btn broadcast-cta" style="padding:4px 9px;font-size:11px;" data-ovj-broadcast-idx="${idx}">
                📡 ${esc(tr('同步点播给全院同事', 'Broadcast Live', '全員に同期放送', lang))}
              </button>
            </div>
          `).join('')}
        </div>`
      : '';
    return statusHtml + cardsHtml;
  }

  function buildVinylGroupsHtml(lang) {
    const curTrack = TRACKS[currentTrackKey] || TRACKS['studio:cn'];
    const curSrc = curTrack.src;
    return JUKEBOX_GROUPS.map(g => {
      const gTitle = lang === 'en' ? g.en : (lang === 'ja' ? g.ja : g.zh);
      const cards = g.items.map(item => {
        const tMeta = TRACKS[item.trackKey];
        const isCurrent = Boolean(!customLocalPreview && !hasActiveSharedBroadcastForCurrentCourtyard() && tMeta && tMeta.src === curSrc);
        const nameTxt = lang === 'en' ? item.nameEn : (lang === 'ja' ? item.nameJa : item.nameZh);
        const subTxt = lang === 'en' ? item.subEn : (lang === 'ja' ? item.subJa : item.subZh);
        const badgeTxt = isCurrent
          ? tr('♫ 播放中', '♫ Playing', '♫ 再生中', lang)
          : tr('本地点播', 'Play', '再生', lang);
        return `
          <div class="ovj-track-card ${isCurrent ? 'playing' : ''}">
            <button type="button" class="ovj-track-main" data-ovj-pick="${esc(item.id)}">
              <span class="ovj-track-icon">${esc(item.icon)}</span>
              <span class="ovj-track-info">
                <div class="ovj-track-name">${esc(nameTxt)}</div>
                <div class="ovj-track-sub">${esc(subTxt)}</div>
              </span>
              <span class="ovj-track-badge state">${esc(badgeTxt)}</span>
            </button>
            <button type="button" class="ovj-track-badge" style="background:#FEF08A;" data-ovj-broadcast-preset="${esc(item.id)}" title="${esc(tr('同步点播给全院同事', 'Broadcast this record to all courtyard peers', '庭園の仲間全員に同期放送', lang))}">
              📡 ${esc(tr('全院广播', 'DJ Sync', '全員放送', lang))}
            </button>
          </div>
        `;
      }).join('');
      return `
        <div>
          <div class="ovj-group-title">${esc(gTitle)}</div>
          <div class="ovj-grid">${cards}</div>
        </div>
      `;
    }).join('');
  }

  function updateJukeboxDynamicRegions() {
    if (typeof document === 'undefined') return;
    const modal = document.getElementById(JUKEBOX_MODAL_ID);
    if (!modal) return;
    const inputEl = modal.querySelector('#ovj-qq-search-input');
    // If input is NOT focused/mounted yet, safe to do full render; if focused/composing, update around it so IME is NEVER disrupted!
    if (!inputEl) {
      renderJukeboxModal();
      return;
    }
    const lang = getLang();
    const isManual = Boolean(manualTrackKey && TRACKS[manualTrackKey]);
    const spinning = enabled;

    const disc = modal.querySelector('.ovj-vinyl-disc');
    const arm = modal.querySelector('.ovj-tonearm');
    if (disc) disc.classList.toggle('paused', !spinning);
    if (arm) arm.classList.toggle('paused', !spinning);

    const nowEl = modal.querySelector('#ovj-now-playing-line');
    if (nowEl) {
      nowEl.textContent = `🎼 ${tr('当前播放：', 'Now Playing: ', '再生中：', lang)}${getLiveDisplayLabel(lang)}`;
    }
    const optBtn = modal.querySelector('#ovj-optout-toggle-btn');
    if (optBtn) {
      optBtn.className = `ovj-btn ${listenToSharedJukebox ? 'active-mode' : 'optout-mode'}`;
      optBtn.textContent = listenToSharedJukebox
        ? tr('📻 跟随庭院同事点歌（同步中）', '📻 Following Courtyard DJ (Synced)', '📻 庭園の仲間の選曲を同期中', lang)
        : tr('🛡️ 不听他人点歌 · 只听默认音乐', '🛡️ Opt-Out · Default Music Only', '🛡️ 他人の選曲をオフ・デフォルト音楽のみ', lang);
    }
    const muteBtn = modal.querySelector('[data-ovj-act="toggle-mute"]');
    if (muteBtn) {
      muteBtn.className = `ovj-btn ${enabled ? 'active-mode' : ''}`;
      muteBtn.textContent = enabled
        ? tr('🔊 配乐开启中（点此静音）', '🔊 Music On (Mute)', '🔊 再生中（ミュート切替）', lang)
        : tr('🔇 已静音（点此开启）', '🔇 Muted (Unmute)', '🔇 ミュート中（再生する）', lang);
    }
    const autoBtn = modal.querySelector('[data-ovj-act="auto-map"]');
    if (autoBtn) {
      autoBtn.className = `ovj-btn ${!isManual ? 'active-mode' : 'manual-mode'}`;
    }
    const searchBtn = modal.querySelector('#ovj-search-btn');
    if (searchBtn) {
      searchBtn.disabled = djSearchLoading;
      searchBtn.textContent = djSearchLoading
        ? tr('⏳ 搜歌中...', '⏳ Searching...', '⏳ 検索中...')
        : tr('🔍 搜歌试听', '🔍 Search & Preview', '🔍 曲を検索・試聴');
    }
    const resBox = modal.querySelector('#ovj-dj-results-region');
    if (resBox) {
      resBox.innerHTML = buildDjResultsHtml(lang);
    }
    const groupsBox = modal.querySelector('#ovj-vinyl-groups-region');
    if (groupsBox) {
      groupsBox.innerHTML = buildVinylGroupsHtml(lang);
    }
  }

  function renderJukeboxModal() {
    if (typeof document === 'undefined') return;
    const modal = document.getElementById(JUKEBOX_MODAL_ID);
    if (!modal) return;

    const lang = getLang();
    const pct = Math.round(volume * 100);
    const isManual = Boolean(manualTrackKey && TRACKS[manualTrackKey]);
    const spinning = enabled;

    const activeSharedBanner = activeSharedBroadcast
      ? `<div style="font-size:12px;font-weight:800;padding:7px 11px;border-radius:11px;border:1.5px solid #1E1B18;background:${listenToSharedJukebox ? '#DCFCE7' : '#F5F5F4'};color:#1E1B18;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
          <span>🎧 ${esc(tr(
            `本院实时广播：${activeSharedBroadcast.djAlias} 点播《${activeSharedBroadcast.title}》`,
            `Live Courtyard DJ: ${activeSharedBroadcast.djAlias} · "${activeSharedBroadcast.title}"`,
            `庭園ライブ放送中：${activeSharedBroadcast.djAlias}『${activeSharedBroadcast.title}』`,
            lang
          ))}</span>
          <span style="font-size:11px;color:#0F766E;">${esc(listenToSharedJukebox ? tr('已实时同步收听', 'Synced Live', 'リアルタイム同期中', lang) : tr('已开启只听默认音乐', 'Opted out (Default BGM)', 'デフォルトBGMのみ再生中', lang))}</span>
        </div>`
      : '';

    modal.innerHTML = `
      <div class="ovj-shell" role="dialog" aria-modal="true" aria-label="Courtyard Live Multiplayer DJ Jukebox">
        <div class="ovj-head">
          <div class="ovj-turntable" aria-hidden="true">
            <div class="ovj-vinyl-disc ${spinning ? '' : 'paused'}"></div>
            <div class="ovj-tonearm ${spinning ? '' : 'paused'}"></div>
          </div>
          <div class="ovj-head-meta">
            <span class="ovj-kicker">💿 ${esc(tr(
              '庭院多人联机 DJ 唱片机 · QQ音乐/搜歌全院同步广播',
              'Live Multiplayer Courtyard DJ Jukebox · Synced Room Radio',
              '庭園マルチプレイDJ蓄音機・曲検索＆全員リアルタイム同期',
              lang
            ))}</span>
            <h3 class="ovj-title">🎵 ${esc(tr('庭院复古黑胶唱片机 · 智能搜歌与全院点歌台', 'Courtyard DJ Gramophone · Smart Search & Live Sync', '庭園レトロ蓄音機・スマート検索＆全体リクエスト台', lang))}</h3>
            <div class="ovj-now" id="ovj-now-playing-line">🎼 ${esc(tr('当前播放：', 'Now Playing: ', '再生中：', lang))}${esc(getLiveDisplayLabel(lang))}</div>
          </div>
          <button type="button" class="ovj-close" data-ovj-act="close" title="${esc(tr('关闭', 'Close', '閉じる', lang))}">×</button>
        </div>

        <div class="ovj-controls">
          <div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap;">
            <button type="button" id="ovj-optout-toggle-btn" class="ovj-btn ${listenToSharedJukebox ? 'active-mode' : 'optout-mode'}" data-ovj-act="toggle-shared-sync">
              ${esc(listenToSharedJukebox
                ? tr('📻 跟随庭院同事点歌（同步中）', '📻 Following Courtyard DJ (Synced)', '📻 庭園の仲間の選曲を同期中', lang)
                : tr('🛡️ 不听他人点歌 · 只听默认音乐', '🛡️ Opt-Out · Default Music Only', '🛡️ 他人の選曲をオフ・デフォルト音楽のみ', lang))}
            </button>
            <button type="button" class="ovj-btn ${enabled ? 'active-mode' : ''}" data-ovj-act="toggle-mute">
              ${enabled
                ? esc(tr('🔊 配乐开启中（点此静音）', '🔊 Music On (Mute)', '🔊 再生中（ミュート切替）', lang))
                : esc(tr('🔇 已静音（点此开启）', '🔇 Muted (Unmute)', '🔇 ミュート中（再生する）', lang))}
            </button>
            <button type="button" class="ovj-btn ${!isManual ? 'active-mode' : 'manual-mode'}" data-ovj-act="auto-map">
              🔄 ${esc(tr('恢复随地图自动切歌', 'Auto by Map', 'マップ自動切替に戻す', lang))}
            </button>
          </div>
          <div class="ovj-vol-box">
            <span>🔉 ${esc(tr('音量', 'Volume', '音量', lang))}</span>
            <input type="range" min="5" max="85" value="${pct}" id="ovj-vol-slider" style="width:112px;accent-color:#0F766E;cursor:pointer;" />
            <span id="ovj-vol-pct" style="min-width:34px;text-align:right;">${pct}%</span>
          </div>
        </div>

        <div class="ovj-body">
          ${activeSharedBanner}

          <div class="ovj-dj-panel">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
              <div style="font-size:13px;font-weight:900;">📡 ${esc(tr('QQ 音乐 / 歌名智能搜歌全院点播（院内同事实时同步共听！）', 'QQ Music / Smart Song Search & Courtyard Live Broadcast', 'QQ音楽シェア文・曲名スマート検索＆庭園ライブ同期放送', lang))}</div>
              <span style="font-size:11px;color:#78716C;font-weight:700;">${esc(tr('不想听随时可点上方「🛡️ 只听默认音乐」一键屏蔽', '1-click opt-out anytime via button above', '上のボタンでいつでもデフォルト音楽のみに切替可能', lang))}</span>
            </div>
            <form id="ovj-dj-search-form" class="ovj-dj-search-row">
              <input
                type="text"
                id="ovj-qq-search-input"
                class="ovj-dj-input"
                value="${esc(djSearchInputText)}"
                maxlength="260"
                autocomplete="off"
                placeholder="${esc(tr('粘贴 QQ 音乐分享文案（如：周杰伦《晴天》 https://c6.y.qq.com/...）、输入歌名歌手（如：江南 林俊杰 / Idol YOASOBI）或 .mp3 直链', 'Paste QQ Music share text, type any song/artist (e.g.晴天 / Idol YOASOBI), or direct .mp3/.m4a URL', 'QQ音楽シェア文、曲名・歌手名（例：晴天 / Idol YOASOBI）、または .mp3/.m4a URLを入力', lang))}"
              />
              <button type="submit" id="ovj-search-btn" class="ovj-btn" style="background:#FEF08A;">
                ${esc(djSearchLoading ? tr('⏳ 搜歌中...', '⏳ Searching...', '⏳ 検索中...', lang) : tr('🔍 搜歌试听', '🔍 Search & Preview', '🔍 曲を検索・試聴', lang))}
              </button>
              <button type="button" class="ovj-btn" data-ovj-act="pick-local-file" title="${esc(tr('从电脑选择本地音频文件 (.mp3/.m4a/.wav/.ogg)', 'Pick local audio file (.mp3/.m4a/.wav/.ogg)', 'PCから音声ファイルを選択 (.mp3/.m4a/.wav/.ogg)', lang))}">
                📂 ${esc(tr('本地音乐文件', 'Local Audio', 'ローカル音楽', lang))}
              </button>
              <input type="file" id="ovj-local-file-input" accept=".mp3,.m4a,.wav,.ogg,audio/*" style="display:none;" />
            </form>
            <div id="ovj-dj-results-region">
              ${buildDjResultsHtml(lang)}
            </div>
          </div>

          <div id="ovj-vinyl-groups-region" style="display:flex;flex-direction:column;gap:13px;">
            ${buildVinylGroupsHtml(lang)}
          </div>
        </div>
      </div>
    `;

    const jbSlider = modal.querySelector('#ovj-vol-slider');
    if (jbSlider) {
      jbSlider.addEventListener('input', e => setVolume(Number(e.target.value) / 100));
    }
    const searchInput = modal.querySelector('#ovj-qq-search-input');
    if (searchInput) {
      searchInput.addEventListener('compositionstart', () => { isJukeboxImeComposing = true; });
      searchInput.addEventListener('compositionend', e => {
        isJukeboxImeComposing = false;
        djSearchInputText = e.target.value;
      });
      searchInput.addEventListener('input', e => {
        djSearchInputText = e.target.value;
      });
      searchInput.addEventListener('keydown', e => {
        e.stopPropagation();
        if (e.key === 'Enter' && (e.isComposing || isJukeboxImeComposing || e.keyCode === 229)) {
          e.preventDefault();
        }
      });
      searchInput.addEventListener('keyup', e => e.stopPropagation());
      searchInput.addEventListener('keypress', e => e.stopPropagation());
    }
    const searchForm = modal.querySelector('#ovj-dj-search-form');
    if (searchForm) {
      searchForm.addEventListener('submit', async e => {
        e.preventDefault();
        if (isJukeboxImeComposing) return;
        const inp = modal.querySelector('#ovj-qq-search-input');
        const qTxt = inp ? inp.value.trim() : djSearchInputText.trim();
        djSearchInputText = qTxt;
        djSearchLoading = true;
        djSearchStatusKind = 'info';
        djSearchStatusMsg = tr('🔍 正在检索高清可播曲库...', '🔍 Searching 256kbps AAC streams...', '🔍 高音質ストリームを検索中...');
        updateJukeboxDynamicRegions();
        const res = await searchCourtyardSongs(qTxt);
        djSearchLoading = false;
        djSearchStatusKind = res.ok ? (res.offlineFallback ? 'warn' : 'ok') : 'warn';
        djSearchStatusMsg = res.message || '';
        djSearchResults = Array.isArray(res.results) ? res.results : [];
        if (djSearchResults.length === 1 && res.results[0]) {
          previewCandidateLocally(djSearchResults[0]);
        }
        updateJukeboxDynamicRegions();
      });
    }
    const fileInp = modal.querySelector('#ovj-local-file-input');
    if (fileInp) {
      fileInp.addEventListener('change', e => {
        const f = e.target && e.target.files && e.target.files[0];
        if (f) handleLocalAudioFilePicked(f);
        e.target.value = '';
      });
    }
  }

  function bindJukeboxEvents(modal) {
    modal.addEventListener('pointerdown', e => e.stopPropagation());
    modal.addEventListener('keydown', e => {
      e.stopPropagation();
      if (e.key === 'Escape' && !e.isComposing && !isJukeboxImeComposing && e.keyCode !== 229) {
        closeVinylJukeboxModal();
      }
    });
    modal.addEventListener('keyup', e => e.stopPropagation());
    modal.addEventListener('keypress', e => e.stopPropagation());
    modal.addEventListener('click', e => {
      e.stopPropagation();
      if (e.target === modal) {
        closeVinylJukeboxModal();
        return;
      }
      const previewBtn = e.target.closest && e.target.closest('[data-ovj-preview-idx]');
      if (previewBtn) {
        const idx = Number(previewBtn.getAttribute('data-ovj-preview-idx'));
        if (djSearchResults[idx]) previewCandidateLocally(djSearchResults[idx]);
        return;
      }
      const bcBtn = e.target.closest && e.target.closest('[data-ovj-broadcast-idx]');
      if (bcBtn) {
        const idx = Number(bcBtn.getAttribute('data-ovj-broadcast-idx'));
        if (djSearchResults[idx]) {
          broadcastCourtyardJukebox(djSearchResults[idx]);
        }
        return;
      }
      const bcPresetBtn = e.target.closest && e.target.closest('[data-ovj-broadcast-preset]');
      if (bcPresetBtn) {
        const pid = bcPresetBtn.getAttribute('data-ovj-broadcast-preset');
        const hit = JUKEBOX_TRACKS.find(item => item.id === pid);
        if (hit && TRACKS[hit.trackKey]) {
          broadcastCourtyardJukebox({
            wing: jukeboxWingContext || getCurrentWingNow(),
            trackId: hit.id,
            title: hit.nameZh,
            artist: hit.subZh,
            audioUrl: TRACKS[hit.trackKey].src,
            presetKey: hit.trackKey,
          });
        }
        return;
      }
      const pickBtn = e.target.closest && e.target.closest('[data-ovj-pick]');
      if (pickBtn) {
        selectManualTrack(pickBtn.getAttribute('data-ovj-pick'));
        return;
      }
      const actBtn = e.target.closest && e.target.closest('[data-ovj-act]');
      if (actBtn) {
        const cmd = actBtn.getAttribute('data-ovj-act');
        if (cmd === 'close') closeVinylJukeboxModal();
        else if (cmd === 'toggle-mute') setEnabled(!enabled);
        else if (cmd === 'auto-map') clearManualOverride();
        else if (cmd === 'toggle-shared-sync') toggleListenToSharedJukebox();
        else if (cmd === 'pick-local-file') {
          const fi = modal.querySelector('#ovj-local-file-input');
          if (fi) fi.click();
        }
      }
    });
  }

  function openVinylJukeboxModal(contextWing) {
    if (typeof document === 'undefined' || !document.body) return false;
    ensureJukeboxStyles();
    if (contextWing) jukeboxWingContext = normalizeWing(contextWing);
    else jukeboxWingContext = getCurrentWingNow();
    popoverOpen = false;
    renderPill();

    let modal = document.getElementById(JUKEBOX_MODAL_ID);
    if (!modal) {
      modal = document.createElement('div');
      modal.id = JUKEBOX_MODAL_ID;
      bindJukeboxEvents(modal);
      document.body.appendChild(modal);
    }
    jukeboxModalOpen = true;
    const ctrl = document.getElementById('oasis-courtyard-ctrl');
    if (ctrl) ctrl.style.display = 'none';
    renderJukeboxModal();
    pollCourtyardJukeboxOnce(jukeboxWingContext);
    return true;
  }

  function closeVinylJukeboxModal() {
    const modal = typeof document !== 'undefined' ? document.getElementById(JUKEBOX_MODAL_ID) : null;
    if (modal && modal.parentNode) modal.parentNode.removeChild(modal);
    jukeboxModalOpen = false;
    isJukeboxImeComposing = false;
    const ctrl = typeof document !== 'undefined' ? document.getElementById('oasis-courtyard-ctrl') : null;
    if (ctrl) ctrl.style.display = '';
    return true;
  }

  function isJukeboxModalOpen() {
    return Boolean(jukeboxModalOpen && typeof document !== 'undefined' && document.getElementById(JUKEBOX_MODAL_ID));
  }

  // ==========================================================================
  // Compact Warm Storybook Parchment Bottom-Left BGM Pill (`#oasis-bgm-pill`)
  // ==========================================================================
  function renderPill() {
    if (typeof document === 'undefined' || !document.body) return;
    let pill = document.getElementById(PILL_ID);
    if (!pill) {
      pill = document.createElement('div');
      pill.id = PILL_ID;
      pill.style.cssText = 'position:fixed;bottom:14px;left:118px;z-index:44;font-family:-apple-system,BlinkMacSystemFont,"PingFang SC","Hiragino Sans",sans-serif;user-select:none;';
      pill.addEventListener('pointerdown', e => e.stopPropagation());
      pill.addEventListener('click', e => {
        e.stopPropagation();
        const act = e.target.closest && e.target.closest('[data-bgm-act]');
        if (!act) return;
        const cmd = act.getAttribute('data-bgm-act');
        if (cmd === 'toggle') setEnabled(isGlobalBgmMuted());
        else if (cmd === 'popover') {
          popoverOpen = !popoverOpen;
          renderPill();
        } else if (cmd === 'open-jukebox') {
          openVinylJukeboxModal();
        } else if (cmd === 'auto-map') {
          clearManualOverride();
        } else if (cmd === 'toggle-shared-sync') {
          toggleListenToSharedJukebox();
        }
      });
      document.body.appendChild(pill);
    }

    const lang = getLang();
    const track = TRACKS[currentTrackKey] || TRACKS['studio:cn'];
    const isSyncedLive = hasActiveSharedBroadcastForCurrentCourtyard();
    const localizedTitle = getLiveDisplayLabel(lang);
    const localizedRef = isSyncedLive
      ? tr(
          `庭院联机广播 · ${activeSharedBroadcast.artist || '实时同步共听'}`,
          `Live Courtyard Broadcast · ${activeSharedBroadcast.artist || 'Synced'}`,
          `庭園リアルタイム放送・${activeSharedBroadcast.artist || '同期再生'}`,
          lang
        )
      : getTrackRefTag(track, lang);
    const isManual = Boolean(manualTrackKey && TRACKS[manualTrackKey]);
    const effectivelyPlaying = !isGlobalBgmMuted();
    const icon = effectivelyPlaying ? (isSyncedLive ? '🎧' : (isManual ? '💿' : '🎵')) : '🔇';
    const pct = Math.round(volume * 100);
    const optIcon = listenToSharedJukebox ? '📻' : '🛡️';
    const optTip = listenToSharedJukebox
      ? tr('📻 跟随庭院同事点歌（同步中）· 点击切换「只听默认音乐」', '📻 Following Courtyard DJ · Click to play default music only', '📻 仲間の選曲を同期中・クリックでデフォルト音楽のみに切替', lang)
      : tr('🛡️ 不听他人点歌 · 只听默认音乐（点击恢复同步）', '🛡️ Default Music Only · Click to follow Courtyard DJ', '🛡️ デフォルト音楽のみ・クリックで同期再開', lang);

    pill.innerHTML = `
      ${popoverOpen ? `
        <div style="position:absolute;bottom:42px;left:0;width:302px;background:#FFF8EA;border:2.5px solid #1E1B18;border-radius:14px;box-shadow:0 6px 0 #1E1B18,0 14px 28px rgba(20,16,12,0.28);padding:11px 13px;color:#1E1B18;">
          <div style="font-size:12px;font-weight:900;margin-bottom:3px;">🎼 ${esc(localizedTitle)}</div>
          <div style="font-size:11px;color:#0F766E;font-weight:800;margin-bottom:8px;">${esc(localizedRef)}</div>
          <div style="display:flex;align-items:center;gap:8px;font-size:11px;font-weight:800;margin-bottom:8px;">
            <span>${esc(tr('音量', 'Vol', '音量', lang))}</span>
            <input type="range" min="5" max="85" value="${pct}" id="oasis-bgm-vol-slider" style="flex:1;accent-color:#0F766E;cursor:pointer;" />
            <span id="oasis-bgm-vol-pct" style="min-width:30px;text-align:right;">${pct}%</span>
          </div>
          <button type="button" data-bgm-act="toggle-shared-sync" style="width:100%;margin-bottom:7px;appearance:none;background:${listenToSharedJukebox ? '#DCFCE7' : '#E0E7FF'};border:1.8px solid #1E1B18;border-radius:9px;box-shadow:0 2px 0 #1E1B18;padding:5px 8px;font-size:11px;font-weight:900;color:#1E1B18;cursor:pointer;">
            ${esc(listenToSharedJukebox
              ? tr('📻 跟随庭院同事点歌（同步中）', '📻 Following Courtyard DJ (Synced)', '📻 庭園の仲間の選曲を同期中', lang)
              : tr('🛡️ 不听他人点歌 · 只听默认音乐', '🛡️ Opt-Out · Default Music Only', '🛡️ 他人の選曲をオフ・デフォルト音楽のみ', lang))}
          </button>
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            <button type="button" data-bgm-act="open-jukebox" style="flex:1;appearance:none;background:#FEF08A;border:1.8px solid #1E1B18;border-radius:9px;box-shadow:0 2px 0 #1E1B18;padding:5px 8px;font-size:11px;font-weight:900;color:#1E1B18;cursor:pointer;">
              💿 ${esc(tr('打开点歌台 / QQ音乐广播', 'DJ Jukebox', '蓄音機・全員選曲', lang))}
            </button>
            ${isManual ? `
              <button type="button" data-bgm-act="auto-map" style="appearance:none;background:#DCFCE7;border:1.8px solid #1E1B18;border-radius:9px;box-shadow:0 2px 0 #1E1B18;padding:5px 8px;font-size:11px;font-weight:900;color:#14532D;cursor:pointer;">
                🔄 ${esc(tr('自动', 'Auto', '自動', lang))}
              </button>
            ` : ''}
          </div>
          <div style="font-size:9.5px;color:#A8A29E;margin-top:6px;">Audio: ${esc(track.credit)}</div>
        </div>
      ` : ''}
      <div style="display:inline-flex;align-items:center;gap:6px;background:${isSyncedLive ? '#ECFDF5' : '#FFF8EA'};border:2px solid #1E1B18;border-radius:999px;box-shadow:0 3px 0 #1E1B18;padding:4px 8px 4px 6px;font-size:11.5px;font-weight:900;color:#1E1B18;">
        <button type="button" data-bgm-act="toggle" title="${esc(enabled ? tr('点击静音配乐', 'Mute BGM', 'BGMをミュート', lang) : tr('点击开启配乐', 'Unmute BGM', 'BGMを再生', lang))}" style="appearance:none;background:${enabled ? '#DCFCE7' : '#F5F5F4'};border:1.5px solid #1E1B18;border-radius:999px;padding:2px 7px;font-size:11.5px;font-weight:900;cursor:pointer;">${icon}</button>
        <button type="button" data-bgm-act="popover" title="${esc(localizedTitle)}" style="appearance:none;background:transparent;border:none;padding:0;font-size:11.5px;font-weight:900;color:#1E1B18;cursor:pointer;max-width:${isSyncedLive ? '248px' : '164px'};overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(localizedTitle)}</button>
        <button type="button" data-bgm-act="toggle-shared-sync" title="${esc(optTip)}" style="appearance:none;background:${listenToSharedJukebox ? '#DCFCE7' : '#E0E7FF'};border:1.5px solid #1E1B18;border-radius:999px;padding:1px 6px;font-size:10.5px;font-weight:900;color:#1E1B18;cursor:pointer;">${optIcon}</button>
        <button type="button" data-bgm-act="open-jukebox" title="${esc(tr('打开庭院多人点歌唱片机', 'Open Courtyard DJ Jukebox', '庭園マルチDJ蓄音機を開く', lang))}" style="appearance:none;background:#FEF3C7;border:1.5px solid #1E1B18;border-radius:999px;padding:1px 6px;font-size:10.5px;font-weight:900;color:#78350F;cursor:pointer;">💿</button>
      </div>
    `;
    const slider = document.getElementById('oasis-bgm-vol-slider');
    if (slider) {
      slider.addEventListener('input', e => setVolume(Number(e.target.value) / 100));
    }
  }

  function handleLangSwitch() {
    renderPill();
    if (jukeboxModalOpen) renderJukeboxModal();
  }

  function handleVisibilityChange() {
    if (isDocumentHidden()) {
      hiddenResumeArmed = Boolean((unlocked || everUnlocked) && !isGlobalBgmMuted());
      hardTeardownBgmDecks({ suspendUntilGesture: true });
      renderPill();
    } else {
      if (hiddenResumeArmed && !isGlobalBgmMuted()) {
        hiddenResumeArmed = false;
        bgmSuspendedUntilGesture = false;
        unlocked = true;
        resumeCurrentMapTrackSmoothly();
      }
      armUnlockListeners();
      renderPill();
    }
  }

  function handleHostMuteSync() {
    const hostMuted = Boolean(
      global.DioramaState && typeof global.DioramaState.isAudioMuted === 'function' && global.DioramaState.isAudioMuted()
    );
    if (hostMuted) {
      if (decks) {
        for (let i = 0; i < decks.length; i++) {
          if (decks[i]) {
            decks[i].fade = 0;
            try { decks[i].el.volume = 0; } catch (_) {}
            safePauseDeck(decks[i]);
          }
        }
      }
    } else if (enabled) {
      bgmSuspendedUntilGesture = false;
      unlocked = true;
      everUnlocked = true;
      disarmUnlockListeners();
      resumeCurrentMapTrackSmoothly();
    }
    renderPill();
    if (jukeboxModalOpen) updateJukeboxDynamicRegions();
  }

  if (typeof global.addEventListener === 'function') {
    global.addEventListener('oasis:langChanged', handleLangSwitch);
    global.addEventListener('oasis:lang-changed', handleLangSwitch);
    global.addEventListener('oasis:tree-visual-changed', () => {
      bgmSuspendedUntilGesture = false;
      syncToCurrentMap();
    });
    global.addEventListener('keydown', e => {
      if (e.key === 'Escape' && !e.isComposing && !isJukeboxImeComposing && e.keyCode !== 229) {
        if (isJukeboxModalOpen()) {
          closeVinylJukeboxModal();
        }
        if (gachaActiveMode && typeof global.setTimeout === 'function') {
          global.setTimeout(() => {
            if (!isGachaOverlayVisible() && String(lastAutoMapId).toLowerCase() !== 'gacha_hall') {
              stopGachaSummonBgm();
            }
          }, 30);
        }
      }
    });
  }

  if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
    document.addEventListener('visibilitychange', handleVisibilityChange);
  }

  function boot() {
    const st = global.DioramaState && global.DioramaState.state;
    lastAutoMapId = st?.currentMap || 'studio';
    lastAutoWingId = normalizeWing(st?.countryWing || 'cn');
    if (!currentTrackKey) {
      currentTrackKey = resolveTrackKey(lastAutoMapId, lastAutoWingId);
    }
    renderPill();

    if (global.DioramaState && typeof global.DioramaState.on === 'function') {
      global.DioramaState.on('map:changed', () => {
        const s = global.DioramaState.state;
        setScene(s?.currentMap || 'studio', s?.countryWing || 'cn');
      });
      global.DioramaState.on('studio:countryWingChanged', () => {
        const s = global.DioramaState.state;
        setScene(s?.currentMap || 'studio', s?.countryWing || 'cn');
      });
      global.DioramaState.on('tree:mode', () => {
        const s = global.DioramaState.state;
        setScene(s?.currentMap || 'studio', s?.countryWing || 'cn');
      });
      global.DioramaState.on('audio:muteToggled', handleHostMuteSync);
      global.DioramaState.on('audio:muteChanged', handleHostMuteSync);
      global.DioramaState.on('audio:mutedChanged', handleHostMuteSync);
      global.DioramaState.on('lang:changed', handleLangSwitch);
    }
    if (typeof global.setInterval === 'function') {
      global.setInterval(() => {
        const s = global.DioramaState && global.DioramaState.state;
        if (s) setScene(s.currentMap || 'studio', s.countryWing || 'cn');
      }, 900);
    }
    startMultiplayerJukeboxSync();
    if (String(lastAutoMapId).toLowerCase() === 'courtyard') {
      pollCourtyardJukeboxOnce(lastAutoWingId);
    }
    armUnlockListeners();
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else setTimeout(boot, 120);
  }

  const api = {
    VERSION: BGM_VER,
    ASSET_VER,
    CHANNEL_PRIORITY,
    OPT_OUT_STORAGE_KEY,
    TRACKS,
    JUKEBOX_GROUPS,
    JUKEBOX_TRACKS,
    resolveTrackKey,
    getTrackTitle,
    getTrackRefTag,
    getLiveDisplayLabel,
    isGachaOverlayVisible,
    isPlayingGachaBgm: () => Boolean(gachaActiveMode === 'hall' || gachaActiveMode === 'summon'),
    setScene,
    syncToCurrentMap,
    playForMap: mapId => setScene(mapId, getCurrentWingNow()),
    setEnabled,
    setVolume,
    duckFor,
    duckForPrioritySfx,
    playPriorityUltSfx,
    stopPriorityUltSfx,
    getActivePrioritySfxElement,
    getDuckGain: () => duckGain,
    playGachaHallBgm,
    playGachaSummonBgm,
    stopGachaSummonBgm,
    stopGachaHallBgm,
    selectManualTrack,
    clearManualOverride,
    setAutoByMap: clearManualOverride,
    isManualOverride: () => Boolean(manualTrackKey && TRACKS[manualTrackKey]),
    extractSongQueryFromInput,
    searchCourtyardSongs,
    broadcastCourtyardJukebox,
    pollCourtyardJukeboxOnce,
    applyRemoteJukeboxBroadcast,
    getActiveSharedBroadcast: () => activeSharedBroadcast,
    isListeningToSharedJukebox: () => listenToSharedJukebox,
    setListenToSharedJukebox,
    toggleListenToSharedJukebox,
    openVinylJukeboxModal,
    openJukeboxModal: openVinylJukeboxModal,
    closeVinylJukeboxModal,
    isJukeboxModalOpen,
    isJukeboxOpen: isJukeboxModalOpen,
    getCurrentTrack: () => TRACKS[currentTrackKey] || TRACKS['studio:cn'],
    isEnabled: () => enabled,
  };

  global.OasisBgmEngine = api;
  global.OasisModules = global.OasisModules || {};
  global.OasisModules.BgmEngine = api;
  global.OasisModules.OasisBgmEngine = api;
})(typeof window !== 'undefined' ? window : globalThis);
