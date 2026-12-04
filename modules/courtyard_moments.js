/* ============================================================================
 * 《绿洲工区 · 世界树 v33.0》 Four-Country Courtyard & Anonymous Moments Board
 * File: modules/courtyard_moments.js
 * Global Export: window.OasisCourtyardMoments & window.OasisModules.CourtyardMoments
 *
 * Features:
 *   - 4 Country Back-Garden Courtyards:
 *       🇯🇵 日本 · 樱花庭院 (jp)
 *       🇨🇳 中国 · 水墨山水庭院 (cn)
 *       🇸🇬 新加坡 · 花园城市狮城庭院 (sg)
 *       🇺🇸 美国 · 加州落日海岸庭院 (us)
 *   - Pure-Anonymous WeChat-Moments-style Community Board ("匿名朋友圈看板"):
 *       - Zero real names / employee IDs / emails (nobody knows who posted!)
 *       - Self-delete ("想删就删") via local random `authorToken` (`oasis_moments_author_token_v1`)
 *         & `myMomentIds` (`oasis_my_moment_ids_v1`) + HRBP governance moderation
 *       - Dual-layer UGC guardrail (`DioramaAI.moderateUgcText` + local hard regex)
 *       - Full Chinese IME composition protection & non-destructive feed updates
 *       - Real-time Top-Liked Polaroid photo selector (`getTopLikedPhotoMoment`)
 *       - Full CN / EN / JA trilingual UI & seed showcase translations
 * ============================================================================ */
(function (global) {
  'use strict';

  const MODULE_NAME = 'CourtyardMoments';
  const MODULE_VERSION = '33.0.0-courtyard';
  const STYLE_ID = 'oasis-courtyard-moments-style';
  const MODAL_ID = 'oasis-courtyard-moments-modal';
  const LIGHTBOX_ID = 'oasis-courtyard-lightbox';
  const LOCAL_CACHE_KEY = 'oasis_courtyard_moments_local_v1';
  const ALIAS_STORAGE_KEY = 'oasis_courtyard_anon_alias_v1';
  const AUTHOR_TOKEN_KEY = 'oasis_moments_author_token_v1';
  const MY_MOMENT_IDS_KEY = 'oasis_my_moment_ids_v1';
  const DELETED_MOMENT_IDS_KEY = 'oasis_deleted_moment_ids_v1';

  const SENSITIVE_MOMENT_RE = /(工资条|年终奖明细|年终奖系数|薪资明细|底薪|月薪|调薪名单|股票授予|期权明细|个人绩效等级|身份证号|银行卡号|薪资表|薪酬明细|payroll|payslip|salary\s*sheet|Bearer\s+|ark-[0-9a-f-]{16,}|\bsk-[A-Za-z0-9_-]{14,}|ghp_[A-Za-z0-9]{20,}|AKIA|uuap[_-]?token\s*[:=]|cookie\s*[:=]\s*[^\s]{24,}|色情|裸聊|约炮|黄片|嫖娼|赌博|网赌|百家乐|冰毒|大麻(?![辣婆花球圆薯糍团糖饼油酱虾鸡鱼锅豆腐])|海洛因|吸毒|毒品|\b(porn|xxx|nsfw|cocaine|heroin|meth)\b|傻逼|煞笔|(?<![妈姑姨舅大干奶老爸外])妈的(?![好菜饭猫狗花笑爱家手味话事歌照礼信])|他妈的|滚蛋|去死|草泥马|垃圾公司|傻X|sb领导|\b(fuck|shit|bitch|asshole)\b|クソ会社|死ね|バカ野郎|不想上班|不想工作|(?:老子|这活|辞职|撂挑子)不干了|摆烂等裁|混吃等死|破班|摆烂辞职|仕事したくない|会社辞めたい)/i;

  const COURTYARD_META = Object.freeze({
    jp: Object.freeze({
      id: 'jp',
      flag: '🇯🇵',
      icon: '🌸',
      bg: 'maps/map_courtyard_jp.webp?v=33.0',
      accent: '#DB2777',
      softBg: '#FCE7F3',
      nameI18n: { zh: '樱花庭院', en: 'Sakura Courtyard', ja: '桜の枯山水庭園' },
      fullI18n: {
        zh: '🇯🇵 日本 · 樱花庭院',
        en: '🇯🇵 Japan · Sakura Zen Courtyard',
        ja: '🇯🇵 日本・桜の枯山水庭園',
      },
      taglineI18n: {
        zh: '垂枝粉樱 · 锦鲤朱桥 · 枯山水后花园',
        en: 'Weeping Sakura · Koi Bridge · Zen Back Garden',
        ja: '枝垂れ桜・錦鯉の朱橋・癒しの裏庭',
      },
    }),
    cn: Object.freeze({
      id: 'cn',
      flag: '🇨🇳',
      icon: '🏔️',
      bg: 'maps/map_courtyard_cn.webp?v=33.0',
      accent: '#0F766E',
      softBg: '#CCFBF1',
      nameI18n: { zh: '水墨山水庭院', en: 'Ink-Wash Courtyard', ja: '水墨山水庭園' },
      fullI18n: {
        zh: '🇨🇳 中国 · 水墨山水庭院',
        en: '🇨🇳 China · Ink-Wash Landscape Courtyard',
        ja: '🇨🇳 中国・水墨山水庭園',
      },
      taglineI18n: {
        zh: '青绿远山 · 荷塘月洞门 · 诗意水墨后花园',
        en: 'Misty Peaks · Lotus Pond & Moon Gate Garden',
        ja: '霧の山並み・蓮池と月洞門の水墨裏庭',
      },
    }),
    sg: Object.freeze({
      id: 'sg',
      flag: '🇸🇬',
      icon: '🦁',
      bg: 'maps/map_courtyard_sg.webp?v=33.0',
      accent: '#059669',
      softBg: '#D1FAE5',
      nameI18n: { zh: '花园城市狮城庭院', en: 'Garden City Courtyard', ja: 'マーライオン空中庭園' },
      fullI18n: {
        zh: '🇸🇬 新加坡 · 花园城市狮城庭院',
        en: '🇸🇬 Singapore · Merlion Garden City Courtyard',
        ja: '🇸🇬 シンガポール・マーライオン庭園',
      },
      taglineI18n: {
        zh: '鱼尾狮喷泉 · 超级树空中花园 · 翡翠热带栈道',
        en: 'Merlion Lagoon · Supertree Grove · Tropical Boardwalk',
        ja: 'マーライオン噴水・スーパーツリー・熱帯ボードウォーク',
      },
    }),
    us: Object.freeze({
      id: 'us',
      flag: '🇺🇸',
      icon: '🌅',
      bg: 'maps/map_courtyard_us.webp?v=33.0',
      accent: '#EA580C',
      softBg: '#FFEDD5',
      nameI18n: { zh: '加州落日庭院', en: 'California Sunset Courtyard', ja: 'カリフォルニア夕日庭園' },
      fullI18n: {
        zh: '🇺🇸 美国 · 加州落日海岸庭院',
        en: '🇺🇸 US · California Golden Sunset Courtyard',
        ja: '🇺🇸 米国・カリフォルニア夕日海岸庭園',
      },
      taglineI18n: {
        zh: '太平洋橘子海晚霞 · 金门远影 · 篝火红木露台',
        en: 'Pacific Golden-Hour · Bay Bridge Horizon · Firepit Deck',
        ja: '太平洋の夕焼け・海辺の焚き火レッドウッドデッキ',
      },
    }),
  });

  const CATEGORIES = Object.freeze([
    { id: 'life',    icon: '🌿', zh: '日常随手拍', en: 'Daily Life',    ja: '日常スナップ' },
    { id: 'food',    icon: '🍜', zh: '美食探店',   en: 'Foodie Finds',  ja: 'グルメ発見' },
    { id: 'culture', icon: '🎬', zh: '影视书音',   en: 'Movies & Art',  ja: '映画・音楽' },
    { id: 'pet',     icon: '🐾', zh: '萌宠治愈',   en: 'Cozy Pets',     ja: 'ペット癒し' },
    { id: 'scenery', icon: '✈️', zh: '风景打卡',   en: 'Scenic Views',  ja: '風景スポット' },
    { id: 'news',    icon: '📰', zh: '绿洲趣闻',   en: 'Fun Tidbits',   ja: '面白ニュース' },
  ]);

  const ANON_PREFIXES = Object.freeze([
    { avatar: '🐱', zh: '樱花树下的猫', en: 'Sakura Cat',        ja: '桜の木の下の猫' },
    { avatar: '🦢', zh: '水墨泛舟客',   en: 'Ink-Wash Boater',   ja: '水墨の舟人' },
    { avatar: '🦦', zh: '狮城晚风獭',   en: 'Merlion Otter',     ja: '獅城の海風カワウソ' },
    { avatar: '🦊', zh: '加州追日狐',   en: 'Sunset Fox',        ja: '夕日を追うキツネ' },
    { avatar: '🐼', zh: '竹林品茶熊',   en: 'Bamboo Tea Bear',   ja: '竹林のお茶パンダ' },
    { avatar: '🐕', zh: '庭院晒太阳柴', en: 'Sunbathing Shiba',  ja: '日向ぼっこ柴犬' },
    { avatar: '🦫', zh: '松弛水豚君',   en: 'Chill Capybara',    ja: 'まったりカピバラ' },
    { avatar: '🦉', zh: '影院头排枭',   en: 'IMAX Night Owl',    ja: '映画館のフクロウ' },
    { avatar: '🐰', zh: '云端追风兔',   en: 'Cloud Breeze Bunny', ja: '雲風のウサギ' },
  ]);

  // Curated showcase & fun mini-news seed moments (100% anonymous, zero PII, full ZH/EN/JA support)
  const SEED_MOMENTS = Object.freeze([
    {
      momentId: 'seed_avengers5_news',
      wing: 'us',
      category: 'news',
      isSeed: true,
      isNews: true,
      authorAvatar: '🎬',
      authorAlias: '绿洲趣闻速递 · 影迷匿名站',
      authorAliasEn: 'Oasis Cinema Buzz · Anon Movie Club',
      authorAliasJa: 'オアシス映画速報・匿名シネマ部',
      locationZh: '全球庭院 · 热门趣闻',
      locationEn: 'Global Courtyards · Fun News',
      locationJa: '全庭園・注目ニュース',
      headline: '🎬 热门趣闻：《复仇者联盟5：毁灭之日》即将上映！',
      headlineEn: '🎬 Hot Buzz: "Avengers: Doomsday" Is Coming to Theaters Soon!',
      headlineJa: '🎬 注目トピック：『アベンジャーズ：ドゥームズデイ』まもなく公開！',
      content: '电影圈年底最大热点来啦！《复仇者联盟5：毁灭之日》（Avengers: Doomsday）即将登陆大银幕，小罗伯特·唐尼惊喜回归饰演「毁灭博士」，首批预告已经在影迷圈刷屏🔥 听说 IMAX 零点场已经有不少人摩拳擦掌了——匿名问一句，大家准备周末去刷吗？最期待哪位英雄回归？🍿',
      contentEn: 'Cinema’s biggest year-end event is almost here! "Avengers: Doomsday" hits the big screen soon with Robert Downey Jr. returning as Doctor Doom, and the first teaser is taking movie fans by storm 🔥 Anyone grabbing midnight IMAX tickets this weekend? Drop your favorite hero return anonymously below! 🍿',
      contentJa: '映画界最大の話題作がいよいよ登場！『アベンジャーズ：ドゥームズデイ』が大スクリーンに上陸、ロバート・ダウニー・Jr.がドクター・ドゥーム役でサプライズ復帰し予告編も大盛り上がり🔥 週末にIMAXで観に行く予定の人いますか？一番楽しみなヒーローを匿名で教えてね！🍿',
      newsCard: {
        badge: 'MOVIE NEWS · 2026 岁末大片',
        title: '《复仇者联盟5：毁灭之日》即将上映',
        subtitle: 'Avengers: Doomsday · 12.18.26 北美/全球重磅档期 · 多元宇宙终极集结',
        poster: 'maps/poster_avengers5.jpg?v=32.3',
        chips: ['🎬 官方海报已发布', '🍿 下班 IMAX 观影搭子', '⚡ 匿名影评打卡'],
        theme: 'cinema',
      },
      newsCardEn: {
        badge: 'MOVIE NEWS · 2026 BLOCKBUSTER',
        title: 'Avengers: Doomsday — Coming Soon to IMAX',
        subtitle: 'Global Theatrical Event · Ultimate Multiverse Assembly',
        poster: 'maps/poster_avengers5.jpg?v=32.3',
        chips: ['🎬 Official Poster Live', '🍿 After-Work IMAX Crew', '⚡ Anon Movie Chat'],
        theme: 'cinema',
      },
      newsCardJa: {
        badge: 'MOVIE NEWS・2026年末超大作',
        title: '『アベンジャーズ：ドゥームズデイ』公開間近',
        subtitle: 'Avengers: Doomsday・世界同時公開・マルチバース究極集結',
        poster: 'maps/poster_avengers5.jpg?v=32.3',
        chips: ['🎬 公式ポスター解禁', '🍿 仕事帰りIMAX鑑賞', '⚡ 匿名感想シェア'],
        theme: 'cinema',
      },
      images: [],
      likesCount: 28,
      likedNames: ['影院头排枭 #412', '加州追日狐 #209', '樱花树下的猫 #118', '狮城晚风獭 #305'],
      comments: [
        {
          id: 'seed_c_av1',
          authorAlias: '松弛水豚君 #704',
          authorAliasEn: 'Chill Capybara #704',
          authorAliasJa: 'まったりカピバラ #704',
          text: '刚看完预告起了一身鸡皮疙瘩！必须抢 IMAX 黄金排，绝不接受剧透哈哈哈哈',
          textEn: 'Goosebumps from that trailer! Definitely booking center-row IMAX — zero spoilers please haha!',
          textJa: '予告編で鳥肌立った！絶対IMAXの良席を予約します、ネタバレ厳禁で！笑',
          timeAgo: '12分钟前',
          timeAgoEn: '12m ago',
          timeAgoJa: '12分前',
        },
        {
          id: 'seed_c_av2',
          authorAlias: '樱花树下的猫 #118',
          authorAliasEn: 'Sakura Cat #118',
          authorAliasJa: '桜の木の下の猫 #118',
          text: '原来大家都在蹲这部！好久没这么期待一部爆米花大片了 🍿✨',
          textEn: 'So glad everyone is hyped for this too! Haven’t been this excited for a popcorn flick in ages 🍿✨',
          textJa: 'みんなも楽しみにしてて嬉しい！こんなにワクワクする大作映画は久しぶり 🍿✨',
          timeAgo: '6分钟前',
          timeAgoEn: '6m ago',
          timeAgoJa: '6分前',
        },
      ],
      createdAtTs: Math.floor(Date.now() / 1000) - 1800,
    },
    {
      momentId: 'seed_jp_sakura_life',
      wing: 'jp',
      category: 'life',
      isSeed: true,
      isNews: false,
      authorAvatar: '🐱',
      authorAlias: '樱花树下的猫 #382',
      authorAliasEn: 'Sakura Cat #382',
      authorAliasJa: '桜の木の下の猫 #382',
      locationZh: '🇯🇵 日本 · 樱花庭院',
      locationEn: '🇯🇵 Japan · Sakura Courtyard',
      locationJa: '🇯🇵 日本・桜の枯山水庭園',
      headline: '🌸 午休钻进樱花庭院发呆 10 分钟，能量瞬间回满',
      headlineEn: '🌸 10-minute lunch break daydreaming in the Sakura Courtyard — energy 100% recharged',
      headlineJa: '🌸 昼休みに桜庭園で10分ぼーっとしたらエネルギー満タン！',
      content: '今天刚发现从工区左边一拐就能走进这片樱花后花园！站朱红拱桥边看锦鲤游过、听着风吹花瓣落下的声音，顺便炫了一杯微糖抹茶拿铁，下午写方案的心情瞬间变好了🍵🌸 匿名打卡，祝路过的你今天也能准点下班～',
      contentEn: 'Just discovered this hidden Sakura Back Garden right off the hub! Watching koi swim under the vermilion bridge with a lightly sweetened matcha latte made my whole afternoon mood 10x brighter 🍵🌸 Wishing everyone reading this an easy, on-time wrap-up today!',
      contentJa: 'オフィスのすぐ隣にこんな素敵な桜の裏庭があるなんて！朱色の太鼓橋で錦鯉を眺めながら抹茶ラテを一杯、午後の気分が一気に明るくなりました🍵🌸 これを見たみんなも今日定時で帰れますように～',
      images: ['maps/map_courtyard_jp.webp?v=33.0'],
      likesCount: 19,
      likedNames: ['竹林品茶熊 #520', '庭院晒太阳柴 #144', '云端追风兔 #881'],
      comments: [
        {
          id: 'seed_c_jp1',
          authorAlias: '庭院晒太阳柴 #144',
          authorAliasEn: 'Sunbathing Shiba #144',
          authorAliasJa: '日向ぼっこ柴犬 #144',
          text: '这个角度看樱花桥太美了，感觉像一秒穿越到京都岚山！',
          textEn: 'The view of the sakura bridge from this angle feels just like Kyoto Arashiyama!',
          textJa: 'この角度から見る桜の橋、まるで京都・嵐山にワープしたみたいで最高ですね！',
          timeAgo: '25分钟前',
          timeAgoEn: '25m ago',
          timeAgoJa: '25分前',
        },
      ],
      createdAtTs: Math.floor(Date.now() / 1000) - 5400,
    },
    {
      momentId: 'seed_cn_ink_life',
      wing: 'cn',
      category: 'scenery',
      isSeed: true,
      isNews: false,
      authorAvatar: '🦢',
      authorAlias: '水墨泛舟客 #109',
      authorAliasEn: 'Ink-Wash Boater #109',
      authorAliasJa: '水墨の舟人 #109',
      locationZh: '🇨🇳 中国 · 水墨山水庭院',
      locationEn: '🇨🇳 China · Ink-Wash Courtyard',
      locationJa: '🇨🇳 中国・水墨山水庭園',
      headline: '🏔️ 水墨山水里偷得浮生半日闲，顺便安利冬日流星雨',
      headlineEn: '🏔️ A peaceful breather in the Ink-Wash Garden + Geminids meteor shower tip',
      headlineJa: '🏔️ 水墨山水庭園でひと休み＆ふたご座流星群のお知らせ',
      content: '踏出月洞门看到这一整片青绿水墨山水和飞瀑荷塘，突然懂了古人为什么喜欢在园林里发呆。顺便分享个浪漫小趣闻：下周双子座流星雨就要迎来极大期啦，听说今年月相干扰很小，周末有人打算裹紧羽绒服去郊外碰碰运气吗？🌠🫖',
      contentEn: 'Stepping through the moon gate into misty blue-green peaks and a lotus waterfall makes it obvious why classical poets loved garden strolls. Fun stargazing tip: the Geminids meteor shower peaks next week under clear dark skies — anyone bundling up to catch shooting stars this weekend? 🌠🫖',
      contentJa: '月洞門をくぐると広がる青緑山水と蓮池の滝、昔の詩人が庭園を愛した理由がよく分かります。ちなみに来週はふたご座流星群が極大！月明かりも少ないそうなので、週末に星空を見に行く人はいますか？🌠🫖',
      images: ['maps/map_courtyard_cn.webp?v=33.0'],
      likesCount: 22,
      likedNames: ['樱花树下的猫 #382', '狮城晚风獭 #205', '影院头排枭 #412'],
      comments: [
        {
          id: 'seed_c_cn1',
          authorAlias: '云端追风兔 #881',
          authorAliasEn: 'Cloud Breeze Bunny #881',
          authorAliasJa: '雲風のウサギ #881',
          text: '水墨庭院配双子座流星雨预告，浪漫值直接拉满！',
          textEn: 'Ink-wash garden + Geminids meteor shower tip — pure cozy romance!',
          textJa: '水墨庭園と流星群の組み合わせ、ロマンチック度満点ですね！',
          timeAgo: '41分钟前',
          timeAgoEn: '41m ago',
          timeAgoJa: '41分前',
        },
      ],
      createdAtTs: Math.floor(Date.now() / 1000) - 9600,
    },
    {
      momentId: 'seed_sg_merlion_life',
      wing: 'sg',
      category: 'food',
      isSeed: true,
      isNews: false,
      authorAvatar: '🦦',
      authorAlias: '狮城晚风獭 #205',
      authorAliasEn: 'Merlion Otter #205',
      authorAliasJa: '獅城の海風カワウソ #205',
      locationZh: '🇸🇬 新加坡 · 花园城市狮城庭院',
      locationEn: '🇸🇬 Singapore · Merlion Courtyard',
      locationJa: '🇸🇬 シンガポール・マーライオン庭園',
      headline: '🦁 鱼尾狮喷水声 + 冰咖椰吐司，午后松弛感拉满',
      headlineEn: '🦁 Merlion fountain breeze + iced Teh-C & Kaya Toast = peak afternoon chill',
      headlineJa: '🦁 マーライオンの噴水音＋冷たいテ・Cとカヤトーストで癒しの午後',
      content: '穿过玻璃花房门就是超级树和喷水鱼尾狮，连空气都是热带花园的味道🌿 分享今日份小小确幸：楼下 Kopitiam 阿姨今天多给了我一勺咖椰酱，配冰 Teh-C 简直绝配！听说滨海湾年底灯光秀快换新主题了，坐等大家匿名晒图～',
      contentEn: 'Supertrees and the Merlion fountain right outside the conservatory door — you can almost smell the tropical orchids 🌿 Little win today: the Kopitiam auntie added an extra scoop of kaya jam on my toast, unbeatable with iced Teh-C! Can’t wait to see everyone’s Marina Bay light show snaps!',
      contentJa: 'ガラス温室を抜けるとスーパーツリーとマーライオンの噴水🌿 今日の小さな幸せ：コピティアムのおばちゃんがカヤジャムを多めに塗ってくれて、アイス・テ・Cと相性抜群でした！マリーナベイのライトショー写真も待ってます～',
      images: ['maps/map_courtyard_sg.webp?v=33.0'],
      likesCount: 16,
      likedNames: ['加州追日狐 #614', '松弛水豚君 #704'],
      comments: [
        {
          id: 'seed_c_sg1',
          authorAlias: '竹林品茶熊 #520',
          authorAliasEn: 'Bamboo Tea Bear #520',
          authorAliasJa: '竹林のお茶パンダ #520',
          text: '隔着屏幕都馋咖椰吐司配半熟蛋了 😋',
          textEn: 'Craving kaya butter toast and soft-boiled eggs through the screen right now 😋',
          textJa: '画面越しでもカヤトーストと半熟卵が食べたくなってきた 😋',
          timeAgo: '1小时前',
          timeAgoEn: '1h ago',
          timeAgoJa: '1時間前',
        },
      ],
      createdAtTs: Math.floor(Date.now() / 1000) - 14400,
    },
    {
      momentId: 'seed_us_sunset_life',
      wing: 'us',
      category: 'scenery',
      isSeed: true,
      isNews: false,
      authorAvatar: '🦊',
      authorAlias: '加州追日狐 #614',
      authorAliasEn: 'Sunset Fox #614',
      authorAliasJa: '夕日を追うキツネ #614',
      locationZh: '🇺🇸 美国 · 加州落日庭院',
      locationEn: '🇺🇸 US · California Sunset Courtyard',
      locationJa: '🇺🇸 米国・カリフォルニア夕日庭園',
      headline: '🌅 加州橘子海落日 & 篝火露台，顺手分享宇宙奇观小新闻',
      headlineEn: '🌅 California golden-hour firepit deck & a matching deep-space nebula snap',
      headlineJa: '🌅 カリフォルニア夕焼け焚き火テラス＆宇宙の絶景ニュース',
      content: '推开红砖拱门撞见整片太平洋橘紫落日和暖光串灯，感觉今天所有 deadline 焦虑都被晚风吹散一半了🔥🌅 顺带一则有趣小新闻：深空望远镜最新公布了一张超清晰「光羽星云」照片，配色跟今晚这片加州晚霞居然一模一样！',
      contentEn: 'Stepping onto the string-lit redwood deck overlooking a tangerine-violet Pacific sunset melts away any deadline stress 🔥🌅 Fun space tidbit: the latest deep-space telescope image of the Feather Plume Nebula has the exact same sunset palette as tonight’s coast!',
      contentJa: 'アーチを抜けると広がる太平洋のオレンジ紫の夕焼けとストリングライト、締め切りの疲れも海風に溶けていく気分🔥🌅 ちなみに最新の宇宙望遠鏡が公開した星雲写真が、今夜のカリフォルニアの夕空とそっくりな色合いでした！',
      images: ['maps/map_courtyard_us.webp?v=33.0'],
      likesCount: 24,
      likedNames: ['影院头排枭 #412', '水墨泛舟客 #109', '樱花树下的猫 #382'],
      comments: [],
      createdAtTs: Math.floor(Date.now() / 1000) - 21600,
    },
    {
      momentId: 'seed_winter_fun_news',
      wing: 'cn',
      category: 'news',
      isSeed: true,
      isNews: true,
      authorAvatar: '📰',
      authorAlias: '绿洲趣闻速递 · 生活发现官',
      authorAliasEn: 'Oasis Lifestyle Digest · Cozy Picks',
      authorAliasJa: 'オアシス暮らし通信・冬のおすすめ帳',
      locationZh: '全球庭院 · 趣味小新闻',
      locationEn: 'Global Courtyards · Fun Tidbits',
      locationJa: '全庭園・面白トピック',
      headline: '🎮 趣闻彩蛋：2026 TGA 年度游戏颁奖季 & 冬季热红酒安利墙开启！',
      headlineEn: '🎮 Year-End Fun: 2026 TGA Game Awards Season & Winter Mulled Wine Picks!',
      headlineJa: '🎮 年末トピック：TGA 2026 ゲームアワード＆冬のホットワインおすすめ帳！',
      content: '岁末趣味小报来报到✨ 除了《复仇者联盟5》即将上映，今年 TGA 最佳游戏提名也刚刚引发热议，而且各大城市街角的热红酒、糖炒栗子和烤红薯摊已经悄悄回归！因为这里是「完全匿名」的朋友圈，大胆留下你最近最想安利的一部电影、一款游戏或一家宝藏小馆吧👇',
      contentEn: 'Year-end cozy digest is here ✨ Alongside "Avengers: Doomsday", the 2026 TGA Game of the Year nominees are sparking lively debate, and roasted chestnuts & mulled cider stalls are back in town! Since this board is 100% anonymous, drop a movie, game, or hidden café gem you love below 👇',
      contentJa: '年末ほっこり通信です✨ 『アベンジャーズ』新作に加え、今年のTGAゲームアワードノミネートも話題沸騰中！街角には焼き栗やホットワインの季節が戻ってきました。ここは完全匿名なので、最近おすすめの映画・ゲーム・隠れ家カフェを気軽にシェアしてね👇',
      newsCard: {
        badge: 'OASIS DIGEST · 轻松小新闻',
        title: '年末快乐清单：大片 × TGA 游戏季 × 冬季宝藏美食',
        subtitle: '匿名种草不社恐 · 点赞评论全程不显示真实姓名与工号',
        chips: ['🎮 TGA 2026', '🍷 冬日暖饮', '✨ 匿名互相种草'],
        theme: 'digest',
      },
      newsCardEn: {
        badge: 'OASIS DIGEST · COZY PICKS',
        title: 'Year-End Joy List: Blockbusters × TGA Games × Winter Treats',
        subtitle: 'Zero social pressure · 100% anonymous likes, posts & replies',
        chips: ['🎮 TGA 2026', '🍷 Warm Winter Drinks', '✨ Anon Recommendations'],
        theme: 'digest',
      },
      newsCardJa: {
        badge: 'OASIS DIGEST・ほっこり小新聞',
        title: '年末お楽しみリスト：映画大作 × TGAゲーム祭 × 冬の味覚',
        subtitle: '実名・社員番号ゼロで気軽にシェア＆いいね',
        chips: ['🎮 TGA 2026', '🍷 冬のあったか飲み物', '✨ 匿名おすすめ交換'],
        theme: 'digest',
      },
      images: [],
      likesCount: 15,
      likedNames: ['庭院晒太阳柴 #144', '狮城晚风獭 #205'],
      comments: [],
      createdAtTs: Math.floor(Date.now() / 1000) - 28800,
    },
  ]);

  let isModalOpen = false;
  let isImeComposing = false;
  let activeFilter = 'all'; // 'all' | 'news' | 'jp' | 'cn' | 'sg' | 'us'
  let activeWingContext = 'cn';
  let composerOpen = false;
  let composerCategory = 'life';
  let composerWing = 'cn';
  let composerDraftText = '';
  let composerImages = []; // Array of compressed JPEG data URLs (max 4)
  let composerBusy = false;
  let cachedAuthorToken = '';
  let myMomentIds = null;
  let deletedMomentIds = null;
  let inlineToastState = null;
  let inlineToastTimer = null;
  let feedMoments = [];
  let lastFetchAt = 0;
  let myAnonIdentity = null;
  let openCommentIds = new Set();

  function emitMomentsChanged(wingOpt) {
    if (typeof global.dispatchEvent === 'function' && typeof global.CustomEvent === 'function') {
      try {
        global.dispatchEvent(new global.CustomEvent('oasis:momentsChanged', {
          detail: { wing: normalizeWing(wingOpt || activeWingContext) },
        }));
      } catch (_) {}
    }
  }

  function getAuthorToken() {
    if (cachedAuthorToken && cachedAuthorToken.length >= 16) return cachedAuthorToken;
    try {
      const saved = global.localStorage && global.localStorage.getItem(AUTHOR_TOKEN_KEY);
      if (saved && typeof saved === 'string' && saved.trim().length >= 16) {
        cachedAuthorToken = saved.trim();
        return cachedAuthorToken;
      }
    } catch (_) {}
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let tok = '';
    if (global.crypto && typeof global.crypto.getRandomValues === 'function') {
      const buf = new Uint8Array(24);
      global.crypto.getRandomValues(buf);
      for (let i = 0; i < 24; i++) {
        tok += alphabet[buf[i] % alphabet.length];
      }
    } else {
      for (let i = 0; i < 24; i++) {
        tok += alphabet[Math.floor(Math.random() * alphabet.length)];
      }
    }
    cachedAuthorToken = tok;
    try {
      if (global.localStorage) global.localStorage.setItem(AUTHOR_TOKEN_KEY, tok);
    } catch (_) {}
    return tok;
  }

  function getMyMomentIds() {
    if (myMomentIds instanceof Set) return myMomentIds;
    myMomentIds = new Set();
    try {
      const raw = global.localStorage && global.localStorage.getItem(MY_MOMENT_IDS_KEY);
      if (raw) {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr)) {
          arr.forEach(id => {
            const s = String(id || '').trim();
            if (s) myMomentIds.add(s);
          });
        }
      }
    } catch (_) {}
    return myMomentIds;
  }

  function persistMyMomentIds() {
    const setObj = getMyMomentIds();
    try {
      if (global.localStorage) {
        global.localStorage.setItem(MY_MOMENT_IDS_KEY, JSON.stringify(Array.from(setObj).slice(-200)));
      }
    } catch (_) {}
  }

  function recordMyMomentId(momentId) {
    const clean = String(momentId || '').trim();
    if (!clean) return;
    getMyMomentIds().add(clean);
    persistMyMomentIds();
  }

  function removeMyMomentId(momentId) {
    const clean = String(momentId || '').trim();
    if (!clean) return;
    if (getMyMomentIds().delete(clean)) {
      persistMyMomentIds();
    }
  }

  function getDeletedMomentIds() {
    if (deletedMomentIds instanceof Set) return deletedMomentIds;
    deletedMomentIds = new Set();
    try {
      const raw = global.localStorage && global.localStorage.getItem(DELETED_MOMENT_IDS_KEY);
      if (raw) {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr)) {
          arr.forEach(id => {
            const s = String(id || '').trim();
            if (s) deletedMomentIds.add(s);
          });
        }
      }
    } catch (_) {}
    return deletedMomentIds;
  }

  function recordDeletedMomentId(momentId) {
    const clean = String(momentId || '').trim();
    if (!clean) return;
    const setObj = getDeletedMomentIds();
    setObj.add(clean);
    try {
      if (global.localStorage) {
        global.localStorage.setItem(DELETED_MOMENT_IDS_KEY, JSON.stringify(Array.from(setObj).slice(-200)));
      }
    } catch (_) {}
  }

  function isHrbpAdminMode() {
    return Boolean(global && global.__OASIS_IS_HRBP_ADMIN__ === true);
  }

  function canDeleteMoment(m) {
    if (!m || !m.momentId || m.isSeed) return false;
    if (isHrbpAdminMode()) return true;
    if (m.ownedByMe === true || m.canDelete === true) return true;
    return getMyMomentIds().has(String(m.momentId));
  }

  function normalizeWing(raw) {
    const s = String(raw || '').trim().toLowerCase();
    if (s === 'jp' || s === 'japan' || s === 'ja') return 'jp';
    if (s === 'sg' || s === 'singapore') return 'sg';
    if (s === 'us' || s === 'usa' || s === 'america') return 'us';
    return 'cn';
  }

  function cloneMoment(m) {
    const mid = String(m.momentId || m.id || '');
    const isSeed = Boolean(m.isSeed || mid.startsWith('seed_'));
    const seedRef = isSeed ? SEED_MOMENTS.find(s => s.momentId === mid) : null;
    const src = seedRef ? Object.assign({}, seedRef, m) : m;
    return {
      momentId: mid,
      wing: normalizeWing(src.wing),
      category: String(src.category || 'life'),
      isSeed,
      isNews: Boolean(src.isNews || src.category === 'news'),
      authorAvatar: String(src.authorAvatar || '🌿'),
      authorAlias: String(src.authorAlias || '绿洲旅人'),
      authorAliasEn: String(src.authorAliasEn || ''),
      authorAliasJa: String(src.authorAliasJa || ''),
      locationZh: String(src.locationZh || ''),
      locationEn: String(src.locationEn || ''),
      locationJa: String(src.locationJa || ''),
      headline: String(src.headline || ''),
      headlineEn: String(src.headlineEn || ''),
      headlineJa: String(src.headlineJa || ''),
      content: String(src.content || ''),
      contentEn: String(src.contentEn || ''),
      contentJa: String(src.contentJa || ''),
      newsCard: src.newsCard ? Object.assign({}, src.newsCard) : null,
      newsCardEn: src.newsCardEn ? Object.assign({}, src.newsCardEn) : null,
      newsCardJa: src.newsCardJa ? Object.assign({}, src.newsCardJa) : null,
      images: Array.isArray(src.images) ? src.images.slice(0, 4) : [],
      likesCount: Math.max(0, Number(src.likesCount || 0)),
      likedByMe: Boolean(src.likedByMe),
      ownedByMe: Boolean(!isSeed && (src.ownedByMe || (mid && getMyMomentIds().has(mid)))),
      canDelete: Boolean(!isSeed && (src.canDelete || src.ownedByMe || (mid && getMyMomentIds().has(mid)))),
      likedNames: Array.isArray(src.likedNames) ? src.likedNames.slice(0, 8) : [],
      comments: Array.isArray(src.comments) ? src.comments.map(c => Object.assign({}, c)) : [],
      createdAtTs: Number(src.createdAtTs || Math.floor(Date.now() / 1000)),
      timeAgo: src.timeAgo || '',
    };
  }

  feedMoments = SEED_MOMENTS.map(cloneMoment);

  function getLang(langOpt) {
    if (langOpt === 'en' || langOpt === 'ja' || langOpt === 'zh') return langOpt;
    if (global.OasisI18n && typeof global.OasisI18n.getLang === 'function') {
      return global.OasisI18n.getLang();
    }
    if (global.DioramaState && typeof global.DioramaState.getLang === 'function') {
      return global.DioramaState.getLang();
    }
    return 'zh';
  }

  function tr(zh, en, ja, langOpt) {
    const l = getLang(langOpt);
    if (l === 'en') return en;
    if (l === 'ja') return ja;
    return zh;
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getPeerId() {
    try {
      const livePeer = global.OasisModules?.LiveCoop?.getMyPeerId?.();
      if (livePeer && typeof livePeer === 'string' && livePeer.trim()) return livePeer.trim();
    } catch (_) {}
    try {
      const dcPeer = global.OasisDailyCheckin?.getPeerId?.();
      if (dcPeer && typeof dcPeer === 'string' && dcPeer.trim()) return dcPeer.trim();
    } catch (_) {}
    try {
      const saved = global.localStorage && global.localStorage.getItem('oasis_mvp_peer_id');
      if (saved && saved.trim()) return saved.trim();
      const fresh = 'peer_ct_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
      if (global.localStorage) global.localStorage.setItem('oasis_mvp_peer_id', fresh);
      return fresh;
    } catch (_) {
      return 'peer_ct_guest';
    }
  }

  function rollAnonIdentity(persist) {
    const pick = ANON_PREFIXES[Math.floor(Math.random() * ANON_PREFIXES.length)];
    const num = 100 + Math.floor(Math.random() * 899);
    const idObj = {
      avatar: pick.avatar,
      aliasZh: `${pick.zh} #${num}`,
      aliasEn: `${pick.en} #${num}`,
      aliasJa: `${pick.ja} #${num}`,
    };
    myAnonIdentity = idObj;
    if (persist) {
      try { global.localStorage?.setItem(ALIAS_STORAGE_KEY, JSON.stringify(idObj)); } catch (_) {}
    }
    return idObj;
  }

  function getAnonIdentity() {
    if (myAnonIdentity) return myAnonIdentity;
    try {
      const raw = global.localStorage && global.localStorage.getItem(ALIAS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.aliasZh) {
          myAnonIdentity = parsed;
          return myAnonIdentity;
        }
      }
    } catch (_) {}
    return rollAnonIdentity(true);
  }

  function getAnonDisplayName() {
    const id = getAnonIdentity();
    const l = getLang();
    if (l === 'en') return id.aliasEn || id.aliasZh;
    if (l === 'ja') return id.aliasJa || id.aliasZh;
    return id.aliasZh;
  }

  function formatRelativeTime(tsSec) {
    const diff = Math.max(0, Math.floor(Date.now() / 1000) - Number(tsSec || 0));
    if (diff < 60) return tr('刚刚', 'Just now', 'たった今');
    if (diff < 3600) {
      const m = Math.floor(diff / 60);
      return tr(`${m}分钟前`, `${m}m ago`, `${m}分前`);
    }
    if (diff < 86400) {
      const h = Math.floor(diff / 3600);
      return tr(`${h}小时前`, `${h}h ago`, `${h}時間前`);
    }
    const d = Math.floor(diff / 86400);
    return tr(`${d}天前`, `${d}d ago`, `${d}日前`);
  }

  function apiBaseUrl(path) {
    if (typeof global.oasisApiUrl === 'function') return global.oasisApiUrl(path);
    return path;
  }

  function canCallApi() {
    if (global.OasisCloudBridge && global.OasisCloudBridge.active) return true;
    const loc = global.location;
    if (!loc || loc.protocol === 'file:') return false;
    if (/\.(surge\.sh|vercel\.app|netlify\.app|github\.io|pages\.dev)$/i.test(loc.hostname || '')) return false;
    return typeof global.fetch === 'function';
  }

  function loadLocalFallback() {
    const deletedSet = getDeletedMomentIds();
    try {
      const raw = global.localStorage && global.localStorage.getItem(LOCAL_CACHE_KEY);
      if (!raw) return SEED_MOMENTS.filter(s => !deletedSet.has(s.momentId)).map(cloneMoment);
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed) || parsed.length === 0) {
        return SEED_MOMENTS.filter(s => !deletedSet.has(s.momentId)).map(cloneMoment);
      }
      const byId = new Map();
      parsed.forEach(item => {
        const m = cloneMoment(item);
        if (m.momentId && !m.momentId.startsWith('__') && !deletedSet.has(m.momentId)) {
          byId.set(m.momentId, m);
        }
      });
      SEED_MOMENTS.forEach(seed => {
        if (!deletedSet.has(seed.momentId) && !byId.has(seed.momentId)) {
          byId.set(seed.momentId, cloneMoment(seed));
        }
      });
      return Array.from(byId.values()).sort((a, b) => (b.createdAtTs || 0) - (a.createdAtTs || 0));
    } catch (_) {
      return SEED_MOMENTS.filter(s => !deletedSet.has(s.momentId)).map(cloneMoment);
    }
  }

  function saveLocalFallback(list) {
    try {
      if (global.localStorage) {
        global.localStorage.setItem(LOCAL_CACHE_KEY, JSON.stringify(list.slice(0, 60)));
      }
    } catch (_) {}
  }

  feedMoments = loadLocalFallback();

  function mergeMomentsFromServer(serverList) {
    const deletedSet = getDeletedMomentIds();
    const byId = new Map();
    if (Array.isArray(serverList)) {
      serverList.forEach(item => {
        const m = cloneMoment(item);
        if (m.momentId && !m.momentId.startsWith('__') && !deletedSet.has(m.momentId)) {
          byId.set(m.momentId, m);
        }
      });
    }
    if (byId.size === 0) {
      SEED_MOMENTS.forEach(seed => {
        if (!deletedSet.has(seed.momentId)) byId.set(seed.momentId, cloneMoment(seed));
      });
    }
    feedMoments = Array.from(byId.values()).sort((a, b) => (b.createdAtTs || 0) - (a.createdAtTs || 0));
    saveLocalFallback(feedMoments);
    return feedMoments;
  }

  async function refresh(force) {
    const now = Date.now();
    if (!force && now - lastFetchAt < 2500 && feedMoments.length > 0) {
      return feedMoments;
    }
    lastFetchAt = now;
    if (!canCallApi()) {
      feedMoments = loadLocalFallback();
      if (isModalOpen) renderFeedListOnly({ fromAsyncRefresh: true });
      emitMomentsChanged(activeWingContext);
      return feedMoments;
    }
    try {
      const peer = encodeURIComponent(getPeerId());
      const tok = encodeURIComponent(getAuthorToken());
      const res = await global.fetch(apiBaseUrl(`/api/oasis/courtyard_moments?peerId=${peer}&authorToken=${tok}&limit=60`), {
        method: 'GET',
        cache: 'no-store',
      });
      if (res && res.ok) {
        const data = await res.json();
        if (data && data.ok && Array.isArray(data.moments)) {
          mergeMomentsFromServer(data.moments);
          if (isModalOpen) renderFeedListOnly({ fromAsyncRefresh: true });
          emitMomentsChanged(activeWingContext);
          return feedMoments;
        }
      }
    } catch (_) {}
    feedMoments = loadLocalFallback();
    if (isModalOpen) renderFeedListOnly({ fromAsyncRefresh: true });
    emitMomentsChanged(activeWingContext);
    return feedMoments;
  }

  function compressImageFile(file) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type || !file.type.startsWith('image/')) {
        reject(new Error('invalid_image'));
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('read_failed'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('decode_failed'));
        img.onload = () => {
          const maxDim = 720;
          let w = img.naturalWidth || img.width || 640;
          let h = img.naturalHeight || img.height || 480;
          if (w > maxDim || h > maxDim) {
            const ratio = Math.min(maxDim / w, maxDim / h);
            w = Math.max(1, Math.round(w * ratio));
            h = Math.max(1, Math.round(h * ratio));
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          let out = '';
          try {
            out = canvas.toDataURL('image/jpeg', 0.78);
          } catch (_) {
            out = String(reader.result || '');
          }
          resolve(out);
        };
        img.src = String(reader.result || '');
      };
      reader.readAsDataURL(file);
    });
  }

  function getDefaultComposerStatusText() {
    return tr(
      '💡 支持图文同时发布：点击「上传图片」/ 拖拽图片 / Ctrl+V 粘贴图片，自动压缩高清保存',
      '💡 Supports text + up to 4 photos via click, drag-drop, or paste',
      '💡 テキスト＋写真最大4枚に対応（いつでも削除可能）'
    );
  }

  function clearComposerErrorStateInPlace() {
    if (typeof document === 'undefined') return;
    const statusEl = document.getElementById('ocm-composer-status');
    if (statusEl && statusEl.dataset && statusEl.dataset.hasError === '1') {
      statusEl.dataset.hasError = '0';
      statusEl.style.color = '#57534E';
      statusEl.textContent = getDefaultComposerStatusText();
    }
    if (inlineToastState && inlineToastState.isError) {
      inlineToastState = null;
      const bannerEl = document.getElementById('ocm-inline-toast');
      if (bannerEl && bannerEl.parentNode) bannerEl.parentNode.removeChild(bannerEl);
    }
  }

  function showToast(msg, isError) {
    inlineToastState = {
      msg: String(msg || ''),
      isError: Boolean(isError),
      ts: Date.now(),
    };
    if (inlineToastTimer) clearTimeout(inlineToastTimer);
    inlineToastTimer = setTimeout(() => {
      inlineToastState = null;
      const bannerEl = typeof document !== 'undefined' ? document.getElementById('ocm-inline-toast') : null;
      if (bannerEl && bannerEl.parentNode) bannerEl.parentNode.removeChild(bannerEl);
    }, 4500);

    if (typeof document !== 'undefined') {
      const statusEl = document.getElementById('ocm-composer-status');
      if (statusEl) {
        statusEl.textContent = msg;
        statusEl.style.color = isError ? '#B91C1C' : '#0F766E';
        statusEl.dataset.hasError = isError ? '1' : '0';
      }
      const toastSlot = document.getElementById('ocm-toast-slot');
      const feedScroll = document.getElementById('ocm-feed-scroll');
      const host = toastSlot || feedScroll;
      if (host) {
        let bannerEl = document.getElementById('ocm-inline-toast');
        if (!bannerEl) {
          bannerEl = document.createElement('div');
          bannerEl.id = 'ocm-inline-toast';
          host.insertBefore(bannerEl, host.firstChild);
        }
        bannerEl.className = 'ocm-inline-toast ' + (isError ? 'err' : 'ok');
        bannerEl.textContent = String(msg || '');
      }
    }

    try {
      if (global.DioramaUI && typeof global.DioramaUI.showWhisper === 'function') {
        global.DioramaUI.showWhisper(msg);
      }
    } catch (_) {}
  }

  function ensureStyles() {
    if (typeof document === 'undefined' || !document.head || document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      #${MODAL_ID} {
        position: fixed;
        inset: 0;
        z-index: 9600;
        background: rgba(24, 20, 16, 0.56);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 18px;
        font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans", "Segoe UI", sans-serif;
        color: #1E1B18;
      }
      .ocm-shell {
        width: min(860px, 95vw);
        max-height: min(88vh, 840px);
        background: #FFF8EA;
        border: 3px solid #1E1B18;
        border-radius: 22px;
        box-shadow: 0 10px 0 #1E1B18, 0 22px 48px rgba(15, 12, 10, 0.42);
        display: flex;
        flex-direction: column;
        overflow: hidden;
      }
      .ocm-hero {
        position: relative;
        min-height: 126px;
        padding: 16px 20px 14px;
        background-size: cover;
        background-position: center 42%;
        border-bottom: 2.5px solid #1E1B18;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        gap: 10px;
      }
      .ocm-hero::before {
        content: "";
        position: absolute;
        inset: 0;
        background: linear-gradient(100deg, rgba(24, 20, 16, 0.78) 0%, rgba(24, 20, 16, 0.48) 55%, rgba(24, 20, 16, 0.68) 100%);
      }
      .ocm-hero-row {
        position: relative;
        z-index: 2;
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 12px;
      }
      .ocm-title-wrap {
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .ocm-kicker {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        width: fit-content;
        padding: 3px 10px;
        border-radius: 999px;
        background: #FEF3C7;
        border: 1.5px solid #1E1B18;
        font-size: 11px;
        font-weight: 900;
        color: #78350F;
      }
      .ocm-title {
        margin: 0;
        font-size: 21px;
        font-weight: 900;
        color: #FFFDF7;
        text-shadow: 0 2px 6px rgba(0, 0, 0, 0.55);
      }
      .ocm-sub {
        font-size: 12px;
        font-weight: 700;
        color: #FEF3C7;
        text-shadow: 0 1px 4px rgba(0, 0, 0, 0.55);
      }
      .ocm-hero-actions {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-shrink: 0;
      }
      .ocm-btn {
        appearance: none;
        border: 2px solid #1E1B18;
        border-radius: 12px;
        padding: 7px 13px;
        font-size: 12.5px;
        font-weight: 900;
        cursor: pointer;
        background: #FFFDF7;
        color: #1E1B18;
        box-shadow: 0 3px 0 #1E1B18;
        transition: transform 0.08s ease;
      }
      .ocm-btn:active { transform: translateY(2px); box-shadow: 0 1px 0 #1E1B18; }
      .ocm-btn.primary { background: #FDE047; color: #1E1B18; }
      .ocm-btn.emerald { background: #BBF7D0; color: #14532D; }
      .ocm-btn.close { background: #FEE2E2; color: #991B1B; padding: 7px 11px; }
      .ocm-btn.sm { padding: 4px 9px; font-size: 11.5px; border-radius: 9px; box-shadow: 0 2px 0 #1E1B18; }
      .ocm-toolbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 8px;
        padding: 10px 18px;
        background: #FAF1DE;
        border-bottom: 2px solid #1E1B18;
      }
      .ocm-tabs {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 6px;
      }
      .ocm-tab {
        appearance: none;
        border: 1.8px solid #1E1B18;
        border-radius: 999px;
        padding: 5px 11px;
        font-size: 12px;
        font-weight: 800;
        background: #FFFDF7;
        color: #44403C;
        cursor: pointer;
      }
      .ocm-tab.active {
        background: #1E1B18;
        color: #FFF8EA;
      }
      .ocm-anon-badge {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        font-size: 11.5px;
        font-weight: 800;
        color: #57534E;
        background: #FFFDF7;
        border: 1.5px dashed #A8A29E;
        border-radius: 999px;
        padding: 4px 10px;
      }
      .ocm-body {
        flex: 1;
        overflow-y: auto;
        padding: 16px 20px 22px;
        display: flex;
        flex-direction: column;
        gap: 14px;
        background: #FFF8EA;
      }
      .ocm-composer {
        background: #FFFDF7;
        border: 2.5px solid #1E1B18;
        border-radius: 16px;
        box-shadow: 0 4px 0 #1E1B18;
        padding: 14px 16px;
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .ocm-composer-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 8px;
      }
      .ocm-composer textarea {
        width: 100%;
        min-height: 78px;
        resize: vertical;
        border: 2px solid #1E1B18;
        border-radius: 12px;
        padding: 10px 12px;
        font-size: 13.5px;
        font-family: inherit;
        background: #FFFBF2;
        color: #1E1B18;
        box-sizing: border-box;
      }
      .ocm-composer-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 8px;
      }
      .ocm-chip-row {
        display: flex;
        flex-wrap: wrap;
        gap: 5px;
      }
      .ocm-chip {
        appearance: none;
        border: 1.5px solid #78716C;
        border-radius: 999px;
        padding: 3px 9px;
        font-size: 11.5px;
        font-weight: 800;
        background: #FFF8EA;
        color: #44403C;
        cursor: pointer;
      }
      .ocm-chip.active {
        background: #FEF08A;
        border-color: #1E1B18;
        color: #1E1B18;
      }
      .ocm-upload-previews {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }
      .ocm-thumb-box {
        position: relative;
        width: 74px;
        height: 74px;
        border-radius: 10px;
        overflow: hidden;
        border: 2px solid #1E1B18;
      }
      .ocm-thumb-box img { width: 100%; height: 100%; object-fit: cover; display: block; }
      .ocm-thumb-del {
        position: absolute;
        top: 2px;
        right: 2px;
        width: 20px;
        height: 20px;
        border-radius: 50%;
        border: 1.5px solid #1E1B18;
        background: #FEE2E2;
        color: #991B1B;
        font-weight: 900;
        font-size: 11px;
        cursor: pointer;
        line-height: 16px;
        padding: 0;
      }
      .ocm-card {
        background: #FFFDF7;
        border: 2.5px solid #1E1B18;
        border-radius: 18px;
        box-shadow: 0 4px 0 #1E1B18;
        padding: 15px 17px;
        display: flex;
        gap: 13px;
      }
      .ocm-card.is-news {
        background: linear-gradient(180deg, #FFFDF5 0%, #FEF9E7 100%);
      }
      .ocm-avatar {
        width: 44px;
        height: 44px;
        border-radius: 13px;
        border: 2px solid #1E1B18;
        background: #FEF3C7;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 22px;
        flex-shrink: 0;
        box-shadow: 0 2px 0 #1E1B18;
      }
      .ocm-card-main {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .ocm-card-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 6px;
      }
      .ocm-author-group {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 6px;
      }
      .ocm-author {
        font-size: 14px;
        font-weight: 900;
        color: #1E1B18;
      }
      .ocm-pill {
        font-size: 10.5px;
        font-weight: 900;
        padding: 2px 8px;
        border-radius: 999px;
        border: 1.5px solid #1E1B18;
        background: #FAF1DE;
        color: #44403C;
      }
      .ocm-pill.news { background: #FDE047; color: #713F12; }
      .ocm-time {
        font-size: 11.5px;
        font-weight: 700;
        color: #78716C;
      }
      .ocm-headline {
        font-size: 15px;
        font-weight: 900;
        color: #1E1B18;
        line-height: 1.38;
      }
      .ocm-content {
        font-size: 13.5px;
        line-height: 1.62;
        color: #292524;
        white-space: pre-wrap;
        word-break: break-word;
      }
      .ocm-news-banner {
        border: 2px solid #1E1B18;
        border-radius: 14px;
        padding: 13px 15px;
        display: flex;
        flex-direction: column;
        gap: 6px;
        color: #FFFDF7;
      }
      .ocm-news-banner.cinema {
        background: linear-gradient(125deg, #091310 0%, #14532D 58%, #1E293B 100%);
      }
      .ocm-news-poster-layout {
        display: flex;
        align-items: stretch;
        gap: 14px;
      }
      .ocm-news-poster-thumb {
        width: 112px;
        height: 164px;
        flex: 0 0 112px;
        object-fit: cover;
        border-radius: 10px;
        border: 2px solid #FDE047;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.45);
        cursor: zoom-in;
        background: #0B1210;
      }
      .ocm-news-poster-thumb:hover {
        transform: scale(1.02);
      }
      .ocm-news-copy {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
        justify-content: center;
        gap: 6px;
      }
      .ocm-composer.drag-over {
        border-color: #0F766E;
        background: #ECFDF5;
      }
      .ocm-news-banner.digest {
        background: linear-gradient(125deg, #312E81 0%, #0F766E 55%, #B45309 100%);
      }
      .ocm-news-badge {
        font-size: 10.5px;
        font-weight: 900;
        letter-spacing: 0.06em;
        color: #FDE047;
      }
      .ocm-news-title {
        font-size: 16px;
        font-weight: 900;
        color: #FFFFFF;
      }
      .ocm-news-sub {
        font-size: 12px;
        font-weight: 600;
        color: #E2E8F0;
      }
      .ocm-news-chips {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        margin-top: 2px;
      }
      .ocm-news-chip {
        font-size: 11px;
        font-weight: 800;
        padding: 2px 9px;
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.16);
        border: 1px solid rgba(255, 255, 255, 0.35);
        color: #FEF9C3;
      }
      .ocm-photos {
        display: grid;
        gap: 7px;
        max-width: 520px;
      }
      .ocm-photos.cnt-1 { grid-template-columns: minmax(0, 360px); }
      .ocm-photos.cnt-2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .ocm-photos.cnt-3, .ocm-photos.cnt-4 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .ocm-photo-item {
        width: 100%;
        aspect-ratio: 16 / 10;
        object-fit: cover;
        border-radius: 12px;
        border: 2px solid #1E1B18;
        cursor: zoom-in;
        display: block;
        background: #F5E7C6;
      }
      .ocm-actions {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 8px;
        padding-top: 2px;
      }
      .ocm-action-btns {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 8px;
      }
      .ocm-act-btn {
        appearance: none;
        border: 1.8px solid #1E1B18;
        border-radius: 10px;
        padding: 4px 10px;
        font-size: 12px;
        font-weight: 800;
        background: #FAF1DE;
        color: #1E1B18;
        cursor: pointer;
      }
      .ocm-act-btn.liked {
        background: #FEE2E2;
        color: #B91C1C;
      }
      .ocm-act-btn.delete {
        background: #FEF2F2;
        border-color: #991B1B;
        color: #B91C1C;
      }
      .ocm-act-btn.delete:hover {
        background: #FEE2E2;
      }
      .ocm-inline-toast {
        border: 2px solid #1E1B18;
        border-radius: 12px;
        padding: 9px 13px;
        font-size: 13px;
        font-weight: 900;
        box-shadow: 0 3px 0 #1E1B18;
      }
      .ocm-inline-toast.err {
        background: #FEE2E2;
        border-color: #991B1B;
        color: #7F1D1D;
      }
      .ocm-inline-toast.ok {
        background: #DCFCE7;
        border-color: #166534;
        color: #14532D;
      }
      .ocm-social-box {
        background: #FAF1DE;
        border: 1.5px solid #D6C7AE;
        border-radius: 12px;
        padding: 8px 11px;
        display: flex;
        flex-direction: column;
        gap: 6px;
        font-size: 12.5px;
      }
      .ocm-likes-strip {
        color: #9A3412;
        font-weight: 800;
        font-size: 12px;
      }
      .ocm-comment-row {
        line-height: 1.48;
        color: #292524;
      }
      .ocm-comment-author {
        font-weight: 900;
        color: #0F766E;
        margin-right: 5px;
      }
      .ocm-comment-time {
        font-size: 10.5px;
        color: #78716C;
        margin-left: 6px;
      }
      .ocm-comment-form {
        display: flex;
        gap: 7px;
        margin-top: 2px;
      }
      .ocm-comment-form input {
        flex: 1;
        border: 1.8px solid #1E1B18;
        border-radius: 9px;
        padding: 6px 10px;
        font-size: 12.5px;
        background: #FFFDF7;
        color: #1E1B18;
      }
      #${LIGHTBOX_ID} {
        position: fixed;
        inset: 0;
        z-index: 9660;
        background: rgba(15, 12, 10, 0.84);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 24px;
        cursor: zoom-out;
      }
      #${LIGHTBOX_ID} img {
        max-width: 92vw;
        max-height: 88vh;
        border-radius: 16px;
        border: 3px solid #FFF8EA;
        box-shadow: 0 20px 60px rgba(0, 0, 0, 0.55);
      }
    `;
    document.head.appendChild(style);
  }

  function openLightbox(src) {
    if (!src || typeof document === 'undefined') return;
    closeLightbox();
    const box = document.createElement('div');
    box.id = LIGHTBOX_ID;
    box.innerHTML = `<img src="${esc(src)}" alt="moment photo" />`;
    box.addEventListener('click', () => closeLightbox());
    document.body.appendChild(box);
  }

  function closeLightbox() {
    const box = typeof document !== 'undefined' ? document.getElementById(LIGHTBOX_ID) : null;
    if (box && box.parentNode) box.parentNode.removeChild(box);
  }

  function getFilteredMoments() {
    if (activeFilter === 'all') return feedMoments;
    if (activeFilter === 'news') return feedMoments.filter(m => m.isNews || m.category === 'news');
    return feedMoments.filter(m => m.wing === activeFilter);
  }

  function getCategoryLabel(catId) {
    const found = CATEGORIES.find(c => c.id === catId) || CATEGORIES[0];
    return `${found.icon} ${tr(found.zh, found.en, found.ja)}`;
  }

  function getWingMeta(wingId) {
    return COURTYARD_META[normalizeWing(wingId)] || COURTYARD_META.cn;
  }

  function getLocalizedMomentFields(m, langOpt) {
    const l = getLang(langOpt);
    const wm = getWingMeta(m.wing);
    const author = l === 'en'
      ? (m.authorAliasEn || m.authorAlias)
      : (l === 'ja' ? (m.authorAliasJa || m.authorAlias) : m.authorAlias);
    const loc = l === 'en'
      ? (m.locationEn || wm.fullI18n.en)
      : (l === 'ja' ? (m.locationJa || wm.fullI18n.ja) : (m.locationZh || wm.fullI18n.zh));
    const headline = l === 'en'
      ? (m.headlineEn || m.headline)
      : (l === 'ja' ? (m.headlineJa || m.headline) : m.headline);
    const content = l === 'en'
      ? (m.contentEn || m.content)
      : (l === 'ja' ? (m.contentJa || m.content) : m.content);
    const newsCard = l === 'en'
      ? (m.newsCardEn || m.newsCard)
      : (l === 'ja' ? (m.newsCardJa || m.newsCard) : m.newsCard);
    return { author, loc, headline, content, newsCard };
  }

  function renderComposerThumbsHtml() {
    if (!composerImages.length) return '';
    return `<div class="ocm-upload-previews">${composerImages.map((src, idx) => (
      `<div class="ocm-thumb-box"><img src="${esc(src)}" alt="preview" /><button type="button" class="ocm-thumb-del" data-ocm-delimg="${idx}">×</button></div>`
    )).join('')}</div>`;
  }

  function getPhotoUploadBtnText() {
    return tr(
      `上传图片 (${composerImages.length}/4)`,
      `Upload Photos (${composerImages.length}/4)`,
      `写真を追加 (${composerImages.length}/4)`
    );
  }

  function renderComposerHtml() {
    if (!composerOpen) return '';
    const anon = getAnonIdentity();
    const catChips = CATEGORIES.map(c => {
      const act = composerCategory === c.id ? 'active' : '';
      return `<button type="button" class="ocm-chip ${act}" data-ocm-cat="${c.id}">${c.icon} ${esc(tr(c.zh, c.en, c.ja))}</button>`;
    }).join('');
    const wingChips = ['jp', 'cn', 'sg', 'us'].map(wId => {
      const wm = COURTYARD_META[wId];
      const act = composerWing === wId ? 'active' : '';
      return `<button type="button" class="ocm-chip ${act}" data-ocm-cwing="${wId}">${wm.flag} ${esc(tr(wm.nameI18n.zh, wm.nameI18n.en, wm.nameI18n.ja))}</button>`;
    }).join('');

    return `
      <div class="ocm-composer" id="ocm-composer-box">
        <div class="ocm-composer-top">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <span id="ocm-composer-avatar" style="font-size:18px;">${esc(anon.avatar)}</span>
            <strong id="ocm-composer-alias" style="font-size:13px;">${esc(tr('当前匿名马甲：', 'Anonymous Persona: ', '匿名ニックネーム：'))}${esc(getAnonDisplayName())}</strong>
            <button type="button" class="ocm-btn sm" data-ocm-act="roll-alias">🎲 ${esc(tr('换个马甲', 'Shuffle', '変更'))}</button>
          </div>
          <span style="font-size:11.5px;font-weight:800;color:#0F766E;">🔒 ${esc(tr('纯匿名发布 · 自己的动态随时可删', '100% Anonymous · Delete Your Posts Anytime', '完全匿名・自分の投稿はいつでも削除可能'))}</span>
        </div>
        <textarea id="ocm-composer-text" maxlength="600" placeholder="${esc(tr('写一段生活文案，或点击下方「上传图片」/ 直接拖拽、Ctrl+V 粘贴图片（最多4张）… 没人知道是谁发的～', 'Write a cozy note & upload/drop/paste up to 4 photos... (100% anonymous!)', '文章を入力し、写真を最大4枚アップロード（ドラッグ＆ペースト対応）…'))}">${esc(composerDraftText)}</textarea>
        <div id="ocm-upload-previews-slot">${renderComposerThumbsHtml()}</div>
        <div class="ocm-composer-row">
          <div class="ocm-chip-row">${catChips}</div>
        </div>
        <div class="ocm-composer-row">
          <div class="ocm-chip-row">${wingChips}</div>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <label class="ocm-btn sm" style="display:inline-flex;align-items:center;gap:4px;background:#E0F2FE;" title="${esc(tr('支持点击选图、拖拽图片或 Ctrl+V 粘贴截图', 'Click, drag-and-drop, or paste up to 4 photos', 'クリック・ドラッグ＆ドロップ・貼り付け対応'))}">
              📷 <span id="ocm-photo-count-text">${esc(getPhotoUploadBtnText())}</span>
              <input type="file" id="ocm-photo-input" accept="image/*" multiple style="display:none;" />
            </label>
            <button type="button" class="ocm-btn primary" id="ocm-submit-btn" data-ocm-act="submit-moment" ${composerBusy ? 'disabled' : ''}>
              ${composerBusy ? esc(tr('发布中…', 'Posting...', '投稿中...')) : esc(tr('✨ 匿名发朋友圈', '✨ Post Anonymously', '✨ 匿名で投稿'))}
            </button>
          </div>
        </div>
        <div id="ocm-composer-status" style="font-size:11.5px;font-weight:700;color:#57534E;min-height:16px;">${esc(getDefaultComposerStatusText())}</div>
      </div>
    `;
  }

  function renderMomentCardHtml(m) {
    const lang = getLang();
    const wm = getWingMeta(m.wing);
    const lf = getLocalizedMomentFields(m, lang);
    const timeStr = (lang === 'en' && m.timeAgoEn) ? m.timeAgoEn : ((lang === 'ja' && m.timeAgoJa) ? m.timeAgoJa : (m.timeAgo || formatRelativeTime(m.createdAtTs)));
    const photosHtml = (m.images && m.images.length > 0)
      ? `<div class="ocm-photos cnt-${Math.min(4, m.images.length)}">${m.images.slice(0, 4).map(src => `<img class="ocm-photo-item" src="${esc(src)}" data-ocm-zoom="${esc(src)}" alt="moment" loading="lazy" />`).join('')}</div>`
      : '';
    const nc = lf.newsCard;
    const newsCardHtml = nc
      ? `
        <div class="ocm-news-banner ${esc(nc.theme || 'cinema')}">
          ${nc.poster ? `
            <div class="ocm-news-poster-layout">
              <img class="ocm-news-poster-thumb" src="${esc(nc.poster)}" data-ocm-zoom="${esc(nc.poster)}" alt="${esc(nc.title || 'Poster')}" title="${esc(tr('点击查看大图海报', 'Click to zoom poster', 'クリックしてポスターを拡大'))}" />
              <div class="ocm-news-copy">
                <div class="ocm-news-badge">${esc(nc.badge || 'OASIS NEWS')}</div>
                <div class="ocm-news-title">${esc(nc.title || '')}</div>
                <div class="ocm-news-sub">${esc(nc.subtitle || '')}</div>
                ${Array.isArray(nc.chips) ? `<div class="ocm-news-chips">${nc.chips.map(ch => `<span class="ocm-news-chip">${esc(ch)}</span>`).join('')}</div>` : ''}
                <div style="font-size:11px;color:#A7F3D0;font-weight:800;margin-top:2px;">${esc(tr('🔍 点击左侧官方海报可放大高清预览', '🔍 Click poster to zoom in HD', '🔍 左の公式ポスターをクリックして拡大表示'))}</div>
              </div>
            </div>
          ` : `
            <div class="ocm-news-badge">${esc(nc.badge || 'OASIS NEWS')}</div>
            <div class="ocm-news-title">${esc(nc.title || '')}</div>
            <div class="ocm-news-sub">${esc(nc.subtitle || '')}</div>
            ${Array.isArray(nc.chips) ? `<div class="ocm-news-chips">${nc.chips.map(ch => `<span class="ocm-news-chip">${esc(ch)}</span>`).join('')}</div>` : ''}
          `}
        </div>
      `
      : '';

    const hasSocial = m.likesCount > 0 || (m.comments && m.comments.length > 0) || openCommentIds.has(m.momentId);
    const likeNamesPreview = (m.likedNames && m.likedNames.length > 0 && lang === 'zh')
      ? m.likedNames.slice(0, 4).join('、') + (m.likesCount > m.likedNames.length ? ` 等 ${m.likesCount} 人觉得很赞` : ` 共 ${m.likesCount} 人觉得很赞`)
      : tr(`${m.likesCount} 位匿名同事觉得很赞`, `${m.likesCount} anonymous colleagues liked this`, `匿名の仲間 ${m.likesCount} 名がいいねしました`, lang);

    const commentsHtml = (m.comments || []).map(c => {
      const cAuthor = lang === 'en' ? (c.authorAliasEn || c.authorAlias) : (lang === 'ja' ? (c.authorAliasJa || c.authorAlias) : c.authorAlias);
      const cText = lang === 'en' ? (c.textEn || c.text) : (lang === 'ja' ? (c.textJa || c.text) : c.text);
      const cTime = lang === 'en' ? (c.timeAgoEn || formatRelativeTime(c.createdAtTs)) : (lang === 'ja' ? (c.timeAgoJa || formatRelativeTime(c.createdAtTs)) : (c.timeAgo || formatRelativeTime(c.createdAtTs)));
      return `<div class="ocm-comment-row"><span class="ocm-comment-author">${esc(cAuthor || tr('匿名路人', 'Anon', '匿名', lang))}:</span><span>${esc(cText || '')}</span><span class="ocm-comment-time">${esc(cTime || '')}</span></div>`;
    }).join('');

    const commentInputHtml = openCommentIds.has(m.momentId)
      ? `
        <form class="ocm-comment-form" data-ocm-cform="${esc(m.momentId)}">
          <input type="text" maxlength="200" placeholder="${esc(tr('匿名评论一句（对方不知道你是谁）…', 'Write an anonymous comment...', '匿名でコメントする…', lang))}" />
          <button type="submit" class="ocm-btn sm primary">${esc(tr('发送', 'Send', '送信', lang))}</button>
        </form>
      `
      : '';

    return `
      <article class="ocm-card ${m.isNews ? 'is-news' : ''}" data-moment-id="${esc(m.momentId)}">
        <div class="ocm-avatar" aria-hidden="true">${esc(m.authorAvatar || wm.icon)}</div>
        <div class="ocm-card-main">
          <div class="ocm-card-head">
            <div class="ocm-author-group">
              <span class="ocm-author">${esc(lf.author)}</span>
              <span class="ocm-pill ${m.isNews ? 'news' : ''}">${esc(getCategoryLabel(m.category))}</span>
              <span class="ocm-pill">${esc(lf.loc)}</span>
            </div>
            <span class="ocm-time">${esc(timeStr)}</span>
          </div>
          ${lf.headline ? `<div class="ocm-headline">${esc(lf.headline)}</div>` : ''}
          <div class="ocm-content">${esc(lf.content)}</div>
          ${newsCardHtml}
          ${photosHtml}
          <div class="ocm-actions">
            <div class="ocm-action-btns">
              <button type="button" class="ocm-act-btn ${m.likedByMe ? 'liked' : ''}" data-ocm-like="${esc(m.momentId)}">
                ${m.likedByMe ? '❤️' : '🤍'} ${esc(tr('点赞', 'Like', 'いいね', lang))} (${m.likesCount})
              </button>
              <button type="button" class="ocm-act-btn" data-ocm-ctoggle="${esc(m.momentId)}">
                💬 ${esc(tr('匿名评论', 'Comment', 'コメント', lang))} (${(m.comments || []).length})
              </button>
              ${canDeleteMoment(m) ? `
                <button type="button" class="ocm-act-btn delete" data-ocm-delete="${esc(m.momentId)}" title="${esc(tr('随时删除这条动态', 'Delete this post', 'この投稿を削除', lang))}">
                  🗑️ ${esc(tr('删除', 'Delete', '削除', lang))}
                </button>
              ` : ''}
            </div>
          </div>
          ${hasSocial ? `
            <div class="ocm-social-box">
              ${m.likesCount > 0 ? `<div class="ocm-likes-strip">❤️ ${esc(likeNamesPreview)}</div>` : ''}
              ${commentsHtml}
              ${commentInputHtml}
            </div>
          ` : ''}
        </div>
      </article>
    `;
  }

  function buildTabsHtml() {
    const tabs = [
      { id: 'all',  label: tr(`✨ 全部动态 (${feedMoments.length})`, `✨ All (${feedMoments.length})`, `✨ すべて (${feedMoments.length})`) },
      { id: 'news', label: tr('📰 绿洲趣闻', '📰 Fun News', '📰 面白ニュース') },
      { id: 'jp',   label: tr('🇯🇵 樱花庭院', '🇯🇵 Sakura', '🇯🇵 桜庭園') },
      { id: 'cn',   label: tr('🇨🇳 水墨山水', '🇨🇳 Ink-Wash', '🇨🇳 水墨庭園') },
      { id: 'sg',   label: tr('🇸🇬 狮城花园', '🇸🇬 Merlion', '🇸🇬 獅城庭園') },
      { id: 'us',   label: tr('🇺🇸 加州落日', '🇺🇸 CA Sunset', '🇺🇸 夕日庭園') },
    ];
    return tabs.map(t => `<button type="button" class="ocm-tab ${activeFilter === t.id ? 'active' : ''}" data-ocm-tab="${t.id}">${esc(t.label)}</button>`).join('');
  }

  function renderFeedCardsHtml(list) {
    if (list.length > 0) {
      return list.map(renderMomentCardHtml).join('');
    }
    return `<div style="text-align:center;padding:42px 20px;color:#78716C;font-weight:800;">${esc(tr('这片庭院还没有动态，快来抢沙发发第一条匿名朋友圈吧 ✨', 'No posts in this courtyard yet — be the first to share!', 'まだ投稿がありません。最初の匿名投稿をシェアしよう！'))}</div>`;
  }

  function bindCommentFormsIn(container) {
    if (!container || typeof container.querySelectorAll !== 'function') return;
    container.querySelectorAll('form[data-ocm-cform]').forEach(form => {
      const inp = form.querySelector('input');
      if (inp) {
        inp.addEventListener('compositionstart', () => { isImeComposing = true; });
        inp.addEventListener('compositionend', () => { isImeComposing = false; });
      }
      form.addEventListener('submit', async ev => {
        ev.preventDefault();
        if (isImeComposing) return;
        const mid = form.getAttribute('data-ocm-cform');
        const text = String(inp && inp.value || '').trim();
        if (!text) return;
        await handleCommentSubmit(mid, text);
      });
    });
  }

  function syncComposerControlsInPlace(modal) {
    if (!modal || !composerOpen) return false;
    const composeBox = modal.querySelector('#ocm-composer-box');
    const composeTa = modal.querySelector('#ocm-composer-text');
    if (!composeBox || !composeTa) return false;

    const anon = getAnonIdentity();
    const avEl = composeBox.querySelector('#ocm-composer-avatar');
    if (avEl) avEl.textContent = anon.avatar;
    const aliasEl = composeBox.querySelector('#ocm-composer-alias');
    if (aliasEl) {
      aliasEl.textContent = `${tr('当前匿名马甲：', 'Anonymous Persona: ', '匿名ニックネーム：')}${getAnonDisplayName()}`;
    }
    composeBox.querySelectorAll('[data-ocm-cat]').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-ocm-cat') === composerCategory);
    });
    composeBox.querySelectorAll('[data-ocm-cwing]').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-ocm-cwing') === composerWing);
    });
    const thumbsSlot = composeBox.querySelector('#ocm-upload-previews-slot');
    if (thumbsSlot) thumbsSlot.innerHTML = renderComposerThumbsHtml();
    const photoCnt = composeBox.querySelector('#ocm-photo-count-text');
    if (photoCnt) photoCnt.textContent = getPhotoUploadBtnText();
    const subBtn = composeBox.querySelector('[data-ocm-act="submit-moment"]');
    if (subBtn) {
      subBtn.disabled = Boolean(composerBusy);
      subBtn.textContent = composerBusy
        ? tr('发布中…', 'Posting...', '投稿中...')
        : tr('✨ 匿名发朋友圈', '✨ Post Anonymously', '✨ 匿名で投稿');
    }
    const toggleBtn = modal.querySelector('[data-ocm-act="toggle-composer"]');
    if (toggleBtn) {
      toggleBtn.textContent = composerOpen
        ? tr('收起编辑', 'Hide', '閉じる')
        : tr('✏️ 发匿名朋友圈', '✏️ New Moment', '✏️ 匿名投稿');
    }
    return true;
  }

  function bindComposerEvents(modal) {
    const composeTa = modal.querySelector('#ocm-composer-text');
    const composeBox = modal.querySelector('#ocm-composer-box');
    const appendImageFiles = async (fileList) => {
      const files = Array.from(fileList || []).filter(f => f && (!f.type || f.type.startsWith('image/')));
      if (!files.length) return;
      if (composeTa) composerDraftText = composeTa.value;
      for (let i = 0; i < files.length && composerImages.length < 4; i++) {
        try {
          const dataUrl = await compressImageFile(files[i]);
          if (dataUrl) composerImages.push(dataUrl);
        } catch (_) {
          showToast(tr('部分图片格式暂不支持，已跳过', 'Skipped unsupported image', '一部の画像をスキップしました'), true);
        }
      }
      syncComposerControlsInPlace(modal);
    };

    if (composeTa) {
      composeTa.addEventListener('compositionstart', () => {
        isImeComposing = true;
      });
      composeTa.addEventListener('compositionend', () => {
        isImeComposing = false;
        composerDraftText = composeTa.value;
        clearComposerErrorStateInPlace();
      });
      composeTa.addEventListener('input', () => {
        composerDraftText = composeTa.value;
        clearComposerErrorStateInPlace();
      });
      composeTa.addEventListener('paste', ev => {
        const items = ev.clipboardData && ev.clipboardData.items ? Array.from(ev.clipboardData.items) : [];
        const imgFiles = items.filter(it => it.kind === 'file' && /^image\//i.test(it.type)).map(it => it.getAsFile()).filter(Boolean);
        if (imgFiles.length > 0) {
          ev.preventDefault();
          appendImageFiles(imgFiles);
        }
      });
    }
    if (composeBox) {
      composeBox.addEventListener('dragover', ev => {
        ev.preventDefault();
        composeBox.classList.add('drag-over');
      });
      composeBox.addEventListener('dragleave', () => composeBox.classList.remove('drag-over'));
      composeBox.addEventListener('drop', ev => {
        ev.preventDefault();
        composeBox.classList.remove('drag-over');
        if (ev.dataTransfer && ev.dataTransfer.files && ev.dataTransfer.files.length) {
          appendImageFiles(ev.dataTransfer.files);
        }
      });
    }

    const photoInput = modal.querySelector('#ocm-photo-input');
    if (photoInput) {
      photoInput.addEventListener('change', async ev => {
        await appendImageFiles(ev.target.files);
        try { photoInput.value = ''; } catch (_) {}
      });
    }
  }

  function renderFeedListOnly(opts = {}) {
    const modal = typeof document !== 'undefined' ? document.getElementById(MODAL_ID) : null;
    if (!modal) return;
    const feedListEl = modal.querySelector('#ocm-feed-list');
    if (!feedListEl) {
      renderModalBody();
      return;
    }
    const tabsEl = modal.querySelector('#ocm-tabs-bar');
    if (tabsEl) {
      tabsEl.innerHTML = buildTabsHtml();
    }
    // Never clobber an actively focused / IME-composing comment input during background async refresh!
    const activeEl = typeof document !== 'undefined' ? document.activeElement : null;
    const activeCommentInput = (activeEl && activeEl.tagName === 'INPUT' && feedListEl.contains(activeEl)) ? activeEl : null;
    if (opts.fromAsyncRefresh && (isImeComposing || activeCommentInput)) {
      return;
    }
    const draftComments = new Map();
    let focusedCformId = null;
    feedListEl.querySelectorAll('form[data-ocm-cform]').forEach(f => {
      const mid = f.getAttribute('data-ocm-cform');
      const inp = f.querySelector('input');
      if (mid && inp) {
        if (inp.value) draftComments.set(mid, inp.value);
        if (inp === activeEl) focusedCformId = mid;
      }
    });

    const list = getFilteredMoments();
    feedListEl.innerHTML = renderFeedCardsHtml(list);
    bindCommentFormsIn(feedListEl);

    draftComments.forEach((val, mid) => {
      const f = feedListEl.querySelector(`form[data-ocm-cform="${mid}"] input`);
      if (f) f.value = val;
    });
    if (focusedCformId) {
      const f = feedListEl.querySelector(`form[data-ocm-cform="${focusedCformId}"] input`);
      if (f && typeof f.focus === 'function') {
        try { f.focus(); } catch (_) {}
      }
    }
  }

  function renderModalBody(opts = {}) {
    const modal = typeof document !== 'undefined' ? document.getElementById(MODAL_ID) : null;
    if (!modal) return;

    // Preserve live textarea value before any shell/composer sync
    const existingTa = modal.querySelector('#ocm-composer-text');
    if (existingTa && existingTa.value !== undefined) {
      composerDraftText = existingTa.value;
    }

    const hasShell = Boolean(modal.querySelector('.ocm-shell'));
    // CRITICAL DOM FIX: If shell already exists and forceFullShell is not requested,
    // NEVER destroy/recreate #ocm-composer-text while composerOpen is true!
    if (hasShell && !opts.forceFullShell) {
      const composerMount = modal.querySelector('#ocm-composer-mount');
      const toggleBtn = modal.querySelector('[data-ocm-act="toggle-composer"]');
      if (toggleBtn) {
        toggleBtn.textContent = composerOpen
          ? tr('收起编辑', 'Hide', '閉じる')
          : tr('✏️ 发匿名朋友圈', '✏️ New Moment', '✏️ 匿名投稿');
      }
      if (composerMount) {
        if (!composerOpen) {
          composerMount.innerHTML = '';
        } else if (composerMount.querySelector('#ocm-composer-text')) {
          syncComposerControlsInPlace(modal);
        } else {
          composerMount.innerHTML = renderComposerHtml();
          bindComposerEvents(modal);
        }
      }
      renderFeedListOnly();
      return;
    }

    const wm = getWingMeta(activeWingContext);
    const list = getFilteredMoments();

    modal.innerHTML = `
      <div class="ocm-shell" role="dialog" aria-modal="true" aria-label="Courtyard Anonymous Moments Board">
        <div class="ocm-hero" style="background-image:url('${esc(wm.bg)}');">
          <div class="ocm-hero-row">
            <div class="ocm-title-wrap">
              <span class="ocm-kicker">📸 ${esc(tr('庭院匿名朋友圈看板 · 不显示真实身份', 'Anonymous Courtyard Moments · Zero Real Identity', '庭園匿名モーメンツ掲示板・完全匿名'))}</span>
              <h2 class="ocm-title">${esc(tr(wm.fullI18n.zh, wm.fullI18n.en, wm.fullI18n.ja))} · ${esc(tr('生活朋友圈', 'Moments', 'ライフ広場'))}</h2>
              <div class="ocm-sub">${esc(tr(wm.taglineI18n.zh, wm.taglineI18n.en, wm.taglineI18n.ja))}</div>
            </div>
            <div class="ocm-hero-actions">
              <button type="button" class="ocm-btn primary" data-ocm-act="toggle-composer">
                ${composerOpen ? esc(tr('收起编辑', 'Hide', '閉じる')) : esc(tr('✏️ 发匿名朋友圈', '✏️ New Moment', '✏️ 匿名投稿'))}
              </button>
              <button type="button" class="ocm-btn close" data-ocm-act="close" title="Esc">✕</button>
            </div>
          </div>
        </div>
        <div class="ocm-toolbar">
          <div class="ocm-tabs" id="ocm-tabs-bar">
            ${buildTabsHtml()}
          </div>
          <span class="ocm-anon-badge">🎭 ${esc(tr('谁也猜不出你是谁 · 自己的动态想删就删', '100% Anonymous · Delete Your Own Posts Anytime', '完全匿名・自分の投稿はいつでも削除OK'))}</span>
        </div>
        <div class="ocm-body" id="ocm-feed-scroll">
          <div id="ocm-toast-slot">
            ${inlineToastState && inlineToastState.msg ? `<div id="ocm-inline-toast" class="ocm-inline-toast ${inlineToastState.isError ? 'err' : 'ok'}">${esc(inlineToastState.msg)}</div>` : ''}
          </div>
          <div id="ocm-composer-mount">${renderComposerHtml()}</div>
          <div id="ocm-feed-list">${renderFeedCardsHtml(list)}</div>
        </div>
      </div>
    `;

    if (composerOpen) {
      bindComposerEvents(modal);
    }
    bindCommentFormsIn(modal.querySelector('#ocm-feed-list'));
  }

  async function handlePublishMoment() {
    if (composerBusy || isImeComposing) return;
    const modal = typeof document !== 'undefined' ? document.getElementById(MODAL_ID) : null;
    const textEl = typeof document !== 'undefined' ? document.getElementById('ocm-composer-text') : null;
    const content = String(textEl && textEl.value !== undefined ? textEl.value : composerDraftText || '').trim();
    composerDraftText = content;
    if (!content && composerImages.length === 0) {
      showToast(tr('请先写点生活分享或上传一张图片吧～', 'Write a note or attach a photo first!', '本文か写真を追加してください'), true);
      return;
    }

    // Disable submit button IN-PLACE without destroying <textarea id="ocm-composer-text">!
    composerBusy = true;
    syncComposerControlsInPlace(modal);

    if (content && global.DioramaAI && typeof global.DioramaAI.moderateUgcText === 'function') {
      try {
        const modRes = await global.DioramaAI.moderateUgcText(content, '后花园朋友圈');
        if (modRes && modRes.allowed === false) {
          composerBusy = false;
          syncComposerControlsInPlace(modal);
          showToast('🛡️ ' + (modRes.reason || tr('包含敏感、负向宣泄或不当内容，绿洲提倡温暖友善分享哦～', 'Blocked: sensitive or negative content is not allowed.', '機密情報や不適切な表現が含まれているため投稿できません。')), true);
          return;
        }
      } catch (_) {}
    }

    const compact = content.replace(/\s+/g, '');
    if (content && (SENSITIVE_MOMENT_RE.test(content) || SENSITIVE_MOMENT_RE.test(compact))) {
      composerBusy = false;
      syncComposerControlsInPlace(modal);
      showToast(tr('🛡️ 安全拦截：包含敏感、负向宣泄或不当内容，绿洲提倡温暖友善分享哦～', '🛡️ Blocked: sensitive or negative content is not allowed.', '🛡️ セキュリティ検知：不適切な内容または機密情報が含まれているため投稿できません。'), true);
      return;
    }

    const anon = getAnonIdentity();
    const wm = getWingMeta(composerWing);
    const authorToken = getAuthorToken();
    const payload = {
      peerId: getPeerId(),
      authorToken,
      wing: composerWing,
      category: composerCategory,
      authorAvatar: anon.avatar,
      authorAlias: getAnonDisplayName(),
      content: content || tr('分享一张庭院随手拍 📸', 'Shared a courtyard snapshot 📸', '庭園スナップをシェア 📸'),
      images: composerImages.slice(0, 4),
    };

    let created = null;
    if (canCallApi()) {
      try {
        const res = await global.fetch(apiBaseUrl('/api/oasis/courtyard_moments'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (res.status === 400 && data && (data.blocked || data.error === 'sensitive_data_blocked')) {
          composerBusy = false;
          syncComposerControlsInPlace(modal);
          showToast(data.message || tr('🛡️ 检测到敏感或不当内容，已拦截上传', '🛡️ Blocked sensitive content', '🛡️ 不適切な内容をブロックしました'), true);
          return;
        }
        if (res.ok && data && data.ok && data.moment) {
          created = cloneMoment(Object.assign({}, data.moment, { ownedByMe: true, canDelete: true }));
        }
      } catch (_) {}
    }

    if (!created) {
      created = cloneMoment({
        momentId: `mom_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        wing: composerWing,
        category: composerCategory,
        isSeed: false,
        isNews: composerCategory === 'news',
        authorAvatar: anon.avatar,
        authorAlias: getAnonDisplayName(),
        locationZh: wm.fullI18n.zh,
        locationEn: wm.fullI18n.en,
        locationJa: wm.fullI18n.ja,
        content: payload.content,
        images: payload.images,
        likesCount: 0,
        likedByMe: false,
        ownedByMe: true,
        canDelete: true,
        likedNames: [],
        comments: [],
        createdAtTs: Math.floor(Date.now() / 1000),
      });
    }

    created.ownedByMe = true;
    created.canDelete = true;
    recordMyMomentId(created.momentId);
    getDeletedMomentIds().delete(created.momentId);

    feedMoments = [created].concat(feedMoments.filter(x => x.momentId !== created.momentId));
    saveLocalFallback(feedMoments);
    composerBusy = false;
    composerOpen = false;
    composerDraftText = '';
    composerImages = [];
    if (activeFilter !== 'all' && activeFilter !== created.wing && !(activeFilter === 'news' && created.isNews)) {
      activeFilter = 'all';
    }
    renderModalBody();
    emitMomentsChanged(created.wing);
    showToast(tr('✨ 匿名朋友圈发布成功！随时想删就删～', '✨ Posted anonymously! You can delete it anytime.', '✨ 匿名モーメンツを投稿しました！いつでも削除可能です。'));
  }

  async function handleDeleteMoment(momentId) {
    const cleanId = String(momentId || '').trim();
    if (!cleanId) return false;
    const target = feedMoments.find(m => m.momentId === cleanId);
    if (target && !canDeleteMoment(target)) return false;

    const affectedWing = target ? target.wing : activeWingContext;
    const authorToken = getAuthorToken();
    recordDeletedMomentId(cleanId);
    removeMyMomentId(cleanId);
    openCommentIds.delete(cleanId);
    feedMoments = feedMoments.filter(x => x.momentId !== cleanId);
    saveLocalFallback(feedMoments);
    if (isModalOpen) renderFeedListOnly();
    emitMomentsChanged(affectedWing);
    showToast(tr('🗑️ 动态已删除', '🗑️ Post deleted', '🗑️ 投稿を削除しました'), false);

    if (canCallApi()) {
      try {
        const reqBody = {
          momentId: cleanId,
          authorToken,
        };
        if (isHrbpAdminMode()) {
          reqBody.isHrbpAdmin = true;
        }
        await global.fetch(apiBaseUrl('/api/oasis/courtyard_moments/delete'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(reqBody),
        });
      } catch (_) {}
    }
    return true;
  }

  async function handleToggleLike(momentId) {
    const target = feedMoments.find(m => m.momentId === momentId);
    if (!target) return;
    const myAlias = getAnonDisplayName();
    const prevLiked = Boolean(target.likedByMe);
    target.likedByMe = !prevLiked;
    target.likesCount = Math.max(0, target.likesCount + (target.likedByMe ? 1 : -1));
    if (target.likedByMe) {
      if (!target.likedNames.includes(myAlias)) target.likedNames = [myAlias].concat(target.likedNames).slice(0, 8);
    } else {
      target.likedNames = target.likedNames.filter(n => n !== myAlias);
    }
    saveLocalFallback(feedMoments);
    if (isModalOpen) renderFeedListOnly();
    emitMomentsChanged(target.wing);

    if (canCallApi()) {
      try {
        const res = await global.fetch(apiBaseUrl('/api/oasis/courtyard_moments/like'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ momentId, peerId: getPeerId(), authorAlias: myAlias }),
        });
        if (res && res.ok) {
          const data = await res.json();
          if (data && data.ok) {
            if (typeof data.likesCount === 'number') target.likesCount = data.likesCount;
            if (typeof data.likedByMe === 'boolean') target.likedByMe = data.likedByMe;
            if (Array.isArray(data.likedNames)) target.likedNames = data.likedNames;
            saveLocalFallback(feedMoments);
            if (isModalOpen) renderFeedListOnly();
            emitMomentsChanged(target.wing);
          }
        }
      } catch (_) {}
    }
  }

  async function handleCommentSubmit(momentId, rawText) {
    const target = feedMoments.find(m => m.momentId === momentId);
    if (!target) return;
    if (global.DioramaAI && typeof global.DioramaAI.moderateUgcText === 'function') {
      try {
        const modRes = await global.DioramaAI.moderateUgcText(rawText, '后花园朋友圈');
        if (modRes && modRes.allowed === false) {
          showToast('🛡️ ' + (modRes.reason || tr('评论包含敏感、负向宣泄或不当内容，已拦截', 'Comment blocked by content guardrail.', '不適切な表現が含まれているためブロックされました。')), true);
          return;
        }
      } catch (_) {}
    }
    const compact = String(rawText || '').replace(/\s+/g, '');
    if (SENSITIVE_MOMENT_RE.test(rawText) || SENSITIVE_MOMENT_RE.test(compact)) {
      showToast(tr('🛡️ 评论包含敏感、负向宣泄或不当内容，绿洲提倡温暖友善分享哦～', '🛡️ Comment blocked by content guardrail.', '🛡️ 不適切な内容が含まれているためブロックされました。'), true);
      return;
    }
    const myAlias = getAnonDisplayName();
    let added = null;
    if (canCallApi()) {
      try {
        const res = await global.fetch(apiBaseUrl('/api/oasis/courtyard_moments/comment'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ momentId, peerId: getPeerId(), authorAlias: myAlias, text: rawText }),
        });
        const data = await res.json();
        if (res.status === 400 && data && data.blocked) {
          showToast(data.message || tr('🛡️ 评论包含敏感信息，已拦截', '🛡️ Blocked sensitive content', '🛡️ 機密情報をブロックしました'), true);
          return;
        }
        if (res.ok && data && data.ok && data.comment) {
          added = data.comment;
        }
      } catch (_) {}
    }
    if (!added) {
      added = {
        id: `mc_${Date.now().toString(36)}`,
        authorAlias: myAlias,
        text: rawText,
        createdAtTs: Math.floor(Date.now() / 1000),
      };
    }
    target.comments = (target.comments || []).concat([added]);
    saveLocalFallback(feedMoments);
    if (isModalOpen) {
      const modal = typeof document !== 'undefined' ? document.getElementById(MODAL_ID) : null;
      const cInp = modal ? modal.querySelector(`form[data-ocm-cform="${momentId}"] input`) : null;
      if (cInp) cInp.value = '';
      renderFeedListOnly();
    }
  }

  function bindModalEvents(modal) {
    modal.addEventListener('pointerdown', e => e.stopPropagation());
    // Stop keyboard events from bubbling to window/canvas so Chinese Pinyin IME (w/a/s/d/e/space/1-9) works 100% cleanly!
    modal.addEventListener('keydown', e => {
      e.stopPropagation();
      if (e.key === 'Escape' && !e.isComposing && e.keyCode !== 229 && !isImeComposing) {
        if (typeof document !== 'undefined' && document.getElementById(LIGHTBOX_ID)) {
          closeLightbox();
        } else {
          close();
        }
      }
    });
    modal.addEventListener('keyup', e => {
      e.stopPropagation();
    });
    modal.addEventListener('keypress', e => {
      e.stopPropagation();
    });
    modal.addEventListener('click', e => {
      e.stopPropagation();
      if (e.target === modal) {
        close();
        return;
      }
      const zoomEl = e.target.closest && e.target.closest('[data-ocm-zoom]');
      if (zoomEl) {
        openLightbox(zoomEl.getAttribute('data-ocm-zoom'));
        return;
      }
      const tabEl = e.target.closest && e.target.closest('[data-ocm-tab]');
      if (tabEl) {
        activeFilter = tabEl.getAttribute('data-ocm-tab') || 'all';
        renderFeedListOnly();
        return;
      }
      const catEl = e.target.closest && e.target.closest('[data-ocm-cat]');
      if (catEl) {
        composerCategory = catEl.getAttribute('data-ocm-cat') || 'life';
        syncComposerControlsInPlace(modal);
        return;
      }
      const cwEl = e.target.closest && e.target.closest('[data-ocm-cwing]');
      if (cwEl) {
        composerWing = normalizeWing(cwEl.getAttribute('data-ocm-cwing'));
        syncComposerControlsInPlace(modal);
        return;
      }
      const delImg = e.target.closest && e.target.closest('[data-ocm-delimg]');
      if (delImg) {
        const idx = Number(delImg.getAttribute('data-ocm-delimg'));
        if (Number.isFinite(idx)) composerImages.splice(idx, 1);
        syncComposerControlsInPlace(modal);
        return;
      }
      const delMomentEl = e.target.closest && e.target.closest('[data-ocm-delete]');
      if (delMomentEl) {
        handleDeleteMoment(delMomentEl.getAttribute('data-ocm-delete'));
        return;
      }
      const likeEl = e.target.closest && e.target.closest('[data-ocm-like]');
      if (likeEl) {
        handleToggleLike(likeEl.getAttribute('data-ocm-like'));
        return;
      }
      const ctEl = e.target.closest && e.target.closest('[data-ocm-ctoggle]');
      if (ctEl) {
        const mid = ctEl.getAttribute('data-ocm-ctoggle');
        if (openCommentIds.has(mid)) openCommentIds.delete(mid);
        else openCommentIds.add(mid);
        renderFeedListOnly();
        return;
      }
      const actEl = e.target.closest && e.target.closest('[data-ocm-act]');
      if (actEl) {
        const act = actEl.getAttribute('data-ocm-act');
        if (act === 'close') close();
        else if (act === 'toggle-composer') {
          const curTa = modal.querySelector('#ocm-composer-text');
          if (curTa && curTa.value !== undefined) composerDraftText = curTa.value;
          composerOpen = !composerOpen;
          renderModalBody();
        } else if (act === 'roll-alias') {
          rollAnonIdentity(true);
          syncComposerControlsInPlace(modal);
        } else if (act === 'submit-moment') {
          handlePublishMoment();
        }
      }
    });
  }

  function open(opts = {}) {
    if (typeof document === 'undefined' || !document.body) return false;
    ensureStyles();
    const curWing = normalizeWing(
      opts.wing ||
      (global.DioramaEngine && typeof global.DioramaEngine.getCountryWing === 'function' ? global.DioramaEngine.getCountryWing() : null) ||
      (global.DioramaState && global.DioramaState.state && global.DioramaState.state.countryWing) ||
      'cn'
    );
    activeWingContext = curWing;
    composerWing = curWing;
    activeFilter = opts.filter || 'all';
    composerOpen = Boolean(opts.compose);
    if (typeof opts.draftText === 'string' && opts.draftText.trim()) {
      composerDraftText = opts.draftText.trim();
      composerOpen = true;
    }

    let modal = document.getElementById(MODAL_ID);
    if (!modal) {
      modal = document.createElement('div');
      modal.id = MODAL_ID;
      bindModalEvents(modal);
      document.body.appendChild(modal);
    }
    isModalOpen = true;
    isImeComposing = false;
    const ctrl = document.getElementById('oasis-courtyard-ctrl');
    if (ctrl) ctrl.style.display = 'none';
    renderModalBody({ forceFullShell: true });
    refresh(true);
    return true;
  }

  function close() {
    closeLightbox();
    isImeComposing = false;
    const modal = typeof document !== 'undefined' ? document.getElementById(MODAL_ID) : null;
    if (modal && modal.parentNode) modal.parentNode.removeChild(modal);
    isModalOpen = false;
    const ctrl = typeof document !== 'undefined' ? document.getElementById('oasis-courtyard-ctrl') : null;
    if (ctrl) ctrl.style.display = '';
    return true;
  }

  function isOpen() {
    return Boolean(isModalOpen && typeof document !== 'undefined' && document.getElementById(MODAL_ID));
  }

  function resolveMomentPrimaryImage(m) {
    if (!m || typeof m !== 'object') return '';
    if (Array.isArray(m.images) && m.images.length > 0 && typeof m.images[0] === 'string' && m.images[0].trim()) {
      return m.images[0].trim();
    }
    if (m.newsCard && typeof m.newsCard.poster === 'string' && m.newsCard.poster.trim()) {
      return m.newsCard.poster.trim();
    }
    return '';
  }

  function getTopLikedPhotoMoment(wingId) {
    const targetWing = normalizeWing(wingId || activeWingContext || 'cn');
    const deletedSet = getDeletedMomentIds();
    const sourceList = (Array.isArray(feedMoments) && feedMoments.length > 0)
      ? feedMoments
      : SEED_MOMENTS.map(cloneMoment);

    const validPhotoMoments = sourceList.filter(m => {
      if (!m || !m.momentId) return false;
      const mid = String(m.momentId);
      if (mid.startsWith('__') || deletedSet.has(mid)) return false;
      return Boolean(resolveMomentPrimaryImage(m));
    });
    if (!validPhotoMoments.length) return null;

    const wingMatches = validPhotoMoments.filter(m => normalizeWing(m.wing) === targetWing);
    const pool = wingMatches.length > 0 ? wingMatches : validPhotoMoments;
    const sorted = pool.slice().sort((a, b) => {
      const likeDiff = (Number(b.likesCount) || 0) - (Number(a.likesCount) || 0);
      if (likeDiff !== 0) return likeDiff;
      return (Number(b.createdAtTs) || 0) - (Number(a.createdAtTs) || 0);
    });
    const best = sorted[0];
    if (!best) return null;
    const imageSrc = resolveMomentPrimaryImage(best);
    const lf = getLocalizedMomentFields(best);
    const rawCaption = String(lf.headline || lf.content || '').replace(/\s+/g, ' ').trim();
    return {
      momentId: String(best.momentId),
      wing: normalizeWing(best.wing),
      imageSrc,
      likesCount: Math.max(0, Number(best.likesCount) || 0),
      authorAlias: String(lf.author || best.authorAlias || '绿洲旅人'),
      caption: rawCaption.slice(0, 72),
    };
  }

  function getFeedStats() {
    return {
      total: feedMoments.length,
      newsCount: feedMoments.filter(m => m.isNews || m.category === 'news').length,
    };
  }

  function getTickerHeadline(langOpt) {
    const l = getLang(langOpt);
    const news = feedMoments.find(m => m.isNews) || feedMoments[0];
    if (!news) return tr('📸 匿名朋友圈 · 分享今日生活', '📸 Anonymous Moments', '📸 匿名モーメンツ', l);
    const lf = getLocalizedMomentFields(news, l);
    return lf.headline || String(lf.content || '').slice(0, 32);
  }

  function handleLangSwitch() {
    if (isModalOpen) renderModalBody({ forceFullShell: true });
  }

  if (typeof global.addEventListener === 'function') {
    global.addEventListener('oasis:langChanged', handleLangSwitch);
    global.addEventListener('oasis:lang-changed', handleLangSwitch);
    global.addEventListener('keydown', e => {
      if (e.key === 'Escape' && !e.isComposing && e.keyCode !== 229 && !isImeComposing && isOpen()) {
        if (typeof document !== 'undefined' && document.getElementById(LIGHTBOX_ID)) {
          closeLightbox();
        } else {
          close();
        }
      }
    });
  }

  if (typeof global.setTimeout === 'function') {
    global.setTimeout(() => {
      try { refresh(false); } catch (_) {}
    }, 1500);
  }

  const api = {
    VERSION: MODULE_VERSION,
    COURTYARD_META,
    WING_THEMES: COURTYARD_META,
    CATEGORIES,
    SEED_MOMENTS,
    open,
    close,
    isOpen,
    refresh,
    deleteMoment: handleDeleteMoment,
    toggleLike: handleToggleLike,
    getTopLikedPhotoMoment,
    getAuthorToken,
    getMyMomentIds: () => Array.from(getMyMomentIds()),
    canDeleteMoment,
    getFeedStats,
    getTickerHeadline,
    getWingMeta,
    _getMomentsSnapshot: () => feedMoments.slice(),
  };

  global.OasisCourtyardMoments = api;
  global.OasisModules = global.OasisModules || {};
  global.OasisModules.CourtyardMoments = api;
  if (typeof global.OasisModules.register === 'function') {
    try { global.OasisModules.register(MODULE_NAME, api); } catch (_) {}
  }
})(typeof window !== 'undefined' ? window : globalThis);
