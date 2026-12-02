/* ============================================================================
 * 《绿洲工区 · 全地图实录原声配乐引擎 & 庭院黑胶留声唱片机》 v32.6
 * File: modules/oasis_bgm_engine.js
 *
 * Real studio-recorded instrumental soundtracks (CC BY 4.0 / Public Domain)
 * hosted locally in `media/bgm/*.mp3?v=32.6` for instant, zero-CORS playback:
 *   - courtyard:jp -> Senbazuru (Japanese Koto, Shakuhachi Flute & Cello)
 *   - courtyard:cn -> Shenyang (Traditional Chinese Erhu, Pipa & Yangqin)
 *   - courtyard:sg -> Bossa Antigua (Warm Tropical Nylon Guitar Bossa Lounge)
 *   - courtyard:us -> Clear Air (California Golden-Hour Acoustic Guitar & Piano)
 *   - studio:us/jp -> Jazz Brunch (Sleek Cozy Café Rhodes Electric Piano & Bass)
 *   - studio:cn/sg -> Late Night Radio (Warm Relaxing Lo-Fi Electric Piano Study)
 *   - plaza        -> Adventures in Adventureland (Uplifting Symphonic Town Theme)
 *   - sanctuary    -> Erik Satie: Gymnopédie No. 1 (Ethereal Minimalist Solo Piano)
 *   - workshop / neighbor -> Fretless (Upbeat Cozy Pastoral Guitar, Ukulele & Bells)
 *   - gallery / palace    -> J.S. Bach: Brandenburg Concerto No. 4 (Harpsichord & Strings)
 *
 * Features dual `<audio preload="auto" loop>` decks with silky 1.0-second volume
 * crossfading on map/wing transitions, Courtyard Vinyl Jukebox free-pick modal
 * (`#oasis-vinyl-jukebox-modal`), full trilingual (`zh / en / ja`) live labels,
 * smooth ultimate-skill ducking (`duckFor(ms)`), and a warm parchment HUD pill.
 * ============================================================================ */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'oasis_bgm_prefs_v1';
  const PILL_ID = 'oasis-bgm-pill';
  const JUKEBOX_MODAL_ID = 'oasis-vinyl-jukebox-modal';
  const JUKEBOX_STYLE_ID = 'oasis-vinyl-jukebox-style';
  const BGM_VER = '32.6';
  const CROSSFADE_SEC = 1.0;
  const TICK_MS = 40;

  // 14 Map & Country-Wing Soundtracks mapped to 10 real studio instrumental MP3s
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

    // === CORE OASIS LANDMARKS ===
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
      src: `media/bgm/bgm_gallery.mp3?v=${BGM_VER}`,
      titleZh: '许愿星尘 · 古典室内华章',
      titleEn: 'Starlight Exchange · Baroque Concerto',
      titleJa: '星屑の祈願・チェンバロ古典華章',
      refTag: '实录原声: J.S. Bach · 羽管键琴长笛与弦乐合奏',
      refTagEn: 'Studio Recording: J.S. Bach · Harpsichord, Flute & Strings',
      refTagJa: 'スタジオ生録音: J.S.バッハ・チェンバロとフルート合奏',
      credit: 'J.S. Bach / Kevin MacLeod (CC BY 4.0)',
      bpm: 177,
      chords: [[60, 64, 67, 72], [57, 60, 64, 69], [53, 57, 60, 65], [55, 59, 62, 67]],
      melody: [84, 83, 79, 76, 81, 79, 76, 72, 77, 76, 72, 69, 74, 79, 83, null],
    },
  });

  // 10 Distinct Studio Vinyl Records for the Courtyard Gramophone Jukebox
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
      zh: '🏛️ 绿洲奇境与古典大师名曲',
      en: '🏛️ Oasis Landmarks & Classical Gems',
      ja: '🏛️ オアシス広場＆クラシック名盤',
      items: Object.freeze([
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
          subZh: '世界树与月光神殿 · 空灵疗愈钢琴',
          subEn: 'Gymnopédie No. 1 · Ethereal Minimalist Solo Piano',
          subJa: '癒しのミニマル独奏ピアノ',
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
  let currentTrackKey = '';
  let manualTrackKey = ''; // Non-empty when user picked a vinyl record on the Gramophone!
  let lastAutoMapId = 'studio';
  let lastAutoWingId = 'cn';
  let duckUntilMs = 0;
  let duckGain = 1.0;
  let unlocked = false;
  let popoverOpen = false;
  let jukeboxModalOpen = false;
  let jukeboxWingContext = 'cn';
  let envelopeTimer = null;

  // Dual <audio preload="auto" loop> decks for silky 1.0s volume crossfading
  let decks = null; // [{ el, src, fade }]
  let activeIdx = 0;

  function resolveTrackKey(mapId, wingId) {
    const m = String(mapId || 'studio').trim().toLowerCase();
    const w = String(wingId || 'cn').trim().toLowerCase();
    const wClean = ['cn', 'us', 'sg', 'jp'].includes(w) ? w : 'cn';
    if (m === 'studio') return `studio:${wClean}`;
    if (m === 'courtyard') return `courtyard:${wClean}`;
    if (TRACKS[m]) return m;
    if (m.startsWith('gallery')) return 'gallery';
    return 'plaza';
  }

  function createAudioElement(idx) {
    if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
      const el = document.createElement('audio');
      el.preload = 'auto';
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
      el.preload = 'auto';
      el.loop = true;
      el.volume = 0;
      return el;
    }
    return null;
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
      { el: el0, src: '', fade: 0, playPending: false },
      { el: el1, src: '', fade: 0, playPending: false },
    ];
    if (typeof global.setInterval === 'function' && !envelopeTimer) {
      envelopeTimer = global.setInterval(stepEnvelope, TICK_MS);
    }
    return true;
  }

  function isJukeboxPlaying() {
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
    return Boolean(enabled && unlocked && !isJukeboxPlaying());
  }

  function safePlayDeck(deck) {
    if (!deck || !deck.el || !deck.src) return;
    if (!deck.el.paused || deck.playPending) return;
    try {
      deck.playPending = true;
      const p = deck.el.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          deck.playPending = false;
        }).catch(err => {
          deck.playPending = false;
          if (err && (err.name === 'NotAllowedError' || String(err).includes('NotAllowedError'))) {
            unlocked = false;
            armUnlockListeners();
          }
        });
      } else {
        deck.playPending = false;
      }
    } catch (_) {
      deck.playPending = false;
    }
  }

  function safePauseDeck(deck) {
    if (!deck || !deck.el) return;
    try {
      if (!deck.el.paused) deck.el.pause();
    } catch (_) {}
  }

  function applySmoothCurve(t) {
    const c = Math.max(0, Math.min(1, t));
    return 0.5 - 0.5 * Math.cos(Math.PI * c);
  }

  function stepEnvelope() {
    if (!decks) return;
    const dt = TICK_MS / 1000;
    const playingAllowed = shouldPlayNow();

    const targetDuck = Date.now() < duckUntilMs ? 0.22 : 1.0;
    const duckSpeed = targetDuck < duckGain ? 0.26 : 0.12;
    duckGain += (targetDuck - duckGain) * duckSpeed;
    if (Math.abs(targetDuck - duckGain) < 0.004) duckGain = targetDuck;

    for (let i = 0; i < 2; i++) {
      const deck = decks[i];
      const isActive = i === activeIdx && playingAllowed && Boolean(deck.src);
      if (isActive) {
        if (deck.el.paused) safePlayDeck(deck);
        deck.fade = Math.min(1, deck.fade + dt / CROSSFADE_SEC);
      } else {
        const fadeOutDur = playingAllowed ? CROSSFADE_SEC : 0.28;
        deck.fade = Math.max(0, deck.fade - dt / fadeOutDur);
        if (deck.fade <= 0.001) {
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

  function cueTrackSrc(nextSrc, crossfade) {
    if (!nextSrc || !ensureDecks()) return;
    const curDeck = decks[activeIdx];

    if (curDeck.src === nextSrc) {
      if (shouldPlayNow()) safePlayDeck(curDeck);
      return;
    }

    const nextIdx = curDeck.src && crossfade ? 1 - activeIdx : activeIdx;
    activeIdx = nextIdx;
    const inDeck = decks[activeIdx];

    if (inDeck.src !== nextSrc) {
      safePauseDeck(inDeck);
      inDeck.src = nextSrc;
      try {
        inDeck.el.src = nextSrc;
        inDeck.el.load();
      } catch (_) {}
    } else {
      try {
        inDeck.el.currentTime = 0;
      } catch (_) {}
    }

    inDeck.fade = 0;
    try { inDeck.el.volume = 0; } catch (_) {}

    if (shouldPlayNow()) {
      safePlayDeck(inDeck);
    }
  }

  function setScene(mapId, wingId) {
    lastAutoMapId = String(mapId || 'studio');
    lastAutoWingId = String(wingId || 'cn');
    // Respect manual Gramophone Jukebox selection until user clicks "Auto by Map"!
    if (manualTrackKey && TRACKS[manualTrackKey]) {
      return;
    }
    const nextKey = resolveTrackKey(lastAutoMapId, lastAutoWingId);
    if (nextKey === currentTrackKey) return;
    const hadPrevious = Boolean(currentTrackKey);
    currentTrackKey = nextKey;

    const track = TRACKS[currentTrackKey] || TRACKS['studio:cn'];
    cueTrackSrc(track.src, hadPrevious);
    renderPill();
    if (jukeboxModalOpen) renderJukeboxModal();
  }

  function selectManualTrack(jukeboxIdOrTrackKey) {
    const raw = String(jukeboxIdOrTrackKey || '').trim();
    const jbHit = JUKEBOX_TRACKS.find(item => item.id === raw || item.trackKey === raw);
    const nextKey = jbHit ? jbHit.trackKey : (TRACKS[raw] ? raw : '');
    if (!nextKey || !TRACKS[nextKey]) return false;

    unlocked = true;
    if (!enabled) {
      enabled = true;
      savePrefs();
    }
    const hadPrevious = Boolean(currentTrackKey);
    manualTrackKey = nextKey;
    currentTrackKey = nextKey;
    const track = TRACKS[nextKey];
    cueTrackSrc(track.src, hadPrevious);
    if (decks && decks[activeIdx]) {
      safePlayDeck(decks[activeIdx]);
    }
    renderPill();
    if (jukeboxModalOpen) renderJukeboxModal();
    return true;
  }

  function clearManualOverride() {
    manualTrackKey = '';
    const st = global.DioramaState && global.DioramaState.state;
    const mapNow = (st && st.currentMap) || lastAutoMapId || 'studio';
    const wingNow = (st && st.countryWing) || lastAutoWingId || 'cn';
    const nextKey = resolveTrackKey(mapNow, wingNow);
    const hadPrevious = Boolean(currentTrackKey);
    currentTrackKey = nextKey;
    const track = TRACKS[currentTrackKey] || TRACKS['studio:cn'];
    cueTrackSrc(track.src, hadPrevious);
    renderPill();
    if (jukeboxModalOpen) renderJukeboxModal();
    return currentTrackKey;
  }

  function setEnabled(nextVal) {
    enabled = Boolean(nextVal);
    savePrefs();
    if (!currentTrackKey) {
      const st = global.DioramaState && global.DioramaState.state;
      currentTrackKey = resolveTrackKey(st?.currentMap || 'studio', st?.countryWing || 'cn');
    }
    if (enabled) {
      unlocked = true;
      const track = TRACKS[currentTrackKey] || TRACKS['studio:cn'];
      cueTrackSrc(track.src, false);
      if (decks && decks[activeIdx]) {
        safePlayDeck(decks[activeIdx]);
      }
    }
    renderPill();
    if (jukeboxModalOpen) renderJukeboxModal();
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
  }

  let unlockArmed = false;
  function unlockOnGesture() {
    if (!currentTrackKey) {
      const st = global.DioramaState && global.DioramaState.state;
      currentTrackKey = resolveTrackKey(st?.currentMap || 'studio', st?.countryWing || 'cn');
    }
    unlocked = true;
    disarmUnlockListeners();
    if (enabled) {
      const track = TRACKS[currentTrackKey] || TRACKS['studio:cn'];
      cueTrackSrc(track.src, false);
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

  // ==========================================================================
  // Courtyard Vinyl Jukebox Modal (`#oasis-vinyl-jukebox-modal`)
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
        background: rgba(20, 16, 12, 0.56);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 16px;
        font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans", sans-serif;
        color: #1E1B18;
      }
      .ovj-shell {
        width: min(760px, 95vw);
        max-height: min(88vh, 800px);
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
        gap: 16px;
        padding: 15px 18px;
        background: #FAF0DC;
        border-bottom: 2.5px solid #1E1B18;
      }
      .ovj-turntable {
        position: relative;
        width: 84px;
        height: 84px;
        flex: 0 0 84px;
        border-radius: 16px;
        background: #78350F;
        border: 2.5px solid #1E1B18;
        box-shadow: 0 3px 0 #1E1B18, inset 0 2px 0 rgba(255,255,255,0.22);
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .ovj-vinyl-disc {
        width: 68px;
        height: 68px;
        border-radius: 50%;
        border: 2.5px solid #09090B;
        background:
          radial-gradient(circle, #1E1B18 0 10%, #FDE047 11% 27%, #B45309 28% 31%, #18181B 32% 46%, #3F3F46 47% 49%, #18181B 50% 64%, #3F3F46 65% 67%, #09090B 68% 100%);
        position: relative;
        animation: ovjVinylSpin 4.2s linear infinite;
      }
      .ovj-vinyl-disc.paused {
        animation-play-state: paused;
      }
      .ovj-vinyl-disc::after {
        content: "♪";
        position: absolute;
        top: 5px;
        left: 50%;
        transform: translateX(-50%);
        font-size: 10px;
        font-weight: 900;
        color: #FDE047;
      }
      .ovj-tonearm {
        position: absolute;
        top: 7px;
        right: 6px;
        width: 26px;
        height: 6px;
        background: #FBBF24;
        border: 1.5px solid #1E1B18;
        border-radius: 4px;
        transform-origin: right center;
        transform: rotate(-32deg);
        transition: transform 0.25s ease;
      }
      .ovj-tonearm.paused {
        transform: rotate(-8deg);
      }
      .ovj-head-meta {
        flex: 1;
        min-width: 0;
      }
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
      .ovj-title {
        margin: 0;
        font-size: 19px;
        font-weight: 900;
        line-height: 1.25;
      }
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
        gap: 10px;
        padding: 10px 18px;
        background: #FAF5E8;
        border-bottom: 2px solid #1E1B18;
      }
      .ovj-btn {
        appearance: none;
        border: 2px solid #1E1B18;
        border-radius: 11px;
        padding: 6px 12px;
        font-size: 12px;
        font-weight: 900;
        background: #FFFDF7;
        color: #1E1B18;
        box-shadow: 0 2px 0 #1E1B18;
        cursor: pointer;
      }
      .ovj-btn.active-mode {
        background: #DCFCE7;
        color: #14532D;
      }
      .ovj-btn.manual-mode {
        background: #FEF08A;
        color: #713F12;
      }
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
        padding: 14px 18px 18px;
        display: flex;
        flex-direction: column;
        gap: 14px;
      }
      .ovj-group-title {
        font-size: 12.5px;
        font-weight: 900;
        color: #57534E;
        margin: 0 0 7px;
      }
      .ovj-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(310px, 1fr));
        gap: 9px;
      }
      .ovj-track-card {
        appearance: none;
        text-align: left;
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 10px 12px;
        border-radius: 14px;
        border: 2px solid #1E1B18;
        background: #FFFDF7;
        box-shadow: 0 3px 0 #1E1B18;
        cursor: pointer;
        color: #1E1B18;
        transition: transform 0.08s ease, background-color 0.12s ease;
      }
      .ovj-track-card:hover {
        transform: translateY(-1px);
        background: #FEF9E7;
      }
      .ovj-track-card.playing {
        background: #FEF3C7;
        border-width: 2.5px;
      }
      .ovj-track-icon {
        width: 38px;
        height: 38px;
        flex: 0 0 38px;
        border-radius: 11px;
        border: 2px solid #1E1B18;
        background: #FAF0DC;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 19px;
      }
      .ovj-track-info {
        flex: 1;
        min-width: 0;
      }
      .ovj-track-name {
        font-size: 13px;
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
        padding: 3px 8px;
        border-radius: 999px;
        border: 1.5px solid #1E1B18;
        background: #FFF8EA;
        flex-shrink: 0;
      }
      .ovj-track-card.playing .ovj-track-badge {
        background: #10B981;
        color: #FFFFFF;
      }
    `;
    document.head.appendChild(style);
  }

  function renderJukeboxModal() {
    if (typeof document === 'undefined') return;
    const modal = document.getElementById(JUKEBOX_MODAL_ID);
    if (!modal) return;

    const lang = getLang();
    const curTrack = TRACKS[currentTrackKey] || TRACKS['studio:cn'];
    const curSrc = curTrack.src;
    const pct = Math.round(volume * 100);
    const isManual = Boolean(manualTrackKey && TRACKS[manualTrackKey]);
    const spinning = enabled;

    const groupsHtml = JUKEBOX_GROUPS.map(g => {
      const gTitle = lang === 'en' ? g.en : (lang === 'ja' ? g.ja : g.zh);
      const cards = g.items.map(item => {
        const tMeta = TRACKS[item.trackKey];
        const isCurrent = Boolean(tMeta && tMeta.src === curSrc);
        const nameTxt = lang === 'en' ? item.nameEn : (lang === 'ja' ? item.nameJa : item.nameZh);
        const subTxt = lang === 'en' ? item.subEn : (lang === 'ja' ? item.subJa : item.subZh);
        const badgeTxt = isCurrent
          ? tr('♫ 播放中', '♫ Playing', '♫ 再生中', lang)
          : `${tMeta ? tMeta.bpm : 80} BPM`;
        return `
          <button type="button" class="ovj-track-card ${isCurrent ? 'playing' : ''}" data-ovj-pick="${esc(item.id)}">
            <span class="ovj-track-icon" style="border-color:#1E1B18;">${esc(item.icon)}</span>
            <span class="ovj-track-info">
              <div class="ovj-track-name">${esc(nameTxt)}</div>
              <div class="ovj-track-sub">${esc(subTxt)}</div>
            </span>
            <span class="ovj-track-badge">${esc(badgeTxt)}</span>
          </button>
        `;
      }).join('');
      return `
        <div>
          <div class="ovj-group-title">${esc(gTitle)}</div>
          <div class="ovj-grid">${cards}</div>
        </div>
      `;
    }).join('');

    modal.innerHTML = `
      <div class="ovj-shell" role="dialog" aria-modal="true" aria-label="Courtyard Vinyl Gramophone Jukebox">
        <div class="ovj-head">
          <div class="ovj-turntable" aria-hidden="true">
            <div class="ovj-vinyl-disc ${spinning ? '' : 'paused'}"></div>
            <div class="ovj-tonearm ${spinning ? '' : 'paused'}"></div>
          </div>
          <div class="ovj-head-meta">
            <span class="ovj-kicker">💿 ${esc(tr(
              isManual ? '黑胶锁定点播中 · 跨图不断播' : '随地图自动叠化切歌中',
              isManual ? 'Manual Vinyl Locked · Plays Across Maps' : 'Auto-Switching Smoothly by Map',
              isManual ? 'レコード手動固定中・マップ移動でも継続' : 'マップ連動オート切替中',
              lang
            ))}</span>
            <h3 class="ovj-title">🎵 ${esc(tr('庭院复古黑胶唱片机 · 自由点歌台', 'Courtyard Vinyl Gramophone · Free Jukebox', '庭園レトロ蓄音機・自由選曲ジュークボックス', lang))}</h3>
            <div class="ovj-now">🎼 ${esc(tr('当前播放：', 'Now Playing: ', '再生中：', lang))}${esc(getTrackTitle(curTrack, lang))}</div>
          </div>
          <button type="button" class="ovj-close" data-ovj-act="close" title="${esc(tr('关闭', 'Close', '閉じる', lang))}">×</button>
        </div>

        <div class="ovj-controls">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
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
            <input type="range" min="5" max="85" value="${pct}" id="ovj-vol-slider" style="width:128px;accent-color:#0F766E;cursor:pointer;" />
            <span id="ovj-vol-pct" style="min-width:34px;text-align:right;">${pct}%</span>
          </div>
        </div>

        <div class="ovj-body">
          ${groupsHtml}
          <div style="font-size:11px;color:#78716C;font-weight:700;text-align:center;padding-top:2px;">
            ✨ ${esc(tr(
              '全部 10 张黑胶均为真乐器实录原声 · 点击任意唱片 1.0 秒丝滑叠化切歌',
              'All 10 vinyl records are real studio instrumental recordings · 1.0s smooth crossfade',
              '全10枚のレコードは生楽器スタジオ録音・クリックで1.0秒クロスフェード切替',
              lang
            ))}
          </div>
        </div>
      </div>
    `;

    const jbSlider = modal.querySelector('#ovj-vol-slider');
    if (jbSlider) {
      jbSlider.addEventListener('input', e => setVolume(Number(e.target.value) / 100));
    }
  }

  function bindJukeboxEvents(modal) {
    modal.addEventListener('pointerdown', e => e.stopPropagation());
    modal.addEventListener('click', e => {
      e.stopPropagation();
      if (e.target === modal) {
        closeVinylJukeboxModal();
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
      }
    });
  }

  function openVinylJukeboxModal(contextWing) {
    if (typeof document === 'undefined' || !document.body) return false;
    ensureJukeboxStyles();
    if (contextWing) jukeboxWingContext = String(contextWing);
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
    return true;
  }

  function closeVinylJukeboxModal() {
    const modal = typeof document !== 'undefined' ? document.getElementById(JUKEBOX_MODAL_ID) : null;
    if (modal && modal.parentNode) modal.parentNode.removeChild(modal);
    jukeboxModalOpen = false;
    const ctrl = typeof document !== 'undefined' ? document.getElementById('oasis-courtyard-ctrl') : null;
    if (ctrl) ctrl.style.display = '';
    return true;
  }

  function isJukeboxModalOpen() {
    return Boolean(jukeboxModalOpen && typeof document !== 'undefined' && document.getElementById(JUKEBOX_MODAL_ID));
  }

  // ==========================================================================
  // Compact Warm Storybook Parchment Bottom-Left BGM Pill (`bottom:14px; left:118px;`)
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
        if (cmd === 'toggle') setEnabled(!enabled);
        else if (cmd === 'popover') {
          popoverOpen = !popoverOpen;
          renderPill();
        } else if (cmd === 'open-jukebox') {
          openVinylJukeboxModal();
        } else if (cmd === 'auto-map') {
          clearManualOverride();
        }
      });
      document.body.appendChild(pill);
    }

    const lang = getLang();
    const track = TRACKS[currentTrackKey] || TRACKS['studio:cn'];
    const localizedTitle = getTrackTitle(track, lang);
    const localizedRef = getTrackRefTag(track, lang);
    const isManual = Boolean(manualTrackKey && TRACKS[manualTrackKey]);
    const icon = enabled ? (isManual ? '💿' : '🎵') : '🔇';
    const pct = Math.round(volume * 100);

    pill.innerHTML = `
      ${popoverOpen ? `
        <div style="position:absolute;bottom:42px;left:0;width:276px;background:#FFF8EA;border:2.5px solid #1E1B18;border-radius:14px;box-shadow:0 6px 0 #1E1B18,0 14px 28px rgba(20,16,12,0.28);padding:11px 13px;color:#1E1B18;">
          <div style="font-size:12px;font-weight:900;margin-bottom:3px;">🎼 ${esc(localizedTitle)}</div>
          <div style="font-size:11px;color:#0F766E;font-weight:800;margin-bottom:8px;">${esc(localizedRef)}</div>
          <div style="display:flex;align-items:center;gap:8px;font-size:11px;font-weight:800;margin-bottom:8px;">
            <span>${esc(tr('音量', 'Vol', '音量', lang))}</span>
            <input type="range" min="5" max="85" value="${pct}" id="oasis-bgm-vol-slider" style="flex:1;accent-color:#0F766E;cursor:pointer;" />
            <span id="oasis-bgm-vol-pct" style="min-width:30px;text-align:right;">${pct}%</span>
          </div>
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            <button type="button" data-bgm-act="open-jukebox" style="flex:1;appearance:none;background:#FEF08A;border:1.8px solid #1E1B18;border-radius:9px;box-shadow:0 2px 0 #1E1B18;padding:5px 8px;font-size:11px;font-weight:900;color:#1E1B18;cursor:pointer;">
              💿 ${esc(tr('打开唱片机点歌', 'Vinyl Jukebox', '蓄音機で選曲', lang))}
            </button>
            ${isManual ? `
              <button type="button" data-bgm-act="auto-map" style="appearance:none;background:#DCFCE7;border:1.8px solid #1E1B18;border-radius:9px;box-shadow:0 2px 0 #1E1B18;padding:5px 8px;font-size:11px;font-weight:900;color:#14532D;cursor:pointer;">
                🔄 ${esc(tr('自动', 'Auto', '自動', lang))}
              </button>
            ` : ''}
          </div>
          <div style="font-size:10.5px;color:#57534E;margin-top:7px;">✨ ${esc(tr(
            '切换地图或点播黑胶时，真乐器原声 1.0s 平滑叠化',
            '1.0s smooth instrumental crossfade across maps & vinyls',
            'マップ移動や選曲時に1.0秒スムーズにクロスフェード',
            lang
          ))}</div>
          <div style="font-size:9.5px;color:#A8A29E;margin-top:3px;">Audio: ${esc(track.credit)}</div>
        </div>
      ` : ''}
      <div style="display:inline-flex;align-items:center;gap:6px;background:#FFF8EA;border:2px solid #1E1B18;border-radius:999px;box-shadow:0 3px 0 #1E1B18;padding:4px 8px 4px 6px;font-size:11.5px;font-weight:900;color:#1E1B18;">
        <button type="button" data-bgm-act="toggle" title="${esc(enabled ? tr('点击静音配乐', 'Mute BGM', 'BGMをミュート', lang) : tr('点击开启配乐', 'Unmute BGM', 'BGMを再生', lang))}" style="appearance:none;background:${enabled ? '#DCFCE7' : '#F5F5F4'};border:1.5px solid #1E1B18;border-radius:999px;padding:2px 7px;font-size:11.5px;font-weight:900;cursor:pointer;">${icon}</button>
        <button type="button" data-bgm-act="popover" title="${esc(tr('查看配乐与音量', 'Track info & volume', '曲名と音量設定', lang))}" style="appearance:none;background:transparent;border:none;padding:0;font-size:11.5px;font-weight:900;color:#1E1B18;cursor:pointer;max-width:162px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(localizedTitle)}</button>
        <button type="button" data-bgm-act="open-jukebox" title="${esc(tr('打开黑胶唱片机自由点歌', 'Open Vinyl Gramophone Jukebox', '蓄音機ジュークボックスを開く', lang))}" style="appearance:none;background:#FEF3C7;border:1.5px solid #1E1B18;border-radius:999px;padding:1px 6px;font-size:10.5px;font-weight:900;color:#78350F;cursor:pointer;">💿</button>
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

  if (typeof global.addEventListener === 'function') {
    global.addEventListener('oasis:langChanged', handleLangSwitch);
    global.addEventListener('oasis:lang-changed', handleLangSwitch);
    global.addEventListener('keydown', e => {
      if (e.key === 'Escape' && isJukeboxModalOpen()) {
        closeVinylJukeboxModal();
      }
    });
  }

  function boot() {
    const st = global.DioramaState && global.DioramaState.state;
    lastAutoMapId = st?.currentMap || 'studio';
    lastAutoWingId = st?.countryWing || 'cn';
    if (!currentTrackKey) {
      currentTrackKey = resolveTrackKey(lastAutoMapId, lastAutoWingId);
    }
    ensureDecks();
    const initialTrack = TRACKS[currentTrackKey] || TRACKS['studio:cn'];
    cueTrackSrc(initialTrack.src, false);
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
      global.DioramaState.on('lang:changed', handleLangSwitch);
    }
    if (typeof global.setInterval === 'function') {
      global.setInterval(() => {
        const s = global.DioramaState && global.DioramaState.state;
        if (s) setScene(s.currentMap || 'studio', s.countryWing || 'cn');
      }, 900);
    }
    armUnlockListeners();
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else setTimeout(boot, 120);
  }

  const api = {
    VERSION: BGM_VER,
    TRACKS,
    JUKEBOX_GROUPS,
    JUKEBOX_TRACKS,
    resolveTrackKey,
    getTrackTitle,
    getTrackRefTag,
    setScene,
    setEnabled,
    setVolume,
    duckFor,
    selectManualTrack,
    clearManualOverride,
    setAutoByMap: clearManualOverride,
    isManualOverride: () => Boolean(manualTrackKey && TRACKS[manualTrackKey]),
    openVinylJukeboxModal,
    openJukeboxModal: openVinylJukeboxModal,
    closeVinylJukeboxModal,
    isJukeboxModalOpen,
    getCurrentTrack: () => TRACKS[currentTrackKey] || TRACKS['studio:cn'],
    isEnabled: () => enabled,
  };

  global.OasisBgmEngine = api;
  global.OasisModules = global.OasisModules || {};
  global.OasisModules.BgmEngine = api;
})(typeof window !== 'undefined' ? window : globalThis);
