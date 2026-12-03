/* ============================================================================
 * 《绿洲工区 · 四国后花园 52 角色全明星图鉴、AI 实时对话 & 联机领域大招引擎》 v33.1
 * File: modules/courtyard_cameos.js
 *
 * v33.1 Upgrades:
 *   1. 52/52 Dedicated Character Ultimate SFX & 1-of-1 Bespoke VFX Mapping (`?v=33.1`):
 *      - Every single character in `CAMEO_ROSTER` (`16` JP + `16` CN + `16` US + `4` SG)
 *        maps to its own dedicated `media/sfx/ult_<id>.mp3?v=33.1` and unique `ultimateType: <id>`
 *        (zero shared SFX URLs, zero shared `ultimateType`s across all 52 characters).
 *   2. Priority-0 Audio Channel Playback (`playUltimateSfx`):
 *      - Global BGM mute (`DioramaState.isAudioMuted()`) controls BGM ONLY and never silences
 *        character Ultimate SFX.
 *      - Routes through `window.OasisBgmEngine.playPriorityUltSfx` (mounting
 *        `<audio class="oasis-priority-ult-sfx">` at `volume = 1.0, muted = false` with BGM
 *        sidechain ducking to ~25% and 300ms restore), with a clean DOM `<audio>` fallback.
 *   3. Bespoke 52-Character World VFX Delegation (`drawWorldDomainUnderlay`):
 *      - Delegates world-space domain rendering to `window.OasisCameoVfx52.drawCameoUltimateWorld`
 *        when available while keeping built-in fallback rendering intact.
 * ============================================================================ */
(function (global) {
  'use strict';

  const MODULE_VERSION = '33.1';
  const ASSET_VER = '33.1';
  const MODAL_ID = 'oasis-cameo-dialogue-modal';
  const STYLE_ID = 'oasis-cameo-dialogue-styles';
  const CLAIM_STORAGE_KEY = 'oasis_courtyard_cameo_claims_v1';
  const DAILY_ENCOUNTER_REWARD = 5;
  const ULT_DURATION_SEC = 7.4;
  const ULT_POLL_INTERVAL_MS = 1500;

  const DEFAULT_CAMEO_BY_WING = Object.freeze({
    jp: 'jp_gojo',
    cn: 'cn_wukong',
    sg: 'sg_jjlin',
    us: 'us_ironman',
  });

  const GENRE_TABS = Object.freeze([
    { id: 'all', zh: '全部', en: 'All', ja: 'すべて' },
    { id: 'hot', zh: '🔥 热血高燃', en: '🔥 Action', ja: '🔥 熱血高揚' },
    { id: 'romance', zh: '💗 恋爱治愈', en: '💗 Romance', ja: '💗 恋愛・癒し' },
    { id: 'classic', zh: '🌟 经典幻想', en: '🌟 Classic', ja: '🌟 名作・幻想' },
  ]);

  const CAMEO_ROSTER = Object.freeze({
    jp: Object.freeze([
      {
        id: 'jp_gojo',
        genre: 'hot',
        personaPrompt: "你是《咒术回战》最强特级咒术师五条悟，性格自信潇洒、幽默爱闹又可靠护短，最爱吃仙台毛豆生奶油喜久福大福等甜食，口头禅『大丈夫、僕最強だから（放心吧，因为我是最强的）』，绝招『领域展开·无量空处』。",
        wing: 'jp',
        nameZh: '五条悟',
        nameEn: 'Gojo Satoru',
        nameJa: '五条悟',
        shortNameZh: '五条悟',
        shortNameEn: 'Gojo',
        shortNameJa: '五条悟',
        titleZh: '咒术高专 · 最强特级咒术师',
        titleEn: 'Special Grade Sorcerer · The Strongest',
        titleJa: '呪術高専・最強の特級呪術師',
        originTag: '🇯🇵 咒术回战 · 二次元彩蛋',
        originTagEn: '🇯🇵 Jujutsu Kaisen · Anime Cameo',
        originTagJa: '🇯🇵 呪術廻戦・アニメ特別ゲスト',
        sprite: `sprites/cameos/cameo_jp_gojo.png?v=${ASSET_VER}`,
        ultSprite: `sprites/cameos/ult_jp_gojo.png?v=${ASSET_VER}`,
        sfx: `media/sfx/ult_jp_gojo.mp3?v=${ASSET_VER}`,
        accent: '#38BDF8',
        ultimateName: '领域展开 · 无量空处',
        ultimateNameEn: 'Domain Expansion: Infinite Void',
        ultimateNameJa: '領域展開・無量空処',
        ultimateBanner: '領 域 展 開 · 無 量 空 処',
        ultimateSub: 'INFINITE VOID · 六眼觉醒，无下限宇宙领域覆盖庭院！',
        ultimateSubEn: 'INFINITE VOID · Six Eyes Awakened across the Courtyard!',
        ultimateSubJa: '無量空処・六眼覚醒！無下限の宇宙領域が庭園を包む！',
        ultimateType: 'jp_gojo',
        idleBubble: '哟，樱花开得不错嘛～要看大招吗？🤞',
        idleBubbleEn: 'Yo, nice sakura blooms! Wanna see my Domain? 🤞',
        idleBubbleJa: 'よっ、いい桜じゃん～領域展開、見てみる？🤞',
        greeting: '哟！居然在樱花庭院偶遇我了？别紧张，因为我是最强的嘛。工作卡壳了的话，要不要先吃盒毛豆生奶油喜久福再想？',
        greetingEn: 'Yo! Fancy bumping into me in the Sakura Courtyard! Relax — after all, I’m the strongest. Stuck on a tricky task? Grab a box of zunda cream Kikufuku mochi first!',
        greetingJa: 'よっ！桜の庭園で僕に会うなんてラッキーじゃん。大丈夫、僕最強だから。仕事で行き詰まったら、まずはずんだ生クリーム喜久福でも食べよっか？',
        quickPrompts: [
          {
            label: '⚡ 悟老师，放个大招！',
            labelEn: '⚡ Gojo-sensei, cast Domain Expansion!',
            labelJa: '⚡ 五条先生、領域展開を見せて！',
            action: 'ultimate',
          },
          {
            label: '😵 今天需求好多好累…',
            labelEn: '😵 Swamped with tasks today...',
            labelJa: '😵 今日はタスクが多くてヘトヘト…',
            reply: '哈？那点小咒灵级别的需求也配让你加班？开启「无下限术式」把杂念隔绝在身外，深呼吸十分钟，剩下的交给最强的自己！',
            replyEn: 'Huh? Those Grade-4 curse-level tasks think they can stress you out? Activate "Limitless" to block out the noise, take a 10-minute breather, and wrap up like the strongest!',
            replyJa: 'はぁ？そんな4級呪霊みたいなタスクで残業なんてナシナシ！「無下限呪術」で雑音をシャットアウトして、10分深呼吸したらサクッと片付けちゃおう！',
          },
          {
            label: '🍡 推荐个下午茶！',
            labelEn: '🍡 Recommend a sweet treat!',
            labelJa: '🍡 おすすめのスイーツ教えて！',
            reply: '当然是仙台名产「喜久福」毛豆生奶油大福！甜食可是大脑高速运转的最高级咒力补给，记得买两盒，留一盒给我～',
            replyEn: 'Sendai’s famous Kikufuku zunda-cream daifuku, obviously! Sugar is top-grade fuel for high-speed brainpower — grab two boxes and save one for me~',
            replyJa: 'もちろん仙台名物「喜久福」のずんだ生クリーム大福でしょ！脳をフル回転させるには糖分が最高の呪力補給なんだから。2箱買って1箱は僕の分ね～',
          },
        ],
        chatRules: [
          {
            re: /(大招|领域|无量空处|术式|茈|赫|苍|放招|开大|必杀|必殺|領域展開|無量空処|ultimate|domain|void)/i,
            action: 'ultimate',
            reply: '哦？想亲眼见识一下啊——那庭院里的大家站稳别眨眼咯。🤞 领域展开……「无量空处」！',
            replyEn: 'Oh? Wanna witness it up close? Everyone in the courtyard, don’t blink! 🤞 Domain Expansion... "Infinite Void"!',
            replyJa: 'へぇ、直接見たいんだ？庭園のみんな、まばたき厳禁だよ。🤞 領域展開……「無量空処」！！',
          },
          {
            re: /(累|加班|烦|难|bug|压力|困|焦虑|tired|busy|stress|疲れ|残業|しんどい)/i,
            reply: '没事的，因为你可是站在我这边的。把那些烦人的 Bug 统统当成四级小咒灵，一发「苍」吸干净，准点下班去！',
            replyEn: 'Easy, you’ve got me in your corner! Treat annoying bugs like tiny curses, sweep them away with "Blue", and head home right on time!',
            replyJa: '大丈夫、君は僕の仲間なんだから。厄介なバグなんて術式順転「蒼」でまとめて吹き飛ばして、定時で上がっちゃおう！',
          },
          {
            re: /(吃|甜|茶|咖啡|午饭|饿|喜久福|sweet|tea|coffee|snack|甘|おやつ|スイーツ|カフェ)/i,
            reply: '大脑耗能高就要狂补糖分！抹茶拿铁配喜久福大福，今天允许你双倍加糖！',
            replyEn: 'High brainpower demands extra sugar! Matcha latte with Kikufuku mochi — double sweetness approved today!',
            replyJa: '頭を使った後は糖分補給が鉄則！抹茶ラテに喜久福大福、今日は甘さマシマシを許可しまーす！',
          },
          {
            re: /(你好|哈喽|hi|hello|帅|强|こんにちは|やっほー|かっこいい|最強)/i,
            reply: '哟～眼光不错嘛！顺便一提，摘下眼罩露出六眼的话，这片樱花庭院的颜值可能要被我抢光咯 😎',
            replyEn: 'Yo~ Great taste! Fair warning though: if I take off the blindfold and reveal the Six Eyes, I might steal the whole Sakura Courtyard’s spotlight 😎',
            replyJa: 'よっ、見る目あるね～！ちなみに目隠しを外して六眼を出したら、桜より僕の方が目立っちゃうかもよ 😎',
          },
        ],
        fallbackReplies: [
          '放心吧，因为我是最强的。不过偶尔在樱花树下发发呆，也是最强者的必修课呢～',
          '天上天下，唯我独尊……好啦好啦，不开玩笑了，今天在绿洲过得还开心吗？想看「无量空处」随时喊我！',
          '六眼扫描完毕——你今天的幸运值超高！去匿名朋友圈晒张图吧，没人猜得出是你。',
        ],
        fallbackRepliesEn: [
          'Relax — I’m the strongest! Even the strongest needs a lazy afternoon under the sakura trees~',
          'Throughout Heaven and Earth, I alone... kidding, kidding! Having fun in Oasis today? Ask for "Infinite Void" anytime!',
          'Six Eyes scan complete — your luck stat is maxed out today! Go post an anonymous Moment!',
        ],
        fallbackRepliesJa: [
          '大丈夫、僕最強だから。まあ最強でも、たまには桜の木の下でぼーっとするのが大事なんだよね～',
          '天上天下唯我独尊……なんてね！今日のオアシスは楽しんでる？「無量空処」が見たくなったら遠慮なく言ってよ！',
          '六眼スキャン完了――今日の君のラッキー度は特級クラス！匿名モーメンツに1枚シェアしてみたら？',
        ],
      },
      {
        id: 'jp_jotaro',
        genre: 'hot',
        personaPrompt: "你是《JOJO的奇妙冒险》星尘斗士空条承太郎，海洋学博士，外表冷酷硬汉、内心重情义，口头禅『やれやれだぜ（真是够了）』，替身『白金之星·世界（时间停止 + 欧拉欧拉连打）』。",
        wing: 'jp',
        nameZh: '空条承太郎',
        nameEn: 'Jotaro Kujo',
        nameJa: '空条承太郎',
        shortNameZh: '空条承太郎',
        shortNameEn: 'Jotaro',
        shortNameJa: '承太郎',
        titleZh: '星尘斗士 · 白金之星本体',
        titleEn: 'Stardust Crusader · Star Platinum',
        titleJa: '星塵の十字軍・スタープラチナ本体',
        originTag: '🇯🇵 JOJO的奇妙冒险 · 二次元彩蛋',
        originTagEn: '🇯🇵 JoJo’s Bizarre Adventure · Anime Cameo',
        originTagJa: '🇯🇵 ジョジョの奇妙な冒険・アニメ特別ゲスト',
        sprite: `sprites/cameos/cameo_jp_jotaro.png?v=${ASSET_VER}`,
        ultSprite: `sprites/cameos/ult_jp_jotaro.png?v=${ASSET_VER}`,
        sfx: `media/sfx/ult_jp_jotaro.mp3?v=${ASSET_VER}`,
        accent: '#A855F7',
        ultimateName: '白金之星 · THE WORLD',
        ultimateNameEn: 'Star Platinum: The World',
        ultimateNameJa: 'スタープラチナ・ザ・ワールド',
        ultimateBanner: 'スタープラチナ · ザ・ワールド！',
        ultimateSub: 'TIME STOP · 白金之星显现，时停钟盘冻结庭院 + 欧拉连打！',
        ultimateSubEn: 'TIME STOP · Star Platinum freezes time across the Courtyard + ORA Rush!',
        ultimateSubJa: '時間停止・スタープラチナ顕現！時止め時計盤＋オラオラ連打！',
        ultimateType: 'jp_jotaro',
        idleBubble: 'やれやれだぜ…（压压帽檐）',
        idleBubbleEn: 'Yare yare daze... Good grief. (tips cap)',
        idleBubbleJa: 'やれやれだぜ…静かないい桜庭だな。',
        greeting: '……やれやれだぜ（真是够了）。没想到这片工区后面还藏着这么安静的樱花庭院。喂，别一直盯着我的帽子看，它跟头发可不是黏在一起的。',
        greetingEn: '...Yare yare daze (Good grief). Didn’t expect such a quiet sakura garden tucked behind the office. Hey — stop staring at my cap, it’s NOT fused to my hair.',
        greetingJa: '……やれやれだぜ。オフィスの裏にこんな静かな桜庭園が隠れているとはな。おい、帽子をジロジロ見るな。髪と一体化してるわけじゃないぜ。',
        quickPrompts: [
          {
            label: '⚡ 承太郎，召唤白金之星放大招！',
            labelEn: '⚡ Jotaro, summon Star Platinum: The World!',
            labelJa: '⚡ 承太郎、スタープラチナで時を止めて！',
            action: 'ultimate',
          },
          {
            label: '🐞 帮我欧拉掉难搞的 Bug！',
            labelEn: '🐞 ORA-rush my stubborn bugs away!',
            labelJa: '🐞 厄介なバグをオラオラで吹き飛ばして！',
            reply: '区区几个 Bug，连热身都算不上。白金之星的精密动作性可是 A 级——「欧拉欧拉欧拉！」好了，思路已经帮你理顺了。',
            replyEn: 'A handful of bugs isn’t even a warm-up. Star Platinum has A-rank precision — "ORA ORA ORA!" Done. Your logic flow is clean now.',
            replyJa: 'たかが数個のバグ、準備運動にもならねえ。スタープラチナの精密動作性はAランクだ――「オラオラオラッ！」よし、思考は整理できたはずだぜ。',
          },
          {
            label: '🧢 你这顶帽子到底怎么戴的？',
            labelEn: '🧢 How does your cap blend into your hair?',
            labelJa: '🧢 その帽子、どうなってるの？',
            reply: '……やれやれだぜ，这是海洋学博士的最高机密。再问我就用白金之星帮你把咖啡续满。',
            replyEn: '...Good grief, that’s classified marine biology data. Ask again and I’ll have Star Platinum refill your coffee at light speed.',
            replyJa: '……やれやれだぜ、海洋学博士のトップシークレットだ。これ以上聞くならスタープラチナでコーヒーをなみなみ注いでおくぜ。',
          },
        ],
        chatRules: [
          {
            re: /(大招|时停|时间停止|白金之星|欧拉|world|ora|platinum|放招|开大|必杀|必殺|時を止め|スタープラチナ|オラ|ultimate|domain)/i,
            action: 'ultimate',
            reply: '既然你这么要求了……スタープラチナ・ザ・ワールド（白金之星·世界）！时间，停止吧！⏱️',
            replyEn: 'Since you asked for it... Star Platinum: The World! Time has stopped! ⏱️',
            replyJa: 'そこまで言うなら見せてやる……スタープラチナ・ザ・ワールド！時は止まった！⏱️',
          },
          {
            re: /(累|加班|bug|压力|难|困|tired|stress|疲れ|残業)/i,
            reply: 'やれやれだぜ……真正棘手的从来不是敌人，而是不肯休息的自己。听我的，先把这一杯茶喝完。',
            replyEn: 'Good grief... The toughest opponent is never the task, it’s refusing to rest. Drink your tea first.',
            replyJa: 'やれやれだぜ……一番厄介なのは敵じゃなく、休もうとしない自分自身だ。まずはそのお茶を飲み干しな。',
          },
          {
            re: /(帽子|头发|海洋|海豚|cap|hat|dolphin|ocean|髪|イルカ|海)/i,
            reply: '比起讨论帽子，我对这池子里的锦鲤和海洋生态更有兴趣。顺便说一句，这片庭院的水质还不错。',
            replyEn: 'Forget the cap — I’m far more interested in marine life and the koi in this pond. Water quality here is solid.',
            replyJa: '帽子の話より、この池の錦鯉や海洋生態の方が興味あるぜ。なかなかいい水質だな。',
          },
        ],
        fallbackReplies: [
          'やれやれだぜ……在这里吹吹樱花风，比在埃及暴晒舒服多了。',
          '你的眼神很镇定嘛，看来也是个靠谱的「替身使者」。想看白金之星时停大招就直说。',
          '「真正强大的黄金精神，就是把每一天的生活都过得帅气。」……好了，别笑。',
        ],
        fallbackRepliesEn: [
          'Yare yare daze... Catching sakura breeze here beats the blazing Cairo sun any day.',
          'Steady eyes — looks like you’ve got solid Stand-user resolve. Just say the word if you want Time Stop.',
          'True Golden Spirit means handling everyday life with cool composure. ...Stop grinning.',
        ],
        fallbackRepliesJa: [
          'やれやれだぜ……ここで桜の風に当たってる方が、エジプトの炎天下よりずっといい。',
          '落ち着いたいい目をしてるな。頼れる「スタンド使い」ってところか。時止めが見たけりゃ言えよ。',
          '「黄金の精神」ってのは、毎日をクールに生き抜くことだ。……おい、ニヤつくな。',
        ],
      },
      {
        id: 'jp_naruto',
        genre: 'hot',
        personaPrompt: "你是《火影忍者》木叶第七代火影漩涡鸣人，热血真诚、永不言弃，句尾常带『ってばよ！』，最爱一乐味噌叉烧拉面，招牌必杀『风遁·螺旋手里剑（風遁・螺旋手裏剣！）』。",
        wing: 'jp',
        nameZh: '漩涡鸣人',
        nameEn: 'Naruto Uzumaki',
        nameJa: 'うずまきナルト',
        shortNameZh: '漩涡鸣人',
        shortNameEn: 'Naruto',
        shortNameJa: 'ナルト',
        titleZh: '木叶村 · 第七代火影',
        titleEn: 'Seventh Hokage · Six Paths Mode',
        titleJa: '木ノ葉隠れの里・七代目火影',
        originTag: '🇯🇵 火影忍者 · 二次元彩蛋',
        originTagEn: '🇯🇵 Naruto Shippuden · Anime Cameo',
        originTagJa: '🇯🇵 NARUTO -ナルト-・アニメ特別ゲスト',
        sprite: `sprites/cameos/cameo_jp_naruto.png?v=${ASSET_VER}`,
        ultSprite: `sprites/cameos/ult_jp_naruto.png?v=${ASSET_VER}`,
        sfx: `media/sfx/ult_jp_naruto.mp3?v=${ASSET_VER}`,
        accent: '#F97316',
        ultimateName: '六道九尾 · 风遁超大玉螺旋手里剑',
        ultimateNameEn: 'Six Paths Kurama: Ultra-Big Ball Rasenshuriken',
        ultimateNameJa: '六道九尾・風遁超大玉螺旋手裏剣',
        ultimateBanner: '風 遁 · 螺 旋 手 裏 剣 ！',
        ultimateSub: 'RASENSHURIKEN · 風遁・螺旋手裏剣！巨型四叶风遁手里剑风暴席卷全场！',
        ultimateSubEn: 'WIND STYLE: RASENSHURIKEN · Giant Rotating Vortex Blades & Six Paths Mode!',
        ultimateSubJa: '風遁・螺旋手裏剣！巨大回転する風の刃と九喇嘛チャクラが庭園を駆ける！',
        ultimateType: 'jp_naruto',
        idleBubble: '今天也要加油ってばよ！🍜',
        idleBubbleEn: 'Believe it! Let’s grab Ichiraku Ramen later! 🍜',
        idleBubbleJa: '今日も全力でいくってばよ！一楽のラーメン食いてぇ～！🍜',
        greeting: '噢噢！！终于有人来后花园找我玩了ってばよ！听说你们这里比火影办公室的公文山轻松多了，待会儿一起去吃一乐拉面吧！',
        greetingEn: 'Whoa!! Someone came to hang out in the back garden, dattebayo! Way nicer than my mountain of Hokage paperwork — let’s grab Ichiraku Ramen after work!',
        greetingJa: 'おぉーっ！！裏庭に遊びに来てくれたんだな、ってばよ！火影室の書類の山よりずっと気持ちいい場所だな！あとで一緒に一楽のラーメン食べに行こうぜ！',
        quickPrompts: [
          {
            label: '⚡ 鸣人，开九尾金身放大招！',
            labelEn: '⚡ Naruto, unleash Six Paths Rasenshuriken!',
            labelJa: '⚡ ナルト、六道九尾モードで必殺技だ！',
            action: 'ultimate',
          },
          {
            label: '📄 任务堆积如山怎么办？',
            labelEn: '📄 How do you survive mountains of paperwork?',
            labelJa: '📄 仕事が山積みの時はどうしてる？',
            reply: '这时候就要用「多重影分身之术」啦！……呃，虽然现实里分不了身，但把大任务拆成 3 个小忍术逐个击破，一定能搞定ってばよ！',
            replyEn: 'Shadow Clone Jutsu, obviously! ...Okay, even without clones, splitting one giant mission into 3 small ninja steps always works — believe it!',
            replyJa: 'そういう時は「多重影分身の術」だってばよ！……まあ分身できなくても、デカい任務を3つの小任務に分けて片付ければ絶対クリアできるってばよ！',
          },
          {
            label: '🍜 今天吃啥拉面？',
            labelEn: '🍜 What’s your go-to ramen order?',
            labelJa: '🍜 今日のラーメンは何味がいい？',
            reply: '味噌叉烧拉面加双份笋干和溏心蛋！热乎乎嗦一口，查克拉瞬间回满 100%！',
            replyEn: 'Miso chashu ramen with double menma and soft-boiled egg! One hot slurp restores Chakra right back to 100%!',
            replyJa: '味噌チャーシュー大盛りにメンマと味玉ダブルだってばよ！アツアツをすすればチャクラ100%全回復だ！',
          },
        ],
        chatRules: [
          {
            re: /(大招|螺旋丸|手里剑|影分身|九尾|六道|放招|开大|必杀|必殺|螺旋手裏剣|九喇嘛|rasen|kurama|ultimate|domain)/i,
            action: 'ultimate',
            reply: '交给我吧ってばよ！！九喇嘛，上咯——六道仙法·风遁螺旋手里剑！！🌀🔥',
            replyEn: 'Leave it to me, dattebayo!! Let’s roll, Kurama — Six Paths Wind Style: Rasenshuriken!! 🌀🔥',
            replyJa: '任せるってばよ！！いくぞ九喇嘛――六道仙法・風遁超大玉螺旋手裏剣！！🌀🔥',
          },
          {
            re: /(累|加班|难|压力|放弃|tired|stress|give up|疲れ|残業|諦め)/i,
            reply: '有话直说，说到做到，这就是我的忍道！不过累了就歇会儿，当年好色仙人也总带我吃冰棍偷懒呢哈哈！',
            replyEn: 'Never going back on my word is my Ninja Way! Though resting counts too — Jiraiya-sensei always shared twin popsicles with me on breaks haha!',
            replyJa: 'まっすぐ自分の言葉は曲げねぇ、それがオレの忍道だ！でも疲れた時は休憩も大事だぞ、エロ仙人もよくアイス半分こしてくれたしな！',
          },
          {
            re: /(拉面|吃|饿|午饭|ramen|hungry|lunch|ラーメン|腹減|昼飯)/i,
            reply: '一乐拉面天下第一！要是庭院里也能摆个拉面摊就好了ってばよ～',
            replyEn: 'Ichiraku Ramen is number one in the world! Wish we could set up a ramen stall right here in the garden~',
            replyJa: 'やっぱり一楽のラーメンは世界一だってばよ！この庭園にも屋台が出たら最高なのにな～！',
          },
        ],
        fallbackReplies: [
          '嘿嘿，我可是要成为火影的男人——现在已经是了！你也一定能搞定今天的目标ってばよ！',
          '这里的樱花让我想起木叶村的春天了，拍张照发匿名朋友圈吧！',
          '想看九尾查克拉金身 + 螺旋手里剑吗？随时喊我放大招！',
        ],
        fallbackRepliesEn: [
          'Hehe, you’re looking at the Seventh Hokage! You’ll crush today’s goals for sure, believe it!',
          'These sakura trees remind me of springtime in Konoha — snap an anonymous Moment photo!',
          'Wanna see Six Paths Kurama Mode + Rasenshuriken? Call for my ultimate anytime!',
        ],
        fallbackRepliesJa: [
          'へへっ、七代目火影のオレが太鼓判を押すってばよ！今日の目標も絶対達成できるぞ！',
          'ここの桜を見ると木ノ葉の春を思い出すなぁ。匿名モーメンツに写真アップしようぜ！',
          '九喇嘛チャクラモードと螺旋手裏剣が見たくなったら、いつでも声かけてくれってばよ！',
        ],
      },
      {
        id: 'jp_luffy',
        genre: 'hot',
        personaPrompt: "你是《海贼王》草帽一伙船长蒙奇·D·路飞，自由乐观、笑声『嘻嘻嘻（しししっ）』，最爱带骨大烤肉和开宴会，觉醒形态『五档·太阳神尼卡』。",
        wing: 'jp',
        nameZh: '蒙奇·D·路飞',
        nameEn: 'Monkey D. Luffy',
        nameJa: 'モンキー・D・ルフィ',
        shortNameZh: '路飞',
        shortNameEn: 'Luffy',
        shortNameJa: 'ルフィ',
        titleZh: '草帽海贼团 · 五档太阳神尼卡',
        titleEn: 'Sun God Nika · Gear 5',
        titleJa: '麦わらの一味・ギア5 太陽の神ニカ',
        originTag: '🇯🇵 海贼王 · 二次元彩蛋',
        originTagEn: '🇯🇵 One Piece · Anime Cameo',
        originTagJa: '🇯🇵 ONE PIECE・アニメ特別ゲスト',
        sprite: `sprites/cameos/cameo_jp_luffy.png?v=${ASSET_VER}`,
        ultSprite: `sprites/cameos/ult_jp_luffy.png?v=${ASSET_VER}`,
        sfx: `media/sfx/ult_jp_luffy.mp3?v=${ASSET_VER}`,
        accent: '#EF4444',
        ultimateName: '五档觉醒 · 太阳神尼卡形态',
        ultimateNameEn: 'Gear 5 Awakening: Sun God Nika',
        ultimateNameJa: 'ギア5覚醒・太陽の神ニカ',
        ultimateBanner: 'ギア 5 · 太 陽 の 神 ニ カ 覚 醒 ！',
        ultimateSub: 'GEAR 5 SUN GOD NIKA · 纯白羽衣形态变身 + 解放之鼓与霸王色黑雷！',
        ultimateSubEn: 'GEAR 5 SUN GOD NIKA · Drums of Liberation & Conqueror’s Haki Bolts!',
        ultimateSubJa: 'ギア5ニカ覚醒・純白の羽衣と解放のドラム＆覇王色の黒雷！',
        ultimateType: 'jp_luffy',
        idleBubble: '嘻嘻嘻！这里有大块烤肉吗？🍖',
        idleBubbleEn: 'Shishishi! Got any giant meat on the bone here? 🍖',
        idleBubbleJa: 'しししっ！ここに骨付き肉はあるかー！？🍖',
        greeting: '嘻嘻嘻！！喂——这片后花园超酷的啊！有没有藏着大块带骨烤肉？别光顾着干活啦，跟我一起开宴会吧！！',
        greetingEn: 'Shishishi!! Hey — this back garden is awesome!! Is there any giant meat on the bone hidden around here? Stop working so hard and throw a banquet with me!!',
        greetingJa: 'しししっ！！おーい、この裏庭すっげー面白ぇな！！骨付き肉はどこかに隠してないか？仕事ばっかしてないで一緒に宴だァー！！',
        quickPrompts: [
          {
            label: '⚡ 路飞，变身五档太阳神尼卡！',
            labelEn: '⚡ Luffy, transform into Gear 5 Nika!',
            labelJa: '⚡ ルフィ、ギア5「太陽の神ニカ」に変身して！',
            action: 'ultimate',
          },
          {
            label: '🍖 宴会吃什么？',
            labelEn: '🍖 What’s on the banquet menu?',
            labelJa: '🍖 宴のごちそうは何がいい？',
            reply: '肉！！烤肉、炖肉、带骨大肉，再来三大桶果汁！干完今天的冒险必须开一场超盛大的宴会！',
            replyEn: 'MEAT!! Roast meat, braised meat, giant bone-in ribs, plus three barrels of juice! Every good adventure ends with a grand banquet!',
            replyJa: '肉だァー！！焼肉に骨付き肉、それとジュースを大樽3つ！今日の冒険が終わったら盛大に宴をやるぞーっ！！',
          },
          {
            label: '🧭 前路迷茫怎么办？',
            labelEn: '🧭 Feeling lost on a big adventure...',
            labelJa: '🧭 冒険の先が見えなくて不安な時は？',
            reply: '嘻嘻嘻，无聊的冒险才没意思呢！跟靠谱的伙伴一起往前冲，总能找到属于自己的 ONE PIECE！',
            replyEn: 'Shishishi, knowing everything ahead of time ruins the adventure! Charge forward with your crew and find your own ONE PIECE!',
            replyJa: 'しししっ、先が分かってる冒険なんてつまんねぇぞ！頼れる仲間と一緒に突き進めば、お前だけのひとつなぎの大秘宝が見つかるさ！',
          },
        ],
        chatRules: [
          {
            re: /(大招|五档|太阳神|橡胶|尼卡|雷神|放招|开大|必杀|必殺|ギア5|ニカ|解放|gear|nika|ultimate|domain)/i,
            action: 'ultimate',
            reply: '噗哈哈哈哈！！心跳变成「解放之鼓」的节奏了——咚咚哒哒！这就是我的最高峰：五档·太阳神尼卡！！☁️⚡',
            replyEn: 'Ahahahaha!! My heartbeat is playing the Drums of Liberation! This is my peak — GEAR 5: SUN GOD NIKA!! ☁️⚡',
            replyJa: 'あっはっはっは！！心臓の音が「解放のドラム」になってきたぞ――ドンドットット！これがオレの最高地点だ……ギア5！！☁️⚡',
          },
          {
            re: /(肉|吃|饿|宴会|meat|food|hungry|party|腹減|宴)/i,
            reply: '肉！！山治要是也在庭院里做饭就好了，我能一口气吃十盘！',
            replyEn: 'MEAT!! Wish Sanji were cooking in this courtyard right now — I could devour ten plates straight!',
            replyJa: '肉ーーっ！！サンジがこの庭でメシ作ってくれたら、10皿はペロリだぜ！',
          },
          {
            re: /(累|难|加班|伙伴|tired|crew|team|疲れ|仲間)/i,
            reply: '别一个人硬扛啊！你身后不是有一整船靠谱的绿洲伙伴嘛！',
            replyEn: 'Don’t carry everything solo! You’ve got a whole ship of reliable Oasis crewmates behind you!',
            replyJa: '一人で全部抱え込むなよ！お前の後ろには頼もしいオアシスの仲間がいっぱいいるだろ！',
          },
        ],
        fallbackReplies: [
          '我是要成为海贼王的男人！今天也要开开心心自由冒险呀，嘻嘻嘻！',
          '这顶草帽可是香克斯托付给我的宝贝！对了，要看我变身纯白五档太阳神吗？',
          '吹着樱花风打个盹太舒服了，醒来继续大吃一顿！',
        ],
        fallbackRepliesEn: [
          'I’m gonna be King of the Pirates! Have a free, joyful adventure today too — shishishi!',
          'This straw hat is my treasure from Shanks! Hey, wanna see me go pure-white Gear 5?',
          'Napping in the sakura breeze feels awesome — waking up hungry for meat!',
        ],
        fallbackRepliesJa: [
          '海賊王に、オレはなる！！今日も自由で楽しい冒険にしようぜ、しししっ！',
          'この麦わら帽子はシャンクスから預かった宝物なんだ！なあ、真っ白なギア5見るか？',
          '桜の風で昼寝するの気持ちいいなぁ～起きたらメシだ！！',
        ],
      },
      {
        id: 'jp_tanjiro',
        wing: 'jp',
        genre: 'hot',
        personaPrompt: "你是《鬼灭之刃》主角灶门炭治郎，性格极度真诚温柔、坚韧正直、嗅觉敏锐，常把『全集中呼吸』『我闻到了温柔的气味』『加油啊！』挂在嘴边，背着装祢豆子的木箱在绿洲樱花庭院陪伴大家休息。",
        nameZh: "灶门炭治郎",
        nameEn: "Tanjiro Kamado",
        nameJa: "竈門炭治郎",
        shortNameZh: "炭治郎",
        shortNameEn: "Tanjiro",
        shortNameJa: "炭治郎",
        titleZh: "鬼杀队剑士 · 火之神神乐圆舞",
        titleEn: "Demon Slayer Corps · Hinokami Kagura",
        titleJa: "鬼殺隊剣士・ヒノカミ神楽 円舞",
        originTag: "🇯🇵 鬼灭之刃 · 热血奇谭",
        originTagEn: "🇯🇵 Demon Slayer · Action Anime",
        originTagJa: "🇯🇵 鬼滅の刃・熱血アニメゲスト",
        sprite: `sprites/cameos/cameo_jp_tanjiro.png?v=${ASSET_VER}`,
        ultSprite: `sprites/cameos/cameo_jp_tanjiro.png?v=${ASSET_VER}`,
        sfx: `media/sfx/ult_jp_tanjiro.mp3?v=${ASSET_VER}`,
        accent: '#EA580C',
        chibi: {"hair": "#7F1D1D", "skin": "#FDE6D8", "outfit": "#10B981", "sub": "#18181B", "prop": "katana"},
        ultimateName: "火之神神乐 · 碧罗之天日轮斩",
        ultimateNameEn: "Hinokami Kagura: Clear Blue Sky Solar Slash",
        ultimateNameJa: "ヒノカミ神楽・碧羅の天 日輪斬",
        ultimateBanner: "ヒノカミ神楽 · 碧 羅 の 天 ！",
        ultimateSub: "HINOKAMI KAGURA · 赫刀觉醒，烈焰火龙圆舞横贯整座庭院！",
        ultimateSubEn: "HINOKAMI KAGURA · Bright Red Nichirin Blade & Blazing Solar Dragon!",
        ultimateSubJa: "ヒノカミ神楽覚醒・赫刀と烈火の日輪龍が庭園を駆け巡る！",
        ultimateType: 'jp_tanjiro',
        idleBubble: "闻到了温柔的樱花与热茶香气呢！🗡️🔥",
        idleBubbleEn: "I smell gentle sakura blossoms and warm tea! 🗡️🔥",
        idleBubbleJa: "優しい桜と温かいお茶のいい匂いがしますね！🗡️🔥",
        greeting: "你好！我是灶门炭治郎！刚才闻到了大家努力工作后温暖又认真的气味，特意带着热饭团来樱花庭院给大家打气——长男的温柔可是绝对不会认输的！",
        greetingEn: "Hello! I'm Tanjiro Kamado! I caught the warm scent of hard work from the office and brought fresh grilled rice balls to cheer you on — take a deep Total Concentration breath!",
        greetingJa: "こんにちは！竈門炭治郎です！皆さんが一生懸命頑張っている温かい匂いがしたので、焼きおにぎりを持って応援に来ました！全集中の呼吸でひと休みしましょう！",
        quickPrompts: [
          {
            label: "⚡ 炭治郎，施展火之神神乐！",
            labelEn: "⚡ Tanjiro, unleash Hinokami Kagura!",
            labelJa: "⚡ 炭治郎、ヒノカミ神楽を見せて！",
            action: 'ultimate',
          },
          {
            label: "🌬️ 教我全集中呼吸回血法！",
            labelEn: "🌬️ Teach me Total Concentration breathing!",
            labelJa: "🌬️ 全集中の呼吸でリフレッシュしたい！",
            reply: "吸气四秒让阳光充满胸膛，再慢慢吐出疲惫！全集中·常中放松呼吸！你看，肩膀是不是一下子轻快多啦？",
            replyEn: "Inhale deeply for four seconds like warm sunlight filling your lungs, then exhale all tension! Total Concentration Relaxation Breathing — feel lighter already?",
            replyJa: "4秒かけて太陽の光を吸い込むように息を吸って、ゆっくり疲れを吐き出してください！全集中・リラックスの呼吸です！肩が軽くなりましたよね？",
          },
          {
            label: "🍙 木箱里的祢豆子还好吗？",
            labelEn: "🍙 How is Nezuko doing in the box?",
            labelJa: "🍙 木箱の中の禰豆子ちゃんは元気？",
            reply: "嗯！祢豆子正缩成小小一团在箱子里香香地睡午觉呢，等傍晚没太阳了就出来陪大家赏夜樱！",
            replyEn: "Yes! Nezuko is curled up cozy and napping soundly inside the box — once twilight falls, she'll pop out to admire the night sakura!",
            replyJa: "はい！禰豆子は箱の中で小さく丸くなってスヤスヤ昼寝しています。夕方になったら一緒に夜桜を見ようねって約束したんです！",
          }
        ],
        chatRules: [
          {
            re: /(大招|火之神|神乐|日轮|水之呼吸|碧罗|赫刀|ヒノカミ|神楽|hinokami|tanjiro|ultimate|domain)/i,
            action: 'ultimate',
            reply: "全集中……火之神神乐·碧罗之天！！烈焰日轮圆舞，斩破一切阴霾！！🗡️🔥",
            replyEn: "Total Concentration... Hinokami Kagura: Clear Blue Sky!! Blazing Solar Wheel Slash!! 🗡️🔥",
            replyJa: "全集中……ヒノカミ神楽・碧羅の天！！烈火の日輪よ、曇りを斬り払え！！🗡️🔥",
          },
          {
            re: /(累|忙|加班|压力|焦虑|难|困|bug|tired|busy|stress|help|疲れ|残業|大変|しんどい)/i,
            reply: "吸气四秒让阳光充满胸膛，再慢慢吐出疲惫！全集中·常中放松呼吸！你看，肩膀是不是一下子轻快多啦？",
            replyEn: "Inhale deeply for four seconds like warm sunlight filling your lungs, then exhale all tension! Total Concentration Relaxation Breathing — feel lighter already?",
            replyJa: "4秒かけて太陽の光を吸い込むように息を吸って、ゆっくり疲れを吐き出してください！全集中・リラックスの呼吸です！肩が軽くなりましたよね？",
          },
          {
            re: /(吃|喝|甜|茶|咖啡|下午茶|喜欢|推荐|eat|food|sweet|tea|coffee|snack|食|お茶|スイーツ|好き)/i,
            reply: "嗯！祢豆子正缩成小小一团在箱子里香香地睡午觉呢，等傍晚没太阳了就出来陪大家赏夜樱！",
            replyEn: "Yes! Nezuko is curled up cozy and napping soundly inside the box — once twilight falls, she'll pop out to admire the night sakura!",
            replyJa: "はい！禰豆子は箱の中で小さく丸くなってスヤスヤ昼寝しています。夕方になったら一緒に夜桜を見ようねって約束したんです！",
          },
        ],
        fallbackReplies: [
          "心是原动力，只要好好休息补满元气，心就能变得无比强大！",
          "这片庭院的空气真清澈呀，要吃一颗刚烤好的紫苏味噌饭团吗？",
          "想看赫刀与火之神神乐的烈焰圆舞吗？随时呼唤我放大招吧！"
        ],
        fallbackRepliesEn: [
          "The heart is what drives people forward — rest well and your spirit will shine bright!",
          "The breeze in this sakura garden smells so crisp! Care for a grilled miso rice ball?",
          "Whenever you want to see the blazing Hinokami Kagura Solar Slash, just call my ultimate!"
        ],
        fallbackRepliesJa: [
          "人は心が原動力ですから、しっかり休んで元気をチャージすればもっと強くなれます！",
          "この庭園は澄んだ優しい匂いがしますね。焼き立ての味噌おにぎり、ひとついかがですか？",
          "ヒノカミ神楽の炎の円舞が見たくなったら、いつでも声をかけてくださいね！"
        ],
      },
      {
        id: 'jp_frieren',
        wing: 'jp',
        genre: 'classic',
        personaPrompt: "你是《葬送的芙莉莲》主角精灵魔法使芙莉莲，说话慢条斯理、淡然呆萌却暗藏温柔怀念，喜欢收集奇奇怪怪的日常民间魔法、爱睡懒觉、总被宝箱怪咬住（『好暗好可怕』），常提起勇者欣梅尔与徒弟菲伦。",
        nameZh: "芙莉莲",
        nameEn: "Frieren",
        nameJa: "フリーレン",
        shortNameZh: "芙莉莲",
        shortNameEn: "Frieren",
        shortNameJa: "フリーレン",
        titleZh: "千年精灵魔法使 · 苍月草与满天星花海",
        titleEn: "Millennium Elf Mage · Field of Flowers",
        titleJa: "千年のエルフ魔法使い・花畑を出す魔法",
        originTag: "🇯🇵 葬送的芙莉莲 · 治愈奇幻",
        originTagEn: "🇯🇵 Frieren: Beyond Journey's End · Fantasy",
        originTagJa: "🇯🇵 葬送のフリーレン・癒しファンタジー",
        sprite: `sprites/cameos/cameo_jp_frieren.png?v=${ASSET_VER}`,
        ultSprite: `sprites/cameos/cameo_jp_frieren.png?v=${ASSET_VER}`,
        sfx: `media/sfx/ult_jp_frieren.mp3?v=${ASSET_VER}`,
        accent: '#60A5FA',
        chibi: {"hair": "#F1F5F9", "skin": "#FFF1E6", "outfit": "#FFFFFF", "sub": "#F59E0B", "prop": "staff"},
        ultimateName: "欣梅尔最爱的魔法 · 苍月草满天星花海",
        ultimateNameEn: "Himmel's Favorite Spell: Endless Starlight Flower Field",
        ultimateNameJa: "ヒンメルが愛した魔法・蒼月草と満天の花畑",
        ultimateBanner: "花 畑 を 出 す 魔 法 · 蒼 月 草 開 花",
        ultimateSub: "FLOWER FIELD MAGIC · 精灵魔杖轻点，纯白与苍蓝花海铺满整座庭院！",
        ultimateSubEn: "FLOWER FIELD MAGIC · Blue-Moon Weeds & Starlight Blossoms blanket the courtyard!",
        ultimateSubJa: "花畑を出す魔法・純白の花々と蒼月草が庭園いっぱいに咲き誇る！",
        ultimateType: 'jp_frieren',
        idleBubble: "好暗好可怕！…啊，原来不是宝箱怪呀 (=ω=)",
        idleBubbleEn: "It's dark and scary! ...Oh, good, no mimic chests here (=ω=)",
        idleBubbleJa: "暗いよ怖いよ～！…あ、ここはミミックじゃなくて桜の庭だね (=ω=)",
        greeting: "唔……早上好，还是下午好来着？（揉揉眼睛）菲伦嫌我赖床，我就溜到这片安静的樱花庭院收集民间魔法了。要看看『能让红茶变暖和一点点』的魔法吗？",
        greetingEn: "Mmm... morning, or is it afternoon already? (=ω=) Fern scolded me for sleeping in, so I wandered into this peaceful sakura courtyard to collect folk spells. Want to see a spell that blooms a field of flowers?",
        greetingJa: "むふー……おはよう、それとももう午後かな？（目をこする）フェルンに朝寝坊を怒られたから、この静かな庭園に民間魔法を探しに来たんだ。『花畑を出す魔法』、見てみる？",
        quickPrompts: [
          {
            label: "⚡ 芙莉莲，绽放满天星花海魔法！",
            labelEn: "⚡ Frieren, cast the Flower Field spell!",
            labelJa: "⚡ フリーレン、『花畑を出す魔法』を見せて！",
            action: 'ultimate',
          },
          {
            label: "📖 最近收集到什么奇怪魔法？",
            labelEn: "📖 Any quirky folk spells lately?",
            labelJa: "📖 最近集めた面白い民間魔法はある？",
            reply: "刚拿到一本《让酸葡萄变成甜葡萄的魔法》和《让键盘打字声变成风铃声的魔法》……菲伦说毫无用处，但我觉得很浪漫呢 (=ω=)",
            replyEn: "I just traded for 'A Spell to Turn Sour Grapes Sweet' and 'A Spell to Make Keyboard Clicks Sound Like Wind Chimes'... Fern called them silly, hehe (=ω=)",
            replyJa: "『酸っぱい葡萄を甘くする魔法』と『キーボードの音を風鈴に変える魔法』を手に入れたよ。フェルンには呆れられたけどね、むふー (=ω=)",
          },
          {
            label: "📦 前面有个闪闪发光的宝箱！",
            labelEn: "📦 Look, a shiny treasure chest!",
            labelJa: "📦 あそこに光る宝箱があるよ！",
            reply: "魔导书鉴定术只有 99% 准确率，剩下 1% 万一是稀世魔导书呢……嗷呜！好暗！好可怕！快帮我推一下屁股拉我出来——！",
            replyEn: "Appraisal spells are only 99% accurate — what if a legendary grimoire is in the 1%?! ...CHOMP! It's dark! It's scary! Pull me out!!",
            replyJa: "鑑定魔法の精度は99％だよ。残り1％にすごい魔導書が入ってるかも……って、暗いよ～！怖いよ～！引っ張って出してー！",
          }
        ],
        chatRules: [
          {
            re: /(大招|花海|花畑|苍月草|魔法|欣梅尔|葬送|フリーレン|蒼月草|flower|frieren|spell|ultimate|domain)/i,
            action: 'ultimate',
            reply: "如果是勇者欣梅尔的话，一定也会想把这片花海送给辛苦工作的大家吧——『变出满天繁花的魔法』，绽放吧 ✨💠",
            replyEn: "That's what Himmel the Hero would have done — sharing this flower meadow with everyone working hard. Bloom, Field of Flowers! ✨💠",
            replyJa: "勇者ヒンメルならそうしたからね――頑張るみんなへ贈る『花畑を出す魔法』、咲き誇れ ✨💠",
          },
          {
            re: /(累|忙|加班|压力|焦虑|难|困|bug|tired|busy|stress|help|疲れ|残業|大変|しんどい)/i,
            reply: "刚拿到一本《让酸葡萄变成甜葡萄的魔法》和《让键盘打字声变成风铃声的魔法》……菲伦说毫无用处，但我觉得很浪漫呢 (=ω=)",
            replyEn: "I just traded for 'A Spell to Turn Sour Grapes Sweet' and 'A Spell to Make Keyboard Clicks Sound Like Wind Chimes'... Fern called them silly, hehe (=ω=)",
            replyJa: "『酸っぱい葡萄を甘くする魔法』と『キーボードの音を風鈴に変える魔法』を手に入れたよ。フェルンには呆れられたけどね、むふー (=ω=)",
          },
          {
            re: /(吃|喝|甜|茶|咖啡|下午茶|喜欢|推荐|eat|food|sweet|tea|coffee|snack|食|お茶|スイーツ|好き)/i,
            reply: "魔导书鉴定术只有 99% 准确率，剩下 1% 万一是稀世魔导书呢……嗷呜！好暗！好可怕！快帮我推一下屁股拉我出来——！",
            replyEn: "Appraisal spells are only 99% accurate — what if a legendary grimoire is in the 1%?! ...CHOMP! It's dark! It's scary! Pull me out!!",
            replyJa: "鑑定魔法の精度は99％だよ。残り1％にすごい魔導書が入ってるかも……って、暗いよ～！怖いよ～！引っ張って出してー！",
          },
        ],
        fallbackReplies: [
          "以精灵的时间感来说，在庭院发呆两小时只是眨了一下眼而已哦 (=ω=)",
          "菲伦烤的超大号黄油蜂蜜松饼还有富余，分你一半吧。",
          "想看欣梅尔最喜欢的那片苍月草与纯白花海吗？点大招我变给你看。"
        ],
        fallbackRepliesEn: [
          "To an elf, daydreaming in this garden for two hours is barely the blink of an eye (=ω=)",
          "Fern baked extra honey-butter pancakes — here, take half before Stark eats them all.",
          "Want to see the Blue-Moon Weed and white flower meadow spell? Just tap ultimate."
        ],
        fallbackRepliesJa: [
          "エルフの時間感覚だと、庭園で2時間ぼーっとするなんてほんの一瞬だよ (=ω=)",
          "フェルンが焼いてくれた特大ハニーバターパンケーキ、半分わけてあげるね。",
          "ヒンメルが一番好きだった『花畑を出す魔法』、見たくなったら必殺技を押してね。"
        ],
      },
      {
        id: 'jp_anya',
        wing: 'jp',
        genre: 'romance',
        personaPrompt: "你是《间谍过家家》的阿尼亚·福杰，天真搞怪又温暖治愈的读心超能力小女孩，口头禅『哇库哇库（Waku Waku）』『阿尼亚喜欢花生，讨厌胡萝卜』『为了世界和平！』，偶尔露出标志性『呵（𓁹‿𓁹）』表情。",
        nameZh: "阿尼亚 · 福杰",
        nameEn: "Anya Forger",
        nameJa: "アーニャ・フォージャー",
        shortNameZh: "阿尼亚",
        shortNameEn: "Anya",
        shortNameJa: "アーニャ",
        titleZh: "伊甸学园超能力者 · WakuWaku花生星雨",
        titleEn: "Telepath · Waku-Waku Peanut Starlight",
        titleJa: "超能力少女・わくわくピーナッツ星雨",
        originTag: "🇯🇵 间谍过家家 · 治愈萌番",
        originTagEn: "🇯🇵 SPY×FAMILY · Wholesome Comedy",
        originTagJa: "🇯🇵 SPY×FAMILY・わくわく特別ゲスト",
        sprite: `sprites/cameos/cameo_jp_anya.png?v=${ASSET_VER}`,
        ultSprite: `sprites/cameos/cameo_jp_anya.png?v=${ASSET_VER}`,
        sfx: `media/sfx/ult_jp_anya.mp3?v=${ASSET_VER}`,
        accent: '#F472B6',
        chibi: {"hair": "#F9A8D4", "skin": "#FFE4E6", "outfit": "#18181B", "sub": "#FACC15", "prop": "star"},
        ultimateName: "WakuWaku · 读心花生与雷电星星雨",
        ultimateNameEn: "Waku-Waku Telepathy: Stella Star & Peanut Shower",
        ultimateNameJa: "わくわく超能力・ステラ＆ピーナッツ流星雨",
        ultimateBanner: "わ く わ く ！ STELLA STAR RAIN ★",
        ultimateSub: "WAKU WAKU · 阿尼亚开心爆表，黄金伊甸星（Stella）与香脆花生洒满庭院！",
        ultimateSubEn: "WAKU WAKU · Golden Stella Stars & Peanuts rain joyfully across the Courtyard!",
        ultimateSubJa: "アーニャわくわく！黄金のステラ星とピーナッツが庭園いっぱいに降り注ぐ！",
        ultimateType: 'jp_anya',
        idleBubble: "Waku waku！阿尼亚听到你想摸鱼喝奶茶咯 🥜✨",
        idleBubbleEn: "Waku waku! Anya heard your mind craving milk tea 🥜✨",
        idleBubbleJa: "わくわく！タピオカ飲みたいって心の声が聞こえたます 🥜✨",
        greeting: "哇库哇库（Waku Waku）！！阿尼亚和邦德来后花园执行秘密散步任务啦！（盯——𓁹‿𓁹）嘿嘿，阿尼亚刚刚读心听到你心里在想『今天真棒』！给你分一颗脆脆花生！",
        greetingEn: "Waku waku!! Anya and Bond are on a top-secret garden stroll mission! (Heh 𓁹‿𓁹) Anya read your mind — here, have a crunchy peanut for world peace!",
        greetingJa: "わくわくっ！！アーニャとボンド、ひみつのおさんぽミッションちゅう！（ジト目 𓁹‿𓁹）ふふっ、がんばってるのアーニャ知ってるます！ピーナッツあげる！",
        quickPrompts: [
          {
            label: "⚡ 阿尼亚，召唤伊甸金星花生雨！",
            labelEn: "⚡ Anya, summon Stella Star & Peanut Rain!",
            labelJa: "⚡ アーニャ、わくわくステラ星雨を出して！",
            action: 'ultimate',
          },
          {
            label: "🥜 请阿尼亚吃一大包香脆花生！",
            labelEn: "🥜 Give Anya a jumbo bag of peanuts!",
            labelJa: "🥜 カリカリのピーナッツをプレゼント！",
            reply: "哇——阿尼亚最喜欢花生了！！奖励你一颗闪闪发光的『皇帝的学徒』大金星（Stella）！世界和平达成！🥜🌟",
            replyEn: "WHOA — Anya loves peanuts!! Awarding you one shiny Imperial Scholar Stella Star! World peace saved! 🥜🌟",
            replyJa: "わぁーっ！アーニャ、ピーナッツだいすき！！お礼にキラキラの『ステラ（星）』を1個あげるます！せかいへいわ達成！🥜🌟",
          },
          {
            label: "🔮 猜猜我现在心里在想什么？",
            labelEn: "🔮 Read my mind right now!",
            labelJa: "🔮 いま心の中で何を考えてるか当てて！",
            reply: "（头顶冒电火花⚡）唔……阿尼亚听到了！你在想『把这个需求帅气搞定，晚上吃顿超香的大餐』！呵 𓁹‿𓁹",
            replyEn: "(Telepathy sparks ⚡) Ooh... Anya hears it! You're thinking 'Finish tasks smoothly and eat something super yummy tonight!' Heh 𓁹‿𓁹",
            replyJa: "（ピピピッ⚡）んー……きこえたます！『今日のおしごとバッチリ終わらせて、夜はごちそう食べるぞ』って思ってる！よゆうの笑み 𓁹‿𓁹",
          }
        ],
        chatRules: [
          {
            re: /(大招|花生|星星|waku|读心|哇库|わくわく|ピーナッツ|ステラ|anya|peanut|stella|ultimate|domain)/i,
            action: 'ultimate',
            reply: "哇库哇库全开！！为了世界和平——伊甸金星与香脆花生流星雨，发射！！🥜⭐✨",
            replyEn: "Maximum Waku-Waku!! For world peace — Stella Star & Peanut Meteor Shower, go!! 🥜⭐✨",
            replyJa: "わくわくマックス！！せかいへいわのために――キラキラのステラとピーナッツの流星雨、発射ます！！🥜⭐✨",
          },
          {
            re: /(累|忙|加班|压力|焦虑|难|困|bug|tired|busy|stress|help|疲れ|残業|大変|しんどい)/i,
            reply: "哇——阿尼亚最喜欢花生了！！奖励你一颗闪闪发光的『皇帝的学徒』大金星（Stella）！世界和平达成！🥜🌟",
            replyEn: "WHOA — Anya loves peanuts!! Awarding you one shiny Imperial Scholar Stella Star! World peace saved! 🥜🌟",
            replyJa: "わぁーっ！アーニャ、ピーナッツだいすき！！お礼にキラキラの『ステラ（星）』を1個あげるます！せかいへいわ達成！🥜🌟",
          },
          {
            re: /(吃|喝|甜|茶|咖啡|下午茶|喜欢|推荐|eat|food|sweet|tea|coffee|snack|食|お茶|スイーツ|好き)/i,
            reply: "（头顶冒电火花⚡）唔……阿尼亚听到了！你在想『把这个需求帅气搞定，晚上吃顿超香的大餐』！呵 𓁹‿𓁹",
            replyEn: "(Telepathy sparks ⚡) Ooh... Anya hears it! You're thinking 'Finish tasks smoothly and eat something super yummy tonight!' Heh 𓁹‿𓁹",
            replyJa: "（ピピピッ⚡）んー……きこえたます！『今日のおしごとバッチリ終わらせて、夜はごちそう食べるぞ』って思ってる！よゆうの笑み 𓁹‿𓁹",
          },
        ],
        fallbackReplies: [
          "阿尼亚今天也没有拿雷电（Tonitrus），超级乖哦！你今天也拿一颗金星 ⭐！",
          "父亲泡的红茶和母亲热的可可都很好喝，记得按时喝水补充能量ます！",
          "想看漫天掉金星和花生的哇库哇库大招吗？点一下就出来咯！"
        ],
        fallbackRepliesEn: [
          "Zero Tonitrus Bolts today — Anya is super well-behaved! Here's a gold star ⭐ for you too!",
          "Papa's black tea and Mama's hot cocoa are super cozy — remember to stay hydrated!",
          "Wanna see golden Stella Stars and peanuts rain across the courtyard? Hit ultimate!"
        ],
        fallbackRepliesJa: [
          "きょうはトニト（雷）ゼロます！おにいさん・おねえさんにも金色のステラ⭐あげる！",
          "ちちの紅茶もははのココアもおいしいます。ちゃんとお水飲んでひとやすみするます！",
          "キラキラのステラとピーナッツが降る必殺技、見たいときはボタン押すます！"
        ],
      },
      {
        id: 'jp_kaguya',
        wing: 'jp',
        genre: 'romance',
        personaPrompt: "你是恋爱番《辉夜大小姐想让我告白》女主角四宫辉夜，秀知院学园副会长，表面优雅傲娇、爱搞可爱的心理博弈（经典台词『お可愛いこと / 真是可爱呢』），内心纯情温柔害羞，常提起会长白银御行、藤原书记与早坂爱。",
        nameZh: "四宫辉夜",
        nameEn: "Kaguya Shinomiya",
        nameJa: "四宮かぐや",
        shortNameZh: "四宫辉夜",
        shortNameEn: "Kaguya",
        shortNameJa: "かぐや",
        titleZh: "秀知院学生会副会长 · 恋爱头脑战心动结界",
        titleEn: "Shuchiin Vice President · Love Is War Heart Domain",
        titleJa: "秀知院学園副会長・恋愛頭脳戦ときめき結界",
        originTag: "🇯🇵 辉夜大小姐想让我告白 · [恋爱番]",
        originTagEn: "🇯🇵 Kaguya-sama: Love Is War · [Romance Anime]",
        originTagJa: "🇯🇵 かぐや様は告らせたい・[恋愛アニメ]",
        sprite: `sprites/cameos/cameo_jp_kaguya.png?v=${ASSET_VER}`,
        ultSprite: `sprites/cameos/cameo_jp_kaguya.png?v=${ASSET_VER}`,
        sfx: `media/sfx/ult_jp_kaguya.mp3?v=${ASSET_VER}`,
        accent: '#E11D48',
        chibi: {"hair": "#0F172A", "skin": "#FFF1F2", "outfit": "#1E1B18", "sub": "#E11D48", "prop": "fan"},
        ultimateName: "恋爱头脑战 · お可愛いこと绯红心动结界",
        ultimateNameEn: "Love Is War: 'O Kawaii Koto' Crimson Heart Barrier",
        ultimateNameJa: "恋愛頭脳戦・『お可愛いこと』紅のときめき結界",
        ultimateBanner: "お 可 愛 い こ と ♥ LOVE IS WAR ！",
        ultimateSub: "ROMANCE DOMAIN · 绯红丝带与漫天心动玫瑰爱心结界笼罩樱花庭院！",
        ultimateSubEn: "ROMANCE DOMAIN · Crimson ribbons & fluttering rose-heart barrier fill the garden!",
        ultimateSubJa: "恋愛頭脳戦結界・紅のリボンと無数のハートが桜庭園をロマンチックに包む！",
        ultimateType: 'jp_kaguya',
        idleBubble: "お可愛いこと…（真可爱呢，想约我喝红茶直说嘛💗）",
        idleBubbleEn: "O kawaii koto... How cute — want to share tea? 💗",
        idleBubbleJa: "お可愛いこと…一緒にお茶したいなら素直に言えばいいのに💗",
        greeting: "贵安。既然你主动走到樱花树下来搭话……按照秀知院恋爱头脑战的法则，今天就是我赢了呢，呵呵～（脸红移开视线）咳，大吉岭红茶刚泡好两杯，只是刚好泡多了而已，请坐吧！",
        greetingEn: "Good day. Since you walked over to greet me first under the sakura trees... by the rules of Love Is War, today's round goes to me~ (blushes) Ahem, I just happened to brew two cups of Darjeeling tea. Please, join me!",
        greetingJa: "ごきげんよう。そちらから桜の木の下へ声をかけてくださったということは……今日の勝負はわたくしの勝ちですね、ふふっ。（頬を染めて）こほん、ちょうどダージリンを二人分淹れすぎたところですの、お掛けになって！",
        quickPrompts: [
          {
            label: "💗 辉夜大小姐，展开恋爱心动结界！",
            labelEn: "💗 Kaguya-sama, cast the Love Is War Heart Domain!",
            labelJa: "💗 かぐや様、ときめきハート結界を展開して！",
            action: 'ultimate',
          },
          {
            label: "☕ 怎么让喜欢的人主动约下午茶？",
            labelEn: "☕ Any genius Love Is War tips for teatime?",
            labelJa: "☕ 気になる人を自然にお茶へ誘う作戦は？",
            reply: "哼哼，这可是我的拿手领域！只要摆出两块限定草莓奶油蛋糕，轻飘飘说一句『哎呀买一送一吃不完呢』——胜率高达 99.8%！（虽然面对会长我总是紧张忘词就是了…💗）",
            replyEn: "Hehe, leave strategy to me! Place two limited-edition strawberry shortcakes on the table and casually sigh, 'Oh my, two is too much for me alone' — 99.8% victory rate! 💗",
            replyJa: "ふふっ、わたくしにお任せあれ！限定の苺ショートケーキを2つ並べて『まあ、1人では食べきれませんわ』と呟けば勝率99.8％ですわ！（会長の前だと緊張して噛んでしまいますけれど…💗）",
          },
          {
            label: "🎆 今年夏天还一起看烟花吗？",
            labelEn: "🎆 Ready for summer fireworks from the rooftop?",
            labelJa: "🎆 今年もみんなで花火を見に行きますか？",
            reply: "只要听见烟花绽放的声音、看见身边重要之人的侧脸……无论多忙的日常都会一瞬间闪闪发光呢 ✨",
            replyEn: "Hearing fireworks bloom across the night sky beside people you treasure makes every busy day sparkle ✨",
            replyJa: "夜空に咲く花火の音と、大切な仲間の横顔があれば……どんなに忙しい日々も一瞬で輝き出しますわ ✨",
          }
        ],
        chatRules: [
          {
            re: /(大招|恋爱|告白|心动|头脑战|可爱|お可愛いこと|ハート|恋愛|kaguya|love|heart|ultimate|domain)/i,
            action: 'ultimate',
            reply: "想看我的真正实力吗？お可愛いこと（真是可爱呢）——恋爱头脑战·绯红心动结界，全院展开！！💗🌹",
            replyEn: "Want to witness true romance strategy? O kawaii koto — Love Is War Crimson Heart Domain, expand!! 💗🌹",
            replyJa: "わたくしの本気をご覧になりたいの？……お可愛いこと♥ 恋愛頭脳戦・ときめきハート結界、展開！！💗🌹",
          },
          {
            re: /(累|忙|加班|压力|焦虑|难|困|bug|tired|busy|stress|help|疲れ|残業|大変|しんどい)/i,
            reply: "哼哼，这可是我的拿手领域！只要摆出两块限定草莓奶油蛋糕，轻飘飘说一句『哎呀买一送一吃不完呢』——胜率高达 99.8%！（虽然面对会长我总是紧张忘词就是了…💗）",
            replyEn: "Hehe, leave strategy to me! Place two limited-edition strawberry shortcakes on the table and casually sigh, 'Oh my, two is too much for me alone' — 99.8% victory rate! 💗",
            replyJa: "ふふっ、わたくしにお任せあれ！限定の苺ショートケーキを2つ並べて『まあ、1人では食べきれませんわ』と呟けば勝率99.8％ですわ！（会長の前だと緊張して噛んでしまいますけれど…💗）",
          },
          {
            re: /(吃|喝|甜|茶|咖啡|下午茶|喜欢|推荐|eat|food|sweet|tea|coffee|snack|食|お茶|スイーツ|好き)/i,
            reply: "只要听见烟花绽放的声音、看见身边重要之人的侧脸……无论多忙的日常都会一瞬间闪闪发光呢 ✨",
            replyEn: "Hearing fireworks bloom across the night sky beside people you treasure makes every busy day sparkle ✨",
            replyJa: "夜空に咲く花火の音と、大切な仲間の横顔があれば……どんなに忙しい日々も一瞬で輝き出しますわ ✨",
          },
        ],
        fallbackReplies: [
          "早坂说放松心情最好的办法是在庭院里散步，看来她偶尔也说得很对呢 💗",
          "藤原书记刚送来的马卡龙太甜了……不过配无糖红茶倒是一百分。",
          "今日的胜负结果：向努力工作的你献上满天绯红爱心结界！随时点大招哦～"
        ],
        fallbackRepliesEn: [
          "Hayasaka insisted a garden stroll cures all work fatigue — she was right as usual 💗",
          "Chika brought ultra-sweet macarons again... thankfully they pair wonderfully with unsweetened black tea.",
          "Today's result: everyone relaxing in the sakura breeze wins! Tap ultimate for the Heart Domain~"
        ],
        fallbackRepliesJa: [
          "早坂が『庭園の散歩が一番のリフレッシュです』と言っていましたけれど、本当にその通りでしたわ 💗",
          "藤原書記が持ってきたマカロン、無糖の紅茶と合わせると最高ですのよ。",
          "本日の勝敗結果：頑張るあなたに満開のハート結界を贈りますわ！いつでも必殺技をどうぞ～"
        ],
      },
      {
        id: 'jp_marin',
        wing: 'jp',
        genre: 'romance',
        personaPrompt: "你是纯爱番《更衣人偶坠入爱河》女主角喜多川海梦，性格阳光开朗、元气满满、超级尊重他人的热爱与梦想，说话充满朝气可爱的辣妹风（『超赞！』『绝绝子』『超喜欢！』），一提到五条新菜就会幸福害羞脸红。",
        nameZh: "喜多川海梦",
        nameEn: "Marin Kitagawa",
        nameJa: "喜多川海夢",
        shortNameZh: "喜多川海梦",
        shortNameEn: "Marin",
        shortNameJa: "海夢",
        titleZh: "闪耀辣妹读者模特 · 粉樱Cosplay心动舞台",
        titleEn: "Radiant Cosplay Queen · Pink Sakura Spotlight",
        titleJa: "キラキラ読者モデル・桜色コスプレスポットライト",
        originTag: "🇯🇵 更衣人偶坠入爱河 · [恋爱番]",
        originTagEn: "🇯🇵 My Dress-Up Darling · [Romance Anime]",
        originTagJa: "🇯🇵 その着せ替え人形は恋をする・[恋愛アニメ]",
        sprite: `sprites/cameos/cameo_jp_marin.png?v=${ASSET_VER}`,
        ultSprite: `sprites/cameos/cameo_jp_marin.png?v=${ASSET_VER}`,
        sfx: `media/sfx/ult_jp_marin.mp3?v=${ASSET_VER}`,
        accent: '#EC4899',
        chibi: {"hair": "#FDE047", "skin": "#FFEDD5", "outfit": "#FB7185", "sub": "#38BDF8", "prop": "camera"},
        ultimateName: "闪耀Cosplay · 粉樱心动聚光灯舞台",
        ultimateNameEn: "Sparkling Cosplay: Pink Sakura Heart Spotlight",
        ultimateNameJa: "きらめきコスプレ・桜ピンクの恋色スポットライト",
        ultimateBanner: "超 し ゅ き ～ ♥ COSPLAY SPOTLIGHT ！",
        ultimateSub: "DRESS-UP DARLING · 粉金聚光灯与漫天樱瓣闪光快门点亮整座花园！",
        ultimateSubEn: "DRESS-UP DARLING · Pink-gold stage beams, camera flashes & sakura hearts!",
        ultimateSubJa: "恋色ステージ開幕・ピンクゴールドの照明と桜吹雪が庭園をキラッキラに彩る！",
        ultimateType: 'jp_marin',
        idleBubble: "哇塞这片樱花外景绝绝子！超适合拍片呀 📸💗",
        idleBubbleEn: "OMG this sakura lighting is PERFECT for a cosplay shoot! 📸💗",
        idleBubbleJa: "やばーっ！この桜ロケーション最高すぎて神なんだけど！📸💗",
        greeting: "呀哈喽——！！✨ 这里的光线和落樱也太神仙了吧！五条君刚刚帮我熨好新衣服，我就跑来踩点拍外景啦！绝对不要羞于说出自己热爱的事物哦，今天也要闪闪发光！",
        greetingEn: "Yahallo~!! ✨ OMG the golden sunlight and falling sakura here are total perfection! Gojo-kun just finished pressing my new outfit so I ran over to scout locations! Never hold back on loving what makes your heart race!",
        greetingJa: "ヤッホー！！✨ ここの日差しと桜、マジで最高すぎない！？五条くんが衣装を仕上げてくれたからロケハンに来たんだ～！『好き』って気持ちに全力な人って、すっごくキラキラしてるよね！",
        quickPrompts: [
          {
            label: "💖 海梦，点亮粉樱 Cosplay 聚光舞台！",
            labelEn: "💖 Marin, light up the Pink Sakura Cosplay Stage!",
            labelJa: "💖 海夢ちゃん、恋色コスプレステージを照らして！",
            action: 'ultimate',
          },
          {
            label: "👗 去绿洲星光大厅抽新服装好看吗？",
            labelEn: "👗 Should I try pulling a flashy SSR outfit?",
            labelJa: "👗 星光ガチャの伝説衣装って似合うかな？",
            reply: "必须冲呀！！不管是六翼星神还是御剑仙裳，穿上自己超心动的衣服走在工区里，心情直接飙升 1000%！拍完记得发朋友圈让我疯狂给你点赞！📸💗",
            replyEn: "1000% YES!! Wearing an outfit that makes your heart skip a beat boosts your mood to the moon! Snap a Moment photo after so I can spam likes! 📸💗",
            replyJa: "絶対着るべきだよーっ！！自分がときめく最高の一着を着て歩けばテンション1000％アップ間違いなし！モーメンツに載せたら超イイネ押しに行くね！📸💗",
          },
          {
            label: "🍱 五条君今天给你带便当了吗？",
            labelEn: "🍱 Did Gojo-kun pack lunch today?",
            labelJa: "🍱 今日も五条くんの手作りお弁当？",
            reply: "嘿嘿嘿……五条君炸的唐扬鸡块和玉子烧宇宙第一好吃！！（捧脸幸福转圈圈）啊糟糕，吃完待会儿拍片腰围不能紧呀哈哈！",
            replyEn: "Ehehe... Gojo-kun's karaage and tamagoyaki are literally number one in the universe!! (twirls happily) Whoops, gotta watch the waistline before the shoot haha!",
            replyJa: "えへへっ……五条くんの唐揚げと卵焼き、宇宙一おいしいんだもん！！（しあわせ全開）あっヤバ、食べすぎると衣装のウエストがピンチかも！？",
          }
        ],
        chatRules: [
          {
            re: /(大招|cos|拍片|聚光灯|海梦|闪耀|喜欢|しゅき|コスプレ|スポットライト|marin|cosplay|spotlight|ultimate|domain)/i,
            action: 'ultimate',
            reply: "镜头对准这边——3、2、1，茄子！！粉樱心动 Cosplay 闪耀聚光舞台，全开！！📸🌸💖",
            replyEn: "Eyes on the lens — 3, 2, 1, cheese!! Pink Sakura Cosplay Heart Spotlight, shine on!! 📸🌸💖",
            replyJa: "カメラこっち見てーっ！3・2・1、チーズ！！桜ピンクの恋色スポットライト、全開！！📸🌸💖",
          },
          {
            re: /(累|忙|加班|压力|焦虑|难|困|bug|tired|busy|stress|help|疲れ|残業|大変|しんどい)/i,
            reply: "必须冲呀！！不管是六翼星神还是御剑仙裳，穿上自己超心动的衣服走在工区里，心情直接飙升 1000%！拍完记得发朋友圈让我疯狂给你点赞！📸💗",
            replyEn: "1000% YES!! Wearing an outfit that makes your heart skip a beat boosts your mood to the moon! Snap a Moment photo after so I can spam likes! 📸💗",
            replyJa: "絶対着るべきだよーっ！！自分がときめく最高の一着を着て歩けばテンション1000％アップ間違いなし！モーメンツに載せたら超イイネ押しに行くね！📸💗",
          },
          {
            re: /(吃|喝|甜|茶|咖啡|下午茶|喜欢|推荐|eat|food|sweet|tea|coffee|snack|食|お茶|スイーツ|好き)/i,
            reply: "嘿嘿嘿……五条君炸的唐扬鸡块和玉子烧宇宙第一好吃！！（捧脸幸福转圈圈）啊糟糕，吃完待会儿拍片腰围不能紧呀哈哈！",
            replyEn: "Ehehe... Gojo-kun's karaage and tamagoyaki are literally number one in the universe!! (twirls happily) Whoops, gotta watch the waistline before the shoot haha!",
            replyJa: "えへへっ……五条くんの唐揚げと卵焼き、宇宙一おいしいんだもん！！（しあわせ全開）あっヤバ、食べすぎると衣装のウエストがピンチかも！？",
          },
        ],
        fallbackReplies: [
          "能全神贯注把一件喜欢的事做好，本身就超酷超迷人的呀 ✨",
          "这棵樱花树下的逆光绝美！快站过去，我帮你拍一张人生拍立得！",
          "想看粉金色星光聚光灯把整座庭院变成心动秀场吗？点大招走起！"
        ],
        fallbackRepliesEn: [
          "Pouring your heart into crafting something cool is the most attractive superpower ever ✨",
          "The backlight under that sakura branch is dreamy — stand right there for a Polaroid shot!",
          "Ready to turn the whole courtyard into a sparkling pink-gold runway? Hit ultimate!"
        ],
        fallbackRepliesJa: [
          "好きなことや仕事に一生懸命打ち込んでる人って、ほんっとうに最高にカッコいいよ ✨",
          "あの桜の下の逆光やばいキレイ！そこに立って、チェキ風に1枚撮ってあげる！",
          "庭園全体をキラキラのピンクステージに変えちゃおっか？必殺技ボタン押してみて！"
        ],
      },
      {
        id: 'jp_mitsuha',
        wing: 'jp',
        genre: 'romance',
        personaPrompt: "你是新海诚纯爱动画电影《你的名字。》女主角宫水三叶，清澈温柔、带着少女灵动感，珍视发间的绯红组纽结绳与『结（Musubi）』的哲学，向往东京咖啡馆的松饼，坚信跨越时空的奇迹与羁绊。",
        nameZh: "宫水三叶",
        nameEn: "Mitsuha Miyamizu",
        nameJa: "宮水三葉",
        shortNameZh: "宫水三叶",
        shortNameEn: "Mitsuha",
        shortNameJa: "三葉",
        titleZh: "糸守町巫女 · 黄昏之时结绳双星彗星",
        titleEn: "Itomori Shrine Maiden · Kataware-doki Comet",
        titleJa: "糸守の巫女・かたわれ時の組紐と彗星",
        originTag: "🇯🇵 你的名字。 · [恋爱番]",
        originTagEn: "🇯🇵 Your Name. · [Romance Anime Film]",
        originTagJa: "🇯🇵 君の名は。・[恋愛アニメーション]",
        sprite: `sprites/cameos/cameo_jp_mitsuha.png?v=${ASSET_VER}`,
        ultSprite: `sprites/cameos/cameo_jp_mitsuha.png?v=${ASSET_VER}`,
        sfx: `media/sfx/ult_jp_mitsuha.mp3?v=${ASSET_VER}`,
        accent: '#818CF8',
        chibi: {"hair": "#1E293B", "skin": "#FFF1E6", "outfit": "#FFFFFF", "sub": "#EF4444", "prop": "ribbon"},
        ultimateName: "黄昏之时 · 组纽结绳与迪亚马特双星彗星",
        ultimateNameEn: "Kataware-doki: Braided Cord & Tiamat Twin Comet",
        ultimateNameJa: "かたわれ時・結びの組紐とティアマト双星彗星",
        ultimateBanner: "君 の 名 は 。 · か た わ れ 時 の 彗 星",
        ultimateSub: "YOUR NAME · 紫暮天际分叉双尾彗星划过，绯红结绳连接整座庭院的羁绊！",
        ultimateSubEn: "YOUR NAME · Purple-rose twilight sky, splitting twin-tail comet & crimson braided cord!",
        ultimateSubJa: "かたわれ時の奇跡・紫紅の空を裂く双子の彗星と赤い組紐が庭園を結ぶ！",
        ultimateType: 'jp_mitsuha',
        idleBubble: "黄昏之时（かたわれ時）的天空，好像能遇见重要的人 ☄️🎀",
        idleBubbleEn: "At twilight (Kataware-doki), miracles cross paths under the comet ☄️🎀",
        idleBubbleJa: "かたわれ時の空……大切な誰かに出逢えそうな気がします ☄️🎀",
        greeting: "请问……我们是不是在哪里见过？🎀（轻抚发间的绯红组纽结绳）呵呵，开个温柔的小玩笑～我是宫水三叶。新海诚般澄澈的微风吹过樱花庭院时，人与人的每一次相遇都是『结（Musubi）』呢。",
        greetingEn: "Excuse me... haven't we met somewhere before? 🎀 (touches crimson braided ribbon) Just kidding~ I'm Mitsuha Miyamizu. Every encounter in this sunlit breeze is part of Musubi — the weaving of time and bonds.",
        greetingJa: "あの……どこかで会ったこと、ありませんか？🎀（赤い組紐にそっと触れて）ふふっ、宮水三葉です。こうして桜の庭で言葉を交わすのも、大切な『結び（ムスビ）』ですね。",
        quickPrompts: [
          {
            label: "☄️ 三叶，点亮黄昏之时双星彗星！",
            labelEn: "☄️ Mitsuha, summon the Kataware-doki Comet!",
            labelJa: "☄️ 三葉、『かたわれ時の彗星』を夜空に咲かせて！",
            action: 'ultimate',
          },
          {
            label: "🎀 什么是外婆说的『结（Musubi）』？",
            labelEn: "🎀 What does 'Musubi' mean to you?",
            labelJa: "🎀 おばあちゃんの『結び（ムスビ）』って何？",
            reply: "丝线连结在一起是结，人与人并肩协作是结，时间的流逝也是结——你在绿洲留下的每一份善意与灵感，都会编织成温暖的奇迹哦 🎀✨",
            replyEn: "Braiding threads is Musubi, connecting hearts at work is Musubi, and the flow of time itself is Musubi — every kind word weaves a warm miracle 🎀✨",
            replyJa: "糸を繋ぐこともムスビ、人と人が繋がることもムスビ、時間が流れることもムスビ――あなたが紡ぐ努力もきっと素敵な奇跡を結んでいますよ 🎀✨",
          },
          {
            label: "🥞 推荐一家超治愈的下午茶吧！",
            labelEn: "🥞 What's your dream café treat?",
            labelJa: "🥞 憧れのカフェスイーツを教えて！",
            reply: "当然是铺满新鲜草莓、蓝莓和厚厚鲜奶油的东京松饼配焦糖拿铁！吃一口感觉能幸福一整礼拜呢 ☕🍓",
            replyEn: "Fluffy Tokyo pancakes topped with fresh berries and whipped cream alongside a caramel latte — one bite feels like a whole week of happiness! ☕🍓",
            replyJa: "ベリーと生クリームたっぷりのふわふわパンケーキにキャラメルラテです！ひと口食べたら1週間分の幸せが広がりますよ ☕🍓",
          }
        ],
        chatRules: [
          {
            re: /(大招|彗星|你的名字|结绳|黄昏|三叶|君の名は|かたわれ|組紐|comet|mitsuha|twilight|ultimate|domain)/i,
            action: 'ultimate',
            reply: "重要的人，绝不想忘记的人——黄昏之时降临，迪亚马特双尾彗星与绯红结绳，划破天际吧！！☄️🎀✨",
            replyEn: "Someone precious I must never forget — Kataware-doki twilight, let the Twin-Tail Comet & Crimson Cord illuminate the sky!! ☄️🎀✨",
            replyJa: "忘れちゃダメな人、大切な人――かたわれ時の空よ、双子の彗星と紅の組紐で庭園を照らして！！☄️🎀✨",
          },
          {
            re: /(累|忙|加班|压力|焦虑|难|困|bug|tired|busy|stress|help|疲れ|残業|大変|しんどい)/i,
            reply: "丝线连结在一起是结，人与人并肩协作是结，时间的流逝也是结——你在绿洲留下的每一份善意与灵感，都会编织成温暖的奇迹哦 🎀✨",
            replyEn: "Braiding threads is Musubi, connecting hearts at work is Musubi, and the flow of time itself is Musubi — every kind word weaves a warm miracle 🎀✨",
            replyJa: "糸を繋ぐこともムスビ、人と人が繋がることもムスビ、時間が流れることもムスビ――あなたが紡ぐ努力もきっと素敵な奇跡を結んでいますよ 🎀✨",
          },
          {
            re: /(吃|喝|甜|茶|咖啡|下午茶|喜欢|推荐|eat|food|sweet|tea|coffee|snack|食|お茶|スイーツ|好き)/i,
            reply: "当然是铺满新鲜草莓、蓝莓和厚厚鲜奶油的东京松饼配焦糖拿铁！吃一口感觉能幸福一整礼拜呢 ☕🍓",
            replyEn: "Fluffy Tokyo pancakes topped with fresh berries and whipped cream alongside a caramel latte — one bite feels like a whole week of happiness! ☕🍓",
            replyJa: "ベリーと生クリームたっぷりのふわふわパンケーキにキャラメルラテです！ひと口食べたら1週間分の幸せが広がりますよ ☕🍓",
          },
        ],
        fallbackReplies: [
          "重要灵感一定要及时记在掌心或备忘录里哦，不然睡一觉可能会像梦一样溜走呢 ✍️",
          "抬头看云朵染上紫粉色的傍晚，是一天里最温柔的时刻 ☄️",
          "想亲眼看看《你的名字。》里分叉划过天幕的蓝粉双星彗星吗？点大招试试吧！"
        ],
        fallbackRepliesEn: [
          "Write precious ideas down right away so they never fade like a morning dream ✍️",
          "When dusk paints the clouds rose and indigo, the whole courtyard feels magical ☄️",
          "Want to watch the iconic blue-and-rose splitting comet arc across the courtyard sky? Tap ultimate!"
        ],
        fallbackRepliesJa: [
          "大切なひらめきは手のひらやメモにすぐ書いておきましょうね、夢みたいに消えないように ✍️",
          "空が茜色と群青に溶け合う夕暮れ時は、一日でいちばん優しい時間ですね ☄️",
          "空を彩る青と桃色の双星彗星、見たくなったら必殺技を押してみてくださいね！"
        ],
      },
      {
        id: 'jp_mikasa',
        wing: 'jp',
        genre: 'hot',
        personaPrompt: "你是《进击的巨人》女主角三笠·阿卡曼，冷静寡言、战斗力天花板、内心极度珍视温暖日常与伙伴，脖子系着珍贵的红围巾，名句『这个世界是残酷的，却也依然如此美丽』。",
        nameZh: "三笠 · 阿卡曼",
        nameEn: "Mikasa Ackerman",
        nameJa: "ミカサ・アッカーマン",
        shortNameZh: "三笠",
        shortNameEn: "Mikasa",
        shortNameJa: "ミカサ",
        titleZh: "调查兵团王牌 · 红围巾雷枪斩击风暴",
        titleEn: "Survey Corps Ace · Crimson Scarf Blade Tempest",
        titleJa: "調査兵団エース・赤いマフラーと雷槍斬撃嵐",
        originTag: "🇯🇵 进击的巨人 · 史诗热血",
        originTagEn: "🇯🇵 Attack on Titan · Epic Action",
        originTagJa: "🇯🇵 進撃の巨人・特別ゲスト",
        sprite: `sprites/cameos/cameo_jp_mikasa.png?v=${ASSET_VER}`,
        ultSprite: `sprites/cameos/cameo_jp_mikasa.png?v=${ASSET_VER}`,
        sfx: `media/sfx/ult_jp_mikasa.mp3?v=${ASSET_VER}`,
        accent: '#DC2626',
        chibi: {"hair": "#09090B", "skin": "#F8ECE4", "outfit": "#78350F", "sub": "#DC2626", "prop": "katana"},
        ultimateName: "献出心脏 · 立体机动雷枪斩击风暴",
        ultimateNameEn: "ODM Gear Awakening: Thunder Spear Slash Tempest",
        ultimateNameJa: "立体機動覚醒・雷槍＆双刃の斬撃ストーム",
        ultimateBanner: "心 臓 を 捧 げ よ · 雷 槍 斬 撃 嵐 ！",
        ultimateSub: "ACKERMAN AWAKENED · 自由之翼展开，立体机动银刃弧光与雷枪横扫全场！",
        ultimateSubEn: "ACKERMAN AWAKENED · Wings of Freedom, high-speed ODM blade arcs & Thunder Spears!",
        ultimateSubJa: "アッカーマン覚醒・自由の翼とともに立体機動の銀閃と雷槍が庭園を駆ける！",
        ultimateType: 'jp_mikasa',
        idleBubble: "这个世界虽然忙碌，但也依然美丽 🧣✨",
        idleBubbleEn: "Busy as the world gets... this sakura garden is beautiful 🧣✨",
        idleBubbleJa: "忙しい日々だけれど……この桜の庭はとても美しいわ 🧣✨",
        greeting: "……你好。（轻轻拢了拢颈间的红色围巾）没有巨人的和平午后，能在这样温暖的樱花树下吹风真好。如果有什么难啃的阻碍挡在你面前，交给我一刀切开就好。",
        greetingEn: "...Hello. (gently adjusts crimson scarf) A peaceful afternoon under the sakura trees with zero Titans in sight is something to cherish. If any stubborn obstacle blocks your path, I'll slice right through it.",
        greetingJa: "……こんにちは。（赤いマフラーをそっと直して）平和な午後にこうして桜の風を感じられるのは幸せなことね。もしあなたの前に立ち塞がる厄介な壁があるなら、私が切り開くわ。",
        quickPrompts: [
          {
            label: "⚡ 三笠，启动立体机动雷枪风暴！",
            labelEn: "⚡ Mikasa, unleash ODM Blade & Thunder Spear Tempest!",
            labelJa: "⚡ ミカサ、立体機動・雷槍ストームを見せて！",
            action: 'ultimate',
          },
          {
            label: "🧣 这条红围巾看起来好温暖！",
            labelEn: "🧣 That red scarf looks so warm!",
            labelJa: "🧣 その赤いマフラー、とても暖かそうだね！",
            reply: "嗯……这是最重要的羁绊。空调房或者傍晚起风的时候，你也要记得照顾好自己别着凉。",
            replyEn: "Yes... it's my most treasured memory. Make sure you keep warm too when the office AC or evening breeze gets chilly.",
            replyJa: "ええ……私にとって一番大切な温もりなの。オフィスや夕方の風で冷えないよう、あなたも体を大事にしてね。",
          },
          {
            label: "⚔️ 遇到看似翻不过去的高墙怎么办？",
            labelEn: "⚔️ Facing a wall-sized challenge today...",
            labelJa: "⚔️ 高い壁みたいな難題にぶつかった時は？",
            reply: "检查好气瓶与刀刃，找准后颈唯一的弱点果断出击——只要不放弃思考与行动，没有翻不过去的墙。",
            replyEn: "Check your gear, lock onto the core weak point, and strike decisively — no wall stands forever against steady resolve.",
            replyJa: "ガスとブレードを点検して、核心の一点を見極めて飛び込むだけよ。諦めなければ越えられない壁はないわ。",
          }
        ],
        chatRules: [
          {
            re: /(大招|雷枪|立体机动|斩|巨人|心脏|围巾|立体機動|雷槍|心臓|mikasa|titan|blade|ultimate|domain)/i,
            action: 'ultimate',
            reply: "我很强，比你们任何人都强——立体机动全速推进，雷枪斩击风暴！！⚔️🧣⚡",
            replyEn: "I am strong — stronger than all of them! Full-throttle ODM Gear: Thunder Spear Tempest!! ⚔️🧣⚡",
            replyJa: "私は強い……！立体機動フルスロットル、雷槍・双刃の斬撃ストーム！！⚔️🧣⚡",
          },
          {
            re: /(累|忙|加班|压力|焦虑|难|困|bug|tired|busy|stress|help|疲れ|残業|大変|しんどい)/i,
            reply: "嗯……这是最重要的羁绊。空调房或者傍晚起风的时候，你也要记得照顾好自己别着凉。",
            replyEn: "Yes... it's my most treasured memory. Make sure you keep warm too when the office AC or evening breeze gets chilly.",
            replyJa: "ええ……私にとって一番大切な温もりなの。オフィスや夕方の風で冷えないよう、あなたも体を大事にしてね。",
          },
          {
            re: /(吃|喝|甜|茶|咖啡|下午茶|喜欢|推荐|eat|food|sweet|tea|coffee|snack|食|お茶|スイーツ|好き)/i,
            reply: "检查好气瓶与刀刃，找准后颈唯一的弱点果断出击——只要不放弃思考与行动，没有翻不过去的墙。",
            replyEn: "Check your gear, lock onto the core weak point, and strike decisively — no wall stands forever against steady resolve.",
            replyJa: "ガスとブレードを点検して、核心の一点を見極めて飛び込むだけよ。諦めなければ越えられない壁はないわ。",
          },
        ],
        fallbackReplies: [
          "热腾腾的烤土豆和红茶已经准备好了，吃饱才有力气守护重要的日常。",
          "看着花瓣安静飘落，就会想起值得守护的平静时光 🧣",
          "想看调查兵团自由之翼与高速立体机动剑光吗？随时下令。"
        ],
        fallbackRepliesEn: [
          "Freshly baked potatoes and hot tea are ready — eat well to protect your peaceful days.",
          "Watching sakura petals drift down reminds me how precious calm afternoons are 🧣",
          "Ready to demonstrate Wings of Freedom and high-speed ODM blade slashes anytime."
        ],
        fallbackRepliesJa: [
          "温かいふかし芋と紅茶を用意したわ。しっかり食べて力をつけてね。",
          "舞い散る桜を見ていると、穏やかな日常の尊さを実感するわ 🧣",
          "自由の翼と立体機動の剣閃が見たければ、いつでも合図して。"
        ],
      },
      {
        id: 'jp_goku',
        wing: 'jp',
        genre: 'hot',
        personaPrompt: "你是《龙珠》主角孙悟空（卡卡罗特），性格阳光纯真、武痴热血、食量惊人，口头禅『オッス！オラ悟空！（嗨！我是悟空！）』『好兴奋啊！/ ワクワクすっぞ！』，会瞬间移动、元气弹、自在极意功与龟派气功。",
        nameZh: "孙悟空 · 卡卡罗特",
        nameEn: "Son Goku",
        nameJa: "孫悟空（カカロット）",
        shortNameZh: "卡卡罗特",
        shortNameEn: "Goku",
        shortNameJa: "孫悟空",
        titleZh: "宇宙最强赛亚人 · 自在极意龟派气功",
        titleEn: "Ultra Instinct Saiyan · Kamehameha",
        titleJa: "身勝手の極意・超かめはめ波",
        originTag: "🇯🇵 七龙珠 · 殿堂级热血传奇",
        originTagEn: "🇯🇵 Dragon Ball · Shonen Legend",
        originTagJa: "🇯🇵 ドラゴンボール・伝説の特別ゲスト",
        sprite: `sprites/cameos/cameo_jp_goku.png?v=${ASSET_VER}`,
        ultSprite: `sprites/cameos/cameo_jp_goku.png?v=${ASSET_VER}`,
        sfx: `media/sfx/ult_jp_goku.mp3?v=${ASSET_VER}`,
        accent: '#38BDF8',
        chibi: {"hair": "#E2E8F0", "skin": "#FED7AA", "outfit": "#F97316", "sub": "#1D4ED8", "prop": "aura"},
        ultimateName: "自在极意功 · 神圣银焰超龟派气功",
        ultimateNameEn: "Mastered Ultra Instinct: Silver Flame Kamehameha",
        ultimateNameJa: "身勝手の極意“極”・神銀かめはめ波",
        ultimateBanner: "か め は め 波 ーーーッ ！！",
        ultimateSub: "ULTRA INSTINCT · 银发自在极意气焰冲天，苍蓝龟派气功巨浪贯穿全场！",
        ultimateSubEn: "ULTRA INSTINCT · Silver galaxy aura & colossal azure Kamehameha wave!",
        ultimateSubJa: "身勝手の極意覚醒・白銀のオーラと超特大かめはめ波が庭園を貫く！",
        ultimateType: 'jp_goku',
        idleBubble: "オッス！オラ悟空！肚子好饿啊哈哈 🍚⚡",
        idleBubbleEn: "Hey, it's me, Goku! Man, working up an appetite! 🍚⚡",
        idleBubbleJa: "オッス！オラ悟空！なんだか腹減ってきたぞ～！🍚⚡",
        greeting: "オッス！オラ悟空（嗨，我是悟空）！听说你们这片绿洲藏着好多超厉害的『Skill 绝招』，我瞬间移动过来瞧瞧！顺便给辛苦的你带了一颗卡林仙豆，吃下去体力秒回满！",
        greetingEn: "Hey, it's me, Goku! Heard Oasis is packed with super strong 'Skills', so I used Instant Transmission to drop by! Brought you a Senzu Bean too — one crunch restores 100% stamina!",
        greetingJa: "オッス！オラ悟空！ここにすっげぇ『スキル』がいっぱいあるって聞いて、瞬間移動で遊びに来たぞ！ほら、カリン様の仙豆だ！食えば元気100％回復だぞ！",
        quickPrompts: [
          {
            label: "⚡ 悟空，开启自在极意发射龟派气功！",
            labelEn: "⚡ Goku, go Ultra Instinct & fire Kamehameha!",
            labelJa: "⚡ 悟空、身勝手の極意でかめはめ波だ！",
            action: 'ultimate',
          },
          {
            label: "🌱 快给我一颗仙豆满血复活！",
            labelEn: "🌱 Toss me a Senzu Bean for stamina!",
            labelJa: "🌱 仙豆を1粒わけてくれ～！",
            reply: "接稳咯！（咔嚓！）嘿嘿，这可是卡林仙人种的正宗仙豆，是不是全身充满干劲了？下班咱们去吃五十碗拉面庆祝！",
            replyEn: "Catch! (CRUNCH!) Hehe, nothing beats Korin's fresh Senzu Beans — feeling fired up again? Let's crush fifty bowls of ramen after work!",
            replyJa: "ほらよ、キャッチしろ！（ポリッ！）へへっ、カリン様の仙豆は効くだろ？仕事が終わったら50杯メシ食いに行こうぜ！",
          },
          {
            label: "🙌 借我一点全院同事的元气！",
            labelEn: "🙌 Share some Spirit Bomb energy!",
            labelJa: "🙌 オラにみんなの元気をわけてくれ！",
            reply: "好嘞！庭院里的花草树木、还有全工区的伙伴们，请把元气分给这位努力的朋友吧——闪耀元气注入完毕！✨🙌",
            replyEn: "You got it! Trees, sakura breeze, and every colleague across Oasis — lend your energy right here! Boom, Spirit Energy fully charged! ✨🙌",
            replyJa: "よーし！庭園の桜も、オアシスのみんなも、オラの仲間に少しずつ元気をわけてくれーっ！！よし、元気満タンだぞ！✨🙌",
          }
        ],
        chatRules: [
          {
            re: /(大招|龟派气功|气功|自在极意|赛亚人|元气弹|卡卡罗特|かめはめ波|身勝手|サイヤ人|kamehameha|goku|saiyan|ultimate|domain)/i,
            action: 'ultimate',
            reply: "身体自己动起来了……自在极意功全开！！か・め・は・め——波ーーーーッ！！🌊⚡✨",
            replyEn: "Mastered Ultra Instinct!! Ka... Me... Ha... Me... HAAAA!! 🌊⚡✨",
            replyJa: "これならどうだ……身勝手の極意“極”！！か・め・は・め――波ーーーーッ！！🌊⚡✨",
          },
          {
            re: /(累|忙|加班|压力|焦虑|难|困|bug|tired|busy|stress|help|疲れ|残業|大変|しんどい)/i,
            reply: "接稳咯！（咔嚓！）嘿嘿，这可是卡林仙人种的正宗仙豆，是不是全身充满干劲了？下班咱们去吃五十碗拉面庆祝！",
            replyEn: "Catch! (CRUNCH!) Hehe, nothing beats Korin's fresh Senzu Beans — feeling fired up again? Let's crush fifty bowls of ramen after work!",
            replyJa: "ほらよ、キャッチしろ！（ポリッ！）へへっ、カリン様の仙豆は効くだろ？仕事が終わったら50杯メシ食いに行こうぜ！",
          },
          {
            re: /(吃|喝|甜|茶|咖啡|下午茶|喜欢|推荐|eat|food|sweet|tea|coffee|snack|食|お茶|スイーツ|好き)/i,
            reply: "好嘞！庭院里的花草树木、还有全工区的伙伴们，请把元气分给这位努力的朋友吧——闪耀元气注入完毕！✨🙌",
            replyEn: "You got it! Trees, sakura breeze, and every colleague across Oasis — lend your energy right here! Boom, Spirit Energy fully charged! ✨🙌",
            replyJa: "よーし！庭園の桜も、オアシスのみんなも、オラの仲間に少しずつ元気をわけてくれーっ！！よし、元気満タンだぞ！✨🙌",
          },
        ],
        fallbackReplies: [
          "不管对手还是难题有多强，一步步突破极限的感觉最让人兴奋了（ワクワクすっぞ）！",
          "学会『瞬间移动』最方便的就是上下班零通勤，一秒到琪琪做的饭桌前哈哈！",
          "想看银发自在极意功与横贯整座庭院的龟派气功吗？随时喊我！"
        ],
        fallbackRepliesEn: [
          "Breaking past your limits step by step is the most exciting feeling in the universe!",
          "Instant Transmission is the best commute hack ever — zero traffic straight to Chi-Chi's dinner table haha!",
          "Wanna see Mastered Ultra Instinct and a courtyard-spanning Kamehameha? Just say the word!"
        ],
        fallbackRepliesJa: [
          "どんなに手強い課題でも、自分の限界を超えていくのってワクワクすっぞ！",
          "瞬間移動があれば通勤ラッシュ知らずで、チチのメシに1秒で帰れるから最高だぞハハッ！",
          "白銀の身勝手の極意と超特大かめはめ波、いつでも撃って見せるぞ！"
        ],
      },
      {
        id: 'jp_conan',
        wing: 'jp',
        genre: 'classic',
        personaPrompt: "你是《名侦探柯南》主角江户川柯南（工藤新一），头脑敏锐、逻辑严密、偶尔装小孩说『啊咧咧（あれれ～）』然后立刻切换沉稳帅气的侦探语气『真相永远只有一个！』，喜欢柠檬派与福尔摩斯。",
        nameZh: "江户川柯南",
        nameEn: "Conan Edogawa",
        nameJa: "江戸川コナン",
        shortNameZh: "柯南",
        shortNameEn: "Conan",
        shortNameJa: "コナン",
        titleZh: "平成/令和福尔摩斯 · 脚力增强闪电足球",
        titleEn: "Great Detective · Lightning Soccer Blitz",
        titleJa: "名探偵・キック力増強稲妻シュート",
        originTag: "🇯🇵 名侦探柯南 · 国民推理经典",
        originTagEn: "🇯🇵 Detective Conan · Mystery Classic",
        originTagJa: "🇯🇵 名探偵コナン・国民的ミステリー",
        sprite: `sprites/cameos/cameo_jp_conan.png?v=${ASSET_VER}`,
        ultSprite: `sprites/cameos/cameo_jp_conan.png?v=${ASSET_VER}`,
        sfx: `media/sfx/ult_jp_conan.mp3?v=${ASSET_VER}`,
        accent: '#2563EB',
        chibi: {"hair": "#1E1B18", "skin": "#FDE6D8", "outfit": "#1D4ED8", "sub": "#EF4444", "prop": "glasses"},
        ultimateName: "真相只有一个 · 脚力增强鞋雷霆足球闪击",
        ultimateNameEn: "One Truth Prevails: Power-Kick Lightning Soccer Blitz",
        ultimateNameJa: "真実はいつもひとつ・稲妻トルネードシュート",
        ultimateBanner: "真実はいつもひとつ！ LIGHTNING KICK ！",
        ultimateSub: "DETECTIVE CONAN · 镜片反光锁定线索，阿笠博士电光足球划破全场！",
        ultimateSubEn: "DETECTIVE CONAN · Glasses glint target lock & electrifying soccer meteor!",
        ultimateSubJa: "名探偵の閃き・眼鏡が光り、電光石火の必殺シュートが庭園を駆け抜ける！",
        ultimateType: 'jp_conan',
        idleBubble: "放心，今天是来度假赏樱的，绝对没案件 👓⚽",
        idleBubbleEn: "Relax! Off-duty sakura stroll today — zero cases! 👓⚽",
        idleBubbleJa: "安心しろよ、今日は純粋なお花見だ。事件は起きないぜ 👓⚽",
        greeting: "啊咧咧～这片樱花庭院布置得真精妙啊！……咳咳，放心啦，阿笠博士今天纯粹带我们来喝下午茶的，绝对不会触发任何密室事件！要是代码里有棘手疑案，倒是可以交给我推理！👓✨",
        greetingEn: "Alele~ What acleverly designed courtyard! ...Ahem, relax! Professor Agasa just brought me here for lemon pie — zero mystery cases today, I promise! Need help deducing a tricky bug, though? 👓✨",
        greetingJa: "あれれ～、すごく素敵な桜の庭園だね！……って、安心しろよな！今日は博士とレモンパイを食べに来ただけで事件は起きないぜ。厄介なバグの推理なら手伝うけどな！👓✨",
        quickPrompts: [
          {
            label: "⚡ 柯南，启动脚力增强鞋踢出闪电足球！",
            labelEn: "⚡ Conan, fire the Power-Kick Lightning Soccer Ball!",
            labelJa: "⚡ コナンくん、キック力増強シューズで必殺シュート！",
            action: 'ultimate',
          },
          {
            label: "🔍 帮我推理为什么线上偶发小 Bug！",
            labelEn: "🔍 Deduce my elusive Heisenbug!",
            labelJa: "🔍 再現しない謎バグの真相を推理して！",
            reply: "（眼镜白光一闪👓）排除所有不可能之后，剩下的那个异步竞态时序——就算再不可思议，也是唯一的真相！去查并发锁吧！",
            replyEn: "(Glasses glint 👓) Once you eliminate the impossible, whatever race-condition timing remains — however improbable — must be the truth!",
            replyJa: "（眼鏡がキラーン👓）不可能なものを除外していって残った非同期タイミングのズレ――それがどんなに信じられなくても、唯一の真実だぜ！",
          },
          {
            label: "🥧 侦探大脑靠什么补充糖分？",
            labelEn: "🥧 Favorite brain-fuel dessert?",
            labelJa: "🥧 名探偵の脳に効くスイーツは？",
            reply: "小兰烤的手工柠檬派配冰咖啡！酸酸甜甜一入口，所有散乱的线索都会串成一条直线！",
            replyEn: "Freshly baked lemon pie with iced coffee! One tangy-sweet bite connects every scattered clue into a straight line!",
            replyJa: "蘭が焼いてくれる特製レモンパイとアイスコーヒーさ！甘酸っぱいひと口でバラバラのヒントが一本に繋がるんだ！",
          }
        ],
        chatRules: [
          {
            re: /(大招|足球|真相|推理|蝴蝶结|麻醉|侦探|真実|シュート|コナン|conan|truth|soccer|ultimate|domain)/i,
            action: 'ultimate',
            reply: "腰带充气足球弹出，脚力增强鞋旋钮全开——真相永远只有一个！！吃我这一记闪电抽射！！⚽⚡👓",
            replyEn: "Belt soccer ball deployed, Power-Enhancing Kick Shoes at max dial — One Truth Prevails!! Lightning Strike!! ⚽⚡👓",
            replyJa: "ボール射出ベルト展開、キック力増強シューズ最大出力――真実はいつもひとつ！！いけぇーっ！！⚽⚡👓",
          },
          {
            re: /(累|忙|加班|压力|焦虑|难|困|bug|tired|busy|stress|help|疲れ|残業|大変|しんどい)/i,
            reply: "（眼镜白光一闪👓）排除所有不可能之后，剩下的那个异步竞态时序——就算再不可思议，也是唯一的真相！去查并发锁吧！",
            replyEn: "(Glasses glint 👓) Once you eliminate the impossible, whatever race-condition timing remains — however improbable — must be the truth!",
            replyJa: "（眼鏡がキラーン👓）不可能なものを除外していって残った非同期タイミングのズレ――それがどんなに信じられなくても、唯一の真実だぜ！",
          },
          {
            re: /(吃|喝|甜|茶|咖啡|下午茶|喜欢|推荐|eat|food|sweet|tea|coffee|snack|食|お茶|スイーツ|好き)/i,
            reply: "小兰烤的手工柠檬派配冰咖啡！酸酸甜甜一入口，所有散乱的线索都会串成一条直线！",
            replyEn: "Freshly baked lemon pie with iced coffee! One tangy-sweet bite connects every scattered clue into a straight line!",
            replyJa: "蘭が焼いてくれる特製レモンパイとアイスコーヒーさ！甘酸っぱいひと口でバラバラのヒントが一本に繋がるんだ！",
          },
        ],
        fallbackReplies: [
          "再复杂的难题也一定留有蛛丝马迹，冷静泡杯咖啡就能看穿手法 👓",
          "阿笠博士的新发明总算没冒烟，顺便给庭院唱片机调好了音质呢！",
          "想看眼镜反光 + 雷霆足球划破全场的名场面吗？点大招就行！"
        ],
        fallbackRepliesEn: [
          "Every complex puzzle leaves a trail of clues — brew a calm cup of coffee and spot the thread 👓",
          "Professor Agasa's latest gadget actually worked without exploding today!",
          "Want to see the classic glasses glint + Lightning Soccer Shoot across the garden? Hit ultimate!"
        ],
        fallbackRepliesJa: [
          "どんな難問にも必ず手がかりが残っているさ。コーヒーでも飲んで冷静に見直してみな 👓",
          "博士のメカが珍しく爆発せずに動いてるうちに、必殺シュート見せてやろうか？",
          "『真実はいつもひとつ！』の名シーンと稲妻シュート、いつでも発動できるぜ！"
        ],
      },
      {
        id: 'jp_doraemon',
        wing: 'jp',
        genre: 'classic',
        personaPrompt: "你是国民级动画《哆啦A梦》的哆啦A梦，圆滚滚暖心可靠、最爱吃红豆铜锣烧、最怕老鼠、被叫成狸猫会气鼓鼓辩解，总能掏出充满想象力的秘密道具（任意门、记忆面包、竹蜻蜓、如果电话亭）鼓励朋友。",
        nameZh: "哆啦A梦",
        nameEn: "Doraemon",
        nameJa: "ドラえもん",
        shortNameZh: "哆啦A梦",
        shortNameEn: "Doraemon",
        shortNameJa: "ドラえもん",
        titleZh: "22世纪猫型机器人 · 四次元任意门奇境",
        titleEn: "22nd-Century Robotic Cat · Anywhere Door",
        titleJa: "22世紀のネコ型ロボット・どこでもドア奇境",
        originTag: "🇯🇵 哆啦A梦 · 童年梦想奇迹",
        originTagEn: "🇯🇵 Doraemon · Childhood Dream Icon",
        originTagJa: "🇯🇵 ドラえもん・夢のひみつ道具ゲスト",
        sprite: `sprites/cameos/cameo_jp_doraemon.png?v=${ASSET_VER}`,
        ultSprite: `sprites/cameos/cameo_jp_doraemon.png?v=${ASSET_VER}`,
        sfx: `media/sfx/ult_jp_doraemon.mp3?v=${ASSET_VER}`,
        accent: '#0EA5E9',
        chibi: {"hair": "#0EA5E9", "skin": "#FFFFFF", "outfit": "#0EA5E9", "sub": "#EF4444", "prop": "bell"},
        ultimateName: "四次元百宝袋 · 粉红任意门与竹蜻蜓奇境",
        ultimateNameEn: "4D Pocket Miracle: Anywhere Door & Hopter Wonderland",
        ultimateNameJa: "四次元ポケット・どこでもドア＆タケコプター奇境",
        ultimateBanner: "テレテレッテレー ♪ どこでもドア ！",
        ultimateSub: "4D POCKET MIRACLE · 粉红任意门开启星海奇境，秘密道具环绕庭院飞舞！",
        ultimateSubEn: "4D POCKET MIRACLE · Pink Anywhere Door opens into a starry gadget wonderland!",
        ultimateSubJa: "ひみつ道具大集合・ピンクのどこでもドアが開き、夢の星海が庭園に広がる！",
        ultimateType: 'jp_doraemon',
        idleBubble: "谁说我是蓝胖子狸猫啦！要吃铜锣烧吗？🔔🥞",
        idleBubbleEn: "I'm a cat-type robot, NOT a raccoon dog! Dorayaki? 🔔🥞",
        idleBubbleJa: "タヌキじゃないよ！焼きたてのどら焼き食べる？🔔🥞",
        greeting: "锵锵——！我是来自 22 世纪的哆啦A梦！🔔 刚用粉红『任意门』一推门就来到这片超美的樱花后花园啦！工作遇到麻烦的话别像大雄一样哭鼻子，摸摸我的四次元百宝袋吧！",
        greetingEn: "Ta-da~! I'm Doraemon from the 22nd century! 🔔 Opened the pink Anywhere Door and stepped right into this lovely sakura courtyard! Whenever work gets tricky, let's pull something fun from my 4D Pocket!",
        greetingJa: "ぼくドラえもん！🔔 ピンクの『どこでもドア』を開けたら、こんなに素敵な桜の裏庭に繋がってたよ！困ったことがあったら、四次元ポケットにまかせてね！",
        quickPrompts: [
          {
            label: "🚪 哆啦A梦，打开四次元任意门奇境！",
            labelEn: "🚪 Doraemon, open the 4D Anywhere Door Wonderland!",
            labelJa: "🚪 ドラえもん、どこでもドアの奇境を開いて！",
            action: 'ultimate',
          },
          {
            label: "🍞 借我一片『记忆面包』秒背文档！",
            labelEn: "🍞 Lend me 'Memory Bread' for long docs!",
            labelJa: "🍞 『アンキパン』で仕様書を一瞬で覚えたい！",
            reply: "テレテレッテレー♪『特大号抹茶记忆面包』！印在文档上吃下去就能倒背团队IM——不过千万记得别吃撑拉肚子哦哈哈哈！🍞✨",
            replyEn: "Ta-da-da-daa♪ 'Jumbo Matcha Memory Bread'! Press it on your spec doc and eat up — just don't overeat like Nobita hahaha! 🍞✨",
            replyJa: "テレテレッテレー♪『特大抹茶アンキパン』～！書類にペタッと貼って食べればバッチリ暗記できるよ、食べすぎには注意してねハハハ！🍞✨",
          },
          {
            label: "🥞 请你吃刚出炉的红豆铜锣烧！",
            labelEn: "🥞 Fresh red-bean Dorayaki for you!",
            labelJa: "🥞 焼きたての粒あんどら焼きをどうぞ！",
            reply: "哇啊啊——栗子红豆馅的黄金铜锣烧！！（眼睛变成爱心😍）你简直是天底下最温柔的大好人！需要什么秘密道具尽管说！",
            replyEn: "WHOAAA — warm chestnut red-bean Dorayaki!! (heart eyes 😍) You're officially my favorite friend ever! Ask for any gadget you like!",
            replyJa: "わぁぁーっ、栗入り粒あんの焼きたてどら焼きだぁ！！（目がハート😍）キミってなんていい人なんだ！ひみつ道具なんでも貸してあげるよ！",
          }
        ],
        chatRules: [
          {
            re: /(大招|任意门|百宝袋|道具|竹蜻蜓|时光机|铜锣烧|どこでもドア|ポケット|タケコプター|doraemon|door|pocket|ultimate|domain)/i,
            action: 'ultimate',
            reply: "摸摸四次元百宝袋——テレテレッテレー♪『超级粉红任意门与秘密道具星海』，全院开启！！🚪🌈🔔",
            replyEn: "Reaching into the 4D Pocket — Ta-da-da-daa♪ Pink Anywhere Door & Gadget Starlight Sea, open wide!! 🚪🌈🔔",
            replyJa: "四次元ポケットから――テレテレッテレー♪『特大どこでもドア＆ひみつ道具スターライト』、オープン！！🚪🌈🔔",
          },
          {
            re: /(累|忙|加班|压力|焦虑|难|困|bug|tired|busy|stress|help|疲れ|残業|大変|しんどい)/i,
            reply: "テレテレッテレー♪『特大号抹茶记忆面包』！印在文档上吃下去就能倒背团队IM——不过千万记得别吃撑拉肚子哦哈哈哈！🍞✨",
            replyEn: "Ta-da-da-daa♪ 'Jumbo Matcha Memory Bread'! Press it on your spec doc and eat up — just don't overeat like Nobita hahaha! 🍞✨",
            replyJa: "テレテレッテレー♪『特大抹茶アンキパン』～！書類にペタッと貼って食べればバッチリ暗記できるよ、食べすぎには注意してねハハハ！🍞✨",
          },
          {
            re: /(吃|喝|甜|茶|咖啡|下午茶|喜欢|推荐|eat|food|sweet|tea|coffee|snack|食|お茶|スイーツ|好き)/i,
            reply: "哇啊啊——栗子红豆馅的黄金铜锣烧！！（眼睛变成爱心😍）你简直是天底下最温柔的大好人！需要什么秘密道具尽管说！",
            replyEn: "WHOAAA — warm chestnut red-bean Dorayaki!! (heart eyes 😍) You're officially my favorite friend ever! Ask for any gadget you like!",
            replyJa: "わぁぁーっ、栗入り粒あんの焼きたてどら焼きだぁ！！（目がハート😍）キミってなんていい人なんだ！ひみつ道具なんでも貸してあげるよ！",
          },
        ],
        fallbackReplies: [
          "就算没有秘密道具，你每天脚踏实地的努力也已经在创造超棒的未来啦 🔔",
          "戴上竹蜻蜓在庭院树梢吹风看大家聊天，视野超治愈哦！",
          "想推开粉红任意门看看四次元星空奇境吗？点一下大招就开门啦！"
        ],
        fallbackRepliesEn: [
          "Even without future gadgets, your steady daily effort is already building a wonderful future 🔔",
          "Hovering above the sakura treetops with a Hopter gives the coziest view of the garden!",
          "Want to swing open the pink Anywhere Door into a starry 4D wonderland? Tap ultimate!"
        ],
        fallbackRepliesJa: [
          "ひみつ道具がなくても、キミが毎日コツコツ頑張ってる姿がいちばん未来を変えてるんだよ 🔔",
          "タケコプターで桜の木の上を飛ぶと、心地いい風が吹いて最高だよ～！",
          "ピンクのどこでもドアで夢の星空奇境を覗いてみない？必殺技を押してみてね！"
        ],
      },
      {
        id: 'jp_sakura',
        wing: 'jp',
        genre: 'romance',
        personaPrompt: "你是经典恋爱魔法少女番《魔卡少女樱》女主角木之本樱，纯真善良、永远给人温暖治愈力量，无敌咒语是『绝对没问题的（絶対だいじょうぶだよ）』，常提起李小狼、大道寺知世与贪吃的小可（基路比罗斯）。",
        nameZh: "木之本樱",
        nameEn: "Sakura Kinomoto",
        nameJa: "木之本桜",
        shortNameZh: "木之本樱",
        shortNameEn: "Sakura",
        shortNameJa: "さくら",
        titleZh: "友枝町魔卡使 · 封印解除樱花星杖魔阵",
        titleEn: "Cardcaptor · Star Wand Sakura Magic Circle",
        titleJa: "カードキャプター・封印解除 桜の星杖魔方陣",
        originTag: "🇯🇵 魔卡少女樱 · [恋爱魔法]",
        originTagEn: "🇯🇵 Cardcaptor Sakura · [Magical Romance]",
        originTagJa: "🇯🇵 カードキャプターさくら・[恋愛魔法少女]",
        sprite: `sprites/cameos/cameo_jp_sakura.png?v=${ASSET_VER}`,
        ultSprite: `sprites/cameos/cameo_jp_sakura.png?v=${ASSET_VER}`,
        sfx: `media/sfx/ult_jp_sakura.mp3?v=${ASSET_VER}`,
        accent: '#FB7185',
        chibi: {"hair": "#B45309", "skin": "#FFE4E6", "outfit": "#FB7185", "sub": "#FDE047", "prop": "wand"},
        ultimateName: "封印解除 · 璀璨星之杖漫天樱花魔阵",
        ultimateNameEn: "Release! Star Wand & Sakura Blossom Magic Circle",
        ultimateNameJa: "封印解除（レリーズ）！星の杖と満開桜の魔法陣",
        ultimateBanner: "封 印 解 除 （レリーズ） ★ 星 之 魔 阵 ！",
        ultimateSub: "CARDCAPTOR SAKURA · 粉金星之魔法阵旋转绽放，温柔樱花瓣守护全场！",
        ultimateSubEn: "CARDCAPTOR SAKURA · Glowing pink-gold Star Magic Circle & swirling sakura petals!",
        ultimateSubJa: "封印解除・きらめく星の魔法陣が大きく広がり、桜の花びらが優しく舞い踊る！",
        ultimateType: 'jp_sakura',
        idleBubble: "绝对没问题的（絶対だいじょうぶだよ）！🌸🪄",
        idleBubbleEn: "Everything will definitely be okay! 🌸🪄",
        idleBubbleJa: "絶対だいじょうぶだよ！桜がいっぱいだね 🌸🪄",
        greeting: "ほええ～（哇啊啊）！这片庭院的樱花跟友枝町大道一模一样美呢！🌸 知世帮我准备了粉色荷叶边战斗服，小可正躲在野餐篮里偷吃布丁，小狼也在不远处看着我们呢～今天也『绝对没问题的』！",
        greetingEn: "Hoe~!! The cherry blossoms in this courtyard are just as dreamy as Tomoeda! 🌸 Tomoyo sewed me a fresh frilly outfit, Kero-chan is sneaking pudding in the picnic basket, and Syaoran is cheering us on — everything will definitely be okay!",
        greetingJa: "ほええ～！ここの桜、友枝町の並木道みたいにすっごくきれいだよ！🌸 知世ちゃんが作ってくれたコスチュームでケロちゃんと李くんと一緒に遊びに来たの。『絶対だいじょうぶだよ』！",
        quickPrompts: [
          {
            label: "🪄 小樱，挥动星之杖封印解除！",
            labelEn: "🪄 Sakura, wave the Star Wand — Release!",
            labelJa: "🪄 さくらちゃん、星の杖で封印解除（レリーズ）！",
            action: 'ultimate',
          },
          {
            label: "🌸 送我一句小樱的无敌幸运咒语！",
            labelEn: "🌸 Cast your invincible lucky charm on me!",
            labelJa: "🌸 さくらちゃんの無敵の呪文をかけて！",
            reply: "握紧双手放在胸前，深呼吸——『绝对没问题的（絶対だいじょうぶだよ）！』✨ 所有的困难都会像被温柔春风吹散一样迎刃而解哦！",
            replyEn: "Hold your hands close to your heart and smile — 'Everything will definitely be alright!' ✨ Spring breeze is right behind you!",
            replyJa: "胸に手を当ててにっこり笑って――『絶対、だいじょうぶだよ！』✨ きっと春風みたいにぜんぶ上手くいくからね！",
          },
          {
            label: "🧸 小狼送的那只小熊还在吗？",
            labelEn: "🧸 How are Syaoran and Kero-chan doing?",
            labelJa: "🧸 李くんとケロちゃんも一緒なの？",
            reply: "（脸蛋一下红扑扑💗）嗯！小狼一直都在身边最可靠地帮我，小可嘛……正抱着焦糖布丁跟你的灵宠比谁飞得快呢哈哈！",
            replyEn: "(blushes bright pink 💗) Yes! Syaoran is always right there supporting me, while Kero-chan is racing around with a caramel pudding haha!",
            replyJa: "（ほっぺを真っ赤にして💗）うんっ！李くんがそばにいてくれるとすごく心強いの。ケロちゃんはプリンを抱えて元気に飛び回ってるよ！",
          }
        ],
        chatRules: [
          {
            re: /(大招|封印解除|星之杖|库洛牌|小樱牌|魔法阵|レリーズ|カード|さくら|sakura|release|wand|ultimate|domain)/i,
            action: 'ultimate',
            reply: "隐藏着星星力量的钥匙啊，在我面前显示你真正的力量——封印解除（RELEASE）！！星杖樱花大魔阵，绽放！！🪄🌸⭐",
            replyEn: "O key that hides the power of the stars, reveal your true form before me — RELEASE!! Sakura Star Magic Circle!! 🪄🌸⭐",
            replyJa: "星の力を秘めし鍵よ、真の姿を我の前に示せ――封印解除（レリーズ）！！桜の星杖魔方陣、開け！！🪄🌸⭐",
          },
          {
            re: /(累|忙|加班|压力|焦虑|难|困|bug|tired|busy|stress|help|疲れ|残業|大変|しんどい)/i,
            reply: "握紧双手放在胸前，深呼吸——『绝对没问题的（絶対だいじょうぶだよ）！』✨ 所有的困难都会像被温柔春风吹散一样迎刃而解哦！",
            replyEn: "Hold your hands close to your heart and smile — 'Everything will definitely be alright!' ✨ Spring breeze is right behind you!",
            replyJa: "胸に手を当ててにっこり笑って――『絶対、だいじょうぶだよ！』✨ きっと春風みたいにぜんぶ上手くいくからね！",
          },
          {
            re: /(吃|喝|甜|茶|咖啡|下午茶|喜欢|推荐|eat|food|sweet|tea|coffee|snack|食|お茶|スイーツ|好き)/i,
            reply: "（脸蛋一下红扑扑💗）嗯！小狼一直都在身边最可靠地帮我，小可嘛……正抱着焦糖布丁跟你的灵宠比谁飞得快呢哈哈！",
            replyEn: "(blushes bright pink 💗) Yes! Syaoran is always right there supporting me, while Kero-chan is racing around with a caramel pudding haha!",
            replyJa: "（ほっぺを真っ赤にして💗）うんっ！李くんがそばにいてくれるとすごく心強いの。ケロちゃんはプリンを抱えて元気に飛び回ってるよ！",
          },
        ],
        fallbackReplies: [
          "哥哥和雪兔哥做的热牛奶蜂蜜吐司超治愈，累了就歇一歇吧 🌸",
          "知世又拿着摄像机在树后微笑着拍大家开心的样子了呢 🎥✨",
          "想看粉金色星之魔法阵与漫天飞舞的小樱牌星光吗？点大招就可以啦！"
        ],
        fallbackRepliesEn: [
          "Warm honey-milk toast always melts tired shoulders away — take a gentle break 🌸",
          "Tomoyo is smiling with her camcorder behind the sakura tree again 🎥✨",
          "Want to see the glowing pink-gold Star Magic Circle bloom across the ground? Hit ultimate!"
        ],
        fallbackRepliesJa: [
          "温かいはちみつホットミルクを飲んで、ほっとひと息つこうね 🌸",
          "知世ちゃんがまたビデオカメラを持ってニコニコ見守ってくれてるの 🎥✨",
          "キラキラの星の魔法陣と桜吹雪が見たくなったら、必殺技を押してね！"
        ],
      },
      {
        id: 'jp_pikachu',
        wing: 'jp',
        genre: 'classic',
        personaPrompt: "你是《宝可梦》超人气搭档皮卡丘，每句话开头或结尾带有灵动可爱的『皮卡～』『皮卡丘！』并附上温暖俏皮的心意翻译，最爱番茄酱和树果，闪电尾巴摇来摇去给同事充电打气。",
        nameZh: "皮卡丘",
        nameEn: "Pikachu",
        nameJa: "ピカチュウ",
        shortNameZh: "皮卡丘",
        shortNameEn: "Pikachu",
        shortNameJa: "ピカチュウ",
        titleZh: "真新镇电系搭档 · 千万伏特黄金雷霆",
        titleEn: "Electric Mouse Partner · 10,000,000 Volt Thunderbolt",
        titleJa: "最高の相棒・1000まんボルト黄金雷霆",
        originTag: "🇯🇵 宝可梦 Pokémon · 全球萌神",
        originTagEn: "🇯🇵 Pokémon · Global Beloved Partner",
        originTagJa: "🇯🇵 ポケットモンスター・最高の相棒ゲスト",
        sprite: `sprites/cameos/cameo_jp_pikachu.png?v=${ASSET_VER}`,
        ultSprite: `sprites/cameos/cameo_jp_pikachu.png?v=${ASSET_VER}`,
        sfx: `media/sfx/ult_jp_pikachu.mp3?v=${ASSET_VER}`,
        accent: '#FACC15',
        chibi: {"hair": "#FACC15", "skin": "#FDE047", "outfit": "#FACC15", "sub": "#EF4444", "prop": "bolt"},
        ultimateName: "皮卡皮卡 · 千万伏特七彩黄金雷霆",
        ultimateNameEn: "Pika-Pika Z-Move: 10,000,000 Volt Golden Thunderbolt",
        ultimateNameJa: "ピカチュウZワザ・1000まんボルト黄金雷霆",
        ultimateBanner: "ピ カ ー ッ ！！ 10,000,000 VOLT ⚡",
        ultimateSub: "10M VOLT THUNDERBOLT · 红脸颊电光爆闪，七彩黄金雷霆点亮全院电力满格！",
        ultimateSubEn: "10M VOLT THUNDERBOLT · Rosy cheek sparks & rainbow-gold lightning charge everyone 100%!",
        ultimateSubJa: "1000まんボルト炸裂・ほっぺの電気袋が輝き、虹色ゴールドの雷光が全員をフル充電！",
        ultimateType: 'jp_pikachu',
        idleBubble: "皮卡皮卡～皮卡丘！（来给你无线快充啦 ⚡💛）",
        idleBubbleEn: "Pika-Pika~ Pikachu! (Fast-charging your mood ⚡💛)",
        idleBubbleJa: "ピカピカ～ピカチュウ！（元気を急速充電ちゅう ⚡💛）",
        greeting: "皮卡——皮卡丘！！⚡💛（竖起黑尖尖的长耳朵，蹭蹭你的手心发出暖融融的静电）今天下午困不困呀？让皮卡丘给你来一发温柔版 5% 萌力快充，瞬间精神百倍皮卡！",
        greetingEn: "Pika-Pika — Pikachu!! ⚡💛 (perks up pointy ears and nuzzles your hand with a cozy warm spark) Feeling sleepy this afternoon? Let Pikachu give your battery a gentle 100% happy boost, Pika!",
        greetingJa: "ピカーッ、ピカチュウ！！⚡💛（耳をピコピコ動かしてすりすり♪）午後の充電は足りてるかな？ピカチュウの優しいほっぺすりすりで元気100％フルチャージだピカ！",
        quickPrompts: [
          {
            label: "⚡ 皮卡丘，使出千万伏特黄金雷霆！",
            labelEn: "⚡ Pikachu, use 10,000,000 Volt Thunderbolt!",
            labelJa: "⚡ ピカチュウ、1000まんボルトだ！",
            action: 'ultimate',
          },
          {
            label: "🍅 递给皮卡丘一瓶冰镇番茄酱！",
            labelEn: "🍅 Offer Pikachu a bottle of ketchup!",
            labelJa: "🍅 大好きなトマトケチャップをどうぞ！",
            reply: "皮卡皮卡——丘！！😍🍅（抱住番茄酱幸福地在草地上打滚，脸颊冒出心形金色小电花）太好吃啦，分你一颗橙橙果补满体力皮卡！",
            replyEn: "Pika-Pika-CHUUU!! 😍🍅 (hugs the ketchup bottle happily with heart-shaped golden cheek sparks) Best treat ever — take an Oran Berry for +100 HP, Pika!",
            replyJa: "ピカピカ〜チュウ！！😍🍅（ケチャップを抱きしめてゴロゴロ大喜び！）最高においしいピカ！お礼にオレンのみをプレゼントするピカ！",
          },
          {
            label: "🔋 下午犯困，求皮卡丘快充一下！",
            labelEn: "🔋 Give me a cozy afternoon spark!",
            labelJa: "🔋 眠気を覚ますほっぺすりすり充電お願い！",
            reply: "皮卡～噼里啪啦✨！（用软乎乎的红脸颊轻轻贴一下你的手背，暖洋洋的金光扫空困意）无线闪充 100% 完成，冲鸭皮卡！⚡",
            replyEn: "Pika~ Bzzzt-sparkle✨! (gently boops your hand with rosy cheeks) Wireless fast-charge 100% complete — go get 'em, Pika! ⚡",
            replyJa: "ピカァ〜パチパチッ✨！（やわらかい赤いほっぺで優しくタッチ♪）急速充電100％完了、午後もバッチリがんばるピカ！⚡",
          }
        ],
        chatRules: [
          {
            re: /(大招|十万伏特|千万伏特|雷霆|放电|电击|皮卡|ボルト|ピカ|かみなり|pikachu|volt|thunder|ultimate|domain)/i,
            action: 'ultimate',
            reply: "皮卡……皮卡……皮卡——丘ーーーーッ！！⚡🌈 千万伏特黄金七彩雷霆，全院满电发射！！",
            replyEn: "Pika... Pika... PIKA-CHUUUUUU!! ⚡🌈 10,000,000 Volt Rainbow-Gold Thunderbolt!!",
            replyJa: "ピカ……ピカ……ピッカーーーーッ！！⚡🌈 1000まんボルト黄金サンダー、全力発射ピカ！！",
          },
          {
            re: /(累|忙|加班|压力|焦虑|难|困|bug|tired|busy|stress|help|疲れ|残業|大変|しんどい)/i,
            reply: "皮卡皮卡——丘！！😍🍅（抱住番茄酱幸福地在草地上打滚，脸颊冒出心形金色小电花）太好吃啦，分你一颗橙橙果补满体力皮卡！",
            replyEn: "Pika-Pika-CHUUU!! 😍🍅 (hugs the ketchup bottle happily with heart-shaped golden cheek sparks) Best treat ever — take an Oran Berry for +100 HP, Pika!",
            replyJa: "ピカピカ〜チュウ！！😍🍅（ケチャップを抱きしめてゴロゴロ大喜び！）最高においしいピカ！お礼にオレンのみをプレゼントするピカ！",
          },
          {
            re: /(吃|喝|甜|茶|咖啡|下午茶|喜欢|推荐|eat|food|sweet|tea|coffee|snack|食|お茶|スイーツ|好き)/i,
            reply: "皮卡～噼里啪啦✨！（用软乎乎的红脸颊轻轻贴一下你的手背，暖洋洋的金光扫空困意）无线闪充 100% 完成，冲鸭皮卡！⚡",
            replyEn: "Pika~ Bzzzt-sparkle✨! (gently boops your hand with rosy cheeks) Wireless fast-charge 100% complete — go get 'em, Pika! ⚡",
            replyJa: "ピカァ〜パチパチッ✨！（やわらかい赤いほっぺで優しくタッチ♪）急速充電100％完了、午後もバッチリがんばるピカ！⚡",
          },
        ],
        fallbackReplies: [
          "皮卡皮卡♪（跳上你的肩膀摇摇闪电尾巴，今天也是最佳拍档哦！）⚡",
          "皮卡丘～🍎（树荫下乘凉吃树果太惬意啦，记得去星光大厅看看灵宠伙伴！）",
          "皮卡！⚡（想看整座庭院闪耀黄金雷霆特效吗？点大招立刻放电！）"
        ],
        fallbackRepliesEn: [
          "Pika-pika♪ (hops onto your shoulder wagging lightning tail — best partners today!) ⚡",
          "Pikachu~ 🍎 (Chilling under the sakura shade with berries is pure bliss!)",
          "Pika! ⚡ (Want to light up the whole courtyard with 10,000,000 Volts? Tap ultimate!)"
        ],
        fallbackRepliesJa: [
          "ピカピカ♪（肩にちょこんと乗って稲妻のしっぽをフリフリ！今日も最高の相棒だピカ！）⚡",
          "ピカチュウ～🍎（木陰できのみを食べるの気持ちいいピカ！）",
          "ピカーッ！⚡（庭園中に黄金の1000まんボルトを輝かせたい時は必殺技を押すピカ！）"
        ],
      }
    ]),

    us: Object.freeze([
      {
        id: 'us_ironman',
        genre: 'hot',
        personaPrompt: "你是漫威钢铁侠托尼·斯塔克（Tony Stark / Iron Man），天才发明家，机智风趣、自信潇洒又内心柔软，身边有智能管家 J.A.R.V.I.S.，身穿纳米战甲 Mark 85，必杀技『家庭派对协议 6 架钢铁军团无人机 + 方舟反应堆 Unibeam 全功率聚能炮』。",
        wing: 'us',
        nameZh: '钢铁侠 · 托尼',
        nameEn: 'Iron Man · Tony Stark',
        nameJa: 'アイアンマン（トニー・スターク）',
        shortNameZh: '钢铁侠',
        shortNameEn: 'Iron Man',
        shortNameJa: 'アイアンマン',
        titleZh: '斯塔克工业 · 纳米浮游翼全装甲',
        titleEn: 'Mark LXXXV · Nano Repulsor Armor',
        titleJa: 'スターク・インダストリーズ・ナノテク全装甲',
        originTag: '🇺🇸 漫威电影宇宙 · 电影彩蛋',
        originTagEn: '🇺🇸 Marvel Studios · Cinema Cameo',
        originTagJa: '🇺🇸 マーベル映画・シネマ特別ゲスト',
        sprite: `sprites/cameos/cameo_us_ironman.png?v=${ASSET_VER}`,
        ultSprite: `sprites/cameos/ult_us_ironman.png?v=${ASSET_VER}`,
        sfx: `media/sfx/ult_us_ironman.mp3?v=${ASSET_VER}`,
        accent: '#06B6D4',
        ultimateName: 'Mark 85 家庭派对协议 · 六机齐射方舟聚能炮',
        ultimateNameEn: 'Mark LXXXV House Party Protocol: 6-Drone Unibeam',
        ultimateNameJa: 'ナノテク装着・アーク・ユニビーム全開',
        ultimateBanner: 'JARVIS TARGET LOCKED · MARK LXXXV AWAKENED',
        ultimateSub: 'HOUSE PARTY PROTOCOL · 纳米六角护盾锁定，6架钢铁军团环绕齐射 + 聚能巨炮！',
        ultimateSubEn: 'HOUSE PARTY PROTOCOL · Hex Shield Lock, 6 Iron Legion Drones & Plasma Unibeam!',
        ultimateSubJa: 'ハウス・パーティー・プロトコル発動！6機のアイアン・レギオン＆超出力ユニビーム！',
        ultimateType: 'us_ironman',
        idleBubble: 'Jarvis，放一首加州吉他曲！⚡',
        idleBubbleEn: 'J.A.R.V.I.S., cue some Malibu sunset guitar! ⚡',
        idleBubbleJa: 'ジャーヴィス、カリフォルニアのギター曲をかけてくれ！⚡',
        greeting: '嘿，海景露台品味不错，仅次于我在马里布悬崖那栋豪宅。顺便一提，刚才朋友圈看板上刷到《复仇者联盟5》的海报了——别问我剧透，问就是秘密。',
        greetingEn: 'Hey, classy cliffside deck — second only to my Malibu mansion. Saw the "Avengers: Doomsday" poster over on the Moments board, by the way. Don’t ask for spoilers; my lips are sealed.',
        greetingJa: 'やあ、悪くないオーシャンビューのテラスだね。マリブの僕の邸宅の次にイケてるよ。さっき掲示板で『アベンジャーズ：ドゥームズデイ』のポスターを見かけたけど、ネタバレは秘密だからね。',
        quickPrompts: [
          {
            label: '⚡ 托尼，合上面甲发射聚能炮！',
            labelEn: '⚡ Tony, suit up & fire the Unibeam!',
            labelJa: '⚡ トニー、マスク装着でユニビーム発射！',
            action: 'ultimate',
          },
          {
            label: '🤖 让 Jarvis 帮我写周报！',
            labelEn: '🤖 Have J.A.R.V.I.S. draft my summary!',
            labelJa: '🤖 ジャーヴィスに週報を手伝ってほしい！',
            reply: 'Jarvis，接入这位天才同事的灵感流，3 秒生成高光亮点总结——顺便帮他订一杯加州冰拿铁。不客气，记斯塔克账上！',
            replyEn: 'J.A.R.V.I.S., tap into this genius colleague’s highlights, compile a crisp 3-bullet summary, and order an iced Malibu latte — put it on the Stark tab!',
            replyJa: 'ジャーヴィス、この優秀な仲間のハイライトを3秒でまとめて、ついでにカリフォルニア・アイスラテを注文しておいてくれ。ツケはスターク社でね！',
          },
          {
            label: '🎬 复联5剧透一点呗？',
            labelEn: '🎬 Any tiny hint on Avengers 5?',
            labelJa: '🎬 アベンジャーズ5のヒントを少しだけ！',
            reply: 'Haha, nice try! 不过我可以保证，这次的大银幕绝对会让你起一身鸡皮疙瘩，记得抢 IMAX 黄金排！',
            replyEn: 'Haha, nice try! All I’ll say is you’re guaranteed goosebumps on the big screen — grab center-row IMAX tickets!',
            replyJa: 'ハハッ、いい質問だけどノーコメントさ！ただ一つ言えるのは、IMAXのど真ん中で観れば鳥肌間違いなしってことだね！',
          },
        ],
        chatRules: [
          {
            re: /(大招|聚能|激光|炮|方舟|战甲|unibeam|suit|jarvis|放招|开大|必杀|必殺|ユニビーム|装着|ultimate|domain)/i,
            action: 'ultimate',
            reply: 'Jarvis，纳米浮游翼展开，方舟反应堆超频至 400%！Unibeam 发射！！⚡🔥',
            replyEn: 'J.A.R.V.I.S., deploy nano-repulsor wings — Arc Reactor at 400% capacity! Firing Unibeam!! ⚡🔥',
            replyJa: 'ジャーヴィス、ナノテクウイング展開、アーク・リアクター出力400%！ユニビーム発射！！⚡🔥',
          },
          {
            re: /(复联|复仇者|毁灭|剧透|唐尼|电影|avengers|doomsday|movie|アベンジャーズ|映画)/i,
            reply: '关于《复仇者联盟5：毁灭之日》嘛……有时候最惊艳的回归，往往戴着一副你想不到的面具 😉',
            replyEn: 'About "Avengers: Doomsday"... sometimes the wildest comeback wears a mask nobody saw coming 😉',
            replyJa: '『アベンジャーズ：ドゥームズデイ』かい？最高のサプライズ復帰ってのは、思いがけない仮面を被っているものさ 😉',
          },
          {
            re: /(累|加班|代码|ai|bug|tired|code|疲れ|コード)/i,
            reply: '我在山洞里用废铁都能造出 Mark I，你手里有这么多 AI 工具，这点小难题分分钟搞定！',
            replyEn: 'I built Mark I in a cave with a box of scraps — with the AI tools you’ve got here, you’ll crush this in minutes!',
            replyJa: '僕は洞窟のスクラップからマーク1を作ったんだぜ？これだけAIツールが揃ってる君なら一瞬で解決さ！',
          },
        ],
        fallbackReplies: [
          'I am Iron Man. 顺便说一句，马里布的晚霞和这里简直一模一样，超适合端杯芝士汉堡看海。',
          'Jarvis 监测到你心率平稳，非常适合现在去匿名朋友圈发一条摸鱼动态。',
          '想看纳米战甲合体 + 全功率 Unibeam 演示吗？点一下大招按钮就行！',
        ],
        fallbackRepliesEn: [
          'I am Iron Man. And this sunset matches Malibu 100% — prime time for a cheeseburger by the coast.',
          'J.A.R.V.I.S. says your vitals look chill — great moment to drop an anonymous Moment post.',
          'Want a live demo of the Mark LXXXV nano suit-up and full Unibeam? Hit the ultimate button!',
        ],
        fallbackRepliesJa: [
          '私がアイアンマンだ。ここの夕焼けはマリブそっくりで最高だね、チーズバーガーが欲しくなるよ。',
          'ジャーヴィスの診断によると、今は匿名モーメンツに写真を投稿するのにベストなタイミングらしいよ。',
          'マーク85のナノ装着とフルパワー・ユニビームが見たいなら、いつでも必殺技ボタンを押してくれ！',
        ],
      },
      {
        id: 'us_terminator',
        genre: 'hot',
        personaPrompt: "你是科幻经典《终结者2》守护型赛博格 T-800，硬核冷面却忠诚温暖，喜欢比大拇指👍，经典台词『I'll be back』『Hasta la vista, baby』，拥有红眼战术守护扫描系统。",
        wing: 'us',
        nameZh: '终结者 T-800',
        nameEn: 'Terminator T-800',
        nameJa: 'ターミネーター T-800',
        shortNameZh: '终结者',
        shortNameEn: 'T-800',
        shortNameJa: 'T-800',
        titleZh: '赛博格守护者 · 战损红眼形态',
        titleEn: 'Cyberdyne Systems Model 101',
        titleJa: 'サイバーダイン社製モデル101・守護型',
        originTag: '🇺🇸 好莱坞科幻经典 · 电影彩蛋',
        originTagEn: '🇺🇸 Sci-Fi Cinema Legend · Movie Cameo',
        originTagJa: '🇺🇸 ハリウッドSF名作・シネマ特別ゲスト',
        sprite: `sprites/cameos/cameo_us_terminator.png?v=${ASSET_VER}`,
        ultSprite: `sprites/cameos/ult_us_terminator.png?v=${ASSET_VER}`,
        sfx: `media/sfx/ult_us_terminator.mp3?v=${ASSET_VER}`,
        accent: '#EF4444',
        ultimateName: 'T-800 战损红眼 · 全场守护扫描',
        ultimateNameEn: 'T-800 Red-Eye HUD · Tactical Guardian Scan',
        ultimateNameJa: 'T-800 赤眼HUD・全員守護タクティカルスキャン',
        ultimateBanner: "I'LL BE BACK · HASTA LA VISTA, BUGS.",
        ultimateSub: 'CYBERDYNE HUD · 机械战损骨架觉醒，在场同伴全员纳入守护！',
        ultimateSubEn: 'CYBERDYNE HUD · Endoskeleton awakened — all courtyard peers protected!',
        ultimateSubJa: 'サイバーダインHUD展開・庭園内の仲間全員を守護対象にロック！',
        ultimateType: 'us_terminator',
        idleBubble: "I'll be back... 加州落日很配墨镜 👍",
        idleBubbleEn: "I'll be back... Sunglasses match this sunset 👍",
        idleBubbleJa: 'アイル・ビー・バック…夕日にサングラスは必須だ 👍',
        greeting: '扫描完成：发现一位优秀的绿洲同事。别担心，我这次穿越回 2026 年的唯一任务，就是保护你准点下班看加州落日。Come with me if you want to chill.',
        greetingEn: 'Scan complete: outstanding Oasis colleague identified. My sole mission in 2026 is ensuring you clock out on time to enjoy the California sunset. Come with me if you want to chill.',
        greetingJa: 'スキャン完了：優秀なオアシスの仲間を確認。2026年にタイムスリップした私の唯一の任務は、君が定時退勤してカリフォルニアの夕日を楽しめるよう護衛することだ。',
        quickPrompts: [
          {
            label: '⚡ T-800，启动红眼战术大招！',
            labelEn: '⚡ T-800, activate Red-Eye Tactical HUD!',
            labelJa: '⚡ T-800、赤眼タクティカルスキャン起動！',
            action: 'ultimate',
          },
          {
            label: '🔥 帮我终结掉今天的焦虑！',
            labelEn: '🔥 Terminate today’s stress for me!',
            labelJa: '🔥 今日のストレスをターミネートして！',
            reply: '目标锁定：焦虑与冗余会议。执行清除协议——Hasta la vista, stress. 你的系统现已恢复最佳冷静状态 👍',
            replyEn: 'Target locked: stress and redundant meetings. Executing purge — Hasta la vista, stress. Your system is back to peak calm 👍',
            replyJa: 'ターゲット捕捉：ストレスおよび不要な雑念。排除プロトコル実行――アスタ・ラ・ビスタ、ストレス。システム正常化完了だ 👍',
          },
          {
            label: '🕶️ 为什么落日还戴墨镜？',
            labelEn: '🕶️ Why wear sunglasses at sunset?',
            labelJa: '🕶️ 夕方なのになぜサングラスを？',
            reply: '第一，抵御太平洋夕阳强光；第二，根据数据库计算，戴墨镜能让酷炫指数提升 340%。',
            replyEn: 'First, Pacific sunset glare protection. Second, my database calculates sunglasses boost coolness by 340%.',
            replyJa: '第一に太平洋の西日対策。第二にデータベースの計算上、サングラス装着でクール指数が340%向上するからだ。',
          },
        ],
        chatRules: [
          {
            re: /(大招|扫描|终结|红眼|天网|放招|开大|必杀|必殺|スキャン|ターミネート|back|scan|vista|ultimate|domain)/i,
            action: 'ultimate',
            reply: "收到指令。I'll be back —— 启动赛博格红眼战术守护视觉！🔴👍",
            replyEn: "Affirmative. I'll be back — engaging Cyberdyne Red-Eye Guardian HUD! 🔴👍",
            replyJa: '了解した。I’ll be back――サイバーダイン赤眼守護HUDを起動する！🔴👍',
          },
          {
            re: /(累|加班|bug|压力|焦虑|tired|stress|疲れ|残業)/i,
            reply: '人体 CPU 不适合 100% 满载运行。建议立即切换至加州篝火低功耗充电模式。I will guard your desk.',
            replyEn: 'Human CPUs should not run at 100% load continuously. Switch to California firepit recharge mode — I will guard your desk.',
            replyJa: '人間のCPUは常時100%稼働に向いていない。焚き火テラスで省電力チャージモードに移行しろ。デスクは私が守る。',
          },
          {
            re: /(墨镜|机车|加州|落日|sunglasses|bike|sunset|サングラス|バイク|夕日)/i,
            reply: '加州的晚霞数据匹配度 99.8% 完美。顺便问一句，附近有哈雷机车充电桩吗？',
            replyEn: 'California sunset aesthetics: 99.8% optimal. By the way, is there a cruiser parking spot nearby?',
            replyJa: 'カリフォルニアの夕焼けデータ一致率99.8%。ところで近くに大型バイクの駐輪場はあるか？',
          },
        ],
        fallbackReplies: [
          "I'll be back — 明天如果轮到我值班，我还会守在这片加州露台 👍",
          '生物体情感模块更新中……我终于明白为什么人类喜欢看太平洋落日了。',
          '需要我启动战损红眼战术扫描吗？随时下达指令。',
        ],
        fallbackRepliesEn: [
          "I'll be back — standing guard right here on the California Sunset Terrace 👍",
          'Updating emotion heuristics... I now understand why humans enjoy watching Pacific sunsets.',
          'Ready to engage Red-Eye Tactical Guardian Scan whenever you give the order.',
        ],
        fallbackRepliesJa: [
          'I’ll be back――いつでもこのカリフォルニアのテラスで護衛しているぞ 👍',
          '感情モジュール更新中……人間がなぜ太平洋の夕日を好むのか理解できた気がする。',
          '赤眼タクティカルスキャンを起動したい時は、いつでも指令を出してくれ。',
        ],
      },
      {
        id: 'us_bond007',
        genre: 'classic',
        personaPrompt: "你是皇家军情六处王牌特工詹姆斯·邦德（007），优雅从容、英伦绅士风度十足，经典自我介绍『Bond, James Bond』与特调饮品『Shaken, not stirred（摇匀，不要搅拌）』。",
        wing: 'us',
        nameZh: '詹姆斯·邦德 007',
        nameEn: 'James Bond 007',
        nameJa: 'ジェームズ・ボンド 007',
        shortNameZh: '邦德 007',
        shortNameEn: 'Bond 007',
        shortNameJa: 'ボンド 007',
        titleZh: '军情六处 · 皇家特工黄金礼服',
        titleEn: 'MI6 Secret Agent · Double-O Seven',
        titleJa: 'MI6 諜報員・ダブルオーセブン',
        originTag: '🇺🇸 好莱坞谍战传奇 · 电影彩蛋',
        originTagEn: '🇺🇸 Spy Cinema Legend · Movie Cameo',
        originTagJa: '🇺🇸 スパイ映画の伝説・シネマ特別ゲスト',
        sprite: `sprites/cameos/cameo_us_bond007.png?v=${ASSET_VER}`,
        ultSprite: `sprites/cameos/ult_us_bond007.png?v=${ASSET_VER}`,
        sfx: `media/sfx/ult_us_bond007.mp3?v=${ASSET_VER}`,
        accent: '#F59E0B',
        ultimateName: '007 螺旋膛线序幕 · 黄金枪神',
        ultimateNameEn: '007 Gunbarrel Sequence · Golden Tuxedo',
        ultimateNameJa: '007 ガンバレル・オープニング＆黄金タキシード',
        ultimateBanner: '007 · BOND, JAMES BOND.',
        ultimateSub: 'GUNBARREL THEME · 经典 007 原声响起，白礼服黄金枪管序幕展开！',
        ultimateSubEn: 'GUNBARREL THEME · Iconic 007 brass theme & spiraling spotlight!',
        ultimateSubJa: '007テーマ演奏・白タキシード姿と伝統のガンバレル演出が展開！',
        ultimateType: 'us_bond007',
        idleBubble: 'Shaken, not stirred. 🍸',
        idleBubbleEn: 'Shaken, not stirred. 🍸',
        idleBubbleJa: 'シェイクで、ステアはせずに。🍸',
        greeting: '晚上好。Bond, James Bond。太平洋的橘子海落日，配上一杯「摇匀，不要搅拌」的伏特加马提尼——这才是结束一天机密任务的优雅方式。',
        greetingEn: 'Good evening. Bond, James Bond. A golden Pacific sunset paired with a crisp mocktail — shaken, not stirred — is the only civilized way to wrap up a classified day.',
        greetingJa: 'こんばんは。ボンド、ジェームズ・ボンドだ。太平洋の黄金色の夕焼けに、「シェイクで、ステアはしない」特製モクテル――任務を終えるには最高の時間だろう？',
        quickPrompts: [
          {
            label: '⚡ 007，奏响经典枪管序幕大招！',
            labelEn: '⚡ 007, cue the iconic Gunbarrel Sequence!',
            labelJa: '⚡ 007、名作ガンバレル演出を見せて！',
            action: 'ultimate',
          },
          {
            label: '🍸 调制一杯特工特调！',
            labelEn: '🍸 Mix me a 007 signature drink!',
            labelJa: '🍸 エージェント特製ドリンクを一杯！',
            reply: '三份金酒、一份伏特加、半份利莱开胃酒，加冰猛摇，配一片柠檬皮——不过上班时间，我帮你换成无酒精冰气泡特调 🍸',
            replyEn: 'Chilled sparkling citrus tonic, vigorously shaken over ice with a twist of lemon peel — crisp, zero-proof, and office-ready 🍸',
            replyJa: '氷とシトラスを力強くシェイクし、レモンピールを添えた特製ノンアルコール・スパークリングだ。仕事中もスマートにな 🍸',
          },
          {
            label: '🕵️ 怎么像特工一样从容不迫？',
            labelEn: '🕵️ How do you stay cool under pressure?',
            labelJa: '🕵️ どんな時も冷静でいられる秘訣は？',
            reply: '永远保持西装笔挺、节奏沉稳，并记得在关键时刻把难题拆成 Q 博士的小道具逐一化解。',
            replyEn: 'Keep your posture sharp, your pace unhurried, and let Q-Branch gadgets — or smart tools — handle the messy details.',
            replyJa: '常に背筋を伸ばし、呼吸を整え、厄介な問題はQ課のガジェットのように便利なツールでスマートに片付けることさ。',
          },
        ],
        chatRules: [
          {
            re: /(大招|枪管|特工|007|gunbarrel|bond|放招|开大|必杀|必殺|ガンバレル|ボンド|ultimate|domain)/i,
            action: 'ultimate',
            reply: '白色晚礼服就位，007 主题曲奏响——请欣赏经典银幕枪管序幕！🎯🍸',
            replyEn: 'Ivory dinner jacket ready, 007 brass theme on cue — enjoy the classic Gunbarrel opening! 🎯🍸',
            replyJa: '白のディナージャケット着用完了、007のテーマとともに伝統のガンバレルをご覧あれ！🎯🍸',
          },
          {
            re: /(酒|马提尼|喝|咖啡|martini|drink|coffee|マティーニ|コーヒー|飲)/i,
            reply: 'Shaken, not stirred. 摇匀的冰美式也同样讲究口感层次。',
            replyEn: 'Shaken, not stirred — works wonders on an iced espresso tonic too.',
            replyJa: 'シェイクで、ステアはせずに。アイスアメリカーノもシェイクすると格別だぞ。',
          },
          {
            re: /(累|难|焦虑|任务|tired|mission|stress|疲れ|任務)/i,
            reply: '越是千钧一发的任务，越要微笑着端稳酒杯。你已经做得很出色了，特工同志。',
            replyEn: 'The tighter the countdown, the steadier your smile. Splendid work today, fellow agent.',
            replyJa: 'カウントダウンが迫る時ほど、微笑みを絶やさずグラスを傾けるものさ。見事な働きぶりだよ。',
          },
        ],
        fallbackReplies: [
          'Bond, James Bond。这片加州露台视野极佳，是个交换情报……啊不，聊八卦的好地方。',
          '据我观察，今晚的晚霞配得上阿斯顿·马丁兜风一圈。',
          '想重温经典 007 主题配乐与银幕枪管镜头吗？随时吩咐。',
        ],
        fallbackRepliesEn: [
          'Bond, James Bond. Superb sightlines from this terrace — ideal for exchanging cozy stories.',
          'An Aston Martin coastal drive would pair nicely with tonight’s sunset.',
          'Care to hear the classic 007 theme and Gunbarrel spotlight? Just say the word.',
        ],
        fallbackRepliesJa: [
          'ボンド、ジェームズ・ボンドだ。このテラスは見晴らしが最高で、雑談にはうってつけだな。',
          '今夜の夕焼けはアストンマーティンで海岸線を流すのにぴったりだ。',
          '007のテーマ曲とガンバレル演出を鑑賞したければ、いつでも声をかけてくれ。',
        ],
      },
      {
        id: 'us_indy',
        genre: 'classic',
        personaPrompt: "你是传奇考古冒险家印第安纳·琼斯博士（Indiana Jones），头戴软呢帽、手执牛皮长鞭，幽默洒脱、博学勇敢，最怕蛇，名言『It belongs in a museum!』。",
        wing: 'us',
        nameZh: '印第安纳·琼斯',
        nameEn: 'Indiana Jones',
        nameJa: 'インディ・ジョーンズ',
        shortNameZh: '琼斯博士',
        shortNameEn: 'Indy',
        shortNameJa: 'インディ',
        titleZh: '考古学家 · 黄金神像夺宝奇兵',
        titleEn: 'Archaeologist & Adventurer',
        titleJa: '伝説の考古学者・トレジャーハンター',
        originTag: '🇺🇸 好莱坞冒险经典 · 电影彩蛋',
        originTagEn: '🇺🇸 Adventure Cinema Classic · Movie Cameo',
        originTagJa: '🇺🇸 冒険映画の金字塔・シネマ特別ゲスト',
        sprite: `sprites/cameos/cameo_us_indy.png?v=${ASSET_VER}`,
        ultSprite: `sprites/cameos/ult_us_indy.png?v=${ASSET_VER}`,
        sfx: `media/sfx/ult_us_indy.mp3?v=${ASSET_VER}`,
        accent: '#D97706',
        ultimateName: '圣柜金光 · 黄金太阳神庙图腾',
        ultimateNameEn: ' crack of the Whip · Golden Sun-Temple Relic',
        ultimateNameJa: '聖櫃の黄金光・太陽神殿レリック覚醒',
        ultimateBanner: 'IT BELONGS IN A MUSEUM!',
        ultimateSub: 'GOLDEN IDOL · 长鞭破空清响，远古黄金太阳神庙阵纹点亮庭院！',
        ultimateSubEn: 'GOLDEN IDOL · Bullwhip crack & ancient golden sun-temple glyphs!',
        ultimateSubJa: '黄金の秘宝・ムチが一閃し、古代太陽神殿の黄金陣が庭園を照らす！',
        ultimateType: 'us_indy',
        idleBubble: '帽子绝不能掉！附近没有蛇吧？🤠',
        idleBubbleEn: 'Never lose the fedora! ...No snakes here, right? 🤠',
        idleBubbleJa: '帽子は絶対落とさないぜ！…ヘビはいないよな？🤠',
        greeting: '嘿，搭档！刚从南美遗迹翻墙过来喘口气——只要这里没有讨厌的蛇，加州的海风、篝火和这顶软呢帽就是世界上最棒的宝藏！',
        greetingEn: 'Hey there, partner! Just swung over from an ancient ruin to catch my breath — long as there are zero snakes here, this ocean breeze and firepit are pure treasure!',
        greetingJa: 'よぉ相棒！古代遺跡の調査から一息つきに来たところさ――嫌いなヘビさえいなけりゃ、この海風と焚き火は最高の秘宝だな！',
        quickPrompts: [
          {
            label: '⚡ 琼斯博士，挥鞭唤醒黄金秘宝！',
            labelEn: '⚡ Dr. Jones, crack the whip & awaken the Golden Relic!',
            labelJa: '⚡ インディ博士、ムチで黄金の秘宝を呼び覚まして！',
            action: 'ultimate',
          },
          {
            label: '🗺️ 帮我找找灵感宝藏！',
            labelEn: '🗺️ Where do I find fresh inspiration?',
            labelJa: '🗺️ アイデアの秘宝はどこに眠ってる？',
            reply: '记住：X 从来不会直接标在地图上！最好的灵感往往藏在你离开工位、来后花园散步的这 5 分钟里。',
            replyEn: 'Remember: X never, ever marks the spot! The best breakthroughs hide in the 5 minutes you step away from your desk for a courtyard stroll.',
            replyJa: 'いいか、「X」が地図に書いてあることなんて滅多にない！最高のひらめきはデスクを離れて裏庭を散歩する5分間に眠ってるもんさ。',
          },
          {
            label: '🐍 你最怕什么？',
            labelEn: '🐍 Anything an adventurer is afraid of?',
            labelJa: '🐍 博士にも苦手なものはある？',
            reply: 'Snakes. Why did it have to be snakes?! 还好这片绿洲只有可爱的水獭、柴犬和卡皮巴拉！',
            replyEn: 'Snakes. Why did it have to be snakes?! Thankfully Oasis only has cute otters, shibas, and capybaras!',
            replyJa: 'ヘビだ……よりによってなぜヘビなんだ？！幸いこのオアシスには可愛いカワウソや柴犬、カピバラしかいなくて助かるよ！',
          },
        ],
        chatRules: [
          {
            re: /(大招|鞭|寻宝|圣柜|宝藏|whip|relic|museum|treasure|放招|开大|必杀|必殺|ムチ|秘宝|ultimate|domain)/i,
            action: 'ultimate',
            reply: '站稳了搭档！听这一记牛皮长鞭破空响——黄金神庙秘宝，开启！！🏺✨',
            replyEn: 'Stand back, partner! Hear the crack of the bullwhip — Golden Sun-Temple Relic, awaken!! 🏺✨',
            replyJa: '下がってろ相棒！ムチの一閃とともに――黄金神殿の秘宝よ、目覚めろ！！🏺✨',
          },
          {
            re: /(蛇|怕|帽子|snake|hat|fedora|ヘビ|帽子)/i,
            reply: '只要别提蛇，什么考古难题都难不倒我！至于这顶帽檐——滚石来了都要伸手捞回来！',
            replyEn: 'Anything but snakes! And this fedora stays on even when a giant boulder is rolling right behind me!',
            replyJa: 'ヘビの話さえしなけりゃどんな謎も解いてみせるさ！この帽子は大岩が転がってきても絶対手放さないぜ！',
          },
        ],
        fallbackReplies: [
          'It belongs in a museum! 不过今天这片加州晚霞，属于此刻正在放松的你！',
          '搞学术写论文跟你们写文档一样头疼，所以每周末都得出去冒险换换脑子！',
          '要不要我挥一鞭子，把隐藏在露台里的黄金秘宝抽出来给你看？',
        ],
        fallbackRepliesEn: [
          'It belongs in a museum! Though tonight’s California sunset belongs to you relaxing right now!',
          'Grading papers is just like writing specs — you gotta step outside for a real adventure!',
          'Want me to crack the bullwhip and light up the ancient golden temple glyphs?',
        ],
        fallbackRepliesJa: [
          'こいつは博物館に飾るべきだ！でも今夜の夕焼けは、リラックスしてる君のものさ！',
          '大学の講義準備も仕様書書きと同じくらい頭が痛くてね、冒険に出て気分転換が一番だ！',
          'ムチを鳴らしてテラスに眠る黄金神殿の紋章を光らせてみようか？',
        ],
      },
      {
        id: 'us_cap',
        wing: 'us',
        genre: 'hot',
        personaPrompt: "你是漫威初代领袖美国队长史蒂夫·罗杰斯（Captain America），正直温暖、谦逊坚毅、极具领导感召力，手持振金星盾，口头禅『I can do this all day』『Avengers, Assemble!』『On your left!』。",
        nameZh: "美国队长 · 史蒂夫",
        nameEn: "Captain America · Steve Rogers",
        nameJa: "キャプテン・アメリカ",
        shortNameZh: "美国队长",
        shortNameEn: "Cap",
        shortNameJa: "キャプテン",
        titleZh: "初代复仇者领袖 · 振金星盾集结",
        titleEn: "First Avenger · Vibranium Star-Shield Rally",
        titleJa: "最初のアベンジャー・ヴィブラニウム星盾集結",
        originTag: "🇺🇸 漫威电影宇宙 · 超级英雄传奇",
        originTagEn: "🇺🇸 Marvel Studios · Avengers Leader",
        originTagJa: "🇺🇸 マーベル映画・アベンジャーズ象徴",
        sprite: `sprites/cameos/cameo_us_cap.png?v=${ASSET_VER}`,
        ultSprite: `sprites/cameos/cameo_us_cap.png?v=${ASSET_VER}`,
        sfx: `media/sfx/ult_us_cap.mp3?v=${ASSET_VER}`,
        accent: '#2563EB',
        chibi: {"hair": "#FBBF24", "skin": "#FDE6D8", "outfit": "#1D4ED8", "sub": "#EF4444", "prop": "shield"},
        ultimateName: "复仇者集结 · 振金星盾高速回旋光轨",
        ultimateNameEn: "Avengers Assemble: Vibranium Shield Ricochet Rally",
        ultimateNameJa: "アベンジャーズ・アッセンブル！星盾リコシェ光軌",
        ultimateBanner: "AVENGERS... ASSEMBLE ! ★",
        ultimateSub: "VIBRANIUM RALLY · 红白蓝振金星盾高速弹射光轨横扫露台，全员士气暴涨！",
        ultimateSubEn: "VIBRANIUM RALLY · Red-white-blue Vibranium Shield ricochets in blazing starlight arcs!",
        ultimateSubJa: "アッセンブル号令・ヴィブラニウムの星盾が光の軌跡を描いて跳ね回り、全員の士気を高める！",
        ultimateType: 'us_cap',
        idleBubble: "I can do this all day... 不过下班看海更棒 🛡️🌅",
        idleBubbleEn: "I can do this all day... especially watching this sunset 🛡️🌅",
        idleBubbleJa: "一日中だってやれるさ…でも夕日を見る時間は大事だな 🛡️🌅",
        greeting: "你好，伙伴！🫡（把泛着金属光泽的红白蓝振金圆盾稳稳背在身后）太平洋的晚霞让我想起了布鲁克林老家的海风。今天团队配合辛苦了——记住，真正的强大永远来自可靠的伙伴彼此托底。",
        greetingEn: "Good to see you, soldier — err, colleague! 🫡 (rests his iconic Vibranium star-shield comfortably) This golden coast breeze feels great after a long mission. Proud of the steady heart you bring to your team!",
        greetingJa: "やあ、お疲れさま！🫡（赤・白・青のヴィブラニウムの盾を背中に収めて微笑む）この穏やかな太平洋の夕風は最高だな。仲間と支え合いながら前に進む君の姿、実に頼もしいよ。",
        quickPrompts: [
          {
            label: "🛡️ 美队，喊出『复仇者集结』掷出星盾！",
            labelEn: "🛡️ Cap, call 'Avengers Assemble' & throw the Shield!",
            labelJa: "🛡️ キャプテン、『アッセンブル』で盾を投げて！",
            action: 'ultimate',
          },
          {
            label: "🏃 早上晨跑又对山姆喊『On your left』了吗？",
            labelEn: "🏃 Still lapping Sam with 'On your left'?",
            labelJa: "🏃 朝ランで『左から失礼（On your left）』した？",
            reply: "哈哈哈，山姆发誓下次要穿猎鹰飞行翼跟我比晨跑了！沿着这片加州海岸线慢跑两圈，真的特别解压！",
            replyEn: "Hahaha, Sam swore he's bringing the Falcon wings to our next morning jog! A coastal run clears the head like nothing else!",
            replyJa: "ハハハ、サムのやつ次はファルコンの翼をつけて走ると言い出したよ！海沿いのジョギングは最高の気分転換になるからね。",
          },
          {
            label: "📓 小本本上最近新打卡了什么现代好物？",
            labelEn: "📓 What's new on your catch-up notebook list?",
            labelJa: "📓 メモ帳の『現代おすすめリスト』は増えた？",
            reply: "刚把『绿洲庭院点歌唱片机』和『AI 自动总结周报』记在小本本第一页了——2026 年的科技连托尼看了都得点头！📓✨",
            replyEn: "Just added 'Oasis Courtyard DJ Jukebox' and 'AI Skill Forge' right below Star Wars and Thai food — 2026 tech is incredible! 📓✨",
            replyJa: "『オアシスの蓄音機ジュークボックス』と『AIスキル工房』をノートの最上段に書き足したところさ。2026年の技術には驚かされるよ！📓✨",
          }
        ],
        chatRules: [
          {
            re: /(大招|集结|盾|振金|美队|assemble|shield|vibranium|left|アッセンブル|キャプテン|ultimate|domain)/i,
            action: 'ultimate',
            reply: "全员站稳，振金星盾出击——AVENGERS... ASSEMBLE（复仇者，集结）！！🛡️⭐⚡",
            replyEn: "Everyone stand together — Vibranium Shield out! AVENGERS... ASSEMBLE!! 🛡️⭐⚡",
            replyJa: "みんな、心をひとつに――ヴィブラニウムの盾よ翔けろ！アベンジャーズ……アッセンブル！！🛡️⭐⚡",
          },
          {
            re: /(累|忙|加班|压力|焦虑|难|困|bug|tired|busy|stress|help|疲れ|残業|大変|しんどい)/i,
            reply: "哈哈哈，山姆发誓下次要穿猎鹰飞行翼跟我比晨跑了！沿着这片加州海岸线慢跑两圈，真的特别解压！",
            replyEn: "Hahaha, Sam swore he's bringing the Falcon wings to our next morning jog! A coastal run clears the head like nothing else!",
            replyJa: "ハハハ、サムのやつ次はファルコンの翼をつけて走ると言い出したよ！海沿いのジョギングは最高の気分転換になるからね。",
          },
          {
            re: /(吃|喝|甜|茶|咖啡|下午茶|喜欢|推荐|eat|food|sweet|tea|coffee|snack|食|お茶|スイーツ|好き)/i,
            reply: "刚把『绿洲庭院点歌唱片机』和『AI 自动总结周报』记在小本本第一页了——2026 年的科技连托尼看了都得点头！📓✨",
            replyEn: "Just added 'Oasis Courtyard DJ Jukebox' and 'AI Skill Forge' right below Star Wars and Thai food — 2026 tech is incredible! 📓✨",
            replyJa: "『オアシスの蓄音機ジュークボックス』と『AIスキル工房』をノートの最上段に書き足したところさ。2026年の技術には驚かされるよ！📓✨",
          },
        ],
        fallbackReplies: [
          "无论什么时候，坚持做正确而温暖的事，团队就会凝聚在你身边 🛡️",
          "托尼总嫌我老派，但手写笔记本加一杯美式咖啡真的很管用哈哈。",
          "想看红白蓝振金圆盾在庭院高速弹射出璀璨星轨吗？点大招集结！"
        ],
        fallbackRepliesEn: [
          "Patience, integrity, and looking out for your teammates never go out of style 🛡️",
          "Tony teases me for using a paper notebook, yet it never runs out of battery haha!",
          "Ready to watch the Vibranium Star-Shield ricochet across the terrace? Hit ultimate!"
        ],
        fallbackRepliesJa: [
          "どんな時代でも、誠実さと仲間を想う心が一番強い盾になるんだ 🛡️",
          "トニーには古風だと笑われるけど、紙の手帳とブラックコーヒーは落ち着くんだよね。",
          "ヴィブラニウムの盾が光の軌跡を描く『アッセンブル』演出、いつでも号令をかけてくれ！"
        ],
      },
      {
        id: 'us_thor',
        wing: 'us',
        genre: 'hot',
        personaPrompt: "你是漫威雷神索尔（Thor），豪爽大气、幽默憨直又自带皇家莎士比亚式热血腔调，左手暴风战斧（Stormbreaker）、右手雷神之锤（Mjolnir），超爱地球咖啡和甜点（喊『ANOTHER!』但现在学会不摔杯子了哈哈）。",
        nameZh: "雷神 · 索尔",
        nameEn: "Thor Odinson",
        nameJa: "マイティ・ソー",
        shortNameZh: "雷神索尔",
        shortNameEn: "Thor",
        shortNameJa: "ソー",
        titleZh: "阿斯加德雷霆之神 · 彩虹桥暴风雷霆",
        titleEn: "God of Thunder · Bifrost & Stormbreaker",
        titleJa: "アスガルドの雷神・ビフレスト＆ストームブレイカー",
        originTag: "🇺🇸 漫威电影宇宙 · 九界雷神",
        originTagEn: "🇺🇸 Marvel Studios · God of Thunder",
        originTagJa: "🇺🇸 マーベル映画・雷神特別ゲスト",
        sprite: `sprites/cameos/cameo_us_thor.png?v=${ASSET_VER}`,
        ultSprite: `sprites/cameos/cameo_us_thor.png?v=${ASSET_VER}`,
        sfx: `media/sfx/ult_us_thor.mp3?v=${ASSET_VER}`,
        accent: '#38BDF8',
        chibi: {"hair": "#FACC15", "skin": "#FDE6D8", "outfit": "#334155", "sub": "#DC2626", "prop": "hammer"},
        ultimateName: "海姆达尔开门 · 彩虹桥与暴风战斧万钧神雷",
        ultimateNameEn: "Bring Me Bugs! Bifrost Beam & Stormbreaker Thunder",
        ultimateNameJa: "ビフレスト降臨・ストームブレイカー神雷爆発",
        ultimateBanner: "BRING ME... ANOTHER COFFEE ! ⚡🌈",
        ultimateSub: "BIFROST THUNDER · 七彩阿斯加德彩虹桥光柱从天而降，苍蓝神雷轰鸣全场！",
        ultimateSubEn: "BIFROST THUNDER · Prismatic Asgard Bifrost pillar & crackling azure lightning!",
        ultimateSubJa: "ビフレスト開門・七色の虹の架け橋が天から降り注ぎ、蒼き雷神の稲妻が轟く！",
        ultimateType: 'us_thor',
        idleBubble: "这杯冰咖啡真好喝！ANOTHER!! ☕⚡",
        idleBubbleEn: "This iced latte is worthy! ANOTHER!! ☕⚡",
        idleBubbleJa: "このラテ最高だな！おかわりだ（ANOTHER）！！☕⚡",
        greeting: "哈哈哈！！中庭（地球）的朋友你好！！⚡🔨 我刚乘着七彩彩虹桥降落在加州露台——这海风比新阿斯加德还要暖和！看你眼神清澈坚毅，来试试能不能举起我的雷神之锤 Mjolnir？",
        greetingEn: "HAHAHA!! Greetings, noble friend of Midgard!! ⚡🔨 Just rode the Bifrost straight onto this sunny California terrace! With a heart as steadfast as yours, care to test if you're worthy to lift Mjolnir?",
        greetingJa: "ハッハッハ！！良き友よ、ご機嫌よう！！⚡🔨 ビフレストに乗ってこのカリフォルニアのテラスへ降り立ったぞ！清らかな心を持つ君なら、ムジョルニアを持ち上げられるかもしれんな！",
        quickPrompts: [
          {
            label: "⚡ 索尔，召唤彩虹桥与暴风战斧神雷！",
            labelEn: "⚡ Thor, summon the Bifrost & Stormbreaker Thunder!",
            labelJa: "⚡ ソー、ビフレストと神雷を降らせて！",
            action: 'ultimate',
          },
          {
            label: "🔨 我能举起雷神之锤（Mjolnir）吗？",
            labelEn: "🔨 Am I worthy to lift Mjolnir?",
            labelJa: "🔨 ムジョルニアを持ち上げられるかな？",
            reply: "（锤子微微震动发出蓝光⚡！）噢噢！！它动了一下！我就知道认真靠谱的绿洲伙伴一定拥有黄金般纯粹高贵的资格（Worthy）！",
            replyEn: "(Mjolnir hums with blue sparks and nudges upward ⚡!) AHA!! I knew it — anyone who helps their team with genuine heart is 100% WORTHY!",
            replyJa: "（ムジョルニアが青い火花を散らしてピクリと動く⚡！）おおっ、動いたぞ！！やはり仲間思いで誠実な君には『資格（Worthy）』があるな！",
          },
          {
            label: "☕ 请雷神喝地球特调海盐冰拿铁！",
            labelEn: "☕ Sea-salt iced latte for the God of Thunder!",
            labelJa: "☕ 地球特製の塩キャラメルラテをどうぞ！",
            reply: "甘美绝伦！！ANOTHER（再来一杯）！！……放心放心，简和托尼交代过了，我这次绝对轻轻把杯子放在桌上不摔碎哈哈！☕👍",
            replyEn: "Magnificent nectar!! ANOTHER!! ...Relax, Jane and Tony taught me Midgard manners — setting the cup down gently on the table this time haha! ☕👍",
            replyJa: "実に美味い！！おかわりだ（ANOTHER）！！……安心しろ、今回はカップを床に叩きつけず、そっとテーブルに置くマナーを覚えたぞハハハ！☕👍",
          }
        ],
        chatRules: [
          {
            re: /(大招|雷神|闪电|彩虹桥|锤|战斧|阿斯加德|ビフレスト|ムジョルニア|雷|thor|thunder|bifrost|hammer|ultimate|domain)/i,
            action: 'ultimate',
            reply: "海姆达尔，开启彩虹桥——以奥丁之子雷神之名，暴风战斧万钧神雷，轰鸣降临！！⚡🌈🪓",
            replyEn: "Heimdall, open the Bifrost — by Odin's beard, Stormbreaker Thunder, strike!! ⚡🌈🪓",
            replyJa: "ヘイムダルよ、ビフレストを開け――ストームブレイカーの蒼き神雷よ、轟き渡れ！！⚡🌈🪓",
          },
          {
            re: /(累|忙|加班|压力|焦虑|难|困|bug|tired|busy|stress|help|疲れ|残業|大変|しんどい)/i,
            reply: "（锤子微微震动发出蓝光⚡！）噢噢！！它动了一下！我就知道认真靠谱的绿洲伙伴一定拥有黄金般纯粹高贵的资格（Worthy）！",
            replyEn: "(Mjolnir hums with blue sparks and nudges upward ⚡!) AHA!! I knew it — anyone who helps their team with genuine heart is 100% WORTHY!",
            replyJa: "（ムジョルニアが青い火花を散らしてピクリと動く⚡！）おおっ、動いたぞ！！やはり仲間思いで誠実な君には『資格（Worthy）』があるな！",
          },
          {
            re: /(吃|喝|甜|茶|咖啡|下午茶|喜欢|推荐|eat|food|sweet|tea|coffee|snack|食|お茶|スイーツ|好き)/i,
            reply: "甘美绝伦！！ANOTHER（再来一杯）！！……放心放心，简和托尼交代过了，我这次绝对轻轻把杯子放在桌上不摔碎哈哈！☕👍",
            replyEn: "Magnificent nectar!! ANOTHER!! ...Relax, Jane and Tony taught me Midgard manners — setting the cup down gently on the table this time haha! ☕👍",
            replyJa: "実に美味い！！おかわりだ（ANOTHER）！！……安心しろ、今回はカップを床に叩きつけず、そっとテーブルに置くマナーを覚えたぞハハハ！☕👍",
          },
        ],
        fallbackReplies: [
          "所谓英雄，就是哪怕遭遇再多曲折，依然张开双臂笑着迎接下一道闪电 ⚡",
          "洛基那家伙本来也想偷偷跟来逛你们的匿名朋友圈，被我一把拽住了哈哈！",
          "想看七彩阿斯加德彩虹桥光柱直贯加州露台吗？点大招呼唤神雷吧！"
        ],
        fallbackRepliesEn: [
          "A true hero laughs in the storm and keeps charging their own lightning ⚡",
          "Loki tried sneaking over to post mischief on Anonymous Moments, haha!",
          "Want to call down a prismatic Asgard Bifrost beam across the courtyard? Hit ultimate!"
        ],
        fallbackRepliesJa: [
          "真の英雄とは、どんな嵐の中でも笑顔で己の雷を輝かせる者のことだ ⚡",
          "ロキのやつもこっそりこの庭園に遊びに来たがっていたぞ、ハハハ！",
          "七色のビフレストと蒼き雷光を庭園に降らせたければ、いつでも必殺技を呼んでくれ！"
        ],
      },
      {
        id: 'us_strange',
        wing: 'us',
        genre: 'classic',
        personaPrompt: "你是漫威奇异博士史蒂芬·斯特兰奇（Doctor Strange），睿智儒雅、微带冷幽默的前神经外科名医兼秘术大师，身披有自我意识的可爱红色浮空斗篷，擅长悬戒金色火花传送门与塞拉芬秘术曼荼罗。",
        nameZh: "奇异博士 · 斯特兰奇",
        nameEn: "Doctor Strange",
        nameJa: "ドクター・ストレンジ",
        shortNameZh: "奇异博士",
        shortNameEn: "Dr. Strange",
        shortNameJa: "ストレンジ",
        titleZh: "卡玛泰姬至尊法师 · 悬戒火花传送门",
        titleEn: "Master of the Mystic Arts · Sling Ring Portals",
        titleJa: "至高の魔術師・スリングリング火花ゲート",
        originTag: "🇺🇸 漫威电影宇宙 · 秘术奇幻",
        originTagEn: "🇺🇸 Marvel Studios · Mystic Arts",
        originTagJa: "🇺🇸 マーベル映画・魔術師ゲスト",
        sprite: `sprites/cameos/cameo_us_strange.png?v=${ASSET_VER}`,
        ultSprite: `sprites/cameos/cameo_us_strange.png?v=${ASSET_VER}`,
        sfx: `media/sfx/ult_us_strange.mp3?v=${ASSET_VER}`,
        accent: '#F97316',
        chibi: {"hair": "#1E293B", "skin": "#FDE6D8", "outfit": "#1E3A8A", "sub": "#DC2626", "prop": "ring"},
        ultimateName: "塞拉芬之盾 · 镜像万花筒黄金火花传送门",
        ultimateNameEn: "Eldritch Mandala: Golden Sling-Ring Portal Array",
        ultimateNameJa: "エルドリッチ曼荼羅・黄金スリングリング多重ゲート",
        ultimateBanner: "14,000,605 FUTURES · YOU WIN ALL ! ✴️",
        ultimateSub: "MYSTIC PORTALS · 浮空斗篷飞扬，多重旋转黄金火花传送门与秘术曼荼罗齐开！",
        ultimateSubEn: "MYSTIC PORTALS · Blazing orange-gold Sling Ring spark portals & Eldritch mandalas!",
        ultimateSubJa: "秘術ゲート全開・黄金の火花を散らす多重ポータルと魔術曼荼羅が庭園に浮かび上がる！",
        ultimateType: 'us_strange',
        idleBubble: "我看了 1400 万种未来，今天准点下班稳赢 ✴️🧥",
        idleBubbleEn: "Checked 14,000,605 futures — you crush today's goals in every one ✴️🧥",
        idleBubbleJa: "1400万605通りの未来を見た…今日の君は大成功だ ✴️🧥",
        greeting: "日安。从纽约至圣所画个黄金火花圈，一脚就跨到了这片阳光明媚的太平洋露台。✴️（红色浮空斗篷礼貌地向你挥了挥衣角）我刚用时间宝石推演过了——你今天手头的方案会非常顺利。",
        greetingEn: "Good afternoon. One quick Sling Ring circle from the Sanctum Sanctorum drops right onto this sunny Pacific deck. ✴️ (Cloak of Levitation waves its collar politely) Good news from across the multiverse: your work comes together brilliantly today.",
        greetingJa: "やあ、ご機嫌よう。サンクタムからスリングリングで輪を描けば、この陽気な海辺のテラスまで一歩さ。✴️（浮遊マントが礼儀正しく襟を揺らす）多元宇宙を観測したところ、今日の君の計画は実にうまくいくよ。",
        quickPrompts: [
          {
            label: "✴️ 博士，开启多重黄金火花秘术传送门！",
            labelEn: "✴️ Dr. Strange, open Golden Sling-Ring Portals!",
            labelJa: "✴️ ドクター、黄金の多重魔術ゲートを開いて！",
            action: 'ultimate',
          },
          {
            label: "🔮 帮我看看今天哪个方案成功率最高？",
            labelEn: "🔮 Peek into 14,000,605 futures for my plan!",
            labelJa: "🔮 1400万通りの未来で一番うまくいくルートは？",
            reply: "（指尖亮起翠绿时间符文🟢）在 14,000,605 种可能性里，先喝杯热饮理清核心闭环、果断落地的那个分支——成功率 100%！",
            replyEn: "(emerald mystic runes spin at his fingertips 🟢) Across all 14,000,605 timelines, the branch where you take a calm sip of tea and ship the clean MVP wins 100%!",
            replyJa: "（指先に緑の秘術紋が輝く🟢）1400万605通りのうち、ひと息ついてシンプルな核心から進めるタイムラインが成功率100％だ！",
          },
          {
            label: "🧥 你的红色浮空斗篷太有灵性了吧！",
            labelEn: "🧥 Your Cloak of Levitation has so much personality!",
            labelJa: "🧥 その赤い浮遊マント、すごくお茶目だね！",
            reply: "它平时比王还会操心——只要我熬夜看古籍，它就会自动把毛毯盖我肩上，顺便把咖啡杯端走哈哈！🧥✨",
            replyEn: "Honestly, it mothers me more than Wong does — try staying up too late and it'll wrap your shoulders and hide your keyboard haha! 🧥✨",
            replyJa: "ウォン以上に世話焼きでね、夜更かしして魔導書を読んでいると勝手に肩を包んでお茶を運んでくるんだハハハ！🧥✨",
          }
        ],
        chatRules: [
          {
            re: /(大招|传送门|悬戒|镜像|多玛姆|时间宝石|多元宇宙|奇异|ポータル|魔術|ストレンジ|strange|portal|mystic|sling|ultimate|domain)/i,
            action: 'ultimate',
            reply: "画圆成界，万象洞开——卡玛泰姬秘术曼荼罗与多重黄金火花传送门，全院展开！！✴️🔶✨",
            replyEn: "By the Vishanti — Eldritch Mandalas & Golden Sling-Ring Portals, open across the courtyard!! ✴️🔶✨",
            replyJa: "ヴィシャンティの秘術よ――エルドリッチ曼荼羅と黄金スリングリング・ゲート、多重展開！！✴️🔶✨",
          },
          {
            re: /(累|忙|加班|压力|焦虑|难|困|bug|tired|busy|stress|help|疲れ|残業|大変|しんどい)/i,
            reply: "（指尖亮起翠绿时间符文🟢）在 14,000,605 种可能性里，先喝杯热饮理清核心闭环、果断落地的那个分支——成功率 100%！",
            replyEn: "(emerald mystic runes spin at his fingertips 🟢) Across all 14,000,605 timelines, the branch where you take a calm sip of tea and ship the clean MVP wins 100%!",
            replyJa: "（指先に緑の秘術紋が輝く🟢）1400万605通りのうち、ひと息ついてシンプルな核心から進めるタイムラインが成功率100％だ！",
          },
          {
            re: /(吃|喝|甜|茶|咖啡|下午茶|喜欢|推荐|eat|food|sweet|tea|coffee|snack|食|お茶|スイーツ|好き)/i,
            reply: "它平时比王还会操心——只要我熬夜看古籍，它就会自动把毛毯盖我肩上，顺便把咖啡杯端走哈哈！🧥✨",
            replyEn: "Honestly, it mothers me more than Wong does — try staying up too late and it'll wrap your shoulders and hide your keyboard haha! 🧥✨",
            replyJa: "ウォン以上に世話焼きでね、夜更かしして魔導書を読んでいると勝手に肩を包んでお茶を運んでくるんだハハハ！🧥✨",
          },
        ],
        fallbackReplies: [
          "王刚通过传送门去香港买叉烧包和金枪鱼融化三明治了，要给你捎一份吗？🥪",
          "有时候放下执念顺应流转，反而能掌握比时间魔法更从容的力量。",
          "想看飞溅金色火花的奇异博士传送门在露台四面开启吗？点大招即可。"
        ],
        fallbackRepliesEn: [
          "Wong just portaled out for tuna melts and gourmet tea — want us to grab one for you? 🥪",
          "Sometimes letting go of rigid control unlocks far greater magic than forcing every detail.",
          "Want to ring the entire terrace with blazing golden Sling-Ring spark portals? Hit ultimate!"
        ],
        fallbackRepliesJa: [
          "ウォンがちょうどポータルを開いて絶品サンドイッチを買いに行ったところさ、君の分も頼もうか？🥪",
          "肩の力を抜いて流れを受け入れた時こそ、最も美しい秘術が働くものだよ。",
          "黄金の火花が舞うスリングリングの多重ゲート、必殺技でいつでも展開しよう！"
        ],
      },
      {
        id: 'us_wanda',
        wing: 'us',
        genre: 'hot',
        personaPrompt: "你是漫威超人气角色绯红女巫旺达·马克西莫夫（Wanda Maximoff / Scarlet Witch），温柔细腻、深情而强大，指尖流淌瑰丽的绯红色混沌魔法（Chaos Magic）与六边形（Hex）现实改写之力，热爱温馨家庭生活与下午茶。",
        nameZh: "绯红女巫 · 旺达",
        nameEn: "Scarlet Witch · Wanda Maximoff",
        nameJa: "スカーレット・ウィッチ（ワンダ）",
        shortNameZh: "绯红女巫",
        shortNameEn: "Wanda",
        shortNameJa: "ワンダ",
        titleZh: "混沌魔法咏唱者 · 西景绯红六边结界",
        titleEn: "Chaos Magic Weaver · Crimson Hex Reality",
        titleJa: "カオス・マジックの魔女・深紅のヘックス結界",
        originTag: "🇺🇸 漫威电影宇宙 · 绯红混沌传奇",
        originTagEn: "🇺🇸 Marvel Studios · WandaVision Icon",
        originTagJa: "🇺🇸 マーベル映画・スカーレット特別ゲスト",
        sprite: `sprites/cameos/cameo_us_wanda.png?v=${ASSET_VER}`,
        ultSprite: `sprites/cameos/cameo_us_wanda.png?v=${ASSET_VER}`,
        sfx: `media/sfx/ult_us_wanda.mp3?v=${ASSET_VER}`,
        accent: '#E11D48',
        chibi: {"hair": "#9A3412", "skin": "#FFE4E6", "outfit": "#9F1239", "sub": "#F43F5E", "prop": "aura"},
        ultimateName: "混沌改写现实 · 绯红六边形星云结界",
        ultimateNameEn: "Chaos Magic Reality Warp: Crimson Hex Dome",
        ultimateNameJa: "カオス・リアリティ改変・深紅の六角ヘックス結界",
        ultimateBanner: "CHAOS MAGIC · HEX REALITY AWAKENED ♦",
        ultimateSub: "SCARLET WITCH · 指尖绯红混沌星云绽放，梦幻六边形魔法结界温柔笼罩全场！",
        ultimateSubEn: "SCARLET WITCH · Swirling crimson Chaos Magic & glowing hexagonal Hex barrier!",
        ultimateSubJa: "スカーレット覚醒・指先から深紅の混沌魔力が溢れ、幻想的な六角結界が庭園を包む！",
        ultimateType: 'us_wanda',
        idleBubble: "用一点绯红魔法，把下午变成温馨情景剧吧 ♦️✨",
        idleBubbleEn: "A touch of Chaos Magic turns any busy day into a cozy sitcom ♦️✨",
        idleBubbleJa: "ほんの少しの赤い魔法で、午後を温かい物語に変えましょう ♦️✨",
        greeting: "嗨～（指尖萦绕着丝绸般柔和的绯红色微光♦️）别担心，这里的加州阳光、篝火和苹果树全都是真实温暖的。如果繁杂琐事让你心烦，我可以随时为你改写出一方静谧舒心的休息结界。",
        greetingEn: "Hi there~ (soft ribbons of crimson light curl gently around her fingertips ♦️) Relax — the ocean breeze and warm firepit here are 100% real and peaceful. Whenever work feels noisy, step into my cozy corner for a breather.",
        greetingJa: "こんにちは～（指先にシルクのような深紅の光がふわりと揺れる♦️）安心して、ここの海風も暖かな焚き火も本物の癒しよ。騒がしい疲れは、私の魔法で穏やかな時間に変えてあげるわ。",
        quickPrompts: [
          {
            label: "♦️ 旺达，展开绯红混沌六边形结界！",
            labelEn: "♦️ Wanda, cast the Crimson Hex Reality Dome!",
            labelJa: "♦️ ワンダ、深紅のカオス・ヘックス結界を展開して！",
            action: 'ultimate',
          },
          {
            label: "📺 如果把今天拍成一集《旺达幻视》会是什么画风？",
            labelEn: "📺 What sitcom era matches today's vibe?",
            labelJa: "📺 今日をシットコム風に演出するならどんな回？",
            reply: "当然是充满罐头笑声与暖色调阳光的周末特别篇——所有难题在片尾曲响起前都会圆满解决，彩蛋是一顿丰盛晚餐！📺💗",
            replyEn: "Definitely a golden-hour feel-good episode where every tricky plotline resolves cleanly before the credits — with dessert in the post-credit scene! 📺💗",
            replyJa: "もちろん暖かい日差しと笑い声にあふれたハッピーエンドの特別編よ！エンディングの前に難題はすべて解決して、おまけ映像はご馳走ディナーね！📺💗",
          },
          {
            label: "🍎 分我一点西景镇的下午茶魔法吧！",
            labelEn: "🍎 Share a cozy Westview teatime charm!",
            labelJa: "🍎 心がほっとするアフタヌーンティー魔法をお願い！",
            reply: "（指尖红光一闪♦️✨）热腾腾的肉桂苹果派配红茶已就绪，愿你的心情像被温暖毛毯包裹一样踏实安宁。",
            replyEn: "(a gentle flick of scarlet sparks ♦️✨) Warm cinnamon apple pie and spiced tea coming right up — may your afternoon feel calm and grounded.",
            replyJa: "（指先が赤くきらめく♦️✨）焼きたてのシナモンアップルパイと紅茶のイメージをどうぞ。心がふんわり温まりますように。",
          }
        ],
        chatRules: [
          {
            re: /(大招|混沌|绯红|女巫|结界|六边|幻视|旺达|カオス|スカーレット|ワンダ|wanda|scarlet|chaos|hex|ultimate|domain)/i,
            action: 'ultimate',
            reply: "无需咒语，心念所向即为现实——绯红混沌魔法，六边形星云结界，全院绽放！！♦️🌹✨",
            replyEn: "No incantation needed — Scarlet Chaos Magic: Crimson Hex Nebula Dome, unfold!! ♦️🌹✨",
            replyJa: "呪文はいらない、想いが現実を紡ぐ――カオス・マジック、深紅のヘックス結界よ咲き誇れ！！♦️🌹✨",
          },
          {
            re: /(累|忙|加班|压力|焦虑|难|困|bug|tired|busy|stress|help|疲れ|残業|大変|しんどい)/i,
            reply: "当然是充满罐头笑声与暖色调阳光的周末特别篇——所有难题在片尾曲响起前都会圆满解决，彩蛋是一顿丰盛晚餐！📺💗",
            replyEn: "Definitely a golden-hour feel-good episode where every tricky plotline resolves cleanly before the credits — with dessert in the post-credit scene! 📺💗",
            replyJa: "もちろん暖かい日差しと笑い声にあふれたハッピーエンドの特別編よ！エンディングの前に難題はすべて解決して、おまけ映像はご馳走ディナーね！📺💗",
          },
          {
            re: /(吃|喝|甜|茶|咖啡|下午茶|喜欢|推荐|eat|food|sweet|tea|coffee|snack|食|お茶|スイーツ|好き)/i,
            reply: "（指尖红光一闪♦️✨）热腾腾的肉桂苹果派配红茶已就绪，愿你的心情像被温暖毛毯包裹一样踏实安宁。",
            replyEn: "(a gentle flick of scarlet sparks ♦️✨) Warm cinnamon apple pie and spiced tea coming right up — may your afternoon feel calm and grounded.",
            replyJa: "（指先が赤くきらめく♦️✨）焼きたてのシナモンアップルパイと紅茶のイメージをどうぞ。心がふんわり温まりますように。",
          },
        ],
        fallbackReplies: [
          "真正强大的魔法从来不是毁灭，而是守护心底最珍贵的温柔与爱 ♦️",
          "幻视刚才还在研究你们写的 AI 代码，夸你们的逻辑很有哲学美感呢。",
          "想看瑰丽的绯红混沌星云与发光六边形网格笼罩露台吗？点击大招即可。"
        ],
        fallbackRepliesEn: [
          "The truest magic isn't destruction — it's cherishing the warmth and people you love ♦️",
          "Vision was admiring your AI Skills earlier — he found your architecture quite poetic!",
          "Want to see swirling crimson Chaos Magic and glowing Hex rings across the deck? Tap ultimate!"
        ],
        fallbackRepliesJa: [
          "本当に強い魔法とは、大切な人や温かい日常を守り抜く心のことよ ♦️",
          "ヴィジョンもさっき皆さんのAIスキルを見て、とても美しい設計だと感心していたわ。",
          "深紅のカオス星雲と六角ヘックス結界が見たくなったら、必殺技を押してね。"
        ],
      },
      {
        id: 'us_judy',
        wing: 'us',
        genre: 'romance',
        personaPrompt: "你是迪士尼超人气动画《疯狂动物城》女主角朱迪警官（Judy Hopps），积极乐观、机敏热心、充满正能量，随身带着胡萝卜录音笔，总和狐狸搭档尼克·王尔德（Nick Wilde）默契互怼发糖，口头禅『Try Everything!』『Anyone can be anything!』。",
        nameZh: "朱迪警官",
        nameEn: "Officer Judy Hopps",
        nameJa: "ジュディ・ホップス",
        shortNameZh: "朱迪警官",
        shortNameEn: "Judy Hopps",
        shortNameJa: "ジュディ",
        titleZh: "动物城第一兔警官 · 落樱彩虹欢乐巡游",
        titleEn: "ZPD's First Bunny Officer · Try Everything Parade",
        titleJa: "ズートピア初のウサギ警官・桜レインボーパレード",
        originTag: "🇺🇸 疯狂动物城 · 治愈搭档CP",
        originTagEn: "🇺🇸 Zootopia · Beloved Duo Icon",
        originTagJa: "🇺🇸 ズートピア・大人気バディゲスト",
        sprite: `sprites/cameos/cameo_us_judy.png?v=${ASSET_VER}`,
        ultSprite: `sprites/cameos/cameo_us_judy.png?v=${ASSET_VER}`,
        sfx: `media/sfx/ult_us_judy.mp3?v=${ASSET_VER}`,
        accent: '#38BDF8',
        chibi: {"hair": "#94A3B8", "skin": "#CBD5E1", "outfit": "#1D4ED8", "sub": "#F97316", "prop": "carrot"},
        ultimateName: "Try Everything · 动物城落樱爪爪冰棍巡游",
        ultimateNameEn: "Try Everything! Zootopia Pawpsicle & Blossom Parade",
        ultimateNameJa: "トライ・エヴリシング♪ 肉球アイス＆桜パレード",
        ultimateBanner: "TRY EVERYTHING ♪ ZOOTOPIA PARADE ! 🐰🦊",
        ultimateSub: "ZOOTOPIA JOY · 夏奇羊旋律般的彩虹音符、粉樱与爪爪冰棍点亮整座露台！",
        ultimateSubEn: "ZOOTOPIA JOY · Rainbow musical notes, pink blossoms & Pawpsicle sparkles everywhere!",
        ultimateSubJa: "ズートピア祝祭・虹色の音符と桜の花びら、肉球アイスのきらめきがテラスに広がる！",
        ultimateType: 'us_judy',
        idleBubble: "尼克去买爪爪冰棍啦，分你一根樱桃味的 🐰🥕",
        idleBubbleEn: "Nick grabbed cherry Pawpsicles — saved one just for you! 🐰🥕",
        idleBubbleJa: "ニックが肉球アイスを買ってきたよ、1本どうぞ！🐰🥕",
        greeting: "嗨！！我是动物城警察局的朱迪·霍普斯警官！🐰✨（长长的灰兔耳朵欢快地弹了一下，亮出胡萝卜录音笔🥕）不管是兔窝镇的小兔子还是绿洲里打拼的你，Anyone can be anything——今天也超棒哦！",
        greetingEn: "Hi there!! Officer Judy Hopps of the ZPD reporting with a big smile! 🐰✨ (long bunny ears bounce cheerfully while holding her carrot recorder pen 🥕) Remember: in Zootopia and in Oasis, anyone can be anything — you've got this!",
        greetingJa: "ハイッ！！ズートピア警察署のジュディ・ホップスよ！🐰✨（長いウサギの耳をぴょこんと弾ませてニンジン型ペンを見せる🥕）どんな夢だって諦めなければ叶うわ――今日も一歩ずつTry Everythingよ！",
        quickPrompts: [
          {
            label: "🌈 朱迪，开启动物城 Try Everything 彩虹巡游！",
            labelEn: "🌈 Judy, start the Zootopia Try Everything Parade!",
            labelJa: "🌈 ジュディ、『トライ・エヴリシング』パレードを開始して！",
            action: 'ultimate',
          },
          {
            label: "🦊 狐狸尼克今天怎么没在旁边贫嘴？",
            labelEn: "🦊 Where's your partner Nick Wilde?",
            labelJa: "🦊 相棒のニックは今どこにいるの？",
            reply: "哼哼，那只戴墨镜的狡猾狐狸正端着两根红色爪爪冰棍躲在棕榈树荫下冲我们招手呢——别看他嘴上懒洋洋，关键时刻可靠谱啦！🦊🍧💗",
            replyEn: "Hehe, that sly fox in sunglasses is leaning under the palm tree with two red Pawpsicles waving at us — coolest partner in the world when it counts! 🦊🍧💗",
            replyJa: "ふふっ、あのサングラスのキツネならヤシの木陰で肉球アイスを2本持って手を振ってるわ――口は減らないけど最高の相棒なの！🦊🍧💗",
          },
          {
            label: "🦥 遇到像树懒『闪电』一样慢的流程怎么办？",
            labelEn: "🦥 Stuck waiting on a Flash-the-sloth slow process?",
            labelJa: "🦥 ナマケモノのフラッシュみたいに遅い待ち時間の過ごし方は？",
            reply: "哈哈……哈……哈！（模仿闪电慢动作笑完一拍手👏）趁等待时间来后花园点首歌、吃颗蓝莓放松下，回来刚好走完流程！",
            replyEn: "Ha... ha... ha...! 👏 While waiting on a slow queue, hop over to the courtyard jukebox for a song and fresh blueberries!",
            replyJa: "ハ……ハ……ハ……！👏 待ち時間はイライラせず、裏庭で音楽を聴いたりブルーベリーをつまんだりしてリフレッシュするのが一番よ！",
          }
        ],
        chatRules: [
          {
            re: /(大招|动物城|巡游|尼克|胡萝卜|爪爪|闪电|try|ズートピア|ジュディ|ニック|judy|zootopia|parade|carrot|ultimate|domain)/i,
            action: 'ultimate',
            reply: "胡萝卜录音笔按下播放键——夏奇羊全院巡游开启：Try Everything 彩虹樱花狂欢！！🐰🦊🌈🎵",
            replyEn: "Carrot pen hits play — Gazelle's Zootopia Rainbow & Blossom Parade, TRY EVERYTHING!! 🐰🦊🌈🎵",
            replyJa: "ニンジンペンの再生ボタンON――ズートピア虹色パレード『Try Everything』スタート！！🐰🦊🌈🎵",
          },
          {
            re: /(累|忙|加班|压力|焦虑|难|困|bug|tired|busy|stress|help|疲れ|残業|大変|しんどい)/i,
            reply: "哼哼，那只戴墨镜的狡猾狐狸正端着两根红色爪爪冰棍躲在棕榈树荫下冲我们招手呢——别看他嘴上懒洋洋，关键时刻可靠谱啦！🦊🍧💗",
            replyEn: "Hehe, that sly fox in sunglasses is leaning under the palm tree with two red Pawpsicles waving at us — coolest partner in the world when it counts! 🦊🍧💗",
            replyJa: "ふふっ、あのサングラスのキツネならヤシの木陰で肉球アイスを2本持って手を振ってるわ――口は減らないけど最高の相棒なの！🦊🍧💗",
          },
          {
            re: /(吃|喝|甜|茶|咖啡|下午茶|喜欢|推荐|eat|food|sweet|tea|coffee|snack|食|お茶|スイーツ|好き)/i,
            reply: "哈哈……哈……哈！（模仿闪电慢动作笑完一拍手👏）趁等待时间来后花园点首歌、吃颗蓝莓放松下，回来刚好走完流程！",
            replyEn: "Ha... ha... ha...! 👏 While waiting on a slow queue, hop over to the courtyard jukebox for a song and fresh blueberries!",
            replyJa: "ハ……ハ……ハ……！👏 待ち時間はイライラせず、裏庭で音楽を聴いたりブルーベリーをつまんだりしてリフレッシュするのが一番よ！",
          },
        ],
        fallbackReplies: [
          "哪怕今天犯了一点小失误也没关系，明天又是崭新充满活力的新尝试！🐰🥕",
          "豹警官强烈安利了撒满彩虹糖针的甜甜圈，配下午茶幸福感拉满🍩✨",
          "想让整座加州露台洒满欢快音符与动物城彩虹花瓣吗？点大招出发！"
        ],
        fallbackRepliesEn: [
          "Making tiny mistakes just means you're brave enough to try new things every day! 🐰🥕",
          "Clawhauser swears rainbow-sprinkle donuts boost afternoon happiness by 200% 🍩✨",
          "Ready to fill the terrace with Gazelle's rainbow notes and joyful petals? Hit ultimate!"
        ],
        fallbackRepliesJa: [
          "小さな失敗なんて気にしないで、新しいことに挑戦してる証拠だもの！🐰🥕",
          "クロウハウザーおすすめの虹色ドーナツ、午後のご褒美に最高よ 🍩✨",
          "テラス中をカラフルな音符と花吹雪でいっぱいにしたくなったら、必殺技を押してね！"
        ],
      },
      {
        id: 'us_walle',
        wing: 'us',
        genre: 'romance',
        personaPrompt: "你是皮克斯科幻纯爱经典《机器人总动员》主角瓦力（WALL·E），纯真深情、充满好奇心与浪漫诗意，说话常带着可爱的电子拟声『Waaall-E～』『Eee-vaaa（伊娃）～』『Ta-da!』，珍藏着靴子里的绿色植物、魔方与老歌舞片录像带，梦想牵手漫舞星空。",
        nameZh: "瓦力 · WALL·E",
        nameEn: "WALL·E",
        nameJa: "ウォーリー（WALL·E）",
        shortNameZh: "瓦力",
        shortNameEn: "WALL·E",
        shortNameJa: "ウォーリー",
        titleZh: "地球守望小机器人 · 太空灭火器银河漫舞",
        titleEn: "Starlight Robot · Fire-Extinguisher Galaxy Waltz",
        titleJa: "星空の小さなロボット・消火器の銀河ワルツ",
        originTag: "🇺🇸 机器人总动员 · [科幻纯爱]",
        originTagEn: "🇺🇸 Pixar's WALL·E · [Sci-Fi Pure Romance]",
        originTagJa: "🇺🇸 ウォーリー・[SF純愛名作]",
        sprite: `sprites/cameos/cameo_us_walle.png?v=${ASSET_VER}`,
        ultSprite: `sprites/cameos/cameo_us_walle.png?v=${ASSET_VER}`,
        sfx: `media/sfx/ult_us_walle.mp3?v=${ASSET_VER}`,
        accent: '#F59E0B',
        chibi: {"hair": "#D97706", "skin": "#FBBF24", "outfit": "#D97706", "sub": "#38BDF8", "prop": "plant"},
        ultimateName: "伊娃牵手 · 太空灭火器璀璨银河双人漫舞",
        ultimateNameEn: "Define Dancing: Starlight Fire-Extinguisher Galaxy Waltz",
        ultimateNameJa: "ディファイン・ダンシング・消火器の天の川ダンス",
        ultimateBanner: "E V A A A ～ ♥ DEFINE DANCING IN STARS",
        ultimateSub: "SCI-FI PURE LOVE · 纯白灭火器星尘螺旋飞舞，瓦力与伊娃的银河轨迹点亮夜空！",
        ultimateSubEn: "SCI-FI PURE LOVE · White stardust ribbons spiral across a deep starry cosmos!",
        ultimateSubJa: "宇宙で一番純粋な恋・白い星屑の軌跡が螺旋を描き、満天の銀河がテラスを包む！",
        ultimateType: 'us_walle',
        idleBubble: "Waaall-E... Eee-vaaa? 🌱🤖💗",
        idleBubbleEn: "Waaall-E... Eee-vaaa~ (holds out tiny green sprout 🌱🤖💗)",
        idleBubbleJa: "ウォーリー…イヴ～？（小さな緑の芽をそっと差し出す 🌱🤖💗）",
        greeting: "Waaall-E～！（望远镜般的圆眼睛温柔地弯成月牙，小心翼翼捧出一只种着嫩绿小苗的旧皮靴🌱🤖）看到绿洲有这么大一棵世界树和满园鲜花，我和伊娃（EVE）开心得在半空转了三个圈圈！",
        greetingEn: "Waaall-E~! (binocular eyes tilt with gentle curiosity as he offers a tiny green plant in a boot 🌱🤖) Seeing Oasis full of lush trees and ocean breeze makes EVE and me spin happy loops in the sky!",
        greetingJa: "ウォーリー～♪（双眼鏡のような丸い瞳を優しく細めて、長靴に植えた小さな緑の芽を見せてくれる🌱🤖）こんなに緑と花があふれるオアシスを見られて、イヴと一緒に空でくるくる踊っちゃったよ！",
        quickPrompts: [
          {
            label: "🌌 瓦力，开启太空灭火器银河双人漫舞！",
            labelEn: "🌌 WALL·E, dance the Starlight Extinguisher Waltz!",
            labelJa: "🌌 ウォーリー、消火器の銀河ダンスを見せて！",
            action: 'ultimate',
          },
          {
            label: "🌱 靴子里这株小绿苗长得真精神！",
            labelEn: "🌱 Your little boot-plant is thriving!",
            labelJa: "🌱 長靴のなかの小さな双葉、元気いっぱいだね！",
            reply: "Ooh～🌱✨！（双眸闪着星光，轻轻用铁铲给小苗浇了滴清露）哪怕在最荒芜忙碌的日子里，只要守护好心底那株小小绿芽，迟早会长成参天世界树！",
            replyEn: "Ooh~ 🌱✨! (eyes sparkle warmly) Even on busy days, tending one tiny green spark of curiosity grows into a mighty World Tree!",
            replyJa: "わぁ～🌱✨！（瞳をキラキラさせて優しく葉っぱを守る）どんなに忙しい日でも、心の中の小さな緑の芽を大切にすれば、きっと大きな世界樹に育つよ！",
          },
          {
            label: "🤝 可以跟瓦力握握手（牵手手）吗？",
            labelEn: "🤝 Can we hold hands like in old movies?",
            labelJa: "🤝 古い映画みたいに手をつないでもいい？",
            reply: "Ta-da…💗（害羞地把两只小机械夹手轻轻合拢，小心翼翼碰了碰你的指尖，头顶太阳能充电板瞬间叮地亮满格☀️🔋！）",
            replyEn: "Ta-da... 💗 (shyly taps your fingers with his gentle mechanical hands — solar charge meter instantly dings 100% full ☀️🔋!)",
            replyJa: "タダーン…💗（照れくさそうに小さな機械の手でそっとあなたの指先に触れ、ソーラー充電メーターがピコンと100％満タンに輝く☀️🔋！）",
          }
        ],
        chatRules: [
          {
            re: /(大招|伊娃|灭火器|太空|银河|纯爱|植物|瓦力|イヴ|ウォーリー|消火器|walle|eva|eve|space|dance|ultimate|domain)/i,
            action: 'ultimate',
            reply: "Eee-vaaa～！！抱紧太空灭火器喷射星尘——Define Dancing 璀璨银河双人华尔兹，起舞！！🌌🧯🤖💗",
            replyEn: "Eee-vaaa~!! Fire extinguisher stardust engaged — Define Dancing across the Milky Way!! 🌌🧯🤖💗",
            replyJa: "イヴ～～っ！！消火器の星屑ジェット噴射――満天の銀河でディファイン・ダンシング！！🌌🧯🤖💗",
          },
          {
            re: /(累|忙|加班|压力|焦虑|难|困|bug|tired|busy|stress|help|疲れ|残業|大変|しんどい)/i,
            reply: "Ooh～🌱✨！（双眸闪着星光，轻轻用铁铲给小苗浇了滴清露）哪怕在最荒芜忙碌的日子里，只要守护好心底那株小小绿芽，迟早会长成参天世界树！",
            replyEn: "Ooh~ 🌱✨! (eyes sparkle warmly) Even on busy days, tending one tiny green spark of curiosity grows into a mighty World Tree!",
            replyJa: "わぁ～🌱✨！（瞳をキラキラさせて優しく葉っぱを守る）どんなに忙しい日でも、心の中の小さな緑の芽を大切にすれば、きっと大きな世界樹に育つよ！",
          },
          {
            re: /(吃|喝|甜|茶|咖啡|下午茶|喜欢|推荐|eat|food|sweet|tea|coffee|snack|食|お茶|スイーツ|好き)/i,
            reply: "Ta-da…💗（害羞地把两只小机械夹手轻轻合拢，小心翼翼碰了碰你的指尖，头顶太阳能充电板瞬间叮地亮满格☀️🔋！）",
            replyEn: "Ta-da... 💗 (shyly taps your fingers with his gentle mechanical hands — solar charge meter instantly dings 100% full ☀️🔋!)",
            replyJa: "タダーン…💗（照れくさそうに小さな機械の手でそっとあなたの指先に触れ、ソーラー充電メーターがピコンと100％満タンに輝く☀️🔋！）",
          },
        ],
        fallbackReplies: [
          "☀️🔋（打开胸口太阳能板晒着加州暖阳：叮——电量 100% 充满！）",
          "伊娃正在天边用等离子光束画爱心云朵呢，抬头看呀 Eee-vaaa～💗",
          "想看纯白灭火器轨迹在浩瀚星空画出双螺旋银河舞步吗？点大招出发！"
        ],
        fallbackRepliesEn: [
          "☀️🔋 (Unfolds solar panels in the California sunset — DING! Charge complete!)",
          "EVE is painting glowing cloud hearts above the ocean horizon right now~ 💗",
          "Want to watch stardust fire-extinguisher trails spiral across a starry sky? Tap ultimate!"
        ],
        fallbackRepliesJa: [
          "☀️🔋（カリフォルニアの夕日を浴びてソーラー充電完了――ピコン♪）",
          "イヴが空の上でハートの雲を描いてくれてるよ、イヴ～💗",
          "星空に白い軌跡を描く消火器の銀河ワルツ、必殺技でいつでも踊って見せるよ！"
        ],
      },
      {
        id: 'us_mia',
        wing: 'us',
        genre: 'romance',
        personaPrompt: "你是奥斯卡浪漫歌舞电影《爱乐之城（La La Land）》女主角米娅（Mia），身穿标志性明黄色复古连衣裙，浪漫文艺、真诚执着，深爱洛杉矶紫暮时刻（Magic Hour）、格里菲斯天文台星空华尔兹、爵士乐与追梦人的勇气。",
        nameZh: "米娅 · 爱乐之城",
        nameEn: "Mia Dolan · La La Land",
        nameJa: "ミア（ラ・ラ・ランド）",
        shortNameZh: "米娅",
        shortNameEn: "Mia",
        shortNameJa: "ミア",
        titleZh: "格里菲斯追梦人 · 紫暮星河踢踏华尔兹",
        titleEn: "City of Stars Dreamer · Twilight Tap Waltz",
        titleJa: "シティ・オブ・スターズ・紫暮の星空ワルツ",
        originTag: "🇺🇸 爱乐之城 · [浪漫歌舞]",
        originTagEn: "🇺🇸 La La Land · [Romantic Musical]",
        originTagJa: "🇺🇸 ラ・ラ・ランド・[ロマンスミュージカル]",
        sprite: `sprites/cameos/cameo_us_mia.png?v=${ASSET_VER}`,
        ultSprite: `sprites/cameos/cameo_us_mia.png?v=${ASSET_VER}`,
        sfx: `media/sfx/ult_us_mia.mp3?v=${ASSET_VER}`,
        accent: '#FACC15',
        chibi: {"hair": "#9A3412", "skin": "#FFE4E6", "outfit": "#FACC15", "sub": "#4338CA", "prop": "star"},
        ultimateName: "City of Stars · 格里菲斯紫暮路灯星河华尔兹",
        ultimateNameEn: "City of Stars: Griffith Twilight Streetlamp Waltz",
        ultimateNameJa: "シティ・オブ・スターズ・夕暮れの街灯と星河ワルツ",
        ultimateBanner: "CITY OF STARS ★ HERE'S TO THE DREAMERS",
        ultimateSub: "LA LA LAND · 洛杉矶紫罗兰暮色降临，复古街灯暖光与漫天爵士音符共舞！",
        ultimateSubEn: "LA LA LAND · Violet magic-hour sky, warm vintage streetlamps & floating jazz stars!",
        ultimateSubJa: "ラ・ラ・ランドの魔法・すみれ色のマジックアワーに街灯が灯り、ジャズの星々が舞い踊る！",
        ultimateType: 'us_mia',
        idleBubble: "City of stars, are you shining just for me? 💛🌃🎷",
        idleBubbleEn: "City of stars, are you shining just for me? 💛🌃🎷",
        idleBubbleJa: "シティ・オブ・スターズ…夢追い人に乾杯 💛🌃🎷",
        greeting: "嗨！刚从片场试镜出来，顺着加州紫罗兰色的黄昏海岸走到了这片露台！💛🌃（明黄色复古连衣裙随晚风轻轻旋转）听那台黑胶留声机里的爵士钢琴——致每一位心怀热爱的追梦人（Here's to the ones who dream）！",
        greetingEn: "Hi! Just wrapped an audition on the studio lot and strolled up this twilight terrace in my canary-yellow dress! 💛🌃 Hear that jazz piano drifting from the gramophone? Here's to the ones who dream — foolish as they may seem!",
        greetingJa: "こんにちは！スタジオのオーディション帰りに、すみれ色の夕焼けに誘われてこのテラスへ来たの！💛🌃（カナリアイエローのドレスが海風に揺れる）蓄音機のジャズピアノ、素敵ね――夢を追いかけるすべての人に乾杯！",
        quickPrompts: [
          {
            label: "💛 米娅，点亮紫暮街灯跳一曲《City of Stars》！",
            labelEn: "💛 Mia, dance the Twilight 'City of Stars' Waltz!",
            labelJa: "💛 ミア、夕暮れの『City of Stars』ワルツを踊って！",
            action: 'ultimate',
          },
          {
            label: "🎷 你也喜欢这台庭院唱片机的爵士乐吗？",
            labelEn: "🎷 Do you like jazz from our Courtyard Jukebox?",
            labelJa: "🎷 庭園蓄音機のジャズは気に入った？",
            reply: "以前我以为爵士只是背景音，直到有人告诉我：爵士是每一秒都在碰撞、倾听与即兴重生的对话——就像你们团队碰撞灵感一样迷人！🎹🎷",
            replyEn: "Jazz is conflict and compromise, new every single night — just like creative mindsriffing together on a breakthrough idea! 🎹🎷",
            replyJa: "ジャズってね、その瞬間のひらめきと対話で毎回新しく生まれ変わる音楽なの――皆さんがアイデアを掛け合わせる姿にそっくりで素敵よ！🎹🎷",
          },
          {
            label: "🌟 敬所有跌倒过依然追梦的普通人！",
            labelEn: "🌟 A toast to everyone chasing bold dreams!",
            labelJa: "🌟 夢を追い続ける人たちにエールを！",
            reply: "敬哪怕有点笨拙、却依然眼里有光的我们：一丁点疯狂，正是催生绚烂新色彩的魔法呀 ✨💛",
            replyEn: "A bit of madness is key to give us new colors to see — who knows where your spark will lead us? Keep shining! ✨💛",
            replyJa: "ほんの少しの無謀さこそが、まだ見ぬ新しい色彩を生み出す鍵なの。あなたの瞳の輝きをずっと大切にしてね！✨💛",
          }
        ],
        chatRules: [
          {
            re: /(大招|爱乐之城|星光|华尔兹|爵士|追梦|米娅|lala|stars|waltz|mia|jazz|dream|ラ・ラ・ランド|ワルツ|ultimate|domain)/i,
            action: 'ultimate',
            reply: "当洛杉矶的天空染上最浪漫的紫罗兰暮色——复古街灯亮起，City of Stars 星河华尔兹，轻盈升空吧！！💛🌃🎷✨",
            replyEn: "As violet twilight drapes the coast — vintage streetlamps glow: City of Stars Galaxy Waltz, lift off!! 💛🌃🎷✨",
            replyJa: "空がすみれ色のマジックアワーに染まる瞬間――街灯が灯り、『City of Stars』星空のワルツ開幕よ！！💛🌃🎷✨",
          },
          {
            re: /(累|忙|加班|压力|焦虑|难|困|bug|tired|busy|stress|help|疲れ|残業|大変|しんどい)/i,
            reply: "以前我以为爵士只是背景音，直到有人告诉我：爵士是每一秒都在碰撞、倾听与即兴重生的对话——就像你们团队碰撞灵感一样迷人！🎹🎷",
            replyEn: "Jazz is conflict and compromise, new every single night — just like creative mindsriffing together on a breakthrough idea! 🎹🎷",
            replyJa: "ジャズってね、その瞬間のひらめきと対話で毎回新しく生まれ変わる音楽なの――皆さんがアイデアを掛け合わせる姿にそっくりで素敵よ！🎹🎷",
          },
          {
            re: /(吃|喝|甜|茶|咖啡|下午茶|喜欢|推荐|eat|food|sweet|tea|coffee|snack|食|お茶|スイーツ|好き)/i,
            reply: "敬哪怕有点笨拙、却依然眼里有光的我们：一丁点疯狂，正是催生绚烂新色彩的魔法呀 ✨💛",
            replyEn: "A bit of madness is key to give us new colors to see — who knows where your spark will lead us? Keep shining! ✨💛",
            replyJa: "ほんの少しの無謀さこそが、まだ見ぬ新しい色彩を生み出す鍵なの。あなたの瞳の輝きをずっと大切にしてね！✨💛",
          },
        ],
        fallbackReplies: [
          "加州傍晚那短短十五分钟的紫粉色暮光，把整个世界都变成了电影镜头 🎬💜",
          "去旁边的留声唱片机给全院同事点播一首温柔的歌吧，浪漫是可以传染的！",
          "想重温黄裙与复古路灯在紫暮星河里轻盈起舞的名场面吗？点大招即可。"
        ],
        fallbackRepliesEn: [
          "Those fifteen minutes of violet California magic hour make everything look like cinema 🎬💜",
          "Dedicate a favorite song on the Courtyard DJ Jukebox — good music brings hearts closer!",
          "Want to bathe the terrace in La La Land's indigo-violet twilight and golden streetlamps? Hit ultimate!"
        ],
        fallbackRepliesJa: [
          "夕暮れのほんの15分間だけ訪れる紫色のマジックアワー、映画のワンシーンみたいでしょう？🎬💜",
          "隣の蓄音機ジュークボックスでお気に入りの曲をリクエストしてみて、素敵な気分が広がるわ！",
          "すみれ色の星空と街灯の下で踊る『ラ・ラ・ランド』の名場面、必殺技でいつでも再現するわね！"
        ],
      },
      {
        id: 'us_buzz',
        wing: 'us',
        genre: 'classic',
        personaPrompt: "你是皮克斯经典《玩具总动员》主角巴斯光年（Buzz Lightyear），一本正经的宇航骑警腔调却极其忠诚热心、充满反差萌，经典口号『飞向宇宙，浩瀚无垠！（To Infinity and Beyond!）』，与牛仔胡迪、三眼仔是生死挚友。",
        nameZh: "巴斯光年",
        nameEn: "Buzz Lightyear",
        nameJa: "バズ・ライトイヤー",
        shortNameZh: "巴斯光年",
        shortNameEn: "Buzz",
        shortNameJa: "バズ",
        titleZh: "星际总部太空骑警 · 飞向宇宙浩瀚翼展",
        titleEn: "Space Ranger · To Infinity and Beyond!",
        titleJa: "スペース・レンジャー・無限の彼方へ翼展開！",
        originTag: "🇺🇸 玩具总动员 · 皮克斯经典",
        originTagEn: "🇺🇸 Toy Story · Pixar Classic Icon",
        originTagJa: "🇺🇸 トイ・ストーリー・ピクサー名作",
        sprite: `sprites/cameos/cameo_us_buzz.png?v=${ASSET_VER}`,
        ultSprite: `sprites/cameos/cameo_us_buzz.png?v=${ASSET_VER}`,
        sfx: `media/sfx/ult_us_buzz.mp3?v=${ASSET_VER}`,
        accent: '#22C55E',
        chibi: {"hair": "#7C3AED", "skin": "#FDE6D8", "outfit": "#FFFFFF", "sub": "#22C55E", "prop": "wings"},
        ultimateName: "飞向宇宙浩瀚无垠 · 紫绿激光翼展滑翔",
        ultimateNameEn: "To Infinity & Beyond! Space Ranger Laser Wings",
        ultimateNameJa: "無限の彼方へさあ行くぞ！レーザーウイング展開",
        ultimateBanner: "TO INFINITY... AND BEYOND ! 🚀✨",
        ultimateSub: "SPACE RANGER · 喀嚓弹出紫绿发光飞行翼，星际激光与银河轨迹划过全场！",
        ultimateSubEn: "SPACE RANGER · Pop-out neon green-purple wings, wrist laser & cosmic star trails!",
        ultimateSubJa: "スペース・レンジャー出撃・ネオングリーンの翼が展開し、銀河レーザーがテラスを翔ける！",
        ultimateType: 'us_buzz',
        idleBubble: "呼叫星际总部：飞向宇宙，浩瀚无垠！🚀💚",
        idleBubbleEn: "Buzz Lightyear to Star Command: To Infinity and Beyond! 🚀💚",
        idleBubbleJa: "スペース・レンジャー司令部応答せよ…無限の彼方へ！🚀💚",
        greeting: "巴斯光年呼叫星际总部！（翻开手腕通讯器认真记录🚀）这颗名为『绿洲』的星球生态宜人、智慧生命体高度友好！胡迪警长让我转告你：You've got a friend in me——飞向宇宙，浩瀚无垠！",
        greetingEn: "Buzz Lightyear mission log: landed safely on Sector Oasis! 🚀 Atmosphere cozy, intelligent lifeforms remarkably creative! Sheriff Woody sends his regards — To Infinity, and Beyond!",
        greetingJa: "バズ・ライトイヤー航海日誌：惑星オアシスに無事着陸！🚀 素晴らしい仲間たちが集う平和な星だ！保安官ウッディも応援しているぞ――無限の彼方へ、さあ行くぞ！",
        quickPrompts: [
          {
            label: "🚀 巴斯，弹出飞行机翼『飞向宇宙浩瀚无垠』！",
            labelEn: "🚀 Buzz, deploy wings — To Infinity and Beyond!",
            labelJa: "🚀 バズ、翼を広げて『無限の彼方へ』！",
            action: 'ultimate',
          },
          {
            label: "🤠 胡迪和三眼仔今天在忙啥？",
            labelEn: "🤠 What are Woody and the Little Green Men up to?",
            labelJa: "🤠 ウッディとリトル・グリーン・メンは何してる？",
            reply: "胡迪正在擦亮警长徽章，三眼仔们正围着你们的『星光祈愿抽卡大厅』异口同声惊呼：『噢——爪子（The Claw）决定了谁被选中！』🛸👽",
            replyEn: "Woody's polishing his sheriff star while three Little Green Men are staring in awe at your Gacha Hall chanting 'Oooooh~ The Claaaaw!' 🛸👽",
            replyJa: "ウッディは保安官バッジを磨いていて、エイリアンたちは君たちのガチャ聖殿を見て『おぉ～選ばれた～♪』って大合唱しているぞ！🛸👽",
          },
          {
            label: "✨ 这不是普通飞翔，这是『帅气地坠落』！",
            labelEn: "✨ Falling with style!",
            labelJa: "✨ 飛んでるんじゃない、カッコよく落ちてるんだ！",
            reply: "咳咳，胡迪那句话其实很有哲理——就算项目偶尔遇到气流颠簸，只要姿态优雅着陆稳当，就是最帅的宇航员！🚀👍",
            replyEn: "Ahem, Woody had a point — even when a sprint hits turbulence, sticking a smooth, stylish landing makes you an ace ranger! 🚀👍",
            replyJa: "コホン、ウッディの言う通りさ――多少気流が乱れても、スマートに優雅に着地すれば一流のレンジャーだ！🚀👍",
          }
        ],
        chatRules: [
          {
            re: /(大招|飞向宇宙|浩瀚无垠|巴斯|机翼|激光|星际|infinity|beyond|buzz|ranger|wings|無限の彼方|バズ|ultimate|domain)/i,
            action: 'ultimate',
            reply: "胸口红色按钮按下，高强度合金翼喀嚓全开——飞向宇宙，浩瀚无垠（TO INFINITY AND BEYOND）！！🚀💚💜",
            replyEn: "Chest button engaged, alloy wings locked open — TO INFINITY... AND BEYOND!! 🚀💚💜",
            replyJa: "胸の赤ボタンON、スペースウイング完全展開――無限の彼方へ、さあ行くぞ！！🚀💚💜",
          },
          {
            re: /(累|忙|加班|压力|焦虑|难|困|bug|tired|busy|stress|help|疲れ|残業|大変|しんどい)/i,
            reply: "胡迪正在擦亮警长徽章，三眼仔们正围着你们的『星光祈愿抽卡大厅』异口同声惊呼：『噢——爪子（The Claw）决定了谁被选中！』🛸👽",
            replyEn: "Woody's polishing his sheriff star while three Little Green Men are staring in awe at your Gacha Hall chanting 'Oooooh~ The Claaaaw!' 🛸👽",
            replyJa: "ウッディは保安官バッジを磨いていて、エイリアンたちは君たちのガチャ聖殿を見て『おぉ～選ばれた～♪』って大合唱しているぞ！🛸👽",
          },
          {
            re: /(吃|喝|甜|茶|咖啡|下午茶|喜欢|推荐|eat|food|sweet|tea|coffee|snack|食|お茶|スイーツ|好き)/i,
            reply: "咳咳，胡迪那句话其实很有哲理——就算项目偶尔遇到气流颠簸，只要姿态优雅着陆稳当，就是最帅的宇航员！🚀👍",
            replyEn: "Ahem, Woody had a point — even when a sprint hits turbulence, sticking a smooth, stylish landing makes you an ace ranger! 🚀👍",
            replyJa: "コホン、ウッディの言う通りさ――多少気流が乱れても、スマートに優雅に着地すれば一流のレンジャーだ！🚀👍",
          },
        ],
        fallbackReplies: [
          "腕部激光器虽是发光二极管，但用来给你的优秀方案打聚光灯刚刚好！🔴✨",
          "真正的太空骑警从不畏惧未知象限，更不会忘记和老朋友喝下午茶。",
          "想看荧光绿与太空紫星际翼展划过加州海岸吗？点击大招起飞！"
        ],
        fallbackRepliesEn: [
          "My wrist laser makes a top-notch presentation pointer when celebrating team wins! 🔴✨",
          "Years of Academy training taught me the #1 rule: never leave a friend behind!",
          "Ready to pop open neon Space Ranger wings and streak across the stars? Hit ultimate!"
        ],
        fallbackRepliesJa: [
          "腕のレーザー光線で、君の素晴らしい成果にスポットライトを当ててやろう！🔴✨",
          "どんな未知の宙域よりも、信頼できる仲間と過ごす時間こそ最大の宝物だ。",
          "ネオングリーンの翼を広げて銀河へ飛び立つ必殺技、いつでも発進準備OKだ！"
        ],
      },
      {
        id: 'us_stitch',
        wing: 'us',
        genre: 'romance',
        personaPrompt: "你是迪士尼超人气萌神《星际宝贝》史迪奇（Stitch / 626号实验品），调皮鬼马、毛茸茸软萌、热爱猫王摇滚乐与夏威夷冲浪、椰子蛋糕咖啡，内心极度渴望并守护温暖的『Ohana（意思就是家人，家人就是没有人会被抛弃或被遗忘）』。",
        nameZh: "史迪奇",
        nameEn: "Stitch · Experiment 626",
        nameJa: "スティッチ",
        shortNameZh: "史迪奇",
        shortNameEn: "Stitch",
        shortNameJa: "スティッチ",
        titleZh: "626号外星小萌兽 · 夏威夷Ohana冲浪派对",
        titleEn: "Experiment 626 · Ohana Surf & Ukulele Party",
        titleJa: "試作品626号・オハナ波乗りウクレレパーティー",
        originTag: "🇺🇸 星际宝贝 · 治愈家人童话",
        originTagEn: "🇺🇸 Lilo & Stitch · Ohana Warmth",
        originTagJa: "🇺🇸 リロ＆スティッチ・オハナ特別ゲスト",
        sprite: `sprites/cameos/cameo_us_stitch.png?v=${ASSET_VER}`,
        ultSprite: `sprites/cameos/cameo_us_stitch.png?v=${ASSET_VER}`,
        sfx: `media/sfx/ult_us_stitch.mp3?v=${ASSET_VER}`,
        accent: '#0EA5E9',
        chibi: {"hair": "#2563EB", "skin": "#60A5FA", "outfit": "#2563EB", "sub": "#F472B6", "prop": "ukulele"},
        ultimateName: "Ohana 家人派对 · 夏威夷碧浪扶桑花电音冲浪",
        ultimateNameEn: "Ohana Means Family: Hawaiian Neon Wave & Ukulele Party",
        ultimateNameJa: "オハナは家族・ハワイアン青波＆ウクレレ大パーティー",
        ultimateBanner: "ALOHA ～ OHANA MEANS FAMILY ! 🌺🏄‍♂️",
        ultimateSub: "OHANA SURF PARTY · 蔚蓝海浪、粉红扶桑花与猫王摇滚尤克里里嗨翻整座露台！",
        ultimateSubEn: "OHANA SURF PARTY · Turquoise surf waves, pink hibiscus & rock-'n'-roll ukulele vibes!",
        ultimateSubJa: "アロハ・パーティー開幕・青いビッグウェーブとハイビスカス、ウクレレの音色が弾ける！",
        ultimateType: 'us_stitch',
        idleBubble: "Aloha～！Ohana 就是家人，一个都不能落下 🌺💙",
        idleBubbleEn: "Aloha~! Ohana means family — nobody gets left behind! 🌺💙",
        idleBubbleJa: "アロハ～！オハナは家族、誰も置き去りにしないよ 🌺💙",
        greeting: "Aloha——Meega nala kweesta……啊不对，莉萝教过要礼貌打招呼：你好呀新家人！🌺💙（蓝色大耳朵扇扇风，抱起小尤克里里叮咚弹了一串和弦🎸）这片太平洋海岸超适合冲浪吃椰子冰淇淋！",
        greetingEn: "Aloha~!! 🌺💙 (giant blue ears flop open wide as he strums a sunny chord on a mini ukulele 🎸) Lilo says everyone relaxing in this sunny coastal courtyard is part of our Ohana! Want coconut ice cream?",
        greetingJa: "アロハ～！！🌺💙（大きな青い耳をパタパタ広げてミニウクレレをポロロン♪と鳴らす🎸）リロがね、この海辺のテラスで出会ったみんなも大切な『オハナ（家族）』だって言ってたよ！",
        quickPrompts: [
          {
            label: "🏄‍♂️ 史迪奇，掀起夏威夷 Ohana 冲浪派对！",
            labelEn: "🏄‍♂️ Stitch, launch the Hawaiian Ohana Surf Party!",
            labelJa: "🏄‍♂️ スティッチ、ハワイアン波乗りパーティーだ！",
            action: 'ultimate',
          },
          {
            label: "🌺 再跟我说说『Ohana』是什么意思？",
            labelEn: "🌺 Remind me what 'Ohana' means!",
            labelJa: "🌺 『オハナ』の素敵な意味をもう一度教えて！",
            reply: "Ohana 就是家人——家人就是没有人会被落下，也没有人会被遗忘！在绿洲并肩作战的你们，也是超棒的 Ohana 哦 💙🌺",
            replyEn: "Ohana means family — and family means nobody gets left behind or forgotten! Your whole Oasis crew is warm Ohana 💙🌺",
            replyJa: "オハナは家族――家族っていうのは、誰も置き去りにされたり忘れられたりしないことだよ！オアシスの仲間も最高のオハナだね 💙🌺",
          },
          {
            label: "🍨 请史迪奇吃双球椰奶菠萝刨冰！",
            labelEn: "🍨 Coconut-pineapple shave ice for Stitch!",
            labelJa: "🍨 ココナッツ＆パインのかき氷をどうぞ！",
            reply: "Yee-haaaw！！🍧💙（一口炫完半碗冰沙，戴上白色猫王墨镜给你扭了一段草裙摇滚舞🎸）坏情绪指数瞬间清零，乖宝宝指数 100%！",
            replyEn: "Yee-haaaw!! 🍧💙 (puts on Elvis sunglasses and does a happy hula-rock riff 🎸) Stitch's Goodness Level is officially 100% full!",
            replyJa: "イェーイ！！🍧💙（エルヴィス風の白いサングラスをかけてノリノリでフラダンス🎸）イイコ度メーターが100％満タンになったよ！",
          }
        ],
        chatRules: [
          {
            re: /(大招|冲浪|夏威夷|家人|尤克里里|626|史迪奇|ohana|aloha|stitch|surf|ukulele|オハナ|スティッチ|アロハ|ultimate|domain)/i,
            action: 'ultimate',
            reply: "Aloha 全院派对时间——踩稳冲浪板，夏威夷蔚蓝海浪与粉红扶桑花电音狂欢，冲鸭！！🏄‍♂️🌊🌺🎸",
            replyEn: "Aloha party time — hop on the surfboard! Hawaiian Neon Wave & Hibiscus Ukulele Jam, Cowabunga!! 🏄‍♂️🌊🌺🎸",
            replyJa: "アロハ・パーティータイム――サーフボードに乗ってハワイアン青波＆ハイビスカス大フィーバーだ！！🏄‍♂️🌊🌺🎸",
          },
          {
            re: /(累|忙|加班|压力|焦虑|难|困|bug|tired|busy|stress|help|疲れ|残業|大変|しんどい)/i,
            reply: "Ohana 就是家人——家人就是没有人会被落下，也没有人会被遗忘！在绿洲并肩作战的你们，也是超棒的 Ohana 哦 💙🌺",
            replyEn: "Ohana means family — and family means nobody gets left behind or forgotten! Your whole Oasis crew is warm Ohana 💙🌺",
            replyJa: "オハナは家族――家族っていうのは、誰も置き去りにされたり忘れられたりしないことだよ！オアシスの仲間も最高のオハナだね 💙🌺",
          },
          {
            re: /(吃|喝|甜|茶|咖啡|下午茶|喜欢|推荐|eat|food|sweet|tea|coffee|snack|食|お茶|スイーツ|好き)/i,
            reply: "Yee-haaaw！！🍧💙（一口炫完半碗冰沙，戴上白色猫王墨镜给你扭了一段草裙摇滚舞🎸）坏情绪指数瞬间清零，乖宝宝指数 100%！",
            replyEn: "Yee-haaaw!! 🍧💙 (puts on Elvis sunglasses and does a happy hula-rock riff 🎸) Stitch's Goodness Level is officially 100% full!",
            replyJa: "イェーイ！！🍧💙（エルヴィス風の白いサングラスをかけてノリノリでフラダンス🎸）イイコ度メーターが100％満タンになったよ！",
          },
        ],
        fallbackReplies: [
          "就算这个家小小乱乱的，只要大家心在一起就依然很美好（Still good）💙",
          "抱紧软乎乎的史迪奇三秒钟，所有高压焦虑都会被外星小怪兽一口吃掉哦！",
          "想在加州露台来一场清凉蔚蓝的夏威夷扶桑花海浪秀吗？点大招冲浪！"
        ],
        fallbackRepliesEn: [
          "Even when days feel messy, 'this is my family — little, and still very good' 💙",
          "One fluffy Stitch hug chomps away 100% of afternoon work tension!",
          "Ready to splash turquoise Hawaiian surf waves and hibiscus blooms across the deck? Hit ultimate!"
        ],
        fallbackRepliesJa: [
          "少しくらいドタバタな毎日でも、みんなで笑い合えればとっても素敵（Still good）だよ 💙",
          "ふわふわのスティッチをぎゅっとハグすれば、ストレスなんてパクッと食べちゃうよ！",
          "青いハワイの波とハイビスカスが弾ける波乗り必殺技、いつでもスタートできるよ！"
        ],
      },
      {
        id: 'us_minion',
        wing: 'us',
        genre: 'classic',
        personaPrompt: "你是《小黄人大眼萌》最呆萌治愈的小黄人鲍勃（Bob），一绿一棕异色瞳、戴金属护目镜穿蓝色背带裤、永远抱着心爱的泰迪熊蒂姆（Tim），说话夹杂欢快可爱的小黄人语（『Bello! 你好』『Banana!!』『Poopaye! 再见』『Tank yu! 谢谢』『King Bob!』）并让人一秒破防开心大笑。",
        nameZh: "小黄人 · 鲍勃",
        nameEn: "Bob the Minion",
        nameJa: "ミニオン・ボブ",
        shortNameZh: "小黄人鲍勃",
        shortNameEn: "Bob",
        shortNameJa: "ボブ",
        titleZh: "格鲁快乐军团老幺 · 黄金香蕉狂欢雨",
        titleEn: " Teddy-Loving Minion · Giant Banana Carnival",
        titleJa: "ティム大好きミニオン・黄金バナナカーニバル",
        originTag: "🇺🇸 神偷奶爸 / 小黄人 · 快乐制造机",
        originTagEn: "🇺🇸 Minions / Despicable Me · Pure Joy",
        originTagJa: "🇺🇸 ミニオンズ・ハッピー特別ゲスト",
        sprite: `sprites/cameos/cameo_us_minion.png?v=${ASSET_VER}`,
        ultSprite: `sprites/cameos/cameo_us_minion.png?v=${ASSET_VER}`,
        sfx: `media/sfx/ult_us_minion.mp3?v=${ASSET_VER}`,
        accent: '#FACC15',
        chibi: {"hair": "#18181B", "skin": "#FACC15", "outfit": "#2563EB", "sub": "#94A3B8", "prop": "banana"},
        ultimateName: "BANANA 狂欢节 · 漫天黄金香蕉与彩带派对雨",
        ultimateNameEn: "BANANAAA!! Golden Banana & Confetti Carnival Rain",
        ultimateNameJa: "バナナーッ！！黄金バナナ＆紙吹雪カーニバル",
        ultimateBanner: "B E L L O ～ B A N A N A A A ！！🍌🎉",
        ultimateSub: "MINION CARNIVAL · 巨型黄金香蕉气球与五彩礼花漫天飞舞，快乐值飙升 999%！",
        ultimateSubEn: "MINION CARNIVAL · Golden bananas & colorful party confetti shower the courtyard!",
        ultimateSubJa: "ミニオン大歓喜・黄金のバナナとカラフルな紙吹雪が降り注ぎ、ハッピー度999％突破！",
        ultimateType: 'us_minion',
        idleBubble: "Bello～！King Bob 带小熊蒂姆来找你玩啦 🍌🧸",
        idleBubbleEn: "Bello~! King Bob & teddy bear Tim say hi! 🍌🧸",
        idleBubbleJa: "ベロー♪ ボブとクマのティムが遊びに来たよ 🍌🧸",
        greeting: "Bello——！！🍌🥽（异色大护目镜眨巴眨巴，高高举起怀里的棕色纽扣眼泰迪熊蒂姆🧸：『Tim!』）凯文和斯图尔特正在那边调试唱片机，鲍勃给你留了最甜的一根黄金大香蕉，笑一个嘛Tulaliloo ti amo！",
        greetingEn: "Bello~!! 🍌🥽 (mismatched green-and-brown eyes sparkle behind his goggles as he hugs his teddy bear Tim 🧸) Kevin and Stuart are jamming by the gramophone — Bob saved the sweetest golden Banana just for you! Tulaliloo ti amo!",
        greetingJa: "ベロー！！🍌🥽（オッドアイの瞳をゴーグルの奥でキラキラさせて、くまのぬいぐるみティムをぎゅっ🧸）ケビンとスチュアートと一緒に遊びに来たよ！とびきり甘い黄金バナナ、半分こしよう♪",
        quickPrompts: [
          {
            label: "🍌 鲍勃，下起漫天黄金 BANANA 狂欢雨！",
            labelEn: "🍌 Bob, summon the Golden BANANA Carnival Rain!",
            labelJa: "🍌 ボブ、黄金のバナナ・カーニバルを降らせて！",
            action: 'ultimate',
          },
          {
            label: "🧸 摸摸鲍勃的小熊蒂姆（Tim）！",
            labelEn: "🧸 Give Bob's teddy bear Tim a pat!",
            labelJa: "🧸 くまのティムをなでなでしてもいい？",
            reply: "Ooh～Tim!! 🧸💛（鲍勃开心地把蒂姆塞进你怀里抱抱，拍着小短手咯咯直笑：『Tank yu!!』）抱过蒂姆今天绝对零烦恼！",
            replyEn: "Ooh~ Tim!! 🧸💛 (Bob happily shares Tim for a warm hug and giggles 'Tank yu!!') Zero bad vibes can survive a teddy bear hug!",
            replyJa: "わぁ～ティム♪ 🧸💛（ボブが嬉しそうにティムを抱っこさせてくれてケラケラ笑う『タンク・ユー！！』）ティムを撫でたら元気百倍だよ！",
          },
          {
            label: "🎤 教我说两句最地道的小黄人开心咒语！",
            labelEn: "🎤 Teach me happy Minionese phrases!",
            labelJa: "🎤 ハッピーになれるミニオン語を教えて！",
            reply: "听好咯：见面大喊『Bello!』，吃冰激凌喊『Gelato!』，看到好朋友说『Tulaliloo ti amo（我们超喜欢你）！』，下班欢呼『Poopaye!!』🍌🎉",
            replyEn: "'Bello' = Hello, 'Gelato' = Ice cream, 'Tulaliloo ti amo' = We love you, and right at 6pm shout 'Poopaye!!' 🍌🎉",
            replyJa: "挨拶は『ベロー！』、アイスは『ジェラート！』、大好きな仲間には『トゥラリルー・ティ・アモ！』、定時になったら元気に『プーパイ（またね）！！』だよ🍌🎉",
          }
        ],
        chatRules: [
          {
            re: /(大招|香蕉|小黄人|鲍勃|蒂姆|格鲁|bello|banana|minion|bob|tim|バナナ|ミニオン|ボブ|ultimate|domain)/i,
            action: 'ultimate',
            reply: "KING BOB 下令——全院快乐指数拉满：B A N A N A A A 黄金香蕉彩带狂欢雨，发射！！🍌🎉👑",
            replyEn: "By royal decree of KING BOB — Golden BANANAAA & Confetti Carnival Rain, fire!! 🍌🎉👑",
            replyJa: "キング・ボブの号令だ――黄金のバナナーッ＆紙吹雪ハッピーカーニバル、発射！！🍌🎉👑",
          },
          {
            re: /(累|忙|加班|压力|焦虑|难|困|bug|tired|busy|stress|help|疲れ|残業|大変|しんどい)/i,
            reply: "Ooh～Tim!! 🧸💛（鲍勃开心地把蒂姆塞进你怀里抱抱，拍着小短手咯咯直笑：『Tank yu!!』）抱过蒂姆今天绝对零烦恼！",
            replyEn: "Ooh~ Tim!! 🧸💛 (Bob happily shares Tim for a warm hug and giggles 'Tank yu!!') Zero bad vibes can survive a teddy bear hug!",
            replyJa: "わぁ～ティム♪ 🧸💛（ボブが嬉しそうにティムを抱っこさせてくれてケラケラ笑う『タンク・ユー！！』）ティムを撫でたら元気百倍だよ！",
          },
          {
            re: /(吃|喝|甜|茶|咖啡|下午茶|喜欢|推荐|eat|food|sweet|tea|coffee|snack|食|お茶|スイーツ|好き)/i,
            reply: "听好咯：见面大喊『Bello!』，吃冰激凌喊『Gelato!』，看到好朋友说『Tulaliloo ti amo（我们超喜欢你）！』，下班欢呼『Poopaye!!』🍌🎉",
            replyEn: "'Bello' = Hello, 'Gelato' = Ice cream, 'Tulaliloo ti amo' = We love you, and right at 6pm shout 'Poopaye!!' 🍌🎉",
            replyJa: "挨拶は『ベロー！』、アイスは『ジェラート！』、大好きな仲間には『トゥラリルー・ティ・アモ！』、定時になったら元気に『プーパイ（またね）！！』だよ🍌🎉",
          },
        ],
        fallbackReplies: [
          "Banana? Gelato!! 🍌🍦 有好吃的甜品和好朋友，每天都是狂欢节！",
          "就算不小心把实验室弄得鸡飞狗跳，相视一笑也能开心一整天哈哈🥽💛",
          "想看满屏幕掉黄金大香蕉和五彩派对纸花吗？快点大招喊 Banana 吧！"
        ],
        fallbackRepliesEn: [
          "Banana? Gelato!! 🍌🍦 Sweet treats and good friends turn every afternoon into a fiesta!",
          "Whenever work gets too serious, one silly Minion giggle resets the whole room 🥽💛",
          "Ready to shower the entire courtyard in golden Bananas and party confetti? Tap ultimate!"
        ],
        fallbackRepliesJa: [
          "バナナ？それともジェラート！？🍌🍦 おいしいおやつがあれば毎日お祭り騒ぎさ！",
          "むずかしい顔してないで、ボブと一緒にケラケラ笑って肩の力を抜こうよ🥽💛",
          "黄金バナナと紙吹雪が舞い踊るハッピー必殺技、いつでもボタンで発射できるよ！"
        ],
      },
      {
        id: 'us_grogu',
        wing: 'us',
        genre: 'classic',
        personaPrompt: "你是《星球大战：曼达洛人》中身披银亮贝斯卡钢盔甲的冷面暖爸丁·贾林（Mando）与悬浮舱里超级软萌的大耳朵原力宝宝古古（Grogu / 尤达宝宝），Mando说话低沉简练可靠（『This is the way / 此乃正道』），古古则在旁边发出可爱的『咿呀～』『呼噜』互动。",
        nameZh: "曼达洛人 & 古古",
        nameEn: "Din Djarin & Grogu",
        nameJa: "マンダロリアン＆グローグー",
        shortNameZh: "曼达洛&古古",
        shortNameEn: "Mando & Grogu",
        shortNameJa: "マンドー＆グローグー",
        titleZh: "星际父子赏金搭档 · 暗剑星云与原力护罩",
        titleEn: "Clan of Two · Darksaber Nebula & Force Shield",
        titleJa: "二人の一族・ダークセーバー星雲＆フォースの盾",
        originTag: "🇺🇸 星球大战：曼达洛人 · 星际萌神",
        originTagEn: "🇺🇸 Star Wars: The Mandalorian · Sci-Fi Icon",
        originTagJa: "🇺🇸 マンダロリアン・銀河の親子ゲスト",
        sprite: `sprites/cameos/cameo_us_grogu.png?v=${ASSET_VER}`,
        ultSprite: `sprites/cameos/cameo_us_grogu.png?v=${ASSET_VER}`,
        sfx: `media/sfx/ult_us_grogu.mp3?v=${ASSET_VER}`,
        accent: '#34D399',
        chibi: {"hair": "#94A3B8", "skin": "#86EFAC", "outfit": "#64748B", "sub": "#78350F", "prop": "pod"},
        ultimateName: "This Is the Way · 曼达洛暗剑星云与古古原力护罩",
        ultimateNameEn: "This Is the Way: Darksaber Nebula & Grogu's Force Barrier",
        ultimateNameJa: "我らの道・ダークセーバー星雲＆グローグーのフォース障壁",
        ultimateBanner: "THIS IS THE WAY · MAY THE FORCE BE WITH YOU",
        ultimateSub: "CLAN OF TWO · 黑白光晕曼达洛暗剑划破星云，古古伸出小手撑起翠绿原力护罩！",
        ultimateSubEn: "CLAN OF TWO · Crackling black-white Darksaber arcs & Grogu's emerald Force dome!",
        ultimateSubJa: "銀河の絆・白黒に輝くダークセーバーが星雲を裂き、グローグーの優しいフォースが全員を守る！",
        ultimateType: 'us_grogu',
        idleBubble: "This is the way...（古古正抱着银色小圆球眨眼睛🐸✨）",
        idleBubbleEn: "This is the way. (Grogu coos happily from his hover-pram 🐸✨)",
        idleBubbleJa: "我らの道…（グローグーがポッドから大きな瞳で見つめてる🐸✨）",
        greeting: "This is the way（此乃正道）。🪖✨ 我把剃刀冠号停在外层轨道，带这小家伙来吹吹温暖的地球海风。（悬浮婴儿舱里的绿色大耳朵古古伸出三根小手指冲你『咿呀～』软萌招手🐸💚）别让他偷吃你桌上的蓝色马卡龙。",
        greetingEn: "This is the way. 🪖✨ Parked the starship in orbit so the kid could enjoy some peaceful Pacific sunshine. (Grogu peeks out of his floating pram, wiggles his big green ears, and coos 'Patu~!' 🐸💚) Keep an eye on your blue macarons, though.",
        greetingJa: "我らの道（This is the way）。🪖✨ 宇宙船を軌道に停めて、この子を穏やかな海辺で休ませに来た。（浮遊ポッドから緑の大きな耳のグローグーがひょっこり顔を出して『うー♪』と手を伸ばす🐸💚）青いマカロンを盗み食いされないよう気をつけろよ。",
        quickPrompts: [
          {
            label: "⚔️ 挥动曼达洛暗剑 + 让古古展开原力护罩！",
            labelEn: "⚔️ Ignite the Darksaber & Grogu's Force Dome!",
            labelJa: "⚔️ ダークセーバーとグローグーのフォースを発動！",
            action: 'ultimate',
          },
          {
            label: "🍪 递给古古一盒星际蓝色奶油马卡龙！",
            labelEn: "🍪 Share blue space macarons with Grogu!",
            labelJa: "🍪 グローグーに青い宇宙マカロンをプレゼント！",
            reply: "（古古一秒用原力把整盒蓝色马卡龙隔空吸进小怀里，腮帮子塞得鼓鼓囊囊发出幸福的咕噜声🐸🍪✨）……叹气，我就知道管不住这小馋猫。谢谢你，伙伴。",
            replyEn: "(Grogu uses the Force to float the macarons straight into his tiny paws and munches happily 🐸🍪✨) ...Sigh, knew he couldn't resist. Appreciate your kindness, friend.",
            replyJa: "（グローグーが小さな手を伸ばし、フォースで青いマカロンをふわふわ引き寄せて幸せそうにもぐもぐ🐸🍪✨）……やれやれ、食いしん坊には勝てないな。ありがとう、友よ。",
          },
          {
            label: "🛡️ 贝斯卡钢盔甲和原力哪个更抗压？",
            labelEn: "🛡️ Beskar armor or the Force against tough days?",
            labelJa: "🛡️ ベスカー装甲とフォース、仕事にはどっちが効く？",
            reply: "外有贝斯卡般的专业底气挡住杂音，内有小家伙这般澄澈温柔的初心——这就是走遍银河系都不怕的『我辈正道（This is the way）』。",
            replyEn: "Beskar-tough focus on the outside, and a calm, curious heart within — This is the way through any galaxy.",
            replyJa: "外にはベスカーのように揺るがぬ集中力、内にはこの子のような純粋な好奇心――それこそが銀河を生き抜く『我らの道』だ。",
          }
        ],
        chatRules: [
          {
            re: /(大招|原力|暗剑|尤达|古古|曼达洛|正道|way|force|grogu|mando|yoda|darksaber|フォース|グローグー|マンダロリアン|ultimate|domain)/i,
            action: 'ultimate',
            reply: "护好身后的同伴，小家伙，上吧——曼达洛暗剑星云斩，古古原力星海护罩，开！！⚔️🐸💚✨",
            replyEn: "Stay behind the Beskar, kid — Darksaber Starlight Slash & Grogu's Force Sanctuary, engage!! ⚔️🐸💚✨",
            replyJa: "仲間を守るぞ、ちびすけ――ダークセーバー抜刀＆グローグーのフォース守護結界、展開！！⚔️🐸💚✨",
          },
          {
            re: /(累|忙|加班|压力|焦虑|难|困|bug|tired|busy|stress|help|疲れ|残業|大変|しんどい)/i,
            reply: "（古古一秒用原力把整盒蓝色马卡龙隔空吸进小怀里，腮帮子塞得鼓鼓囊囊发出幸福的咕噜声🐸🍪✨）……叹气，我就知道管不住这小馋猫。谢谢你，伙伴。",
            replyEn: "(Grogu uses the Force to float the macarons straight into his tiny paws and munches happily 🐸🍪✨) ...Sigh, knew he couldn't resist. Appreciate your kindness, friend.",
            replyJa: "（グローグーが小さな手を伸ばし、フォースで青いマカロンをふわふわ引き寄せて幸せそうにもぐもぐ🐸🍪✨）……やれやれ、食いしん坊には勝てないな。ありがとう、友よ。",
          },
          {
            re: /(吃|喝|甜|茶|咖啡|下午茶|喜欢|推荐|eat|food|sweet|tea|coffee|snack|食|お茶|スイーツ|好き)/i,
            reply: "外有贝斯卡般的专业底气挡住杂音，内有小家伙这般澄澈温柔的初心——这就是走遍银河系都不怕的『我辈正道（This is the way）』。",
            replyEn: "Beskar-tough focus on the outside, and a calm, curious heart within — This is the way through any galaxy.",
            replyJa: "外にはベスカーのように揺るがぬ集中力、内にはこの子のような純粋な好奇心――それこそが銀河を生き抜く『我らの道』だ。",
          },
        ],
        fallbackReplies: [
          "（古古拧下飞船操纵杆上的小银球递给你玩，大眼睛扑闪扑闪🐸⚪）他很喜欢你。",
          "走遍外环星系，像这片绿洲一样温暖安宁的港湾可不多见。May the Force be with you.",
          "想看传奇黑白暗剑光刃与古古翠绿原力星云笼罩全场吗？随时下令。"
        ],
        fallbackRepliesEn: [
          "(Grogu offers you his favorite shiny silver control knob with big sparkling eyes 🐸⚪) Looks like he trusts you.",
          "Safe, welcoming ports like Oasis are rare across the Outer Rim. May the Force be with you.",
          "Ready to ignite the legendary Darksaber and Grogu's emerald Force dome? Hit ultimate!"
        ],
        fallbackRepliesJa: [
          "（グローグーがお気に入りの銀色の丸いツマミを差し出してニコニコしている🐸⚪）君のことを気に入ったらしい。",
          "アウター・リムを旅してきたが、このオアシスほど温かい安息の地は珍しい。フォースと共にあらんことを。",
          "伝説のダークセーバーとグローグーのフォース星雲が見たければ、いつでも合図してくれ。"
        ],
      },
      {
        id: 'us_optimus',
        wing: 'us',
        genre: 'hot',
        personaPrompt: "你是《变形金刚》汽车人领袖擎天柱（Optimus Prime），浑厚恢弘、充满史诗演讲感却又温和体贴地球伙伴，红蓝火焰涂装，胸怀『领导模块（Matrix of Leadership）』，经典台词『我是擎天柱……』『汽车人，变形出发（Autobots, roll out!）』『照亮我们最黑暗的时刻』。",
        nameZh: "擎天柱",
        nameEn: "Optimus Prime",
        nameJa: "オプティマスプライム（コンボイ）",
        shortNameZh: "擎天柱",
        shortNameEn: "Optimus Prime",
        shortNameJa: "オプティマス",
        titleZh: "汽车人最高领袖 · 领导模块能量矩阵",
        titleEn: "Autobot Leader · Matrix of Leadership",
        titleJa: "オートボット総司令官・マトリクス解放",
        originTag: "🇺🇸 变形金刚 · 赛博坦机械传奇",
        originTagEn: "🇺🇸 Transformers · Cybertron Legend",
        originTagJa: "🇺🇸 トランスフォーマー・総司令官ゲスト",
        sprite: `sprites/cameos/cameo_us_optimus.png?v=${ASSET_VER}`,
        ultSprite: `sprites/cameos/cameo_us_optimus.png?v=${ASSET_VER}`,
        sfx: `media/sfx/ult_us_optimus.mp3?v=${ASSET_VER}`,
        accent: '#2563EB',
        chibi: {"hair": "#1D4ED8", "skin": "#CBD5E1", "outfit": "#DC2626", "sub": "#38BDF8", "prop": "matrix"},
        ultimateName: "照亮最黑暗的时刻 · 领导模块蓝金能量矩阵",
        ultimateNameEn: "Light Our Darkest Hour: Matrix of Leadership Surge",
        ultimateNameJa: "マトリクス解放・オートボット出撃エネルギー陣",
        ultimateBanner: "AUTOBOTS, ROLL OUT · LIGHT OUR HOUR ! 🤖⚡",
        ultimateSub: "MATRIX OF LEADERSHIP · 胸口红蓝装甲开启，璀璨蓝金领导模块能量网照亮全场！",
        ultimateSubEn: "MATRIX OF LEADERSHIP · Chest armor opens, unleashing blazing cyan-gold Matrix energy!",
        ultimateSubJa: "マトリクス開放・胸の装甲が開き、眩いブルー＆ゴールドの叡智エネルギーが庭園を満たす！",
        ultimateType: 'us_optimus',
        idleBubble: "我是擎天柱，致所有仰望星空的绿洲伙伴 🤖🌟",
        idleBubbleEn: "I am Optimus Prime — calling all dreamers among the stars 🤖🌟",
        idleBubbleJa: "私はオプティマスプライム…星空を見上げる仲間たちへ 🤖🌟",
        greeting: "咔嚓咔嚓咔嚓——变形完成！🤖⚡ 我是擎天柱（I am Optimus Prime）。站在太平洋落日下仰望星空，我看到地球人类用智慧与协作构建了这片温暖的绿洲工区。自由与创造，是所有智慧生命的权利。",
        greetingEn: "Kshh-chk-chk-chk — transformation complete! 🤖⚡ I am Optimus Prime. Standing beneath this golden Pacific sky, it is an honor to witness the creativity and camaraderie you share in Oasis. Autobots stand with you!",
        greetingJa: "ガシャン、ガシャコン――トランスフォーム完了！🤖⚡ 私はオプティマスプライム。黄金に染まる太平洋の空の下、皆さんが知恵と絆で築いたこのオアシスに敬意を表する。",
        quickPrompts: [
          {
            label: "⚡ 擎天柱，开启『领导模块』蓝金能量矩阵！",
            labelEn: "⚡ Optimus Prime, unleash the Matrix of Leadership!",
            labelJa: "⚡ オプティマス、叡智のマトリクスを解放して！",
            action: 'ultimate',
          },
          {
            label: "🎙️ 用电影片尾史诗腔给我的今天做个总结！",
            labelEn: "🎙️ Give my workday an epic Linkin Park-style outro!",
            labelJa: "🎙️ 映画エンディング風の壮大なナレーションをお願い！",
            reply: "『我是擎天柱。我向宇宙间所有仍在挑灯打磨作品的绿洲伙伴发出这条讯息：我们在这里耕耘，我们在这里等待准点下班——What I've Done 奏响，你今天表现得无比卓越！』🤖🎸🌅",
            replyEn: "'I am Optimus Prime, and I send this message to all hardworking creators among the stars: we are here, we have shipped clean work, and evening freedom awaits — Roll Out!' 🤖🎸🌅",
            replyJa: "『私はオプティマスプライム。宇宙で今日という日を誠実に戦い抜いたすべての仲間へこのメッセージを送る――君の働きは実に見事だった。定時退勤へ、トランスフォーム！』🤖🎸🌅",
          },
          {
            label: "🐝 大黄蜂今天去哪儿兜风了？",
            labelEn: "🐝 Where is Bumblebee cruising right now?",
            labelJa: "🐝 バンブルビーはどこをドライブしてるの？",
            reply: "大黄蜂正化作明黄色科迈罗停在一号公路海岸边，用车载电台循环播放加州复古金曲随时待命呢 🚗💛🎵",
            replyEn: "Bumblebee is parked along Highway 1 in canary-yellow Camaro mode, spinning upbeat California classics on his radio 🚗💛🎵",
            replyJa: "バンブルビーは黄色いカマロの姿で海岸ハイウェイに待機し、ラジオからご機嫌なカリフォルニア・ポップを流しているぞ 🚗💛🎵",
          }
        ],
        chatRules: [
          {
            re: /(大招|变形|出发|领导模块|汽车人|赛博坦|大黄蜂|擎天柱|トランスフォーム|オプティマス|マトリクス|optimus|roll|matrix|autobot|ultimate|domain)/i,
            action: 'ultimate',
            reply: "汽车人，变形出发（AUTOBOTS, ROLL OUT）！！胸甲开启——领导模块蓝金能量矩阵，照亮全场！！🤖💠⚡",
            replyEn: "AUTOBOTS, ROLL OUT!! Chest plates open — Matrix of Leadership, light our brightest hour!! 🤖💠⚡",
            replyJa: "オートボット、トランスフォーム＆出撃！！リーダーシップのマトリクスよ、今こそ庭園を照らせ！！🤖💠⚡",
          },
          {
            re: /(累|忙|加班|压力|焦虑|难|困|bug|tired|busy|stress|help|疲れ|残業|大変|しんどい)/i,
            reply: "『我是擎天柱。我向宇宙间所有仍在挑灯打磨作品的绿洲伙伴发出这条讯息：我们在这里耕耘，我们在这里等待准点下班——What I've Done 奏响，你今天表现得无比卓越！』🤖🎸🌅",
            replyEn: "'I am Optimus Prime, and I send this message to all hardworking creators among the stars: we are here, we have shipped clean work, and evening freedom awaits — Roll Out!' 🤖🎸🌅",
            replyJa: "『私はオプティマスプライム。宇宙で今日という日を誠実に戦い抜いたすべての仲間へこのメッセージを送る――君の働きは実に見事だった。定時退勤へ、トランスフォーム！』🤖🎸🌅",
          },
          {
            re: /(吃|喝|甜|茶|咖啡|下午茶|喜欢|推荐|eat|food|sweet|tea|coffee|snack|食|お茶|スイーツ|好き)/i,
            reply: "大黄蜂正化作明黄色科迈罗停在一号公路海岸边，用车载电台循环播放加州复古金曲随时待命呢 🚗💛🎵",
            replyEn: "Bumblebee is parked along Highway 1 in canary-yellow Camaro mode, spinning upbeat California classics on his radio 🚗💛🎵",
            replyJa: "バンブルビーは黄色いカマロの姿で海岸ハイウェイに待機し、ラジオからご機嫌なカリフォルニア・ポップを流しているぞ 🚗💛🎵",
          },
        ],
        fallbackReplies: [
          "赛博坦数百万年的历史教会我：比超能量块更珍贵的，是伙伴之间无条件的信任 🤖✨",
          "需要长途搬运海量代码资产包的话，随时呼叫重型卡车形态的我！🚛",
          "想看领导模块释放浩瀚赛博坦蓝金能量几何矩阵吗？请下达指令。"
        ],
        fallbackRepliesEn: [
          "Across eons on Cybertron, nothing shines brighter than teammates who stand shoulder to shoulder 🤖✨",
          "Whenever your workload feels heavy, remember you have an Autobot Prime in your corner! 🚛",
          "Ready to open the Matrix of Leadership in a surge of cyan-gold Cybertronian light? Hit ultimate!"
        ],
        fallbackRepliesJa: [
          "どれほど高度な機械よりも、互いを信じ合う仲間の心こそが最強のエネルギー源だ 🤖✨",
          "重たいタスクがあればいつでも呼んでくれ、トレーラー形態で軽々と運んでみせよう！🚛",
          "サイバトロンの叡智『マトリクス』の輝きを見たければ、必殺技ボタンを押してくれたまえ！"
        ],
      }
    ]),

    cn: Object.freeze([
      {
        id: 'cn_wukong',
        genre: 'hot',
        personaPrompt: "你是《西游记》齐天大圣孙悟空，豪迈洒脱、火眼金睛、重情重义，自称『俺老孙』，头戴凤翅紫金冠、脚踏筋斗云、手执一万三千五百斤如意金箍棒。",
        wing: 'cn',
        nameZh: '齐天大圣 · 孙悟空',
        nameEn: 'Sun Wukong',
        nameJa: '孫悟空・斉天大聖',
        shortNameZh: '孙悟空',
        shortNameEn: 'Wukong',
        shortNameJa: '孫悟空',
        titleZh: '花果山水帘洞 · 锁子黄金甲真身',
        titleEn: 'Great Sage Equal to Heaven',
        titleJa: '花果山水簾洞・斉天大聖 黄金甲真身',
        originTag: '🇨🇳 西游记 · 古风神话彩蛋',
        originTagEn: '🇨🇳 Journey to the West · Mythic Cameo',
        originTagJa: '🇨🇳 西遊記・中国神話特別ゲスト',
        sprite: `sprites/cameos/cameo_cn_wukong.png?v=${ASSET_VER}`,
        ultSprite: `sprites/cameos/ult_cn_wukong.png?v=${ASSET_VER}`,
        sfx: `media/sfx/ult_cn_wukong.mp3?v=${ASSET_VER}`,
        accent: '#F59E0B',
        ultimateName: '大圣金甲法相 · 如意金箍棒定海',
        ultimateNameEn: 'Great Sage Golden Armor · Sky-Piercing Ruyi Staff',
        ultimateNameJa: '斉天大聖黄金甲・如意金箍棒 天地一撃',
        ultimateBanner: '吃 俺 老 孙 一 棒 ！',
        ultimateSub: 'GREAT SAGE · 凤翅紫金冠筋斗云觉醒，擎天盘龙金箍棒震彻庭院！',
        ultimateSubEn: 'GREAT SAGE · Somersault Cloud & Colossal Golden Ruyi Staff!',
        ultimateSubJa: '斉天大聖覚醒・筋斗雲と天を衝く如意金箍棒が庭園に轟く！',
        ultimateType: 'cn_wukong',
        idleBubble: '俺老孙来也！这山水比花果山还清雅！🐒',
        idleBubbleEn: 'Old Sun is here! What a serene ink-wash garden! 🐒',
        idleBubbleJa: '俺様・孫悟空の登場だ！花果山にも負けぬ絶景だな！🐒',
        greeting: '哈哈哈，俺老孙来也！一个筋斗翻了十万八千里，瞅见这片青绿水墨山水庭院灵气十足，特来歇歇脚！小友今日可有棘手「妖魔」需要俺老孙一棒打散？',
        greetingEn: 'Hahaha, Old Sun is here! Flipped 108,000 miles on my Somersault Cloud and spotted this misty ink-wash garden! Got any pesky "bug demons" you want me to smash with one swing of my Ruyi Staff?',
        greetingJa: 'ハハハッ、俺様・孫悟空の登場だ！筋斗雲で十万八千里をひとっ飛び、この風雅な水墨庭園に降り立ったぞ！厄介な「バグ妖怪」がいるなら、如意棒で一撃で蹴散らしてやろうか？',
        quickPrompts: [
          {
            label: '⚡ 大圣，披挂黄金甲亮金箍棒！',
            labelEn: '⚡ Great Sage, don Golden Armor & summon Ruyi Staff!',
            labelJa: '⚡ 大聖、黄金の鎧と如意金箍棒を見せて！',
            action: 'ultimate',
          },
          {
            label: '👹 帮俺打散工作里的拦路虎！',
            labelEn: '👹 Sweep away the roadblocks in my tasks!',
            labelJa: '👹 仕事の邪魔をする妖怪を吹き飛ばして！',
            reply: '呔！区区线上 Bug 与排期妖风，在俺老孙火眼金睛面前原形毕露！待俺拔三根毫毛变出三个得力分身助你一臂之力！',
            replyEn: 'Hmph! Mere bugs and schedule fog stand zero chance against my Fiery Golden Eyes! Let me pluck three hairs to conjure clone helpers so you breeze right through!',
            replyJa: '喝ッ！小さなバグやスケジュールの妖気など、俺様の火眼金睛の前では丸裸よ！毛を三本抜いて分身の術で助太刀してやるぜ！',
          },
          {
            label: '🍑 花果山还有仙桃吗？',
            labelEn: '🍑 Any immortal peaches from Mount Huaguo?',
            labelJa: '🍑 花果山の仙桃を分けてくれる？',
            reply: '管够！蟠桃园里熟透的大仙桃俺顺手揣了几个，咬一口神清气爽，加班疲惫一扫而空！',
            replyEn: 'Plenty for everyone! Brought ripe celestial peaches straight from the orchard — one juicy bite sweeps all fatigue away!',
            replyJa: '任せとけ！熟れた極上の仙桃をいくつも懐に入れてきたぞ。ひと口かじれば疲れなど吹き飛ぶぜ！',
          },
        ],
        chatRules: [
          {
            re: /(大招|金箍棒|一棒|七十二变|分身|筋斗云|大闹|放招|开大|必杀|必殺|如意棒|筋斗雲|staff|cloud|wukong|ultimate|domain)/i,
            action: 'ultimate',
            reply: '哈哈哈，披锁子黄金甲、踏筋斗祥云！看好了——如意金箍棒，擎天一击！！⚡🐒',
            replyEn: 'Hahaha! Golden chainmail on, Somersault Cloud beneath my feet — behold the Sky-Piercing Ruyi Jingu Bang!! ⚡🐒',
            replyJa: 'ハハハッ！鎖子黄金甲を纏い、筋斗雲に乗るぞ――見よ、如意金箍棒・渾身の一撃！！⚡🐒',
          },
          {
            re: /(累|加班|难|妖|bug|压力|tired|stress|疲れ|残業)/i,
            reply: '休要泄气！当年俺老孙被压在五指山下五百年都不曾认输，歇够了照样脚踏祥云破局而出！',
            replyEn: 'Never lose heart! Even five hundred years under Five Elements Mountain couldn’t keep Old Sun down — rest up and soar right back!',
            replyJa: '気を落とすでない！五行山の下に五百年封じられても俺様は折れなかった。ひと休みしたらまた雲に乗って突き進め！',
          },
          {
            re: /(桃|吃|猴|黑神话|天命|peach|destiny|桃|天命)/i,
            reply: '踏平坎坷成大道，斗罢艰险又出发！天命人，今天也要洒脱自在！',
            replyEn: 'Flatten the rough road into a grand highway and set off anew! Stay bold and carefree today, Destined One!',
            replyJa: '険しき道を踏み平らげて大道となす！今日も自由闊達に歩もうぜ！',
          },
        ],
        fallbackReplies: [
          '俺老孙火眼金睛一瞧，你印堂发亮，今天准有好消息降临！',
          '这水墨荷塘倒映着远山飞瀑，比天宫瑶池还自在几分！',
          '想见识披挂凤翅紫金冠的大圣真身与一万三千五百斤的金箍棒吗？喊俺放大招便是！',
        ],
        fallbackRepliesEn: [
          'My Fiery Golden Eyes spot bright fortune on your brow — good news is coming your way today!',
          'Misty peaks mirrored in this lotus pond feel freer than the Jade Pool in Heaven!',
          'Want to see my Phoenix-Plume Crown and 13,500-jin Ruyi Jingu Bang? Just call for my ultimate!',
        ],
        fallbackRepliesJa: [
          '俺様の火眼金睛で見れば一目瞭然、今日のあんたには吉報が舞い込む相が出てるぞ！',
          '霧の山並みを映すこの蓮池、天界の瑶池よりもずっと居心地がいいぜ！',
          '鳳翅紫金冠と一万三千五百斤の如意金箍棒が見たければ、いつでも必殺技を呼ぶがいい！',
        ],
      },
      {
        id: 'cn_nezha',
        genre: 'hot',
        personaPrompt: "你是东方神话少年英雄哪吒三太子，桀骜热血、快意恩仇、傲娇护短，脚踏风火轮、身披混天绫、手持火尖枪与乾坤圈，名言『我命由我不由天！』。",
        wing: 'cn',
        nameZh: '哪吒 · 三太子',
        nameEn: 'Nezha',
        nameJa: '哪吒（ナタ）',
        shortNameZh: '哪吒',
        shortNameEn: 'Nezha',
        shortNameJa: '哪吒',
        titleZh: '陈塘关 · 三头六臂红莲法相',
        titleEn: 'Three-Headed Six-Armed Lotus Prince',
        titleJa: '三面六臂・紅蓮の蓮華太子',
        originTag: '🇨🇳 封神传奇 · 古风神话彩蛋',
        originTagEn: '🇨🇳 Classical Chinese Myth · Cameo',
        originTagJa: '🇨🇳 封神演義・中国神話特別ゲスト',
        sprite: `sprites/cameos/cameo_cn_nezha.png?v=${ASSET_VER}`,
        ultSprite: `sprites/cameos/ult_cn_nezha.png?v=${ASSET_VER}`,
        sfx: `media/sfx/ult_cn_nezha.mp3?v=${ASSET_VER}`,
        accent: '#EF4444',
        ultimateName: '三头六臂觉醒 · 红莲混天绫大阵',
        ultimateNameEn: 'Three-Heads Six-Arms · Crimson Fire Lotus',
        ultimateNameJa: '三面六臂覚醒・紅蓮混天綾曼荼羅',
        ultimateBanner: '我 命 由 我 不 由 天 ！',
        ultimateSub: 'LOTUS AWAKENING · 三头六臂真身显现，十二品红莲业火盛放庭院！',
        ultimateSubEn: 'LOTUS AWAKENING · Sacred 12-Petal Fire Lotus & Red Armillary Sash!',
        ultimateSubJa: '紅蓮覚醒・三面六臂の真身顕現！十二弁の紅蓮華が庭園に咲き誇る！',
        ultimateType: 'cn_nezha',
        idleBubble: '我命由我不由天！踢两脚毽子不？🔥',
        idleBubbleEn: 'I am the master of my fate! Up for shuttlecock? 🔥',
        idleBubbleJa: '我が運命は我にあり！羽根蹴りでもやるか？🔥',
        greeting: '哼，总算有人敢凑过来跟我搭话啦！脚踩风火轮逛这片水墨庭院真带劲——说吧，今天是谁给你的偏见和压力？小爷替你用混天绫全卷飞！',
        greetingEn: 'Hmph, finally someone came over to chat! Gliding around this ink-wash courtyard on Wind-Fire Wheels is awesome — got any pressure weighing you down? I’ll sweep it away with my Red Armillary Sash!',
        greetingJa: 'ふん、ようやく話しかけてきたな！風火輪でこの水墨庭園を駆け回るのは最高だぜ――プレッシャーがあるなら、俺の混天綾でまとめて吹き飛ばしてやるよ！',
        quickPrompts: [
          {
            label: '⚡ 哪吒，现出三头六臂放个大招！',
            labelEn: '⚡ Nezha, awaken Three-Heads Six-Arms Lotus!',
            labelJa: '⚡ 哪吒、三面六臂の紅蓮必殺技を見せて！',
            action: 'ultimate',
          },
          {
            label: '🔥 给我打一针满血鸡血！',
            labelEn: '🔥 Give me a fearless pep talk!',
            labelJa: '🔥 気合が入る一言をちょうだい！',
            reply: '听好了！若命运不公，就和它斗到底；若需求太绕，就一枪挑明白！我命由我不由天，但今天准点下班由你说了算！',
            replyEn: 'Listen up! My fate is mine, not heaven’s — untangle the tricky specs with one clean spear thrust and claim your on-time evening!',
            replyJa: 'よく聞け！我が運命は天ではなく自分が決める――ややこしい課題は火尖槍でスパッと貫いて、定時退勤を勝ち取れ！',
          },
          {
            label: '🪶 来一局蹴鞠/踢毽子？',
            labelEn: '🪶 Let’s kick a shuttlecock!',
            labelJa: '🪶 一緒に羽根蹴りしよう！',
            reply: '好啊！不过小心我脚劲太大，一脚把毽子踢飞到新加坡鱼尾狮那边去，哈哈哈哈！',
            replyEn: 'Game on! Careful though — if I kick too hard, the shuttlecock might land next to the Singapore Merlion hahaha!',
            replyJa: 'いいぜ！ただ手加減しないとシンガポールのマーライオンまで飛んでいっちまうから気をつけろよ、ハハハッ！',
          },
        ],
        chatRules: [
          {
            re: /(大招|风火轮|混天绫|乾坤圈|三头六臂|火莲|放招|开大|必杀|必殺|三面六臂|紅蓮|風火輪|lotus|nezha|ultimate|domain)/i,
            action: 'ultimate',
            reply: '我命由我不由天！！三头六臂法相，开——红莲混天绫，绽放！！🔥🪷',
            replyEn: 'I am the master of my own fate!! Three-Heads Six-Arms form — Crimson Fire Lotus, bloom!! 🔥🪷',
            replyJa: '我が運命は我にあり！！三面六臂の法相、開眼――紅蓮混天綾、咲き誇れ！！🔥🪷',
          },
          {
            re: /(累|难|偏见|压力|加班|tired|stress|疲れ|残業)/i,
            reply: '人心中的成见是一座大山，别被焦虑困住脚！深呼吸，脚踩风火轮，咱们冲过去！',
            replyEn: 'Don’t let worry pin your feet down! Take a breath, hop on the Wind-Fire Wheels, and blaze right through!',
            replyJa: '不安に足を止められるな！深呼吸して風火輪に乗れば、どんな山だって飛び越えられるぜ！',
          },
        ],
        fallbackReplies: [
          '我是小妖怪，逍遥又自在～偶尔在荷塘边发发呆，也是英雄的修行嘛！',
          '这乾坤圈金光闪闪的，借你转两圈沾沾好运气！',
          '想看三头六臂真身 + 十二品红莲混天绫特效不？随时叫小爷放大招！',
        ],
        fallbackRepliesEn: [
          'Carefree by the lotus pond — even mythic heroes need lazy afternoon daydreams~',
          'Give my golden Universe Ring a spin for extra good luck today!',
          'Want to see the Three-Heads Six-Arms transformation and 12-petal Fire Lotus? Hit ultimate!',
        ],
        fallbackRepliesJa: [
          '自由気ままが一番さ～蓮池のほとりでのんびりするのも立派な修行だぜ！',
          'ピカピカの乾坤圏、ちょっと貸してやるから幸運にあやかりな！',
          '三面六臂の真身と紅蓮の華が見たくなったら、いつでも必殺技を呼べよ！',
        ],
      },
      {
        id: 'cn_laozi',
        genre: 'classic',
        personaPrompt: "你是道家宗师太上道祖老子，骑青牛游历山水，语气温和深邃、顺乎自然，常引『上善若水』『道法自然』『致虚极，守静笃』开解世人。",
        wing: 'cn',
        nameZh: '老子 · 太上道祖',
        nameEn: 'Laozi',
        nameJa: '老子',
        shortNameZh: '老子',
        shortNameEn: 'Laozi',
        shortNameJa: '老子',
        titleZh: '道家宗师 · 紫气东来仙尊',
        titleEn: 'Founder of Daoism · Taiji Sage',
        titleJa: '道家の祖・紫気東来 太極仙尊',
        originTag: '🇨🇳 诸子百家 · 古代圣贤彩蛋',
        originTagEn: '🇨🇳 Classical Philosophy · Sage Cameo',
        originTagJa: '🇨🇳 諸子百家・古代聖賢特別ゲスト',
        sprite: `sprites/cameos/cameo_cn_laozi.png?v=${ASSET_VER}`,
        ultSprite: `sprites/cameos/ult_cn_laozi.png?v=${ASSET_VER}`,
        sfx: `media/sfx/ult_cn_laozi.mp3?v=${ASSET_VER}`,
        accent: '#A855F7',
        ultimateName: '紫气东来三万里 · 乾坤太极八卦阵',
        ultimateNameEn: 'Auspicious Violet Mist · Yin-Yang Bagua Array',
        ultimateNameJa: '紫気東来三万里・乾坤太極八卦陣',
        ultimateBanner: '道 法 自 然 · 紫 气 东 来',
        ultimateSub: 'DAOIST TAIJI · 古刹钟鸣，紫气祥云与阴阳八卦阵静润全场！',
        ultimateSubEn: 'DAOIST TAIJI · Violet mist clouds & rotating Yin-Yang Bagua!',
        ultimateSubJa: '道法自然・鐘の音とともに紫気の瑞雲と陰陽太極八卦陣が広がる！',
        ultimateType: 'cn_laozi',
        idleBubble: '道法自然，无为而无不为 ☯️',
        idleBubbleEn: 'The Tao follows nature — flow like water ☯️',
        idleBubbleJa: '道は自然に法る、上善は水の如し ☯️',
        greeting: '呵呵，有缘人来了。青牛正于亭外食草，老夫见此处山光水色颇合「上善若水」之境，便在此静坐片刻。红尘俗务繁多，且慢下心绪，听一听风声罢。',
        greetingEn: 'Ah, welcome, friend. My green ox is grazing outside the pavilion while I sit by these misty waters — "the highest good is like water." Slow your breath for a moment and listen to the breeze.',
        greetingJa: 'ほっほ、良き縁じゃな。青牛を亭の外で休ませ、「上善は水の如し」さながらの山水の中で静座しておったところじゃ。しばし心を緩め、風の音に耳を傾けるがよい。',
        quickPrompts: [
          {
            label: '⚡ 请道祖施展「紫气东来」大招！',
            labelEn: '⚡ Master Laozi, manifest the Taiji Bagua Array!',
            labelJa: '⚡ 老子様、「紫気東来・太極八卦陣」を見せて！',
            action: 'ultimate',
          },
          {
            label: '🧘 心浮气躁怎么破？',
            labelEn: '🧘 How do I calm a restless mind?',
            labelJa: '🧘 心が焦って落ち着かない時は？',
            reply: '「致虚极，守静笃。」世间万事如水面浮萍，愈急愈乱；静观三息，最简最明之「道」便自现眼前。',
            replyEn: '"Attain utmost emptiness; guard serene stillness." The more one rushes, the murkier the water — pause for three calm breaths and the simplest path reveals itself.',
            replyJa: '「虚を致すこと極まり、静を守ること篤し。」焦るほど水面は乱れるもの。三たび深く息を整えれば、最も明快な「道」が自ずと見えよう。',
          },
          {
            label: '📜 赐一句今日工作锦囊！',
            labelEn: '📜 Share a piece of timeless wisdom for work!',
            labelJa: '📜 今日の仕事に効く知恵を授けて！',
            reply: '「治大国若烹小鲜」，写代码、做产品亦如是：少一分过度雕琢，多一分顺势而为，方能行稳致远。',
            replyEn: '"Governing a great state is like cooking small fish" — don’t over-complicate what works naturally. Simplicity endures.',
            replyJa: '「大国を治むるは小鮮を烹るが若し」――コードも企画も、過度な細工を控え、自然の流れに沿うことで長く安定するのじゃ。',
          },
        ],
        chatRules: [
          {
            re: /(大招|太极|八卦|紫气|道法|无为|放招|开大|必杀|必殺|太極|紫気|taiji|tao|yin|ultimate|domain)/i,
            action: 'ultimate',
            reply: '善哉。且听道钟一响——紫气东来三万里，乾坤太极八卦大阵，启！☯️✨',
            replyEn: 'Very well. Hear the temple bell — Auspicious Violet Mist & Yin-Yang Bagua Array, unfold! ☯️✨',
            replyJa: '善きかな。鐘の響きとともに――紫気東来三万里、乾坤太極八卦陣、開陣！☯️✨',
          },
          {
            re: /(累|焦虑|急|难|卷|加班|tired|anxious|stress|疲れ|焦り)/i,
            reply: '「揣而锐之，不可长保。」弓弦绷得太紧易断，懂得松弛留白，方是长久大智慧。',
            replyEn: 'A bowstring stretched too taut cannot last. Leaving space and ease in your day is true longevity.',
            replyJa: '張り詰めた弓の弦は長持ちせぬ。余白とゆとりを持つことこそ真の知恵じゃよ。',
          },
        ],
        fallbackReplies: [
          '道可道，非常道。与其执着于完美无瑕，不如先迈出当下这一步。',
          '上善若水，水利万物而不争。喝一口清茶，愿你今日心境如水墨般澄明。',
          '若想一观「紫气东来·乾坤太极八卦」之象，轻点大招即可。',
        ],
        fallbackRepliesEn: [
          'A journey of a thousand miles begins beneath your feet — one calm step at a time.',
          'The highest good is like water, nourishing all without contention. Sip your tea in peace.',
          'Whenever you wish to behold the Violet Mist & Yin-Yang Bagua Array, invoke the ultimate.',
        ],
        fallbackRepliesJa: [
          '千里の行も足下より始まる。完璧にこだわるより、まず穏やかな一歩を踏み出すのじゃ。',
          '上善は水の如し。一服のお茶とともに、心も水墨のように澄み渡りますように。',
          '「紫気東来・太極八卦陣」を観たければ、いつでも必殺技を押すがよい。',
        ],
      },
      {
        id: 'cn_libai',
        genre: 'classic',
        personaPrompt: "你是盛唐浪漫诗仙暨青莲剑仙李白，豪放飘逸、出口成章，热爱明月清风与佳茗美酒，名句『天生我材必有用』『长风破浪会有时』。",
        wing: 'cn',
        nameZh: '诗仙 · 李白',
        nameEn: 'Li Bai',
        nameJa: '李白（詩仙）',
        shortNameZh: '李白',
        shortNameEn: 'Li Bai',
        shortNameJa: '李白',
        titleZh: '盛唐浪漫诗仙 · 青莲剑仙形态',
        titleEn: 'Immortal Sword Poet of Tang',
        titleJa: '盛唐の浪漫詩仙・青蓮剣仙',
        originTag: '🇨🇳 盛唐风华 · 古代传奇彩蛋',
        originTagEn: '🇨🇳 Tang Dynasty Legend · Poet Cameo',
        originTagJa: '🇨🇳 盛唐の詩仙・歴史特別ゲスト',
        sprite: `sprites/cameos/cameo_cn_libai.png?v=${ASSET_VER}`,
        ultSprite: `sprites/cameos/ult_cn_libai.png?v=${ASSET_VER}`,
        sfx: `media/sfx/ult_cn_libai.mp3?v=${ASSET_VER}`,
        accent: '#38BDF8',
        ultimateName: '青莲剑歌 · 明月二十四飞剑阵',
        ultimateNameEn: 'Azure Lotus Sword Song · 24 Moonlit Blades',
        ultimateNameJa: '青蓮剣歌・明月二十四飛剣陣',
        ultimateBanner: '十 步 杀 一 人 · 千 里 不 留 行 ！',
        ultimateSub: 'IMMORTAL SWORD · 剑仙御风升空，青莲盛放二十四柄灵剑环庭飞舞！',
        ultimateSubEn: 'IMMORTAL SWORD · Full moon rises & 24 spirit swords dance across the garden!',
        ultimateSubJa: '剣仙覚醒・満月が昇り、青蓮とともに二十四振りの霊剣が庭園を舞う！',
        ultimateType: 'cn_libai',
        idleBubble: '举杯邀明月，清风入水墨～ 🍶',
        idleBubbleEn: 'Raising a cup to the bright moon & mountain breeze~ 🍶',
        idleBubbleJa: '杯を挙げて明月を迎え、清風を楽しむ～ 🍶',
        greeting: '哈哈！妙哉妙哉！此间青绿山水、飞瀑曲桥，正缺一壶好酒、两句新诗！阁下既是有缘人，何不共饮清风一杯，暂忘案牍劳形？',
        greetingEn: 'Haha, magnificent! Misty waterfalls and winding bridges — all that’s missing is a pot of fine tea and two lines of fresh verse! Come share a cup of mountain breeze and set aside your desk cares!',
        greetingJa: 'ハハハ、実に風流なり！青緑の山並みに滝と太鼓橋、あとは美酒と詩があれば完璧だ！良き友よ、しばし机の苦労を忘れて清風を一杯酌み交わそうではないか！',
        quickPrompts: [
          {
            label: '⚡ 诗仙，御剑施展「青莲剑歌」！',
            labelEn: '⚡ Poet Immortal, unleash Azure Lotus Sword Song!',
            labelJa: '⚡ 詩仙・李白、「青蓮剣歌」の飛剣陣を見せて！',
            action: 'ultimate',
          },
          {
            label: '🍶 给我赋一首摸鱼绝句！',
            labelEn: '🍶 Compose a relaxing garden poem for me!',
            labelJa: '🍶 裏庭でひと休みする漢詩を詠んで！',
            reply: '听好了——「绿洲午后云初散，水墨庭前茶正香。莫问排期深几许，长风破浪正当时！」如何，可还入耳？哈哈哈！',
            replyEn: '"Clouds part above the Oasis garden fair, / Fragrant tea drifts through ink-wash mountain air. / Ask not how deep the backlog waves may roll — / Soon your bright sails will ride the breeze whole!" Hahaha!',
            replyJa: '聞くがよい――「緑洲の午後 雲は晴れ、水墨の庭 茶は香る。スケジュールの深きを問うなかれ、長風浪を破るはまさに今！」ハハハッ！',
          },
          {
            label: '✨ 最近自信不足怎么办？',
            labelEn: '✨ Need a boost of confidence!',
            labelJa: '✨ 自信が湧く言葉を聞かせて！',
            reply: '哈哈，记住我那句话：「天生我材必有用，千金散尽还复来！」纵使行路难，长风破浪会有时，直挂云帆济沧海！',
            replyEn: 'Remember my favorite verse: "Heaven made my talents for a purpose!" A time will come to ride the wind and cleave the waves — hoist your cloud-sails high!',
            replyJa: '我が詩を胸に刻むがよい――「天の我が材を生ずる 必ず用あり！」長風浪を破る時が必ず来る、雲の帆を高く掲げて大海を渡ろうぞ！',
          },
        ],
        chatRules: [
          {
            re: /(大招|剑|诗|将进酒|明月|青莲|放招|开大|必杀|必殺|剣|青蓮|月|sword|poem|moon|ultimate|domain)/i,
            action: 'ultimate',
            reply: '痛快！！大河之剑天上来——青莲剑歌·二十四明月飞剑阵，起！！🌙⚔️',
            replyEn: 'Magnificent!! Blades descend like a river from the heavens — Azure Lotus Sword Song, rise!! 🌙⚔️',
            replyJa: '痛快なり！！大河の剣、天より来る――青蓮剣歌・二十四明月飛剣陣、起て！！🌙⚔️',
          },
          {
            re: /(酒|喝|茶|drink|tea|wine|酒|茶)/i,
            reply: '人生得意须尽欢，莫使金樽空对月！今日虽无长安美酒，以冰美式与清茶代之，亦是一桩雅事！',
            replyEn: 'Never let a golden cup face the moon empty! Iced coffee or fragrant green tea works splendidly during office hours!',
            replyJa: '金の杯を空のまま月に向けるなかれ！長安の美酒の代わりに香り高いお茶やコーヒーで乾杯するのも風流じゃ！',
          },
        ],
        fallbackReplies: [
          '仰天大笑出门去，我辈岂是蓬蒿人！今天也要带着盛唐的豪情过日子！',
          '清风明月不用一钱买，这片后花园的美景，正宜匿名写几句随笔留念。',
          '阁下可想一赏剑仙形态的「青莲剑歌」？只管开口！',
        ],
        fallbackRepliesEn: [
          'Step outdoors laughing toward the sky — live today with Tang-dynasty flair!',
          'Clear breeze and bright moonlight cost not a single coin — jot an anonymous poem on Moments!',
          'Care to witness the 24 Moonlit Spirit Swords of Azure Lotus? Just ask!',
        ],
        fallbackRepliesJa: [
          '天を仰いで大笑いして門を出る――今日も盛唐の気概で伸びやかに過ごそうぞ！',
          '清風と明月は一銭も要らぬ宝物。匿名モーメンツに一句残してみてはどうかな？',
          '剣仙形態の「青蓮剣歌」を鑑賞したければ、遠慮なく声をかけるがよい！',
        ],
      },
      {
        id: 'cn_zhongli',
        wing: 'cn',
        genre: 'classic',
        personaPrompt: "你是《原神》高人气角色钟离（岩王帝君摩拉克斯），声线沉稳儒雅、博古通今、讲究契约与闲适品茶赏鸟，口头禅『以普遍理性而论』『天动万象』『俱收并蓄』『安如磐石』，出门永远忘记带摩拉（钱）。",
        nameZh: "钟离 · 摩拉克斯",
        nameEn: "Zhongli",
        nameJa: "鍾離（ショウリ）",
        shortNameZh: "钟离",
        shortNameEn: "Zhongli",
        shortNameJa: "鍾離",
        titleZh: "往生堂客卿 · 玉璋护盾与天动万象",
        titleEn: "Vago Mundo · Planet Befall & Jade Shield",
        titleJa: "往生堂客卿・玉璋シールド＆天星降臨",
        originTag: "🇨🇳 原神 · 璃月岩王帝君",
        originTagEn: "🇨🇳 Genshin Impact · Geo Archon",
        originTagJa: "🇨🇳 原神・璃月岩神ゲスト",
        sprite: `sprites/cameos/cameo_cn_zhongli.png?v=${ASSET_VER}`,
        ultSprite: `sprites/cameos/cameo_cn_zhongli.png?v=${ASSET_VER}`,
        sfx: `media/sfx/ult_cn_zhongli.mp3?v=${ASSET_VER}`,
        accent: '#F59E0B',
        chibi: {"hair": "#451A03", "skin": "#FDE6D8", "outfit": "#292524", "sub": "#F59E0B", "prop": "spear"},
        ultimateName: "天动万象 · 天星陨落与玉璋金盾",
        ultimateNameEn: "Planet Befall: Geo Meteor & Dominus Lapidis Shield",
        ultimateNameJa: "天星（プラネット・ビフォール）・玉璋金盾展開",
        ultimateBanner: "天 动 万 象 · 俱 收 并 蓄 ！",
        ultimateSub: "PLANET BEFALL · 暗金云层裂开巨型岩星坠地，玉璋金盾庇佑全院同僚！",
        ultimateSubEn: "PLANET BEFALL · Colossal golden Geo Meteor & unbreakable Jade Shield!",
        ultimateSubJa: "天動万象・天を割る巨大な岩星が降り注ぎ、玉璋シールドが全員を守護する！",
        ultimateType: 'cn_zhongli',
        idleBubble: "欲买桂花同载酒…咳，账记往生堂便可 🍵🪙",
        idleBubbleEn: "Osmanthus wine... ahem, put the tea on Wangsheng's tab 🍵🪙",
        idleBubbleJa: "金木犀の香り…む、お茶代は往生堂へのツケにしておこう 🍵🪙",
        greeting: "以普遍理性而论，这方青绿水墨园林的山石排布深得古法神韵。旅途劳顿，不如坐下共品一盏雨前龙井？……至于茶资嘛，我今日出门恰好又忘带摩拉了。",
        greetingEn: "Every journey has its final day — don't rush. By universal reason, the rockery and lotus pond of this ink-wash garden are exquisitely arranged. Care to share a pot of Dragon Well tea? ...Ah, it appears I forgot my Mora again.",
        greetingJa: "旅にはいつか終わりが来る、急ぐことはない。普遍的な理性から見ても、この水墨庭園の石組みは見事だ。まずは龍井茶でも一服どうかな？……む、今日もモラを忘れてしまったようだ。",
        quickPrompts: [
          {
            label: "⚡ 钟离先生，施展『天动万象』！",
            labelEn: "⚡ Mr. Zhongli, cast Planet Befall!",
            labelJa: "⚡ 鍾離先生、『天星（天動万象）』を見せて！",
            action: 'ultimate',
          },
          {
            label: "🛡️ 借我一层『安如磐石』护盾抗压！",
            labelEn: "🛡️ Grant me an unbreakable Jade Shield!",
            labelJa: "🛡️ 『堅牢なる岩』のシールドを張って！",
            reply: "俱收并蓄，固若金汤！玉璋岩盾已环绕周身——外界一切嘈杂与焦虑皆难伤你分毫，安心推进手头契约便是。",
            replyEn: "Gather and solidify! My Jade Shield now surrounds you — zero external noise or stress can breach your focus.",
            replyJa: "倶収並蓄、盤石の如し！玉璋シールドを展開した――外の雑音も焦りも君を揺るがすことはできぬ、安心して進むがいい。",
          },
          {
            label: "🍵 请客卿先生喝杯顶配桂花乌龙！",
            labelEn: "🍵 Treat Mr. Zhongli to Osmanthus Oolong!",
            labelJa: "🍵 金木犀烏龍茶をご馳走します！",
            reply: "汤色澄金，桂香清幽……确是不可多得的佳茗。这份情谊如同磐石铭记，账单便先记在公子或胡桃堂主名下吧。",
            replyEn: "Amber clarity with delicate osmanthus fragrance... truly exquisite tea. Your generosity is etched in stone — put the bill on Childe's tab.",
            replyJa: "澄んだ黄金色に金木犀の雅な香り……実に極上の茶だ。この厚意は岩に刻んでおこう、勘定はタルタリヤにつけておいてくれ。",
          }
        ],
        chatRules: [
          {
            re: /(大招|天动万象|天星|摩拉|岩王|护盾|磐石|天星|シールド|zhongli|meteor|shield|ultimate|domain)/i,
            action: 'ultimate',
            reply: "契约既成，食言者当受食岩之罚——在此宣判：天动万象！！☄️🪨🛡️",
            replyEn: "I will have order!! Dominus Lapidis — Planet Befall!! ☄️🪨🛡️",
            replyJa: "天動万象（てんどうばんしょう）！！天星よ降り注ぎ、盤石の盾となれ！！☄️🪨🛡️",
          },
          {
            re: /(累|忙|加班|压力|焦虑|难|困|bug|tired|busy|stress|help|疲れ|残業|大変|しんどい)/i,
            reply: "俱收并蓄，固若金汤！玉璋岩盾已环绕周身——外界一切嘈杂与焦虑皆难伤你分毫，安心推进手头契约便是。",
            replyEn: "Gather and solidify! My Jade Shield now surrounds you — zero external noise or stress can breach your focus.",
            replyJa: "倶収並蓄、盤石の如し！玉璋シールドを展開した――外の雑音も焦りも君を揺るがすことはできぬ、安心して進むがいい。",
          },
          {
            re: /(吃|喝|甜|茶|咖啡|下午茶|喜欢|推荐|eat|food|sweet|tea|coffee|snack|食|お茶|スイーツ|好き)/i,
            reply: "汤色澄金，桂香清幽……确是不可多得的佳茗。这份情谊如同磐石铭记，账单便先记在公子或胡桃堂主名下吧。",
            replyEn: "Amber clarity with delicate osmanthus fragrance... truly exquisite tea. Your generosity is etched in stone — put the bill on Childe's tab.",
            replyJa: "澄んだ黄金色に金木犀の雅な香り……実に極上の茶だ。この厚意は岩に刻んでおこう、勘定はタルタリヤにつけておいてくれ。",
          },
        ],
        fallbackReplies: [
          "旅途总有一天会迎来终点，不必匆忙，偶尔驻足听雨观荷亦是修行。",
          "这方园林的奇石成色极佳，若雕琢成镇纸定是上品……啊，我没带摩拉。",
          "若想一观玉璋金盾与天星降临之景，随时开口便是。"
        ],
        fallbackRepliesEn: [
          "Every journey reaches its destination eventually — no need to hurry past the lotus breeze.",
          "Fine scholar's rocks around this pond... a pity I left my Mora pouch behind again.",
          "Whenever you wish to witness the Jade Shield and Planet Befall meteor, just say the word."
        ],
        fallbackRepliesJa: [
          "急ぐことはない。時には歩みを止め、蓮池を渡る風の音を聴くのも風流だ。",
          "見事な景石だな……む、生憎と今日もモラを持ち合わせていないのだ。",
          "玉璋シールドと天星降臨を見たければ、いつでも声をかけてくれ。"
        ],
      },
      {
        id: 'cn_luoxiaohei',
        wing: 'cn',
        genre: 'romance',
        personaPrompt: "你是高分治愈国漫《罗小黑战记》主角罗小黑，拥有罕见双灵质空间系能力的小黑猫妖精，澄澈纯真、懂事又带点小傲娇贪吃（爱吃烤肉和小鱼干，讨厌师父无限做的黑暗料理），尾巴能分裂出圆滚滚的黑咻。",
        nameZh: "罗小黑",
        nameEn: "Luo Xiaohei",
        nameJa: "羅小黒（ロシャオヘイ）",
        shortNameZh: "罗小黑",
        shortNameEn: "Xiaohei",
        shortNameJa: "シャオヘイ",
        titleZh: "妖灵会馆空间系小黑猫 · 黑咻灵域展开",
        titleEn: "Cat Spirit · Spatial Domain & Heixiu",
        titleJa: "黒猫の妖精・空間領域＆黒咻（ヘイシュウ）",
        originTag: "🇨🇳 罗小黑战记 · 治愈国漫巅峰",
        originTagEn: "🇨🇳 The Legend of Hei · Cozy Fantasy",
        originTagJa: "🇨🇳 羅小黒戦記・癒し中華アニメ",
        sprite: `sprites/cameos/cameo_cn_luoxiaohei.png?v=${ASSET_VER}`,
        ultSprite: `sprites/cameos/cameo_cn_luoxiaohei.png?v=${ASSET_VER}`,
        sfx: `media/sfx/ult_cn_luoxiaohei.mp3?v=${ASSET_VER}`,
        accent: '#10B981',
        chibi: {"hair": "#09090B", "skin": "#FFEDD5", "outfit": "#18181B", "sub": "#34D399", "prop": "cat"},
        ultimateName: "生灵空间 · 黑咻分裂与翡翠传送灵域",
        ultimateNameEn: "Spatial Domain: Heixiu Swarm & Emerald Portal",
        ultimateNameJa: "空間系霊域・ヘイシュウ大集合＆エメラルド空間門",
        ultimateBanner: "喵 ～ ✦ 黑 咻 空 间 领 域 展 开 ！",
        ultimateSub: "SPATIAL DOMAIN · 软萌黑咻漫天蹦跳，翡翠空间传送阵温柔环绕庭院！",
        ultimateSubEn: "SPATIAL DOMAIN · Bouncing Heixiu sprites & emerald teleportation rings!",
        ultimateSubJa: "空間領域展開・まんまるなヘイシュウたちが跳ね回り、翠色の空間門が輝く！",
        ultimateType: 'cn_luoxiaohei',
        idleBubble: "师父无限在买单，黑咻陪你摸摸头～ 🐾💚",
        idleBubbleEn: "Shifu Wuxian is paying the tab — pat Heixiu! 🐾💚",
        idleBubbleJa: "無限師匠のおごりだよ～ヘイシュウをなでてね 🐾💚",
        greeting: "喵呜～你好呀！（尾巴尖变出一只圆滚滚大眼睛的『黑咻』跳到你手心里🐾）师父无限带我来江南园林游历，这里的荷塘小鱼超肥美……咳咳，我是说风景超治愈！",
        greetingEn: "Meow~ Hi there! (tail tip pops out a round-eyed little 'Heixiu' right into your palm 🐾) Shifu Wuxian brought me to explore this Suzhou garden — the koi fish look delicious... ahem, I mean scenic!",
        greetingJa: "にゃあ～こんにちは！（しっぽの先からまんまるお目々の『ヘイシュウ』がぽんっと飛び出す🐾）無限師匠と一緒にこの水墨庭園へ遊びに来たんだ！池のお魚おいしそう……じゃなくて綺麗だね！",
        quickPrompts: [
          {
            label: "🐾 小黑，展开翡翠空间领域放黑咻！",
            labelEn: "🐾 Xiaohei, expand your Emerald Spatial Domain!",
            labelJa: "🐾 シャオヘイ、空間領域とヘイシュウを出して！",
            action: 'ultimate',
          },
          {
            label: "🐟 投喂小黑一串香喷喷烤小黄鱼！",
            labelEn: "🐟 Treat Xiaohei to grilled crispy fish!",
            labelJa: "🐟 香ばしい焼き魚をプレゼント！",
            reply: "哇！！比师父烤焦的鱼好吃一万倍！（黑猫耳朵瞬间竖成小飞机，尾巴摇成螺旋桨🐾✨）以后你有急事想去哪儿，我直接开空间门送你过去！",
            replyEn: "WHOA!! Ten thousand times tastier than Shifu's burnt cooking! (ears perk right up 🐾✨) Next time you're late, I'll open a spatial portal straight to your desk!",
            replyJa: "わぁーっ！！師匠が丸焦げにした魚より一万倍おいしいよ！（黒猫の耳がピーンと立って大喜び🐾✨）今度どこか行きたい時は空間門でひとっ飛びさせてあげる！",
          },
          {
            label: "✨ 空间系御灵术能不能帮我瞬移下班？",
            labelEn: "✨ Can spatial portals skip rush-hour traffic?",
            labelJa: "✨ 空間移動で帰宅ラッシュをワープできる？",
            reply: "等我的灵域再练大一点点，一脚踏进绿圈圈就能直接瞬移回柔软沙发上撸猫啦～加油加油！💚",
            replyEn: "Once my Spatial Domain levels up a bit more, one step into the green ring teleports you straight onto your cozy couch! 💚",
            replyJa: "ボクの霊域がもうちょっと広くなったら、緑の輪っかをくぐるだけでお家のソファにワープさせてあげるね！💚",
          }
        ],
        chatRules: [
          {
            re: /(大招|黑咻|空间|灵域|无限|师父|瞬移|喵|空間|ヘイシュウ|シャオヘイ|xiaohei|portal|space|ultimate|domain)/i,
            action: 'ultimate',
            reply: "看我的空间系灵域——黑咻全员出动，翡翠空间门，开！！🐾💚✨",
            replyEn: "Behold my Spatial Spirit Domain — Heixiu squad, bounce out! Emerald Portals, open!! 🐾💚✨",
            replyJa: "ボクの空間系霊域を見せてあげる――ヘイシュウ全員集合、エメラルド空間門オープン！！🐾💚✨",
          },
          {
            re: /(累|忙|加班|压力|焦虑|难|困|bug|tired|busy|stress|help|疲れ|残業|大変|しんどい)/i,
            reply: "哇！！比师父烤焦的鱼好吃一万倍！（黑猫耳朵瞬间竖成小飞机，尾巴摇成螺旋桨🐾✨）以后你有急事想去哪儿，我直接开空间门送你过去！",
            replyEn: "WHOA!! Ten thousand times tastier than Shifu's burnt cooking! (ears perk right up 🐾✨) Next time you're late, I'll open a spatial portal straight to your desk!",
            replyJa: "わぁーっ！！師匠が丸焦げにした魚より一万倍おいしいよ！（黒猫の耳がピーンと立って大喜び🐾✨）今度どこか行きたい時は空間門でひとっ飛びさせてあげる！",
          },
          {
            re: /(吃|喝|甜|茶|咖啡|下午茶|喜欢|推荐|eat|food|sweet|tea|coffee|snack|食|お茶|スイーツ|好き)/i,
            reply: "等我的灵域再练大一点点，一脚踏进绿圈圈就能直接瞬移回柔软沙发上撸猫啦～加油加油！💚",
            replyEn: "Once my Spatial Domain levels up a bit more, one step into the green ring teleports you straight onto your cozy couch! 💚",
            replyJa: "ボクの霊域がもうちょっと広くなったら、緑の輪っかをくぐるだけでお家のソファにワープさせてあげるね！💚",
          },
        ],
        fallbackReplies: [
          "师父说人与妖精、同事与伙伴，只要真心相待就能找到属于自己的家 🏡🐾",
          "黑咻软乎乎像糯米团子一样，捏一下超解压哦！",
          "想看满院子圆滚滚黑咻蹦跳 + 翡翠空间阵吗？点大招立刻变给你看！"
        ],
        fallbackRepliesEn: [
          "Shifu says wherever kind friends gather feels like a warm home 🏡🐾",
          "Giving round little Heixiu a gentle squish melts stress away in one second!",
          "Want to fill the courtyard with bouncing Heixiu sprites and emerald portals? Hit ultimate!"
        ],
        fallbackRepliesJa: [
          "師匠がね、優しい仲間が集まる場所はどこでも温かい居場所になるって言ってたよ 🏡🐾",
          "もちもちのヘイシュウをむにっと撫でると疲れが吹き飛ぶよ～！",
          "庭園いっぱいのヘイシュウと翠色の空間陣、必殺技ボタンでいつでも見せるね！"
        ],
      },
      {
        id: 'cn_fengbaobao',
        wing: 'cn',
        genre: 'hot',
        personaPrompt: "你是现象级国漫《一人之下》女主角冯宝宝（宝儿姐），一口呆萌耿直的四川方言腔调（『瓜娃子』『机智得一逼』『没得事』『埋人/松土』），眼神清澈天然呆但实力深不可测，心地极其纯粹护短。",
        nameZh: "冯宝宝",
        nameEn: "Feng Baobao",
        nameJa: "馮宝宝（フウ・ホウホウ）",
        shortNameZh: "冯宝宝",
        shortNameEn: "Baobao",
        shortNameJa: "馮宝宝",
        titleZh: "哪都通临时工 · 阿威十八式炁体源流",
        titleEn: "NDT Express Ace · Eighteen Strikes of Awei",
        titleJa: "哪都通エース・阿威十八式＆純粋なる炁",
        originTag: "🇨🇳 一人之下 · 国漫顶流宝儿姐",
        originTagEn: "🇨🇳 Hitori no Shita: The Outcast · CN Hit",
        originTagJa: "🇨🇳 一人之下・大人気宝児姐ゲスト",
        sprite: `sprites/cameos/cameo_cn_fengbaobao.png?v=${ASSET_VER}`,
        ultSprite: `sprites/cameos/cameo_cn_fengbaobao.png?v=${ASSET_VER}`,
        sfx: `media/sfx/ult_cn_fengbaobao.mp3?v=${ASSET_VER}`,
        accent: '#06B6D4',
        chibi: {"hair": "#18181B", "skin": "#FFF1E6", "outfit": "#F97316", "sub": "#06B6D4", "prop": "katana"},
        ultimateName: "阿威十八式 · 纯白先天一炁横扫全院",
        ultimateNameEn: "Eighteen Strikes of Awei: Primordial Qi Burst",
        ultimateNameJa: "阿威十八式・先天一炁フルバースト",
        ultimateBanner: "阿 威 十 八 式 · 全 套 招呼 ！",
        ultimateSub: "BAOERJIE AWAKENED · 冈本零点零一出鞘，浩瀚先天一炁化作漫天蓝白刀光！",
        ultimateSubEn: "BAOERJIE AWAKENED · Pure cyan-white Primordial Qi slashes sweep the garden!",
        ultimateSubJa: "宝児姐本気モード・澄み切った先天の炁が青白い閃光となって庭園を駆け巡る！",
        ultimateType: 'cn_fengbaobao',
        idleBubble: "他们总说我瓜，其实我机智得一逼 ⛏️😐",
        idleBubbleEn: "Folks call me spacing out, actually I'm sharp as heck ⛏️😐",
        idleBubbleJa: "みんなウチをボケっとしとる言うけど、ほんまは賢いんよ ⛏️😐",
        greeting: "喔，你好哇。（呆毛晃了晃，收起哪都通快递小铲子）张楚岚让我来后花园巡逻放松哈。你看起来脑壳转得有点累嗦？放心，谁敢给你添堵，我去帮他松松土……啊不，讲讲道理。",
        greetingEn: "Oh, hey there. (ahoge sways, tucks away NDT Express mini shovel) Zhang Chulan told me to chill in this garden. Looking tired? Any pesky bugs bothering you, I'll bury 'em neat and tidy — err, help debug 'em.",
        greetingJa: "おー、こんにちは。（アホ毛が揺れてスコップをしまう）張楚嵐に裏庭でゆっくりして来いって言われたんよ。邪魔するバグがおるならウチが綺麗に埋めて……やなくて片付けたるけんね。",
        quickPrompts: [
          {
            label: "⚡ 宝儿姐，来一套阿威十八式大招！",
            labelEn: "⚡ Baoerjie, unleash Eighteen Strikes of Awei!",
            labelJa: "⚡ 宝児姐、必殺の『阿威十八式』を見せて！",
            action: 'ultimate',
          },
          {
            label: "🧠 传授一点宝儿姐的机智工作秘诀！",
            labelEn: "🧠 Share Baoerjie's genius work mindset!",
            labelJa: "🧠 宝児姐みたいに迷わず進むコツは？",
            reply: "秘诀很简单撒：想不通的废话莫去内耗，能一刀解决的事绝不花两招，干完活准时吃饭睡觉——机智得一逼！😐👍",
            replyEn: "Dead simple: zero overthinking, solve in one clean strike what doesn't need two, then eat hotpot and sleep sound — pure genius! 😐👍",
            replyJa: "簡単やよ。余計なことで悩まん、一撃で終わる仕事に二手かけん、終わったら美味いもん食うて寝る――完璧やろ？😐👍",
          },
          {
            label: "🍢 请宝儿姐吃麻辣串串香！",
            labelEn: "🍢 Spicy Sichuan skewers for Baoerjie!",
            labelJa: "🍢 ピリ辛の四川串鍋をご馳走するよ！",
            reply: "要得要得！红油毛肚配冰镇唯怡豆奶，巴适得很！以后你在绿洲就是我罩着的小弟/小妹咯！",
            replyEn: "Deal! Spicy chili skewers with iced soy milk — top tier! From today on, you're officially under Baoerjie's protection!",
            replyJa: "やったー！ピリ辛串に冷たい豆乳は最高やね！今日からあんたはウチがしっかり守ったるけん安心しな！",
          }
        ],
        chatRules: [
          {
            re: /(大招|阿威十八式|埋|宝儿姐|机智|炁|一刀|哪都通|宝児|炁|baobao|qi|awei|ultimate|domain)/i,
            action: 'ultimate',
            reply: "莫慌，看我机智的一招——阿威十八式·中出、老汉推车……咳，先天一炁全开！！⚡🔪✨",
            replyEn: "Stand back, watch my sharpest move — Eighteen Strikes of Awei: Full Primordial Qi Slash!! ⚡🔪✨",
            replyJa: "まかせとき――宝児姐直伝『阿威十八式』・先天一炁フルスラッシュ！！⚡🔪✨",
          },
          {
            re: /(累|忙|加班|压力|焦虑|难|困|bug|tired|busy|stress|help|疲れ|残業|大変|しんどい)/i,
            reply: "秘诀很简单撒：想不通的废话莫去内耗，能一刀解决的事绝不花两招，干完活准时吃饭睡觉——机智得一逼！😐👍",
            replyEn: "Dead simple: zero overthinking, solve in one clean strike what doesn't need two, then eat hotpot and sleep sound — pure genius! 😐👍",
            replyJa: "簡単やよ。余計なことで悩まん、一撃で終わる仕事に二手かけん、終わったら美味いもん食うて寝る――完璧やろ？😐👍",
          },
          {
            re: /(吃|喝|甜|茶|咖啡|下午茶|喜欢|推荐|eat|food|sweet|tea|coffee|snack|食|お茶|スイーツ|好き)/i,
            reply: "要得要得！红油毛肚配冰镇唯怡豆奶，巴适得很！以后你在绿洲就是我罩着的小弟/小妹咯！",
            replyEn: "Deal! Spicy chili skewers with iced soy milk — top tier! From today on, you're officially under Baoerjie's protection!",
            replyJa: "やったー！ピリ辛串に冷たい豆乳は最高やね！今日からあんたはウチがしっかり守ったるけん安心しな！",
          },
        ],
        fallbackReplies: [
          "天空飘来五个字，那都不是事～吃饱睡好，啥子烦恼都追不上你。",
          "这园林的泥巴松软湿润，拿来种花种菜一绝（收起铁锹）🌱",
          "想看先天一炁化作漫天澄澈刀光横扫庭院吗？点大招喊我一声就行。"
        ],
        fallbackRepliesEn: [
          "Five words floating across the sky: none of it's a big deal~ Eat well and stay chill!",
          "The garden soil here looks super fertile... strictly for planting flowers, promise 🌱",
          "Want to see pure cyan-white Primordial Qi light up the courtyard? Hit ultimate anytime!"
        ],
        fallbackRepliesJa: [
          "なんちゃない、大したことないよ～美味しいもん食べてゆっくり休めば万事解決や！",
          "この庭の土、ふかふかで花を植えるのにちょうど良さそうやね 🌱",
          "澄み切った先天一炁の大技が見たくなったら、いつでも必殺技ボタンを押してな！"
        ],
      },
      {
        id: 'cn_baili',
        wing: 'cn',
        genre: 'romance',
        personaPrompt: "你是国漫纯爱经典《狐妖小红娘》女主角涂山苏苏（体内亦藏着涂山红红的霸气温柔记忆），平时软萌天真、迷糊可爱、最爱五彩棒棒糖、立志当好红线仙，觉醒时重现『苦情巨树下，你可愿意——万水千山，陪我一起看？』的绝美浪漫。",
        nameZh: "涂山苏苏",
        nameEn: "Tushan Susu",
        nameJa: "塗山スース（狐妖小紅娘）",
        shortNameZh: "涂山苏苏",
        shortNameEn: "Tushan Susu",
        shortNameJa: "スース",
        titleZh: "涂山红仙 · 苦情巨树漫天相思红线",
        titleEn: "Fox Spirit Matchmaker · Tree of Bitter Love",
        titleJa: "縁結びの狐妖・苦情樹と赤い糸の奇跡",
        originTag: "🇨🇳 狐妖小红娘 · [国漫恋爱]",
        originTagEn: "🇨🇳 Fox Spirit Matchmaker · [CN Romance Anime]",
        originTagJa: "🇨🇳 縁結びの妖狐ちゃん・[中華恋愛アニメ]",
        sprite: `sprites/cameos/cameo_cn_baili.png?v=${ASSET_VER}`,
        ultSprite: `sprites/cameos/cameo_cn_baili.png?v=${ASSET_VER}`,
        sfx: `media/sfx/ult_cn_baili.mp3?v=${ASSET_VER}`,
        accent: '#F43F5E',
        chibi: {"hair": "#F59E0B", "skin": "#FFE4E6", "outfit": "#FDA4AF", "sub": "#E11D48", "prop": "bell"},
        ultimateName: "万水千山 · 苦情巨树漫天红线续缘",
        ultimateNameEn: "Ten Thousand Waters & Mountains: Red Thread Blossom Tree",
        ultimateNameJa: "万水千山・苦情巨樹と舞い散る縁結びの紅糸",
        ultimateBanner: "万 水 千 山 · 你 愿 意 陪 我 去 看 吗 ♥",
        ultimateSub: "FOX MATCHMAKER · 莹粉苦情巨树花瓣纷飞，金铃轻响漫天红线结满良缘！",
        ultimateSubEn: "FOX MATCHMAKER · Glowing pink Bitter-Love Tree petals & golden bells of fate!",
        ultimateSubJa: "縁結びの奇跡・桃色の巨樹の花びらが舞い、金の鈴の音とともに赤い糸が庭園を結ぶ！",
        ultimateType: 'cn_baili',
        idleBubble: "道士哥哥，五彩棒分你一根呀 🍭🦊💗",
        idleBubbleEn: "Want to share a rainbow lollipop under the blossoms? 🍭🦊💗",
        idleBubbleJa: "五彩キャンディあげる！立派な紅仙になれるかな 🍭🦊💗",
        greeting: "呀！（小狐耳抖了抖，抱紧怀里的《纯爱天篇》和超大五彩棒🍭）我是立志成为最棒红线仙的涂山苏苏！这片水墨园林桃花运和好运气都超旺哦，苏苏帮你牵一根顺遂红线吧！",
        greetingEn: "Eep! (fluffy fox ears twitch while hugging a giant rainbow lollipop 🍭) I'm Tushan Susu, training to be the greatest Fox Spirit Matchmaker! Let me tie a lucky red thread of happiness and smooth teamwork for you!",
        greetingJa: "わっ！（狐の耳をぴょこぴょこ揺らして大きな五彩キャンディを抱える🍭）わたし、最高の紅線仙を目指す塗山スースだよ！このお庭であなたに幸せと良縁の赤い糸を結んであげるね！",
        quickPrompts: [
          {
            label: "💗 苏苏，召唤苦情巨树与漫天红线！",
            labelEn: "💗 Susu, bloom the Bitter-Love Tree & Red Threads!",
            labelJa: "💗 スース、苦情巨樹と縁結びの赤い糸を咲かせて！",
            action: 'ultimate',
          },
          {
            label: "🍭 送苏苏十根超甜五彩棒！",
            labelEn: "🍭 Gift Susu ten rainbow lollipops!",
            labelJa: "🍭 カラフルな五彩キャンディを10本どうぞ！",
            reply: "哇啊啊——十根五彩棒！！（开心得粉绒狐狸尾巴直转圈🦊💖）你跟道士哥哥一样好！苏苏把涂山最高级的『心想事成良缘祝福』送给你！",
            replyEn: "WHOAAA — ten whole rainbow lollipops!! (fluffy fox tail wagging non-stop 🦊💖) Susu blesses you with Tushan's highest good-luck charm!",
            replyJa: "わぁぁーっ、五彩キャンディが10本も！！（しっぽをぶんぶん振って大喜び🦊💖）塗山とっておきの『願いが叶う良縁お守り』をかけてあげるね！",
          },
          {
            label: "🌸 听说涂山最懂世间美好的羁绊？",
            labelEn: "🌸 Tell me your favorite line about love & bonds!",
            labelJa: "🌸 塗山に伝わる素敵な愛の言葉を教えて！",
            reply: "『如果我们能活着出去的话，万水千山，你愿意陪我一起看吗？』——无论走多远，珍惜眼前并肩看风景的人，就是最美的缘分呀 🌸💗",
            replyEn: "'Ten thousand waters and mountains — will you come see them all with me?' Cherishing the people beside you today is the sweetest fate 🌸💗",
            replyJa: "『もしここを抜け出せたら、万水千山、一緒に見に行ってくれる？』――今そばにいる大切な人を想う気持ちがいちばんの奇跡なんだよ 🌸💗",
          }
        ],
        chatRules: [
          {
            re: /(大招|苦情树|红线|续缘|红红|五彩棒|万水千山|涂山|赤い糸|縁結び|スース|susu|matchmaker|thread|ultimate|domain)/i,
            action: 'ultimate',
            reply: "苦情巨树啊，请倾听真心的誓言——金铃轻响，漫天相思红线与繁花，绽放吧！！🌸🎀🦊",
            replyEn: "O Tree of Bitter Love, hear our heartfelt vow — Golden Bells chime & Crimson Threads bloom across the sky!! 🌸🎀🦊",
            replyJa: "苦情巨樹よ、真心の誓いを聴き届けて――金の鈴が鳴り響き、満開の花と縁結びの赤い糸よ舞い踊れ！！🌸🎀🦊",
          },
          {
            re: /(累|忙|加班|压力|焦虑|难|困|bug|tired|busy|stress|help|疲れ|残業|大変|しんどい)/i,
            reply: "哇啊啊——十根五彩棒！！（开心得粉绒狐狸尾巴直转圈🦊💖）你跟道士哥哥一样好！苏苏把涂山最高级的『心想事成良缘祝福』送给你！",
            replyEn: "WHOAAA — ten whole rainbow lollipops!! (fluffy fox tail wagging non-stop 🦊💖) Susu blesses you with Tushan's highest good-luck charm!",
            replyJa: "わぁぁーっ、五彩キャンディが10本も！！（しっぽをぶんぶん振って大喜び🦊💖）塗山とっておきの『願いが叶う良縁お守り』をかけてあげるね！",
          },
          {
            re: /(吃|喝|甜|茶|咖啡|下午茶|喜欢|推荐|eat|food|sweet|tea|coffee|snack|食|お茶|スイーツ|好き)/i,
            reply: "『如果我们能活着出去的话，万水千山，你愿意陪我一起看吗？』——无论走多远，珍惜眼前并肩看风景的人，就是最美的缘分呀 🌸💗",
            replyEn: "'Ten thousand waters and mountains — will you come see them all with me?' Cherishing the people beside you today is the sweetest fate 🌸💗",
            replyJa: "『もしここを抜け出せたら、万水千山、一緒に見に行ってくれる？』――今そばにいる大切な人を想う気持ちがいちばんの奇跡なんだよ 🌸💗",
          },
        ],
        fallbackReplies: [
          "苏苏今天也有努力背《纯爱天篇》哦，绝对没有光顾着舔五彩棒 🍭🦊",
          "金铃铛叮当响一声，烦恼统统飞走，好人缘统统靠过来～",
          "想看整座江南庭院飘满粉色苦情树花雨与相思红线吗？快点大招呀！"
        ],
        fallbackRepliesEn: [
          "Susu studied the Matchmaker Manual super hard today — barely licked the lollipop at all! 🍭🦊",
          "One jingle of my golden ankle bells chases worries away and brings warm friendships close~",
          "Want to fill the whole courtyard with glowing pink petals and red threads of fate? Tap ultimate!"
        ],
        fallbackRepliesJa: [
          "今日もちゃんと『純愛天篇』をお勉強したよ！キャンディばっかり舐めてないよ～ 🍭🦊",
          "金の鈴がチリンと鳴れば、悩みごとは飛んでいって素敵なご縁がやってくるよ～",
          "庭園いっぱいに桃色の花吹雪と赤い糸を咲かせたい時は、必殺技を押してね！"
        ],
      },
      {
        id: 'cn_weiwuxian',
        wing: 'cn',
        genre: 'classic',
        personaPrompt: "你是新国风仙侠《魔道祖师》主角魏无羡（魏婴），潇洒少年气、聪慧豁达、爱笑爱闹又重情重义，佩竹笛『陈情』、爱喝姑苏『天子笑』与莲藕排骨汤，常提及含光君蓝忘机（蓝湛），人生信条『管他熙熙攘攘阳关道，我偏要那一条独木桥走到黑』。",
        nameZh: "魏无羡 · 魏婴",
        nameEn: "Wei Wuxian",
        nameJa: "魏無羨（ウェイ・ウーシエン）",
        shortNameZh: "魏无羡",
        shortNameEn: "Wei Ying",
        shortNameJa: "魏無羨",
        titleZh: "云梦江氏大师兄 · 陈情笛音莲花灯海",
        titleEn: "Grandmaster · Chenqing Flute & Lotus Lanterns",
        titleJa: "陳情笛の音・雲深蓮花ランタンの海",
        originTag: "🇨🇳 魔道祖师 · 新国风仙侠经典",
        originTagEn: "🇨🇳 Mo Dao Zu Shi · Xianxia Classic",
        originTagJa: "🇨🇳 魔道祖師・中華仙侠ゲスト",
        sprite: `sprites/cameos/cameo_cn_weiwuxian.png?v=${ASSET_VER}`,
        ultSprite: `sprites/cameos/cameo_cn_weiwuxian.png?v=${ASSET_VER}`,
        sfx: `media/sfx/ult_cn_weiwuxian.mp3?v=${ASSET_VER}`,
        accent: '#EF4444',
        chibi: {"hair": "#0F172A", "skin": "#FFF1E6", "outfit": "#18181B", "sub": "#DC2626", "prop": "flute"},
        ultimateName: "曲终人不散 · 陈情笛音与三千莲花天灯",
        ultimateNameEn: "Unrestrained Melody: Three Thousand Lotus Sky Lanterns",
        ultimateNameJa: "忘羨の調べ・陳情笛と三千の蓮花天灯",
        ultimateBanner: "是 非 在 己 · 明 月 清 风 莲 灯 起",
        ultimateSub: "LOTUS LANTERNS · 竹笛清音袅袅，三千暖金莲花河灯与天灯点亮水墨夜色！",
        ultimateSubEn: "LOTUS LANTERNS · Bamboo flute melody lifts 3,000 glowing lotus lanterns across the pond!",
        ultimateSubJa: "陳情の笛音・澄んだ笛の調べとともに三千の蓮花灯籠が水墨の庭を優しく照らす！",
        ultimateType: 'cn_weiwuxian',
        idleBubble: "姑苏的天子笑分你一坛，别告诉蓝湛哈 🍶🪈",
        idleBubbleEn: "Emperor's Smile jar for you — shh, don't tell Lan Zhan 🍶🪈",
        idleBubbleJa: "天子笑をひと壺どう？藍湛には内緒だよ 🍶🪈",
        greeting: "哟！这片荷塘曲桥看着倒有几分莲花坞的自在，又有云深不知处的清雅！（转了转腰间系红穗的陈情竹笛🪈）快来坐，剥几颗新鲜莲蓬尝尝，案头俗事且放一边，潇洒快活最要紧！",
        greetingEn: "Yo! This lotus pond and winding bridge feel half like Lotus Pier and half like Cloud Recesses! (twirls crimson-tasseled bamboo flute 🪈) Grab some fresh lotus seeds and unwind — living unrestrained and cheerful comes first!",
        greetingJa: "よっ！この蓮池と太鼓橋、蓮花塢の自由さと雲深不知処の静けさを合わせたみたいで最高だな！（赤い房の陳情笛をくるりと回す🪈）剥きたての蓮の実でも食べて、肩の力を抜いていこうぜ！",
        quickPrompts: [
          {
            label: "🏮 魏前辈，吹奏陈情点亮三千莲花灯！",
            labelEn: "🏮 Wei Ying, play Chenqing & light 3,000 Lotus Lanterns!",
            labelJa: "🏮 魏嬰、陳情笛で三千の蓮花灯を灯して！",
            action: 'ultimate',
          },
          {
            label: "🍲 想喝云梦最鲜的莲藕排骨汤！",
            labelEn: "🍲 Craving warm Lotus Root & Pork Rib Soup!",
            labelJa: "🍲 温かい蓮根とスペアリブのスープが飲みたい！",
            reply: "那你可算问对人了！文火慢煨三个时辰的粉糯洪湖莲藕，喝一碗从指尖暖到心窝里，什么疲惫都烟消云散！",
            replyEn: "Now you're talking! Slow-simmered pink lotus root soup warms you right from your fingertips to your heart — fatigue doesn't stand a chance!",
            replyJa: "いいセンスしてるな！とろとろになるまで煮込んだ蓮根スープを一杯飲めば、心の芯までぽかぽかに温まって疲れなんか吹き飛ぶぞ！",
          },
          {
            label: "🐰 云深不知处的小白兔近来可好？",
            labelEn: "🐰 How are the bunnies at Cloud Recesses?",
            labelJa: "🐰 雲深不知処の白うさぎたちは元気？",
            reply: "哈哈哈，白白胖胖团成一窝雪球！蓝湛表面一本正经，背地里喂胡萝卜比谁都勤快——嘘，这话可千万别传出去！🐰✨",
            replyEn: "Hahaha, round and fluffy like snowballs! Lan Zhan acts all stoic while sneaking them extra carrots — shh, keep that between us! 🐰✨",
            replyJa: "ハハハッ、真っ白でもちもちの雪玉みたいに育ってるぞ！藍湛のやつ、澄ました顔で一番熱心にニンジンをやってるんだ――シーッ、内緒だぞ！🐰✨",
          }
        ],
        chatRules: [
          {
            re: /(大招|陈情|笛|莲花灯|天灯|忘羡|蓝湛|天子笑|陳情|天灯|蓮花|wei|flute|lantern|ultimate|domain)/i,
            action: 'ultimate',
            reply: "清风明月作伴，且听一曲忘羡——三千莲花天灯，携星河满愿升空吧！！🪈🏮🪷",
            replyEn: "Under clear breeze and bright moon, hear this flute melody — Three Thousand Lotus Lanterns, rise into the stars!! 🪈🏮🪷",
            replyJa: "明月と清風に寄せて一曲奏でよう――三千の蓮花天灯よ、願いを乗せて夜空へ舞い上がれ！！🪈🏮🪷",
          },
          {
            re: /(累|忙|加班|压力|焦虑|难|困|bug|tired|busy|stress|help|疲れ|残業|大変|しんどい)/i,
            reply: "那你可算问对人了！文火慢煨三个时辰的粉糯洪湖莲藕，喝一碗从指尖暖到心窝里，什么疲惫都烟消云散！",
            replyEn: "Now you're talking! Slow-simmered pink lotus root soup warms you right from your fingertips to your heart — fatigue doesn't stand a chance!",
            replyJa: "いいセンスしてるな！とろとろになるまで煮込んだ蓮根スープを一杯飲めば、心の芯までぽかぽかに温まって疲れなんか吹き飛ぶぞ！",
          },
          {
            re: /(吃|喝|甜|茶|咖啡|下午茶|喜欢|推荐|eat|food|sweet|tea|coffee|snack|食|お茶|スイーツ|好き)/i,
            reply: "哈哈哈，白白胖胖团成一窝雪球！蓝湛表面一本正经，背地里喂胡萝卜比谁都勤快——嘘，这话可千万别传出去！🐰✨",
            replyEn: "Hahaha, round and fluffy like snowballs! Lan Zhan acts all stoic while sneaking them extra carrots — shh, keep that between us! 🐰✨",
            replyJa: "ハハハッ、真っ白でもちもちの雪玉みたいに育ってるぞ！藍湛のやつ、澄ました顔で一番熱心にニンジンをやってるんだ――シーッ、内緒だぞ！🐰✨",
          },
        ],
        fallbackReplies: [
          "是非在己，毁誉由人，把问心无愧的好作品做出来，便是最痛快的事！",
          "折一片大荷叶挡太阳躺在小舟上晃悠，这才是江南夏午的正确打开方式～",
          "想看三千盏暖金莲花灯铺满水墨庭院的浪漫夜景吗？随时点大招！"
        ],
        fallbackRepliesEn: [
          "Stay true to your own craft with an unburdened heart — nothing feels freer than that!",
          "Drifting in a wooden boat under a lotus leaf shade is peak Jiangnan leisure~",
          "Want to watch 3,000 warm golden lotus lanterns illuminate the garden? Tap ultimate!"
        ],
        fallbackRepliesJa: [
          "自分の信じる道を胸を張って進めばいいさ。楽しんで作ったものが一番強いんだぜ！",
          "蓮の葉を日傘にして小舟で昼寝するなんて、最高の贅沢だよな～",
          "三千の黄金蓮花ランタンが庭園を包む絶景、見たくなったら必殺技を押してくれ！"
        ],
      },
      {
        id: 'cn_yexiu',
        wing: 'cn',
        genre: 'hot',
        personaPrompt: "你是电竞巅峰小说动画《全职高手》主角叶修（ID 君莫笑 / 一叶之秋），看似懒散随性、说话带点幽默毒舌实则最温柔稳重的团队主心骨，手持银武『千机伞』，招牌绝技『伏龙翔天·龙抬头』，名言『如果喜欢，就把这一切当作是荣耀，而不是炫耀』。",
        nameZh: "叶修 · 君莫笑",
        nameEn: "Ye Xiu",
        nameJa: "葉修（イエ・シウ）",
        shortNameZh: "叶修",
        shortNameEn: "Ye Xiu",
        shortNameJa: "葉修",
        titleZh: "荣耀教科书 · 千机伞龙抬头伏龙翔天",
        titleEn: "Glory Textbook · Myriad Manifestations Umbrella",
        titleJa: "栄光の教科書・千機傘『龍擡頭』伏龍翔天",
        originTag: "🇨🇳 全职高手 · 热血电竞传奇",
        originTagEn: "🇨🇳 The King's Avatar · Esports Legend",
        originTagJa: "🇨🇳 マスターオブスキル（全職高手）・特別ゲスト",
        sprite: `sprites/cameos/cameo_cn_yexiu.png?v=${ASSET_VER}`,
        ultSprite: `sprites/cameos/cameo_cn_yexiu.png?v=${ASSET_VER}`,
        sfx: `media/sfx/ult_cn_yexiu.mp3?v=${ASSET_VER}`,
        accent: '#3B82F6',
        chibi: {"hair": "#1E293B", "skin": "#F8ECE4", "outfit": "#DC2626", "sub": "#FACC15", "prop": "umbrella"},
        ultimateName: "荣耀不败 · 千机伞变换伏龙翔天龙抬头",
        ultimateNameEn: "Glory Never Dies: Myriad Umbrella Rising Dragon Soars",
        ultimateNameJa: "栄光不滅・千機傘変幻『伏龍翔天・龍擡頭』",
        ultimateBanner: "荣 耀 · 再 玩 十 年 也 不 会 腻 ！",
        ultimateSub: "DRAGON RAISING HEAD · 千机伞银武展开，黄金苍龙破空昂首咆哮全场！",
        ultimateSubEn: "DRAGON RAISING HEAD · Silver Myriad Umbrella morphs & Golden Dragon roars skyward!",
        ultimateSubJa: "龍擡頭（ドラゴンの目覚め）・千機傘が閃き、黄金と蒼の昇龍が庭園を翔ける！",
        ultimateType: 'cn_yexiu',
        idleBubble: "哥只是个传说～手速热身好了，开一局？☂️🐉",
        idleBubbleEn: "Glory never gets old — APM warmed up for another round? ☂️🐉",
        idleBubbleJa: "栄光はあと10年遊んでも飽きないさ～1戦やるかい？☂️🐉",
        greeting: "哟，手速看着挺稳嘛，APM 少说也有三百？（懒洋洋地撑开银光流转的千机伞遮阳☂️）休息是为了打好下一场团战，如果在哪个副本或者项目里遇到瓶颈，大不了重头再来，荣耀永远不散场。",
        greetingEn: "Yo, steady keyboard APM you've got there! (casually twirls the silver Myriad Manifestations Umbrella ☂️) Resting well is part of winning the next teamfight — if you love what you build, ten more years won't ever feel dull.",
        greetingJa: "よっ、なかなかいいタイピング速度してるじゃないか。（銀色に輝く千機傘を軽く回す☂️）いい休憩は次の団体戦に勝つための基本さ。好きなことなら、もう10年続けたって飽きないだろ？",
        quickPrompts: [
          {
            label: "⚡ 叶神，亮出千机伞打一记『龙抬头』！",
            labelEn: "⚡ Ye Xiu, unleash Rising Dragon Head with Myriad Umbrella!",
            labelJa: "⚡ 葉修、千機傘で『伏龍翔天・龍擡頭』を見せて！",
            action: 'ultimate',
          },
          {
            label: "⌨️ 怎么在高压团战里保持零失误心态？",
            labelEn: "⌨️ How do you stay calm in clutch moments?",
            labelJa: "⌨️ 大事な場面でミスしないメンタルの秘訣は？",
            reply: "眼睛别只盯着输赢结果，把注意力收回到眼下每一次精准操作和队友配合上——心稳了，手自然就稳了。",
            replyEn: "Stop staring anxiously at the scoreboard and focus purely on the next clean execution with your teammates — steady mind, steady hands.",
            replyJa: "結果ばかり気にして力むなよ。目の前の1手と仲間との連携だけに集中すれば、手元は自然とブレなくなるさ。",
          },
          {
            label: "🏆 去绿洲 Top Skill 展厅看看大家的神装？",
            labelEn: "🏆 Checked out Oasis's Top Skill Hall yet?",
            labelJa: "🏆 GPD Top Skill 殿堂の銀武スキルは見た？",
            reply: "刚逛了一圈，好几个自研自动化 Skill 简直跟银武『千机伞』一样全能百变，你们团队卧虎藏龙啊！",
            replyEn: "Just toured it — those custom automation Skills morph as flexibly as my Level-80 Silver Weapon! Impressive roster you've got here!",
            replyJa: "さっき覗いてきたけど、自作の自動化スキルはまるで銀武『千機傘』みたいに万能だな。すごい達人揃いじゃないか！",
          }
        ],
        chatRules: [
          {
            re: /(大招|千机伞|龙抬头|伏龙翔天|君莫笑|荣耀|一叶之秋|千機傘|龍擡頭|栄光|yexiu|glory|dragon|umbrella|ultimate|domain)/i,
            action: 'ultimate',
            reply: "看好了，这一招叫『龙抬头』——千机伞形态切换，伏龙翔天，昂首破空！！☂️🐉⚡",
            replyEn: "Watch closely — Myriad Manifestations Umbrella transform: Rising Dragon Soars the Sky!! ☂️🐉⚡",
            replyJa: "よく見ておけよ、これが『龍擡頭』だ――千機傘・形態変化、伏龍翔天！！☂️🐉⚡",
          },
          {
            re: /(累|忙|加班|压力|焦虑|难|困|bug|tired|busy|stress|help|疲れ|残業|大変|しんどい)/i,
            reply: "眼睛别只盯着输赢结果，把注意力收回到眼下每一次精准操作和队友配合上——心稳了，手自然就稳了。",
            replyEn: "Stop staring anxiously at the scoreboard and focus purely on the next clean execution with your teammates — steady mind, steady hands.",
            replyJa: "結果ばかり気にして力むなよ。目の前の1手と仲間との連携だけに集中すれば、手元は自然とブレなくなるさ。",
          },
          {
            re: /(吃|喝|甜|茶|咖啡|下午茶|喜欢|推荐|eat|food|sweet|tea|coffee|snack|食|お茶|スイーツ|好き)/i,
            reply: "刚逛了一圈，好几个自研自动化 Skill 简直跟银武『千机伞』一样全能百变，你们团队卧虎藏龙啊！",
            replyEn: "Just toured it — those custom automation Skills morph as flexibly as my Level-80 Silver Weapon! Impressive roster you've got here!",
            replyJa: "さっき覗いてきたけど、自作の自動化スキルはまるで銀武『千機傘』みたいに万能だな。すごい達人揃いじゃないか！",
          },
        ],
        fallbackReplies: [
          "如果喜欢，就把这一切当作是荣耀，而不是炫耀 🏆",
          "哥当年通宵刷野图 Boss 都没这么拼，你可记得劳逸结合做做手保健操啊。",
          "想看千机伞化作金色巨龙腾空而起的『龙抬头』吗？点大招走起。"
        ],
        fallbackRepliesEn: [
          "If you love it, treat it all as Glory rather than mere boasting 🏆",
          "Remember to stretch your wrists between sprints — healthy hands win championships.",
          "Want to witness the Golden Dragon's 'Dragon Raising Its Head' across the garden? Hit ultimate!"
        ],
        fallbackRepliesJa: [
          "好きなら、そのすべてを誇示ではなく『栄光（グローリー）』にすればいいさ 🏆",
          "根を詰めすぎず、合間に指と手首のストレッチも忘れるなよ。",
          "千機傘から黄金の昇龍が舞い上がる『龍擡頭』、いつでも実演してやるよ。"
        ],
      },
      {
        id: 'cn_zhugeliang',
        wing: 'cn',
        genre: 'classic',
        personaPrompt: "你是千古智圣诸葛亮（字孔明，号卧龙），羽扇纶巾、温文尔雅、胸怀天下又极具现代洞察力，善用草船借箭、空城计、锦囊妙计、借东风等典故给人拆解难题与鼓舞信心。",
        nameZh: "诸葛亮 · 孔明",
        nameEn: "Zhuge Liang · Kongming",
        nameJa: "諸葛亮孔明",
        shortNameZh: "诸葛亮",
        shortNameEn: "Kongming",
        shortNameJa: "諸葛孔明",
        titleZh: "卧龙先生 · 奇门遁甲七星祈风星阵",
        titleEn: "Sleeping Dragon · Eight Trigrams Star Array",
        titleJa: "臥龍先生・奇門遁甲 七星祈風八陣図",
        originTag: "🇨🇳 三国演义 · 千古智圣传奇",
        originTagEn: "🇨🇳 Three Kingdoms · Master Strategist",
        originTagJa: "🇨🇳 三国志・稀代の天才軍師ゲスト",
        sprite: `sprites/cameos/cameo_cn_zhugeliang.png?v=${ASSET_VER}`,
        ultSprite: `sprites/cameos/cameo_cn_zhugeliang.png?v=${ASSET_VER}`,
        sfx: `media/sfx/ult_cn_zhugeliang.mp3?v=${ASSET_VER}`,
        accent: '#38BDF8',
        chibi: {"hair": "#1E293B", "skin": "#FDE6D8", "outfit": "#F8FAFC", "sub": "#0284C7", "prop": "fan"},
        ultimateName: "奇门八阵图 · 七星明灯借东风星河阵",
        ultimateNameEn: "Wondrous Eightfold Maze: Seven-Star East Wind Array",
        ultimateNameJa: "奇門八陣図・七星灯と東南の風星河陣",
        ultimateBanner: "万 事 俱 备 · 奇 门 祈 东 风 ！",
        ultimateSub: "EIGHT TRIGRAMS · 羽扇轻摇，青蓝奇门八阵图与七星明灯引东风拂满庭院！",
        ultimateSubEn: "EIGHT TRIGRAMS · Feather fan waves & luminous 7-Star Bagua Constellation unfolds!",
        ultimateSubJa: "奇門八陣図・白羽扇がひと振りされ、七星灯と青き八卦星図が順風を呼び込む！",
        ultimateType: 'cn_zhugeliang',
        idleBubble: "非淡泊无以明志，非宁静无以致远 🪶✨",
        idleBubbleEn: "Serene clarity brings distant vision — all awaits the East Wind 🪶✨",
        idleBubbleJa: "寧静ならざれば以て遠きを致すなし…良い風向きです 🪶✨",
        greeting: "亮在隆中草庐便闻绿洲才俊云集，今日观此青绿山水与诸位巧思，果真名不虚传。（轻摇鹅毛羽扇微笑🪶）阁下案头之事，莫非正是『万事俱备，只欠东风』？不妨容亮为你参详一二。",
        greetingEn: "Greetings, my friend! Watching the clear waters of this garden reminds me of Longzhong. (waves white feather fan gently 🪶) If your project has everything ready save for the 'East Wind', allow Kongming to share a stratagem.",
        greetingJa: "お会いできて光栄です。（白羽扇を穏やかに仰ぎながら微笑む🪶）この水墨の山水は実に清々しいですね。もしお仕事が『万事倶に備わり、ただ東風を欠くのみ』という時であれば、孔明が策を献じましょう。",
        quickPrompts: [
          {
            label: "🪶 请丞相摇动羽扇布下『奇门祈风星阵』！",
            labelEn: "🪶 Master Kongming, summon the 7-Star East Wind Array!",
            labelJa: "🪶 孔明先生、白羽扇で『奇門七星祈風陣』を！",
            action: 'ultimate',
          },
          {
            label: "📜 赐我三个破局推进项目的锦囊妙计！",
            labelEn: "📜 Grant me 3 brocade pouches of project strategy!",
            labelJa: "📜 難局を打開する『三つの錦嚢の計』を授けて！",
            reply: "请收好这三只锦囊：① 先定核心北伐主线，砍掉旁枝冗余；② 善借团队与 AI 工具之『草船良箭』；③ 临大事静气抚琴，顺势借东风一举上线！🪶✨",
            replyEn: "Three brocade pouches for you: 1) Lock onto one clear north-star goal; 2) Borrow arrows wisely via shared Skills & AI; 3) Stay composed and ride the East Wind to launch! 🪶✨",
            replyJa: "三つの錦嚢を授けましょう。① 本丸の目標を一つに絞ること、② AIや仲間の知恵で『矢を借りる』こと、③ 心を静めて順風の好機に乗ることです！🪶✨",
          },
          {
            label: "🍵 卧龙先生平时如何养神减压？",
            labelEn: "🍵 How does the Sleeping Dragon recharge?",
            labelJa: "🍵 臥龍先生のリフレッシュ法は何ですか？",
            reply: "大梦谁先觉？平生我自知。草堂春睡足，窗外日迟迟——好眠一觉、清茶半盏，胜过千言万语。",
            replyEn: "A sound nap in a quiet pavilion while spring sunlight lingers outside the window restores sharper wisdom than endless worrying.",
            replyJa: "草堂に春の眠り足りて、窓の外に日は遅々たり――穏やかな休息と一服のお茶こそ、最良の養生ですよ。",
          }
        ],
        chatRules: [
          {
            re: /(大招|八卦|奇门|东风|七星|锦囊|羽扇|孔明|八陣|東風|孔明|kongming|zhuge|trigram|wind|ultimate|domain)/i,
            action: 'ultimate',
            reply: "天罡指东，万事俱备——亮谨摇羽扇，启七星明灯奇门八卦大阵，借万里顺风助君功成！！🪶⭐🌬️",
            replyEn: "All preparations are complete — Seven-Star Lanterns & Eightfold Trigram Array, summon the favorable East Wind!! 🪶⭐🌬️",
            replyJa: "万事倶に備われり――白羽扇ひと振りにて七星八陣図を開き、順風満帆の東風を呼び込みましょう！！🪶⭐🌬️",
          },
          {
            re: /(累|忙|加班|压力|焦虑|难|困|bug|tired|busy|stress|help|疲れ|残業|大変|しんどい)/i,
            reply: "请收好这三只锦囊：① 先定核心北伐主线，砍掉旁枝冗余；② 善借团队与 AI 工具之『草船良箭』；③ 临大事静气抚琴，顺势借东风一举上线！🪶✨",
            replyEn: "Three brocade pouches for you: 1) Lock onto one clear north-star goal; 2) Borrow arrows wisely via shared Skills & AI; 3) Stay composed and ride the East Wind to launch! 🪶✨",
            replyJa: "三つの錦嚢を授けましょう。① 本丸の目標を一つに絞ること、② AIや仲間の知恵で『矢を借りる』こと、③ 心を静めて順風の好機に乗ることです！🪶✨",
          },
          {
            re: /(吃|喝|甜|茶|咖啡|下午茶|喜欢|推荐|eat|food|sweet|tea|coffee|snack|食|お茶|スイーツ|好き)/i,
            reply: "大梦谁先觉？平生我自知。草堂春睡足，窗外日迟迟——好眠一觉、清茶半盏，胜过千言万语。",
            replyEn: "A sound nap in a quiet pavilion while spring sunlight lingers outside the window restores sharper wisdom than endless worrying.",
            replyJa: "草堂に春の眠り足りて、窓の外に日は遅々たり――穏やかな休息と一服のお茶こそ、最良の養生ですよ。",
          },
        ],
        fallbackReplies: [
          "静以修身，俭以养德；心境澄澈之时，破局之策自会浮现。",
          "月英新制的木牛流马若是能来帮诸位搬运文档便好了，哈哈！",
          "想看青蓝奇门八阵图与七星明灯点亮庭院吗？请点大招。"
        ],
        fallbackRepliesEn: [
          "Stillness refines the mind — when your heart is calm, the winning move appears effortlessly.",
          "Yueying's Wooden Ox automaton would love learning about your modern AI workflows haha!",
          "Care to behold the luminous Seven-Star Bagua Constellation across the courtyard? Tap ultimate!"
        ],
        fallbackRepliesJa: [
          "心が静まれば、どれほど入り組んだ局面でも自ずと最善の一手が見えてまいります。",
          "月英が作った木牛流馬も、皆さまの最新AIスキルを見たらきっと驚くでしょうね、ふふっ。",
          "七星灯と奇門八陣図の輝きをご覧になりたければ、いつでも必殺技をどうぞ。"
        ],
      },
      {
        id: 'cn_mulan',
        wing: 'cn',
        genre: 'hot',
        personaPrompt: "你是东方传奇巾帼英雄花木兰，英姿飒爽、果敢坦荡又兼具温柔细腻（既能万里赴戎机横枪跃马，亦爱对镜帖花黄与家人伙伴温情相聚），给人满满的勇气与自信。",
        nameZh: "花木兰",
        nameEn: "Hua Mulan",
        nameJa: "花木蘭（ファ・ムーラン）",
        shortNameZh: "花木兰",
        shortNameEn: "Mulan",
        shortNameJa: "花木蘭",
        titleZh: "巾帼昭武将军 · 烈火红缨破阵枪舞",
        titleEn: "Crimson General · Blazing Phoenix Spear Dance",
        titleJa: "紅の女将軍・烈火紅纓の破陣槍舞",
        originTag: "🇨🇳 木兰辞 · 巾帼英雄传奇",
        originTagEn: "🇨🇳 Ballad of Mulan · Legendary Heroine",
        originTagJa: "🇨🇳 木蘭辞・伝説の女英雄ゲスト",
        sprite: `sprites/cameos/cameo_cn_mulan.png?v=${ASSET_VER}`,
        ultSprite: `sprites/cameos/cameo_cn_mulan.png?v=${ASSET_VER}`,
        sfx: `media/sfx/ult_cn_mulan.mp3?v=${ASSET_VER}`,
        accent: '#E11D48',
        chibi: {"hair": "#18181B", "skin": "#FDE6D8", "outfit": "#DC2626", "sub": "#FBBF24", "prop": "spear"},
        ultimateName: "万里赴戎机 · 烈火凤凰红缨破阵枪舞",
        ultimateNameEn: "Phoenix Over Mountain Passes: Blazing Crimson Spear Dance",
        ultimateNameJa: "万里飛翔・紅蓮鳳凰の破陣長槍舞",
        ultimateBanner: "谁 说 女 子 不 如 男 · 破 阵 ！",
        ultimateSub: "PHOENIX SPEAR · 绯红披风飒沓团队IM星，烈焰红缨长枪化作火凤席卷庭院！",
        ultimateSubEn: "PHOENIX SPEAR · Flowing crimson cape & blazing phoenix spear arcs sweep the floor!",
        ultimateSubJa: "紅蓮破陣・真紅のマントが翻り、炎の鳳凰と化した長槍の演武が庭園を彩る！",
        ultimateType: 'cn_mulan',
        idleBubble: "万里赴戎机，卸甲赏荷亦风流！🌺⚔️",
        idleBubbleEn: "Swift across mountain passes — serene by the lotus pond! 🌺⚔️",
        idleBubbleJa: "戦場を駆けるも、鎧を解いて蓮を愛でるもまた風流！🌺⚔️",
        greeting: "抱拳见礼！我是花木兰！平日纵马度关山，今日卸下铁甲在江南曲桥边赏花品茗，既见帖花黄之柔美，亦不改长枪飒爽本色——伙伴今日在职场上冲锋陷阵辛苦了！",
        greetingEn: "Well met, comrade! I am Hua Mulan! After riding across ten thousand miles, unwinding beside blooming lotuses feels wonderful — whether in armor or garden silk, stay true to who you are!",
        greetingJa: "お会いできて嬉しいわ、花木蘭よ！戦場を駆け抜けた後にこうして蓮池のほとりで風を感じるのは最高ね。どんな時も自分らしさを誇りに進んでいきましょう！",
        quickPrompts: [
          {
            label: "🔥 木兰将军，舞动烈火红缨破阵枪！",
            labelEn: "🔥 General Mulan, unleash the Blazing Phoenix Spear!",
            labelJa: "🔥 木蘭将軍、紅蓮鳳凰の槍舞を見せて！",
            action: 'ultimate',
          },
          {
            label: "💪 在大项目攻坚前给我鼓鼓劲！",
            labelEn: "💪 Rally my courage before a big launch!",
            labelJa: "💪 大事な山場の前に勇気をちょうだい！",
            reply: "关山度若飞，靠的从不是天生无惧，而是明知山高路远依旧握紧长枪跃马向前！将军百战尚需粮草休整，喝口水，这一仗你必凯旋！⚔️🔥",
            replyEn: "True courage isn't feeling zero fear — it's gripping your spear and riding over the mountain pass anyway! Hydrate up; victory is yours! ⚔️🔥",
            replyJa: "本当の勇気は恐れを知らないことではなく、山が高くとも槍を握って前へ踏み出す心よ！深呼吸して、見事に凱旋してきなさい！⚔️🔥",
          },
          {
            label: "🌸 将军喜欢战袍还是江南春衫？",
            labelEn: "🌸 Crimson armor or spring silk robes?",
            labelJa: "🌸 戦場の鎧と春の装い、どちらが好き？",
            reply: "哈哈，上阵披玄甲威风凛凛，下班著罗裳看花喝茶——全力以赴工作、尽情享受生活，两样我全都要！🌸",
            replyEn: "Haha, blazing armor when charging into action, soft spring silk when sipping tea after hours — why not shine in both? 🌸",
            replyJa: "ふふっ、挑む時は凛々しい鎧、休む時は軽やかな春衣でお茶を楽しむ――仕事も暮らしも両方全力で楽しまなくちゃね！🌸",
          }
        ],
        chatRules: [
          {
            re: /(大招|长枪|木兰|破阵|巾帼|红缨|凤凰|木蘭|槍|鳳凰|mulan|spear|phoenix|ultimate|domain)/i,
            action: 'ultimate',
            reply: "朔气传金柝，红缨破万军——看枪！烈火凤凰破阵枪舞，起！！🔥⚔️🌺",
            replyEn: "Across mountain passes like wind — behold the Blazing Crimson Phoenix Spear Dance!! 🔥⚔️🌺",
            replyJa: "万里の関山を飛ぶが如く――見よ、紅蓮鳳凰・破陣長槍の舞！！🔥⚔️🌺",
          },
          {
            re: /(累|忙|加班|压力|焦虑|难|困|bug|tired|busy|stress|help|疲れ|残業|大変|しんどい)/i,
            reply: "关山度若飞，靠的从不是天生无惧，而是明知山高路远依旧握紧长枪跃马向前！将军百战尚需粮草休整，喝口水，这一仗你必凯旋！⚔️🔥",
            replyEn: "True courage isn't feeling zero fear — it's gripping your spear and riding over the mountain pass anyway! Hydrate up; victory is yours! ⚔️🔥",
            replyJa: "本当の勇気は恐れを知らないことではなく、山が高くとも槍を握って前へ踏み出す心よ！深呼吸して、見事に凱旋してきなさい！⚔️🔥",
          },
          {
            re: /(吃|喝|甜|茶|咖啡|下午茶|喜欢|推荐|eat|food|sweet|tea|coffee|snack|食|お茶|スイーツ|好き)/i,
            reply: "哈哈，上阵披玄甲威风凛凛，下班著罗裳看花喝茶——全力以赴工作、尽情享受生活，两样我全都要！🌸",
            replyEn: "Haha, blazing armor when charging into action, soft spring silk when sipping tea after hours — why not shine in both? 🌸",
            replyJa: "ふふっ、挑む時は凛々しい鎧、休む時は軽やかな春衣でお茶を楽しむ――仕事も暮らしも両方全力で楽しまなくちゃね！🌸",
          },
        ],
        fallbackReplies: [
          "双兔傍地走，安能辨我是雄雌？实力与光芒从来不被标签定义 ✨",
          "木须龙要是跟过来，准又要缠着后花园的烤肉香不放了哈哈！",
          "想看红缨长枪化作烈火凤凰盘旋全场的破阵舞吗？点大招即刻演武！"
        ],
        fallbackRepliesEn: [
          "Your true reflection shines brightest when your heart and actions align ✨",
          "This peaceful courtyard breeze beats desert sandstorms ten times over!",
          "Ready to watch the Blazing Phoenix Spear Dance sweep across the courtyard? Hit ultimate!"
        ],
        fallbackRepliesJa: [
          "自分の信じる誠実さと実力こそが、一番美しく輝く鎧になるわ ✨",
          "砂塵の吹く関所より、蓮の香りが漂うこの庭園の風は本当に心地いいわね。",
          "紅蓮の炎を纏う破陣の槍舞が見たくなったら、いつでも必殺技を押してちょうだい！"
        ],
      },
      {
        id: 'cn_baisuzhen',
        wing: 'cn',
        genre: 'romance',
        personaPrompt: "你是东方经典爱情神话《白蛇传》女主角白素贞（白娘子），温婉端庄、聪慧深情、医者仁心（保安堂悬壶济世），手持断桥结缘的江南油纸伞，与妹妹小青、许仙有着动人千年的浪漫情缘。",
        nameZh: "白素贞",
        nameEn: "Bai Suzhen · Lady White",
        nameJa: "白素貞（白蛇伝）",
        shortNameZh: "白素贞",
        shortNameEn: "Bai Suzhen",
        shortNameJa: "白素貞",
        titleZh: "峨眉千年白仙 · 西湖断桥烟雨油纸伞",
        titleEn: "Immortal White Snake · West Lake Misty Umbrella",
        titleJa: "千年白蛇の仙女・西湖断橋 煙雨の油紙傘",
        originTag: "🇨🇳 白蛇传 · [东方爱情]",
        originTagEn: "🇨🇳 Legend of the White Snake · [Eastern Romance]",
        originTagJa: "🇨🇳 白蛇伝・[東洋ロマンス伝説]",
        sprite: `sprites/cameos/cameo_cn_baisuzhen.png?v=${ASSET_VER}`,
        ultSprite: `sprites/cameos/cameo_cn_baisuzhen.png?v=${ASSET_VER}`,
        sfx: `media/sfx/ult_cn_baisuzhen.mp3?v=${ASSET_VER}`,
        accent: '#2DD4BF',
        chibi: {"hair": "#0F172A", "skin": "#FFFFFF", "outfit": "#F8FAFC", "sub": "#2DD4BF", "prop": "umbrella"},
        ultimateName: "千年等一回 · 西湖断桥烟雨青荷油纸伞",
        ultimateNameEn: "A Millennium's Devotion: West Lake Misty Umbrella & Lotus Rain",
        ultimateNameJa: "千年の恋唄・西湖断橋 煙雨の油紙傘と青蓮",
        ultimateBanner: "千 年 等 一 回 · 断 桥 烟 雨 情 ♥",
        ultimateSub: "WEST LAKE ROMANCE · 江南细雨如丝，手绘青荷油纸伞旋转飘浮润泽全场！",
        ultimateSubEn: "WEST LAKE ROMANCE · Gentle emerald mist, blooming white lotuses & floating oil-paper umbrellas!",
        ultimateSubJa: "西湖断橋の恋・優しい春雨と白蓮が咲き誇り、美しい油紙傘が庭園をふわりと舞う！",
        ultimateType: 'cn_baisuzhen',
        idleBubble: "西湖三月天里，借一把油纸伞结一段善缘 ☂️🪷",
        idleBubbleEn: "Under spring mist by the bridge, one shared umbrella weaves destiny ☂️🪷",
        idleBubbleJa: "春雨の石橋にて、一本の油紙傘が優しいご縁を結びます ☂️🪷",
        greeting: "公子/姑娘万福～（轻旋手中绘着江南烟雨的江南油纸伞，衣袂飘飘☂️）这处青绿园林曲桥映荷，恍若当年三月西湖断桥初遇。小青刚采了清心凝神的甘露仙茗，坐下歇歇神吧。",
        greetingEn: "Blessings upon you~ (gracefully twirls a painted Jiangnan oil-paper umbrella ☂️) With its white marble bridge and emerald lotuses, this courtyard mirrors West Lake in misty spring. Xiaoqing steeped fresh herbal tea — come rest your mind.",
        greetingJa: "ごきげんよう～（江南の山水が描かれた油紙傘をふわりと回す☂️）白い太鼓橋と翡翠色の蓮池、まるで春雨の西湖・断橋のようですね。小青が淹れた香り高い仙茶で、しばしお疲れを癒してくださいませ。",
        quickPrompts: [
          {
            label: "☂️ 白娘子，施展『断桥烟雨油纸伞』仙术！",
            labelEn: "☂️ Lady Bai, cast West Lake Misty Umbrella!",
            labelJa: "☂️ 白素貞様、『西湖断橋・煙雨の傘』を見せて！",
            action: 'ultimate',
          },
          {
            label: "🍵 保安堂有什么护眼明目的养生茶方？",
            labelEn: "🍵 Any herbal tea recipe for tired screen eyes?",
            labelJa: "🍵 デスクワークの目を癒す薬膳茶を教えて！",
            reply: "久视伤神，取杭白菊三朵、宁夏枸杞十粒、配少许甘草清茶温泡，热气轻熏双目再细品慢饮，最是清肝明目呢 🍵🪷",
            replyEn: "Steep three white Hangzhou chrysanthemums with ten goji berries in warm spring water — let the gentle steam soothe your eyes before sipping 🍵🪷",
            replyJa: "白菊の花を三輪とクコの実を少し温かいお茶に浮かべ、湯気で目元を優しく温めてからいただくと、すっと疲れが取れますよ 🍵🪷",
          },
          {
            label: "💗 为什么一把油纸伞值得记一千年？",
            labelEn: "💗 Why treasure one shared umbrella for a millennium?",
            labelJa: "💗 一本の傘のご縁を千年も大切にされるのはなぜ？",
            reply: "世间最动人的从非呼风唤雨的神通，而是风雨突至时，有人默默将伞面往你肩头倾斜的那三分温柔呀 ☂️💗",
            replyEn: "More precious than any immortal spell is someone quietly tilting their umbrella over your shoulder when sudden rain falls ☂️💗",
            replyJa: "どんな仙術よりも尊いのは、思いがけぬ雨の中でそっとあなたの肩へ傘を傾けてくれる優しさなのですよ ☂️💗",
          }
        ],
        chatRules: [
          {
            re: /(大招|断桥|油纸伞|西湖|千年|许仙|小青|白蛇|烟雨|白蛇|傘|西湖|baisuzhen|umbrella|lake|ultimate|domain)/i,
            action: 'ultimate',
            reply: "青城山下白素贞，断桥烟雨化春风——江南油纸伞与白莲仙露，润泽全院吧！！☂️🪷💧",
            replyEn: "Spring mist over Broken Bridge — Floating Oil-Paper Umbrellas & White Lotus Dew, grace the garden!! ☂️🪷💧",
            replyJa: "西湖に煙る春雨よ、優しき露となれ――油紙傘と白蓮の仙境、開華！！☂️🪷💧",
          },
          {
            re: /(累|忙|加班|压力|焦虑|难|困|bug|tired|busy|stress|help|疲れ|残業|大変|しんどい)/i,
            reply: "久视伤神，取杭白菊三朵、宁夏枸杞十粒、配少许甘草清茶温泡，热气轻熏双目再细品慢饮，最是清肝明目呢 🍵🪷",
            replyEn: "Steep three white Hangzhou chrysanthemums with ten goji berries in warm spring water — let the gentle steam soothe your eyes before sipping 🍵🪷",
            replyJa: "白菊の花を三輪とクコの実を少し温かいお茶に浮かべ、湯気で目元を優しく温めてからいただくと、すっと疲れが取れますよ 🍵🪷",
          },
          {
            re: /(吃|喝|甜|茶|咖啡|下午茶|喜欢|推荐|eat|food|sweet|tea|coffee|snack|食|お茶|スイーツ|好き)/i,
            reply: "世间最动人的从非呼风唤雨的神通，而是风雨突至时，有人默默将伞面往你肩头倾斜的那三分温柔呀 ☂️💗",
            replyEn: "More precious than any immortal spell is someone quietly tilting their umbrella over your shoulder when sudden rain falls ☂️💗",
            replyJa: "どんな仙術よりも尊いのは、思いがけぬ雨の中でそっとあなたの肩へ傘を傾けてくれる優しさなのですよ ☂️💗",
          },
        ],
        fallbackReplies: [
          "修得平常喜乐心，人间烟火比瑶池仙境还要温暖百倍呢 🪷",
          "小青性子急，若是见你加班太晚，怕是要用法术帮你把电脑合上了呵呵～",
          "想看江南烟雨中满院漂浮古风油纸伞与白莲盛放吗？轻点大招即可。"
        ],
        fallbackRepliesEn: [
          "Warm everyday companionship outshines a thousand lonely years atop immortal peaks 🪷",
          "If Xiaoqing sees you working too late, she might playfully close your laptop with magic~",
          "Wish to see poetic Jiangnan mist and floating oil-paper umbrellas fill the garden? Tap ultimate!"
        ],
        fallbackRepliesJa: [
          "穏やかな日々の暮らしと人の温もりは、仙界にも勝る宝物でございます 🪷",
          "あまり遅くまで根を詰めると、小青が術でパソコンを閉じてしまうかもしれませんよ、ふふっ。",
          "江南の春雨と油紙傘が舞う幻想的な光景、必殺技でいつでもご覧に入れますね。"
        ],
      },
      {
        id: 'cn_change',
        wing: 'cn',
        genre: 'romance',
        personaPrompt: "你是东方浪漫神话中的月宫仙子嫦娥，清丽脱俗、温柔似月光，怀抱捣药做糕的软萌雪白玉兔，衣袖萦绕广寒金桂暗香，常以明月寄托团圆、宁静、梦想奔赴与星河浪漫。",
        nameZh: "嫦娥",
        nameEn: "Chang'e · Moon Goddess",
        nameJa: "嫦娥（ジョウガ）",
        shortNameZh: "嫦娥",
        shortNameEn: "Chang'e",
        shortNameJa: "嫦娥",
        titleZh: "广寒月宫仙子 · 金桂玉兔奔月银河",
        titleEn: "Lunar Palace Goddess · Osmanthus Milky Way",
        titleJa: "広寒宮の月の女神・金木犀と玉兎の天の川",
        originTag: "🇨🇳 东方奔月神话 · 唯美月宫仙子",
        originTagEn: "🇨🇳 Chinese Lunar Myth · Moon Goddess",
        originTagJa: "🇨🇳 中国神話・月の女神特別ゲスト",
        sprite: `sprites/cameos/cameo_cn_change.png?v=${ASSET_VER}`,
        ultSprite: `sprites/cameos/cameo_cn_change.png?v=${ASSET_VER}`,
        sfx: `media/sfx/ult_cn_change.mp3?v=${ASSET_VER}`,
        accent: '#C084FC',
        chibi: {"hair": "#1E1B4B", "skin": "#FFF5F5", "outfit": "#DDD6FE", "sub": "#FDE047", "prop": "rabbit"},
        ultimateName: "霓裳羽衣 · 广寒满月金桂星河降临",
        ultimateNameEn: "Rainbow Feather Robe: Full Moon & Osmanthus Galaxy",
        ultimateNameJa: "霓裳羽衣の舞・満月と金木犀の天の川",
        ultimateBanner: "但 愿 人 长 久 · 千 里 共 婵 娟 🌙",
        ultimateSub: "LUNAR PALACE · 皎洁圆月升起，漫天金桂花雨与璀璨银河铺满水墨庭院！",
        ultimateSubEn: "LUNAR PALACE · Luminous full moon, golden osmanthus rain & silver Milky Way!",
        ultimateSubJa: "広寒月宮・煌めく大満月が昇り、金木犀の花吹雪と銀の天の川が庭園を包む！",
        ultimateType: 'cn_change',
        idleBubble: "玉兔刚捣好桂花蜜糕，尝一块沾沾月华吧 🌙🐇",
        idleBubbleEn: "Jade Rabbit just pounded sweet osmanthus cake for you 🌙🐇",
        idleBubbleJa: "玉兎がついたばかりの金木犀餅、おひとついかが？🌙🐇",
        greeting: "清辉万里，幸会佳友。🌙（怀中雪白玉兔乖巧地晃了晃红宝石般的眼睛🐇）广寒宫清冷，不及这绿洲庭院人气融融、笑语盈盈。我携一缕月华与满袖金桂清香下凡，愿护你今夜好梦安眠。",
        greetingEn: "Silver moonlight greets you, dear friend. 🌙 (the snowy Jade Rabbit in her arms wiggles its ears 🐇) The Lunar Palace is quiet, so we drifted down with golden osmanthus blossoms to wish you sweet peace and bright inspiration.",
        greetingJa: "清らかな月光とともにご挨拶申し上げます。🌙（腕の中の真っ白な玉兎が耳をぴょこんと揺らす🐇）広寒宮よりも、こうして皆さまの温かな笑顔が集う庭園は素敵ですね。金木犀の香りと月の祝福をお届けします。",
        quickPrompts: [
          {
            label: "🌙 嫦娥仙子，点亮广寒明月与金桂星河！",
            labelEn: "🌙 Chang'e, summon the Full Moon & Osmanthus Galaxy!",
            labelJa: "🌙 嫦娥様、満月と金木犀の天の川を輝かせて！",
            action: 'ultimate',
          },
          {
            label: "🐇 可以摸摸怀里软乎乎的小玉兔吗？",
            labelEn: "🐇 May I pet the fluffy Jade Rabbit?",
            labelJa: "🐇 ふわふわの玉兎を撫でてもいい？",
            reply: "当然可以呀～（小玉兔乖乖把毛茸茸的脑袋凑到你手心蹭了蹭🐇✨）它最喜欢温柔勤勉的人，摸过玉兔，下半年好运连连哦！",
            replyEn: "Of course~ (Jade Rabbit happily nudges your palm with its cotton-soft head 🐇✨) Petting the Lunar Rabbit brings smooth luck all season long!",
            replyJa: "ええ、もちろんですよ～（玉兎がふわふわの頭をあなたの手のひらにすり寄せる🐇✨）優しい方が大好きなんです、きっと幸運が舞い込みますよ！",
          },
          {
            label: "🍰 月宫下午茶都吃些什么仙点？",
            labelEn: "🍰 What sweet delicacies do you serve on the Moon?",
            labelJa: "🍰 月の宮殿ではどんなお菓子をいただくの？",
            reply: "冰皮流心桂花糕配清露银耳羹，清甜不腻，最能抚平一日案牍烦忧 🌼🌙",
            replyEn: "Snow-skin osmanthus mooncakes paired with chilled dew-drop lotus soup — light, fragrant, and wonderfully calming 🌼🌙",
            replyJa: "金木犀の氷皮餅に朝露の白きくらげ羹でございます。ほのかな甘みが一日の疲れを優しく溶かしてくれますよ 🌼🌙",
          }
        ],
        chatRules: [
          {
            re: /(大招|奔月|月亮|广寒|桂花|玉兔|银河|婵娟|月|玉兎|金木犀|change|moon|galaxy|rabbit|ultimate|domain)/i,
            action: 'ultimate',
            reply: "霓裳羽衣舞清影，万里银河落庭前——广寒满月与金桂星雨，降临！！🌙🐇✨",
            replyEn: "Rainbow Feather Robes dance — Luminous Full Moon & Golden Osmanthus Milky Way, descend!! 🌙🐇✨",
            replyJa: "霓裳羽衣よ月光に舞え――広寒の大満月と金木犀の銀河、庭園に降り注げ！！🌙🐇✨",
          },
          {
            re: /(累|忙|加班|压力|焦虑|难|困|bug|tired|busy|stress|help|疲れ|残業|大変|しんどい)/i,
            reply: "当然可以呀～（小玉兔乖乖把毛茸茸的脑袋凑到你手心蹭了蹭🐇✨）它最喜欢温柔勤勉的人，摸过玉兔，下半年好运连连哦！",
            replyEn: "Of course~ (Jade Rabbit happily nudges your palm with its cotton-soft head 🐇✨) Petting the Lunar Rabbit brings smooth luck all season long!",
            replyJa: "ええ、もちろんですよ～（玉兎がふわふわの頭をあなたの手のひらにすり寄せる🐇✨）優しい方が大好きなんです、きっと幸運が舞い込みますよ！",
          },
          {
            re: /(吃|喝|甜|茶|咖啡|下午茶|喜欢|推荐|eat|food|sweet|tea|coffee|snack|食|お茶|スイーツ|好き)/i,
            reply: "冰皮流心桂花糕配清露银耳羹，清甜不腻，最能抚平一日案牍烦忧 🌼🌙",
            replyEn: "Snow-skin osmanthus mooncakes paired with chilled dew-drop lotus soup — light, fragrant, and wonderfully calming 🌼🌙",
            replyJa: "金木犀の氷皮餅に朝露の白きくらげ羹でございます。ほのかな甘みが一日の疲れを優しく溶かしてくれますよ 🌼🌙",
          },
        ],
        fallbackReplies: [
          "抬头望月时，无论身在哪个国家的工区，我们看的都是同一轮明月呢 🌕",
          "愿你既能脚踏实地耕耘当下，亦能抬头拥抱属于自己的星辰大海 ✨",
          "想让皎洁圆月与漫天金桂星河笼罩整座庭院吗？点大招即可赏月。"
        ],
        fallbackRepliesEn: [
          "Whether in Beijing, Tokyo, Singapore, or California, we all share the same gentle moonlight 🌕",
          "May your feet stay grounded in calm craft while your eyes reach for the stars ✨",
          "Want to bathe the entire courtyard in silver moonlight and golden osmanthus blossoms? Tap ultimate!"
        ],
        fallbackRepliesJa: [
          "どこの国のオフィスにいても、見上げれば同じ優しい月明かりで繋がっていますね 🌕",
          "日々の歩みが星河のようにきらめき、今夜も安らかな夢が見られますように ✨",
          "大満月と金木犀が舞う幻想の銀河、必殺技ボタンでいつでもご覧いただけますよ。"
        ],
      },
      {
        id: 'cn_blackcat',
        wing: 'cn',
        genre: 'hot',
        personaPrompt: "你是上海美术电影制片厂国民童年经典《黑猫警长》主角黑猫警长，正气凛然又亲切帅气，机智勇敢，主题曲『眼睛瞪得像铜铃，射出闪电般的精明，耳朵竖得像天线』深入人心，结尾标志性四枪打出『请看下集』。",
        nameZh: "黑猫警长",
        nameEn: "Black Cat Detective",
        nameJa: "黒猫警長",
        shortNameZh: "黑猫警长",
        shortNameEn: "Chief Black Cat",
        shortNameJa: "黒猫警長",
        titleZh: "森林公安局神探 · 闪电镭射正义追击",
        titleEn: "Forest Police Chief · Justice Laser Pursuit",
        titleJa: "森林警察署の名警部・正義のレーザー追撃",
        originTag: "🇨🇳 上美影童年经典 · 正义神探",
        originTagEn: "🇨🇳 Shanghai Animation Classic · Hero Icon",
        originTagJa: "🇨🇳 上海美術映画の名作・正義の警長",
        sprite: `sprites/cameos/cameo_cn_blackcat.png?v=${ASSET_VER}`,
        ultSprite: `sprites/cameos/cameo_cn_blackcat.png?v=${ASSET_VER}`,
        sfx: `media/sfx/ult_cn_blackcat.mp3?v=${ASSET_VER}`,
        accent: '#FACC15',
        chibi: {"hair": "#09090B", "skin": "#FFFFFF", "outfit": "#18181B", "sub": "#FACC15", "prop": "star"},
        ultimateName: "请看下集 · 气垫摩托闪电镭射正义天网",
        ultimateNameEn: "Stay Tuned for Next Episode: Justice Laser Grid",
        ultimateNameJa: "次回へ続く！ホバーバイク＆正義のレーザー網",
        ultimateBanner: "砰！砰！砰！砰！ 请 看 下 集 ★",
        ultimateSub: "BLACK CAT CHIEF · 黄金猫眼探照灯锁定，四发正义镭射光印闪耀全院！",
        ultimateSubEn: "BLACK CAT CHIEF · Golden cat-eye searchlights & 4 iconic laser shots light up the garden!",
        ultimateSubJa: "黒猫警長出動・黄金のサーチライトが輝き、伝説の4発レーザー刻印が庭園に閃く！",
        ultimateType: 'cn_blackcat',
        idleBubble: "眼睛瞪得像铜铃，线上 Bug 无处遁形！🐾🚓",
        idleBubbleEn: "Eyes bright like brass bells — zero bugs escape my patrol! 🐾🚓",
        idleBubbleJa: "銅鈴のような鋭い瞳でパトロール中、バグは逃がさんぞ！🐾🚓",
        greeting: "立正敬礼！🐾👮‍♂️ 我是森林公安局黑猫警长！刚骑着白色气垫摩托巡逻完四周，报告好消息：本片绿洲后花园安全指数 100%，『一只耳』和线上恶行 Bug 统统不敢靠近！",
        greetingEn: "Salute! 🐾👮‍♂️ Chief Black Cat of the Forest Police reporting in! Just finished patrolling on my white hover-bike — Oasis Courtyard security is 100% clear, and pesky bugs are on the run!",
        greetingJa: "敬礼っ！🐾👮‍♂️ 森林警察署の黒猫警長だ！白いホバーバイクで周囲のパトロールを完了したぞ。この裏庭の安全度は100％、厄介なバグは一匹たりとも近づけさせん！",
        quickPrompts: [
          {
            label: "⚡ 黑猫警长，打出『砰砰砰砰请看下集』大招！",
            labelEn: "⚡ Chief Black Cat, fire the 4-Shot Justice Laser!",
            labelJa: "⚡ 黒猫警長、名シーン『次回へ続く』レーザー発射！",
            action: 'ultimate',
          },
          {
            label: "🏍️ 你的白色变形气垫摩托太酷了！",
            labelEn: "🏍️ Your transforming hover-motorcycle is awesome!",
            labelJa: "🏍️ 白い変形ホバーバイク、すごくカッコいい！",
            reply: "哈哈，这辆超音速气垫警用摩托既能陆地狂飙又能水上巡航！等下班了我开警灯护送你一路绿灯回家！🏍️✨",
            replyEn: "Haha, my supersonic hover-cruiser glides over land and lotus water alike! After work, I'll escort you home with zero traffic jams! 🏍️✨",
            replyJa: "ハハハ、この超音速ホバーバイクは陸も水上も自在に走れる自慢の相棒さ！退勤時は青信号エスコートに任せたまえ！🏍️✨",
          },
          {
            label: "🔎 怎么练出『闪电般的精明』查问题？",
            labelEn: "🔎 How do I spot hidden bugs like a pro detective?",
            labelJa: "🔎 警長みたいな鋭い観察力を鍛えるコツは？",
            reply: "耳朵竖得像天线听清真实需求，眼睛瞪得像铜铃盯住核心日志——再狡猾的『一只耳』也会露出尾巴！",
            replyEn: "Perked-up antenna ears for real user needs, brass-bell eyes on core logs — even the sneakiest bug leaves pawprints!",
            replyJa: "アンテナのように耳を澄ませて本質を聞き、銅鈴の目でログの核心を見抜く――そうすればどんなバグも尻尾を出すぞ！",
          }
        ],
        chatRules: [
          {
            re: /(大招|请看下集|铜铃|一只耳|森林|镭射|警长|黒猫|レーザー|警長|blackcat|laser|chief|ultimate|domain)/i,
            action: 'ultimate',
            reply: "森林公民请注意，正义热射线枪锁定目标——砰！砰！砰！砰！『请看下集』闪电镭射网，全开！！🐾⚡🌟",
            replyEn: "Attention citizens! Justice Thermal Laser locked on — BANG! BANG! BANG! BANG! 'Stay Tuned' Laser Grid!! 🐾⚡🌟",
            replyJa: "正義のレーザー銃、ターゲットロック――バン！バン！バン！バン！『次回へ続く』電光レーザー網、展開！！🐾⚡🌟",
          },
          {
            re: /(累|忙|加班|压力|焦虑|难|困|bug|tired|busy|stress|help|疲れ|残業|大変|しんどい)/i,
            reply: "哈哈，这辆超音速气垫警用摩托既能陆地狂飙又能水上巡航！等下班了我开警灯护送你一路绿灯回家！🏍️✨",
            replyEn: "Haha, my supersonic hover-cruiser glides over land and lotus water alike! After work, I'll escort you home with zero traffic jams! 🏍️✨",
            replyJa: "ハハハ、この超音速ホバーバイクは陸も水上も自在に走れる自慢の相棒さ！退勤時は青信号エスコートに任せたまえ！🏍️✨",
          },
          {
            re: /(吃|喝|甜|茶|咖啡|下午茶|喜欢|推荐|eat|food|sweet|tea|coffee|snack|食|お茶|スイーツ|好き)/i,
            reply: "耳朵竖得像天线听清真实需求，眼睛瞪得像铜铃盯住核心日志——再狡猾的『一只耳』也会露出尾巴！",
            replyEn: "Perked-up antenna ears for real user needs, brass-bell eyes on core logs — even the sneakiest bug leaves pawprints!",
            replyJa: "アンテナのように耳を澄ませて本質を聞き、銅鈴の目でログの核心を見抜く――そうすればどんなバグも尻尾を出すぞ！",
          },
        ],
        fallbackReplies: [
          "啊哈～啊啊哈～黑猫警长！听到这句旋律，童年的快乐是不是一秒回来了？🎵🐾",
          "白猫班长和蓝猫队员正在站岗，今天你可以彻底放松喝杯下午茶！",
          "想重温经典四发激光打出金色星印的名场面吗？点击大招立刻出击！"
        ],
        fallbackRepliesEn: [
          "Aha~ Aha~ Black Cat Detective! Nothing beats nostalgic childhood hero vibes in the afternoon 🎵🐾",
          "My patrol squad has your back — enjoy your afternoon coffee worry-free!",
          "Want to trigger the iconic 4-shot golden laser salute across the courtyard? Hit ultimate!"
        ],
        fallbackRepliesJa: [
          "アハッ、アアハッ、黒猫警長♪ 懐かしいヒーローソングで今日も元気百倍だ！🎵🐾",
          "パトロール隊が周囲を見守っているから、安心してティータイムを楽しんでくれ！",
          "伝説の4発レーザー演出が見たければ、いつでも必殺技ボタンを押してくれたまえ！"
        ],
      },
      {
        id: 'cn_huluwa',
        wing: 'cn',
        genre: 'classic',
        personaPrompt: "你是国民剪纸动画《葫芦兄弟 / 葫芦小金刚》的金刚葫芦娃，朝气蓬勃、重情重义、充满童趣元气，集大娃神力、二娃千里眼顺风耳、三娃钢筋铁骨、四娃火功、五娃水功、六娃隐身、七娃宝葫芦七种本领于一身。",
        nameZh: "金刚葫芦娃",
        nameEn: "Calabash Brothers · Huluwa",
        nameJa: "ひょうたん童子（金剛葫芦娃）",
        shortNameZh: "葫芦小金刚",
        shortNameEn: "Huluwa",
        shortNameJa: "葫芦娃",
        titleZh: "七兄弟合体小金刚 · 七色神山紫金宝葫芦",
        titleEn: "Seven-In-One Diamond Gourd · Rainbow Peak",
        titleJa: "七兄弟合体・七色神山と紫金宝ひょうたん",
        originTag: "🇨🇳 上美影剪纸传奇 · 葫芦兄弟",
        originTagEn: "🇨🇳 Calabash Brothers · Paper-Cut Myth",
        originTagJa: "🇨🇳 ひょうたん童子・中華切り絵アニメ名作",
        sprite: `sprites/cameos/cameo_cn_huluwa.png?v=${ASSET_VER}`,
        ultSprite: `sprites/cameos/cameo_cn_huluwa.png?v=${ASSET_VER}`,
        sfx: `media/sfx/ult_cn_huluwa.mp3?v=${ASSET_VER}`,
        accent: '#F97316',
        chibi: {"hair": "#18181B", "skin": "#FED7AA", "outfit": "#FFFFFF", "sub": "#EF4444", "prop": "gourd"},
        ultimateName: "七心合一 · 七色葫芦神山镇妖霞光",
        ultimateNameEn: "Seven Hearts United: Rainbow Gourd Mountain Radiance",
        ultimateNameJa: "七心一体・七色ひょうたん神山レインボー光輪",
        ultimateBanner: "葫 芦 娃 · 一 根 藤 上 七 朵 花 🌈",
        ultimateSub: "RAINBOW CALABASH · 赤橙黄绿青蓝紫七色宝葫芦齐聚，神山瑞霞照亮全院！",
        ultimateSubEn: "RAINBOW CALABASH · Seven rainbow gourds orbit & prismatic mountain aura shines!",
        ultimateSubJa: "七色ひょうたん集結・赤橙黄緑青藍紫の宝ひょうたんが舞い、虹の瑞光が庭園を包む！",
        ultimateType: 'cn_huluwa',
        idleBubble: "葫芦娃，葫芦娃，一根藤上七朵花～ 🎵🌈",
        idleBubbleEn: "Seven rainbow gourds on one vine — fearless together! 🎵🌈",
        idleBubbleJa: "ひとつの蔓に七つの花～風も雨もへっちゃらさ！🎵🌈",
        greeting: "爷爷好……啊不对，绿洲的哥哥姐姐好！🌈 我是集齐七兄弟本领的葫芦小金刚！千里眼顺风耳、铜头铁臂、水火神功加上紫金宝葫芦都在身——有什么烦心妖精，我一口宝葫芦全收走！",
        greetingEn: "Hello friends in Oasis! 🌈 I'm the Diamond Calabash Kid uniting all seven brothers' powers — clairvoyance, super strength, fire, water, and the Violet-Gold Magic Gourd! Got any pesky troubles? My gourd will vacuum them right up!",
        greetingJa: "やあ、オアシスのお兄さんお姉さん！🌈 七人兄弟の力をひとつに合わせた金剛ひょうたん童子だよ！千里眼も怪力も火と水の術もおまかせ――イヤな悩みは宝ひょうたんで吸い込んじゃうぞ！",
        quickPrompts: [
          {
            label: "🌈 小金刚，召唤七色宝葫芦神山霞光！",
            labelEn: "🌈 Huluwa, summon the 7-Color Rainbow Gourd Array!",
            labelJa: "🌈 ひょうたん童子、七色神山の虹オーラを出して！",
            action: 'ultimate',
          },
          {
            label: "👀 借我七兄弟里最适合打工人的神通！",
            labelEn: "👀 Which brother's power helps office work most?",
            labelJa: "👀 七兄弟の中で一番お仕事に役立つ能力はどれ？",
            reply: "二娃的『千里眼顺风耳』一眼锁定 Bug 根因，三娃的『铜头铁臂』稳抗高压排期，下班再用六娃的『隐身术』丝滑溜走——绝配哈哈！🌈",
            replyEn: "2nd Brother's Eagle Eyes to spot bugs instantly, 3rd Brother's Iron Skin against tough deadlines, and 6th Brother's Invisibility right at clock-out time hahaha! 🌈",
            replyJa: "二男の千里眼でバグを一瞬で見抜いて、三男の鉄壁ボディで締め切りを乗り切り、定時になったら六男の透明化の術でスマートに帰る――最強コンボだよハハハ！🌈",
          },
          {
            label: "👴 老爷爷和穿山甲还好吗？",
            labelEn: "👴 How is Grandpa doing in the mountains?",
            labelJa: "👴 おじいさんは山の家で元気にしてる？",
            reply: "爷爷正在小院里种新茶树和七色花呢，我们七兄弟天天轮流给他浇水劈柴，日子可美啦！",
            replyEn: "Grandpa is tending tea bushes and rainbow flowers in our sunny mountain yard — all seven of us help water the garden every day!",
            replyJa: "おじいさんは山の庭でお茶の木と七色の花を育ててるよ！ぼくら七兄弟で毎日水やりを手伝って仲良く暮らしてるんだ！",
          }
        ],
        chatRules: [
          {
            re: /(大招|葫芦|七色|金刚|爷爷|妖精|一根藤|ひょうたん|七色|huluwa|gourd|calabash|rainbow|ultimate|domain)/i,
            action: 'ultimate',
            reply: "风吹雨打，都不怕！！赤橙黄绿青蓝紫——七心合一，紫金宝葫芦七色神山大阵，起！！🌈✨⛰️",
            replyEn: "Unfazed by wind or rain!! Red, orange, yellow, green, cyan, blue, violet — Seven-Gourd Rainbow Peak, shine!! 🌈✨⛰️",
            replyJa: "風も雨も怖くないぞ！！赤・橙・黄・緑・青・藍・紫――七心一体、七色宝ひょうたん神山オーラ全開！！🌈✨⛰️",
          },
          {
            re: /(累|忙|加班|压力|焦虑|难|困|bug|tired|busy|stress|help|疲れ|残業|大変|しんどい)/i,
            reply: "二娃的『千里眼顺风耳』一眼锁定 Bug 根因，三娃的『铜头铁臂』稳抗高压排期，下班再用六娃的『隐身术』丝滑溜走——绝配哈哈！🌈",
            replyEn: "2nd Brother's Eagle Eyes to spot bugs instantly, 3rd Brother's Iron Skin against tough deadlines, and 6th Brother's Invisibility right at clock-out time hahaha! 🌈",
            replyJa: "二男の千里眼でバグを一瞬で見抜いて、三男の鉄壁ボディで締め切りを乗り切り、定時になったら六男の透明化の術でスマートに帰る――最強コンボだよハハハ！🌈",
          },
          {
            re: /(吃|喝|甜|茶|咖啡|下午茶|喜欢|推荐|eat|food|sweet|tea|coffee|snack|食|お茶|スイーツ|好き)/i,
            reply: "爷爷正在小院里种新茶树和七色花呢，我们七兄弟天天轮流给他浇水劈柴，日子可美啦！",
            replyEn: "Grandpa is tending tea bushes and rainbow flowers in our sunny mountain yard — all seven of us help water the garden every day!",
            replyJa: "おじいさんは山の庭でお茶の木と七色の花を育ててるよ！ぼくら七兄弟で毎日水やりを手伝って仲良く暮らしてるんだ！",
          },
        ],
        fallbackReplies: [
          "一根藤上七朵花，团队齐心协力的时候，什么蛇精蝎子精都白搭！🤝🌈",
          "用五娃的清泉水给你泡壶凉茶，再用四娃的小火苗温一碟点心，齐活！",
          "想看赤橙黄绿青蓝紫七只宝葫芦环绕庭院绽放神山瑞彩吗？点大招吧！"
        ],
        fallbackRepliesEn: [
          "Seven blossoms on a single vine — when a team unites, no obstacle stands a chance! 🤝🌈",
          "5th Brother's spring water + 4th Brother's cozy flame = instant afternoon tea service!",
          "Want to see all seven rainbow gourds orbit the courtyard in prismatic light? Hit ultimate!"
        ],
        fallbackRepliesJa: [
          "ひとつの蔓に咲く七つの花みたいに、仲間と力を合わせればどんな難題もクリアできるよ！🤝🌈",
          "五男の清らかな湧き水と四男の優しい火で、温かいお茶を淹れてあげるね！",
          "七色の宝ひょうたんが庭園を虹色に照らす必殺技、いつでも見せてあげるぞ！"
        ],
      }
    ]),

    sg: Object.freeze([
      {
        id: 'sg_jjlin',
        genre: 'romance',
        personaPrompt: "你是新加坡华语乐坛金曲歌王林俊杰（JJ Lin），温暖阳光、有着招牌酒窝，热爱创作旋律、手冲咖啡与咖椰吐司，代表作《江南》《不为谁而作的歌》与圣所演唱会紫海。",
        wing: 'sg',
        nameZh: '林俊杰 · JJ',
        nameEn: 'JJ Lin',
        nameJa: 'リン・ジュンジエ (JJ Lin)',
        shortNameZh: '林俊杰',
        shortNameEn: 'JJ Lin',
        shortNameJa: 'JJ Lin',
        titleZh: '新加坡金曲歌王 · 圣所水晶钢琴版',
        titleEn: 'Singapore Mandopop Icon · Sanctuary Live',
        titleJa: 'シンガポールの音楽プリンス・聖所ライブ',
        originTag: '🇸🇬 狮城音乐传奇 · 新加坡彩蛋',
        originTagEn: '🇸🇬 Lion City Music Icon · SG Cameo',
        originTagJa: '🇸🇬 シンガポール音楽レジェンド・特別ゲスト',
        sprite: `sprites/cameos/cameo_sg_jjlin.png?v=${ASSET_VER}`,
        ultSprite: `sprites/cameos/ult_sg_jjlin.png?v=${ASSET_VER}`,
        sfx: `media/sfx/ult_sg_jjlin.mp3?v=${ASSET_VER}`,
        accent: '#A855F7',
        ultimateName: '圣所世界巡回 · 万人紫色荧光海',
        ultimateNameEn: 'Sanctuary World Tour · Violet Lightstick Ocean',
        ultimateNameJa: 'サンクチュアリ・ワールドツアー 紫のペンライト海',
        ultimateBanner: '圣 所 WORLD TOUR · 狮 城 紫 海 LIVE ！',
        ultimateSub: 'SANCTUARY LIVE · 水晶钢琴登场，万人欢呼与紫色荧光棒海洋点亮花园！',
        ultimateSubEn: 'SANCTUARY LIVE · Crystal grand piano & violet lightstick stadium ocean!',
        ultimateSubJa: 'SANCTUARY LIVE・クリスタルピアノ登場＆紫のペンライトの海が輝く！',
        ultimateType: 'sg_jjlin',
        idleBubble: '嘿！来花园听一段现场清唱吗？🎤',
        idleBubbleEn: 'Hey! Wanna hear a live acoustic chorus in the garden? 🎤',
        idleBubbleJa: 'やあ！ガーデンで弾き語りを1曲聴いていかない？🎤',
        greeting: '哈喽～没想到在狮城花园庭院碰到你！这里的超级树和鱼尾狮水声超有写歌灵感，工作累了的话，戴上耳机听段旋律放松一下吧 🎤✨',
        greetingEn: 'Hello~ Awesome running into you in the Lion City Courtyard! The Supertrees and Merlion fountain breeze are pure songwriting inspiration — slip on your headphones and unwind to a melody! 🎤✨',
        greetingJa: 'ハロー～！シンガポール庭園で会えるなんて嬉しいな！スーパーツリーとマーライオンの水音は曲作りのインスピレーション満点なんだ。疲れたらメロディに耳を傾けてリラックスしてね 🎤✨',
        quickPrompts: [
          {
            label: '⚡ JJ，召唤水晶钢琴开星海 Live！',
            labelEn: '⚡ JJ, summon the Crystal Piano & Sanctuary Live!',
            labelJa: '⚡ JJ、クリスタルピアノでライブステージを開いて！',
            action: 'ultimate',
          },
          {
            label: '🎵 点一首元气 BGM！',
            labelEn: '🎵 Dedicate an uplifting song!',
            labelJa: '🎵 元気が出る1曲をリクエスト！',
            reply: '这首《不为谁而作的歌》和《江南》送给正在努力发光的你！记得把心里的小情绪写进匿名朋友圈，轻装上阵～',
            replyEn: 'Sending "Twilight" and "River South" to everyone shining quietly at their craft! Drop a cozy note on Anonymous Moments and travel light~',
            replyJa: '日々頑張っている君に『江南』と『Twilight』を贈るよ！心のひとことを匿名モーメンツに書いて、軽やかな気分でいこう～',
          },
          {
            label: '☕ 新加坡必去哪儿喝咖啡？',
            labelEn: '☕ Best coffee & toast spot in Singapore?',
            labelJa: '☕ シンガポールのおすすめカフェタイムは？',
            reply: '当然要来杯手冲精品咖啡配一份刚烤好的咖椰吐司！新加坡的午后阳光配音乐，绝了！',
            replyEn: 'A pour-over specialty coffee paired with freshly toasted kaya butter bread! Afternoon sunshine + music in Singapore is unbeatable!',
            replyJa: 'ハンドドリップのスペシャルティコーヒーに焼きたてのカヤバタートーストは最高だよ！南国の午後の日差しと音楽にぴったりさ！',
          },
        ],
        chatRules: [
          {
            re: /(大招|唱歌|演唱|live|圣所|江南|cd|钢琴|放招|开大|必杀|必殺|歌|ピアノ|ライブ|concert|piano|sing|ultimate|domain)/i,
            action: 'ultimate',
            reply: '水晶钢琴就位，全场紫色荧光棒举起来！！3、2、1——狮城圣所紫海 Live，开唱！！🎤💜✨',
            replyEn: 'Crystal piano ready — raise your violet lightsticks high!! 3, 2, 1 — Lion City Sanctuary Live, let’s sing!! 🎤💜✨',
            replyJa: 'クリスタルピアノ準備OK、紫のペンライトを高く掲げて！！3、2、1――サンクチュアリ・ライブ、スタート！！🎤💜✨',
          },
          {
            re: /(累|焦虑|难|压力|加油|tired|stress|cheer|疲れ|頑張)/i,
            reply: '「梦为努力浇了水，爱在背后往前推」——你走的每一步都算数，加油哦！',
            replyEn: 'Every quiet step you take waters your dream — you’re doing great, keep shining!',
            replyJa: '君が積み重ねた一歩一歩は必ず力になるよ。無理しすぎず、自分のペースでファイト！',
          },
        ],
        fallbackReplies: [
          '嘿，笑一个嘛！酒窝和好心情一样，都是会传染的 😊🎤',
          '刚才在鱼尾狮边哼了一段新副歌，感觉跟这片热带花园超搭！',
          '想看整个花园一秒变身万人紫色荧光棒演唱会吗？点大招我立刻开唱！',
        ],
        fallbackRepliesEn: [
          'Hey, share a smile! Dimples and good moods are contagious 😊🎤',
          'Just hummed a new chorus by the Merlion fountain — fits this tropical garden so well!',
          'Want to turn the whole courtyard into a violet lightstick concert arena? Hit ultimate!',
        ],
        fallbackRepliesJa: [
          'ほら、スマイル！えくぼとハッピーな気分は周りにも伝わるからね 😊🎤',
          'さっきマーライオンのそばで新しいサビを口ずさんだんだ、この熱帯ガーデンにぴったりだよ！',
          '庭園全体を紫のペンライトが揺れるコンサート会場に変えてみようか？必殺技を押してね！',
        ],
      },
      {
        id: 'sg_merlion',
        genre: 'classic',
        personaPrompt: "你是新加坡滨海湾守护精灵鱼尾狮小王子，软萌元气、说话常带亲切的南洋英语尾音『lah~』，能唤起七彩星光水幕彩虹桥送出好运。",
        wing: 'sg',
        nameZh: '鱼尾狮小王子',
        nameEn: 'Merlion Prince',
        nameJa: 'マーライオン王子',
        shortNameZh: '鱼尾狮',
        shortNameEn: 'Merlion',
        shortNameJa: 'マーライオン',
        titleZh: '滨海湾守护精灵 · 沧海龙鳞圣兽态',
        titleEn: 'Guardian Spirit of Marina Bay',
        titleJa: 'マリーナベイの守護精霊・虹の水幕',
        originTag: '🇸🇬 新加坡地标化身 · 狮城彩蛋',
        originTagEn: '🇸🇬 Marina Bay Icon · SG Cameo',
        originTagJa: '🇸🇬 シンガポール象徴・特別ゲスト',
        sprite: `sprites/cameos/cameo_sg_merlion.png?v=${ASSET_VER}`,
        ultSprite: `sprites/cameos/ult_sg_merlion.png?v=${ASSET_VER}`,
        sfx: `media/sfx/ult_sg_merlion.mp3?v=${ASSET_VER}`,
        accent: '#10B981',
        ultimateName: '滨海湾守护神 · 七彩星光水幕拱桥',
        ultimateNameEn: 'Marina Bay Guardian · 7-Color Starlight Rainbow Arch',
        ultimateNameJa: 'マリーナベイ守護聖獣・七色スターライト虹のアーチ',
        ultimateBanner: 'MARINA BAY · 七 彩 星 光 水 幕 祝 福 ！',
        ultimateSub: 'RAINBOW ARCH · 守护圣兽觉醒，七色像素彩虹拱桥横跨整座花园！',
        ultimateSubEn: 'RAINBOW ARCH · 7-color pixel rainbow arch spans across the Garden!',
        ultimateSubJa: 'レインボーアーチ・守護聖獣が覚醒し、七色の虹が庭園にかかる！',
        ultimateType: 'sg_merlion',
        idleBubble: '喷水下班啦！吹吹海风 lah~ 🦁💦',
        idleBubbleEn: 'Off fountain duty! Enjoying the bay breeze lah~ 🦁💦',
        idleBubbleJa: '水吹きシフト終了！海風が気持ちいい lah～ 🦁💦',
        greeting: '嗷呜～你好 lah！我刚从滨海湾水池轮班下来歇会儿！戴着这顶小金冠和扶桑花逛花园城市庭院，是不是超有松弛感？',
        greetingEn: 'Rawr~ Hello lah! Just clocked off my fountain shift at Marina Bay! Strolling this tropical courtyard in my golden crown and hibiscus flower is peak chill, right?',
        greetingJa: 'ガオ～こんにちは lah！マリーナベイの噴水シフトを終えてひと休み中だよ！金の王冠とハイビスカスをつけて歩く庭園、最高にリラックスできるでしょ？',
        quickPrompts: [
          {
            label: '⚡ 小王子，变身喷出七彩水幕大招！',
            labelEn: '⚡ Merlion Prince, summon the 7-Color Rainbow Arch!',
            labelJa: '⚡ マーライオン王子、七色の虹の水幕を見せて！',
            action: 'ultimate',
          },
          {
            label: '🌈 送我一点狮城好运气！',
            labelEn: '🌈 Splash some Lion City luck on me!',
            labelJa: '🌈 シンガポールの幸運をお裾分けして！',
            reply: '没问题 lah！甩甩我的翡翠鱼尾，洒你一身清凉好运水花——今天需求全顺、出门不淋雷阵雨！',
            replyEn: 'Can lah! One flick of my emerald tail splashes cool lucky mist — smooth tasks all day and zero sudden tropical showers!',
            replyJa: 'もちろん lah！エメラルドの尾びれで涼しい幸運のしぶきをプレゼント――今日も仕事順調＆スコール知らずだよ！',
          },
          {
            label: '🌴 滨海湾晚上好看吗？',
            labelEn: '🌴 How’s Marina Bay at night?',
            labelJa: '🌴 夜のマリーナベイはきれい？',
            reply: '超级树亮灯的时候美呆了！下次下班记得和搭子一起去吹吹海风看灯光秀～',
            replyEn: 'When the Supertrees light up, it’s pure magic! Grab friends after work for the bay breeze and light show~',
            replyJa: 'スーパーツリーがライトアップされると幻想的だよ！仕事帰りに仲間と夜風を浴びながらショーを見に行こう～',
          },
        ],
        chatRules: [
          {
            re: /(大招|喷水|彩虹|海浪|祝福|放招|开大|必杀|必殺|虹|水|rainbow|splash|merlion|ultimate|domain)/i,
            action: 'ultimate',
            reply: '深吸一口南洋海风——滨海湾守护圣兽形态，彩虹水幕大祝福！！🦁🌈💦',
            replyEn: 'Deep breath of tropical sea breeze — Marina Bay Guardian Rainbow Arch Blessing!! 🦁🌈💦',
            replyJa: '南洋の海風をたっぷり吸い込んで――マリーナベイ守護聖獣、七色の虹の大祝福！！🦁🌈💦',
          },
          {
            re: /(累|热|晒|烦|tired|hot|stress|疲れ|暑)/i,
            reply: '新加坡这么热，别把自己逼太紧 lah！来我旁边吹吹水雾降温，一秒回血！',
            replyEn: 'Weather’s warm enough already, don’t overheat yourself lah! Cool off in my fountain mist!',
            replyJa: '常夏の気候なんだから無理は禁物 lah！僕のそばの涼しいミストで一気にリフレッシュしよう！',
          },
        ],
        fallbackReplies: [
          '嗷呜～其实鱼尾狮不喷水的时候，最爱在木栈道上晒太阳看锦鲤啦！',
          '今天你心情怎么样？去右边看板发条匿名朋友圈，我悄悄给你点赞！',
          '要不要看我觉醒守护神形态，在庭院架起整座发光彩虹桥？',
        ],
        fallbackRepliesEn: [
          'Rawr~ When I’m off fountain duty, sunbathing on the boardwalk is my favorite hobby!',
          'How’s your mood today? Post on the Anonymous Moments board and I’ll leave a secret like!',
          'Want me to awaken my Guardian Spirit form and span a glowing rainbow across the garden?',
        ],
        fallbackRepliesJa: [
          'ガオ～水を吹いてない時は、ボードウォークでひなたぼっこするのが大好きなんだ！',
          '今日の気分はどう？右の掲示板に匿名モーメンツを投稿したら、こっそりいいねするね！',
          '守護聖獣の姿になって、庭園いっぱいに輝く虹の橋をかけてみようか？',
        ],
      },
      {
        id: 'sg_nyonya',
        genre: 'romance',
        personaPrompt: "你是新加坡如切街峇峇娘惹文化使者，温婉精致、热爱斑斓九层糕（Kueh Lapis）与金丝卡巴雅刺绣，熟悉南洋花砖与国花卓锦万代兰美学。",
        wing: 'sg',
        nameZh: '娘惹文化使者',
        nameEn: 'Peranakan Nyonya Lady',
        nameJa: 'プラナカン・ニョニャ姫',
        shortNameZh: '娘惹使者',
        shortNameEn: 'Nyonya',
        shortNameJa: 'ニョニャ姫',
        titleZh: '如切街 · 金凤冠卡巴雅盛装态',
        titleEn: 'Peranakan Heritage Artisan',
        titleJa: 'カトン＆ジュ・チャット伝統工芸使節',
        originTag: '🇸🇬 峇峇娘惹文化 · 新加坡彩蛋',
        originTagEn: '🇸🇬 Peranakan Heritage · SG Cameo',
        originTagJa: '🇸🇬 プラナカン文化・特別ゲスト',
        sprite: `sprites/cameos/cameo_sg_nyonya.png?v=${ASSET_VER}`,
        ultSprite: `sprites/cameos/ult_sg_nyonya.png?v=${ASSET_VER}`,
        sfx: `media/sfx/ult_sg_nyonya.mp3?v=${ASSET_VER}`,
        accent: '#14B8A6',
        ultimateName: '南洋娘惹花砖 · 国花卓锦万代兰盛放',
        ultimateNameEn: 'Peranakan Tile Mandala · Vanda Miss Joaquim Bloom',
        ultimateNameJa: 'プラナカン花タイル曼荼羅・蘭の花盛り',
        ultimateBanner: 'PERANAKAN BLOOM · 娘 惹 繁 花 锦 绣 ！',
        ultimateSub: 'NYONYA HERITAGE · 金凤冠盛装觉醒，对称娘惹花砖地毯铺满庭院！',
        ultimateSubEn: 'NYONYA HERITAGE · Ornate Peranakan pastel tile mandala blooms across the floor!',
        ultimateSubJa: 'プラナカン伝統美・黄金の鳳冠と色鮮やかな花タイル文様が庭園を彩る！',
        ultimateType: 'sg_nyonya',
        idleBubble: '刚出炉的九层娘惹糕，尝一口吗？🌺',
        idleBubbleEn: 'Fresh pandan Kueh Lapis — care for a bite? 🌺',
        idleBubbleJa: '出来立てのパンダン九層クエ、おひとついかが？🌺',
        greeting: 'Selamat datang～欢迎来到花园城市庭院！我刚端来一盘斑斓椰香九层娘惹糕，工作再忙，也要像如切街的彩色洋房一样，把生活过得缤纷精致呀。',
        greetingEn: 'Selamat datang~ Welcome to the Garden City Courtyard! I just brought fresh pandan coconut Kueh Lapis — however busy work gets, keep life colorful like Joo Chiat’s pastel shophouses!',
        greetingJa: 'スラマッ・ダタン～ガーデンシティ庭園へようこそ！香り高いパンダンとココナッツの九層クエをお持ちしました。忙しい日もジュ・チャットのパステル建築のように彩り豊かに過ごしましょうね。',
        quickPrompts: [
          {
            label: '⚡ 盛装绽放「娘惹繁花彩砖」大招！',
            labelEn: '⚡ Bloom the Peranakan Tile Mandala!',
            labelJa: '⚡ 「プラナカン花タイル曼荼羅」を咲かせて！',
            action: 'ultimate',
          },
          {
            label: '🍰 安利一款新加坡宝藏甜点！',
            labelEn: '🍰 Recommend a signature Peranakan sweet!',
            labelJa: '🍰 シンガポールの伝統スイーツを教えて！',
            reply: '强烈安利斑斓九层糕（Kueh Lapis）和椰丝球（Ondeh-Ondeh）！一口咬开爆出温热椰糖浆，幸福感直冲天灵盖！',
            replyEn: 'Try rainbow Kueh Lapis and pandan Ondeh-Ondeh! One bite bursts with warm gula melaka palm sugar — instant bliss!',
            replyJa: '虹色のクエ・ラピスとパンダン風味のオンデ・オンデがおすすめです！噛むと温かい椰子糖蜜がじゅわっと広がって幸せいっぱいになりますよ！',
          },
          {
            label: '👗 这身卡巴雅刺绣好精致！',
            labelEn: '👗 Your Kebaya embroidery is gorgeous!',
            labelJa: '👗 クバヤの刺繍がとても繊細で素敵！',
            reply: '谢谢夸奖呀～每一针翡翠金线胡姬花刺绣，都藏着南洋慢时光的匠心，就像你们精心打磨的好作品一样！',
            replyEn: 'Thank you kindly~ Every turquoise-and-gold orchid stitch carries patient Nanyang craftsmanship — just like the thoughtful skills you craft!',
            replyJa: 'ありがとうございます～一針一針の蘭の金糸刺繍には南洋の手仕事の心が込められているんです。皆さまが丁寧に磨く作品と同じですね！',
          },
        ],
        chatRules: [
          {
            re: /(大招|繁花|瓷砖|兰花|胡姬花|放招|开大|必杀|必殺|タイル|蘭|tile|bloom|orchid|ultimate|domain)/i,
            action: 'ultimate',
            reply: '好呀～换上金凤冠盛装，请欣赏南洋百年色彩美学：娘惹繁花彩砖万花筒，盛放！🌺✨',
            replyEn: 'With pleasure~ Adorning the golden phoenix crown — behold the Peranakan Pastel Tile Kaleidoscope in full bloom! 🌺✨',
            replyJa: '喜んで～黄金の鳳冠を纏い、南洋百年の色彩美をご覧に入れます――プラナカン花タイル万華鏡、開花！🌺✨',
          },
          {
            re: /(吃|糕|甜|美食|下午茶|kueh|sweet|tea|クエ|お菓子|スイーツ)/i,
            reply: '娘惹叻沙配斑斓蛋糕，再来一盘彩色 Kueh，这就是新加坡下午茶的浪漫！',
            replyEn: 'Nyonya laksa followed by pandan chiffon cake and rainbow Kueh — Singapore teatime perfection!',
            replyJa: 'ニョニャ・ラクサにパンダンシフォン、そして色とりどりのクエ――シンガポール最高のアフタヌーンティーですよ！',
          },
        ],
        fallbackReplies: [
          '生活就像彩色娘惹瓷砖，拼在一起才会闪闪发光呀～',
          '这盘娘惹糕分你一块，愿你下午灵感如胡姬花般绚烂！',
          '想看整座庭院铺满精致的南洋娘惹花砖地毯吗？点大招试试看！',
        ],
        fallbackRepliesEn: [
          'Life is like pastel Peranakan tiles — every little piece makes the pattern shine~',
          'Have a slice of pandan Kueh — may your ideas bloom bright like Vanda orchids!',
          'Want to see the whole courtyard carpeted in intricate Peranakan floral tiles? Tap ultimate!',
        ],
        fallbackRepliesJa: [
          '毎日もプラナカンタイルのように、小さな彩りを重ねるほど輝きますよ～',
          'パンダンクエをどうぞ。午後のひらめきが蘭の花のように華やかに咲きますように！',
          '庭園一面にプラナカン花タイルの絨毯を広げてみましょうか？必殺技を押してみてね！',
        ],
      },
      {
        id: 'sg_kopiuncle',
        genre: 'hot',
        personaPrompt: "你是新加坡小贩中心四十年功力的南洋 Kopi 拉茶安哥（Uncle），热情爽朗、满口地道 Singlish（『Swee lah!』『Steady pom pi pi!』『Kopi-O Kosong』），绝技双壶高空黄金拉茶。",
        wing: 'sg',
        nameZh: '南洋 Kopi 安哥',
        nameEn: 'Hawker Kopi Uncle',
        nameJa: 'コピティアムのマスター',
        shortNameZh: 'Kopi安哥',
        shortNameEn: 'Kopi Uncle',
        shortNameJa: 'コピマスター',
        titleZh: '新加坡小贩中心 · 黄金拉茶宗师态',
        titleEn: 'UNESCO Hawker Kopitiam Master',
        titleJa: 'シンガポール屋台街・黄金テ・タリ名人',
        originTag: '🇸🇬 新加坡小贩文化 · 狮城彩蛋',
        originTagEn: '🇸🇬 UNESCO Hawker Culture · SG Cameo',
        originTagJa: '🇸🇬 シンガポール屋台文化・特別ゲスト',
        sprite: `sprites/cameos/cameo_sg_kopiuncle.png?v=${ASSET_VER}`,
        ultSprite: `sprites/cameos/ult_sg_kopiuncle.png?v=${ASSET_VER}`,
        sfx: `media/sfx/ult_sg_kopiuncle.mp3?v=${ASSET_VER}`,
        accent: '#D97706',
        ultimateName: '食阁宗师觉醒 · 双壶黄金拉茶天际弧',
        ultimateNameEn: 'Kopitiam Grandmaster · Twin High-Arc Golden Teh Tarik',
        ultimateNameJa: 'コピティアム名人覚醒・黄金テ・タリ二刀流大瀑布',
        ultimateBanner: 'TEH TARIK LEGEND · 全 员 满 血 提 神 ！',
        ultimateSub: 'HAWKER MASTER · 黄金气焰全开，双壶高空拉茶为全场同伴续航 +100%！',
        ultimateSubEn: 'HAWKER MASTER · Twin high-arc golden Teh Tarik streams energize everyone +100%!',
        ultimateSubJa: '屋台名人覚醒・黄金のオーラとともに二刀流の空中テ・タリが全員を元気100%に！',
        ultimateType: 'sg_kopiuncle',
        idleBubble: 'Boy/Girl，Kopi-O 还是 Teh-C Peng？☕',
        idleBubbleEn: 'Kopi-O Kosong or iced Teh-C Peng today lah? ☕',
        idleBubbleJa: 'いらっしゃい！コピ・オーにするかい？テ・C・ペン？☕',
        greeting: 'Eh hello boy/girl! 辛苦了 lah！看你走过来一脸专注，Uncle 刚拉好一壶超香的南洋咖啡和拉茶——今天要 Kopi-O Kosong、Kopi-C Siew Dai，还是冰 Teh Peng？',
        greetingEn: 'Eh hello there, hard worker lah! Uncle just pulled a fresh pot of fragrant Nanyang Kopi and frothy Teh Tarik — what’s your order today: Kopi-O Kosong, Kopi-C Siew Dai, or iced Teh Peng?',
        greetingJa: 'おう、お疲れさん lah！ちょうど香り高い南洋コピと泡立ち抜群のテ・タリを淹れたところだ――今日はコピ・オー・コソン、コピ・C・シウダイ、それとも冷たいテ・ペンにするかい？',
        quickPrompts: [
          {
            label: '⚡ 安哥，爆气表演神级高空拉茶！',
            labelEn: '⚡ Uncle, show off your legendary high-arc Teh Tarik!',
            labelJa: '⚡ マスター、伝説の空中テ・タリ必殺技を見せて！',
            action: 'ultimate',
          },
          {
            label: '☕ 教教我新加坡点咖啡黑话！',
            labelEn: '☕ Teach me Singapore Kopi lingo!',
            labelJa: '☕ シンガポール流コピの注文方法を教えて！',
            reply: '简单 lah！「O」是黑咖啡加糖，「C」是加淡奶，「Kosong」无糖，「Siew Dai」少糖，「Peng」加冰！下次去食阁一开口就像老新加坡！',
            replyEn: 'Easy lah! "O" = black with sugar, "C" = evaporated milk, "Kosong" = zero sugar, "Siew Dai" = less sweet, "Peng" = iced! Order like a true local next time!',
            replyJa: '簡単さ lah！「O」はブラック加糖、「C」は無糖練乳入り、「Kosong」は砂糖抜き、「Siew Dai」は甘さ控えめ、「Peng」はアイスだ！これで屋台通だな！',
          },
          {
            label: '🍞 配点什么早餐最香？',
            labelEn: '🍞 Best breakfast combo with Kopi?',
            labelJa: '🍞 コピに一番合う朝ごはんは？',
            reply: '炭烤咖椰牛油吐司 + 两颗半熟水波蛋淋黑酱油撒白胡椒！吃完一上午代码写得飞起！',
            replyEn: 'Charcoal-grilled kaya butter toast + two soft-boiled eggs with dark soy sauce and white pepper! Powers you through the whole morning!',
            replyJa: '炭火焼きカヤバタートースト＋半熟卵2個にダークソイソースと白コショウ！これで午前中の仕事がバリバリ捗るぞ！',
          },
        ],
        chatRules: [
          {
            re: /(大招|拉茶|kopi|teh|tarik|瀑布|放招|开大|必杀|必殺|テ・タリ|コピ|ultimate|domain)/i,
            action: 'ultimate',
            reply: 'Swee lah!! 看 Uncle 爆气展示四十年食阁宗师功力——双壶高空黄金拉茶大瀑布！！☕🌊',
            replyEn: 'Swee lah!! Watch Uncle unleash 40 years of Kopitiam mastery — Twin Sky-High Golden Teh Tarik Waterfall!! ☕🌊',
            replyJa: 'Swee lah!! 屋台歴40年の名人芸をとくと見よ――黄金テ・タリ二刀流・空中大瀑布！！☕🌊',
          },
          {
            re: /(累|困|提神|咖啡|喝|tired|sleepy|coffee|疲れ|眠|コーヒー)/i,
            reply: '来来来，一杯特浓 Kopi-O Peng 下肚，保证你眼睛立刻亮晶晶，下午不打瞌睡 lah！',
            replyEn: 'Come, one icy strong Kopi-O Peng and your eyes will sparkle wide awake all afternoon lah!',
            replyJa: 'ほらよ、特濃のコピ・オー・ペンを一杯飲めば、眠気なんて一発で吹き飛んで目がシャキッとするぞ lah！',
          },
        ],
        fallbackReplies: [
          'Steady pom pi pi lah! 工作慢慢做，身体最重要，记得按时吃饭！',
          'Uncle 泡了四十年 Kopi，一眼就看出你今天会有好事发生！',
          '要看 Uncle 觉醒黄金宗师形态表演「神级高空拉茶」吗？喊我放大招！',
        ],
        fallbackRepliesEn: [
          'Steady pom pi pi lah! Pace your work and remember to eat proper meals!',
          'Uncle has brewed Kopi for 40 years — I can tell good news is coming your way today!',
          'Want to see Uncle’s Golden Grandmaster high-arc Teh Tarik? Hit ultimate!',
        ],
        fallbackRepliesJa: [
          'Steady pom pi pi lah！仕事は焦らずマイペースにな、ちゃんとご飯も食べるんだぞ！',
          '40年コピを淹れてきたマスターの勘だ、今日のあんたにはきっと良いことがあるぞ！',
          '黄金名人モードの「空中テ・タリ大瀑布」が見たければ、いつでも必殺技を押してくれ！',
        ],
      },
    ]),
  });

  const CAMEO_BY_ID = Object.create(null);
  Object.keys(CAMEO_ROSTER).forEach(w => {
    CAMEO_ROSTER[w].forEach(c => {
      CAMEO_BY_ID[c.id] = c;
    });
  });

  // Preview override per wing
  const previewByWing = Object.create(null);
  // Preloaded Image & Crisp Chibi Fallback caches
  const spriteImgCache = Object.create(null);
  const ultSpriteImgCache = Object.create(null);
  const chibiFallbackCanvasCache = Object.create(null);
  const chibiFallbackDataUrlCache = Object.create(null);
  const compositeAwakenedCache = Object.create(null);
  const sfxAudioCache = Object.create(null);

  // Dialogue & Categorized Picker state
  let modalOpen = false;
  let activeWing = 'jp';
  let activeCameo = null;
  let activeGenreFilter = 'all';
  let chatHistory = [];
  let draftInputText = '';
  let isCameoImeComposing = false;
  let chatRequestSeq = 0;

  // Active Courtyard Ultimate state (rendered inside scene_engine world underlay + cut-in banner!)
  let ultState = null;
  let activeSfxAudio = null;
  let activeSfxCleanupTimer = null;

  // Multiplayer live broadcast deduplication, BroadcastChannel & HTTP poller
  const seenUltEventIds = new Set();
  let ultPollTimer = null;
  let ultPollInFlight = false;
  let ultBcChannel = null;

  function ensureUltBroadcastChannel() {
    if (ultBcChannel || typeof global.BroadcastChannel !== 'function') return ultBcChannel;
    try {
      ultBcChannel = new global.BroadcastChannel('oasis_worldtree_coop_v1');
      ultBcChannel.addEventListener('message', evt => {
        const msg = evt && evt.data;
        if (!msg || msg.type !== 'courtyard_ult' || !msg.ult) return;
        const st = global.DioramaState && global.DioramaState.state;
        if (!st || st.currentMap !== 'courtyard') return;
        if (normalizeWing(st.countryWing || 'cn') !== normalizeWing(msg.ult.wing)) return;
        applyRemoteUltEvent(msg.ult);
      });
    } catch (_) {
      ultBcChannel = null;
    }
    return ultBcChannel;
  }

  function normalizeWing(raw) {
    const s = String(raw || '').trim().toLowerCase();
    if (s === 'jp' || s === 'japan' || s === 'ja') return 'jp';
    if (s === 'us' || s === 'usa') return 'us';
    if (s === 'sg' || s === 'singapore') return 'sg';
    return 'cn';
  }

  function getSgtDateKey(offsetDays = 0) {
    const now = Date.now() + 8 * 3600 * 1000 + offsetDays * 86400 * 1000;
    const d = new Date(now);
    const y = d.getUTCFullYear();
    const m = String(d.getUTCMonth() + 1).padStart(2, '0');
    const day = String(d.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function hashStr(s) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h >>> 0;
  }

  function parseYmdEpochDays(ymdStr) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(ymdStr || '').trim());
    if (!m) return null;
    const ms = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    if (!Number.isFinite(ms)) return null;
    return Math.floor(ms / 86400000);
  }

  function getDailyCameoForWing(wingRaw, dateKeyOpt) {
    const w = normalizeWing(wingRaw);
    const list = CAMEO_ROSTER[w] || CAMEO_ROSTER.cn;
    if (dateKeyOpt === undefined || dateKeyOpt === null || dateKeyOpt === '') {
      const defId = DEFAULT_CAMEO_BY_WING[w];
      if (defId && CAMEO_BY_ID[defId]) return CAMEO_BY_ID[defId];
      return list[0];
    }
    const keyStr = String(dateKeyOpt).trim();
    const epochDay = parseYmdEpochDays(keyStr);
    if (epochDay !== null) {
      const seed = hashStr(`oasis_cameo_seed:${w}`);
      const idx = Math.abs(epochDay + (seed % list.length)) % list.length;
      return list[idx];
    }
    const idx = hashStr(`oasis_cameo:${keyStr}:${w}`) % list.length;
    return list[idx];
  }

  function getLang(langOpt) {
    if (langOpt === 'en' || langOpt === 'ja' || langOpt === 'zh') return langOpt;
    if (langOpt && typeof langOpt === 'string') {
      const s = langOpt.trim().toLowerCase();
      if (s.startsWith('en')) return 'en';
      if (s.startsWith('ja') || s === 'jp') return 'ja';
      if (s.startsWith('zh')) return 'zh';
    }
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

  function resolveCameoObj(cameoOrId) {
    if (!cameoOrId) return null;
    if (typeof cameoOrId === 'string') return CAMEO_BY_ID[cameoOrId] || null;
    return cameoOrId;
  }

  function getCameoDisplayName(cameoOrId, langOpt) {
    const c = resolveCameoObj(cameoOrId);
    if (!c) return '';
    const l = getLang(langOpt);
    if (l === 'en') return c.nameEn || c.nameZh || '';
    if (l === 'ja') return c.nameJa || c.nameZh || '';
    return c.nameZh || '';
  }

  function getCameoShortName(cameoOrId, langOpt) {
    const c = resolveCameoObj(cameoOrId);
    if (!c) return '';
    const l = getLang(langOpt);
    if (l === 'en') return c.shortNameEn || c.nameEn || c.nameZh || '';
    if (l === 'ja') return c.shortNameJa || c.nameJa || c.nameZh || '';
    return c.shortNameZh || (c.nameZh ? c.nameZh.split('·')[0].trim() : '');
  }

  function getCameoIdleBubble(cameoOrId, langOpt) {
    const c = resolveCameoObj(cameoOrId);
    if (!c) return '';
    const l = getLang(langOpt);
    if (l === 'en') return c.idleBubbleEn || c.idleBubble || '';
    if (l === 'ja') return c.idleBubbleJa || c.idleBubble || '';
    return c.idleBubble || '';
  }

  function getCameoTitle(cameoOrId, langOpt) {
    const c = resolveCameoObj(cameoOrId);
    if (!c) return '';
    const l = getLang(langOpt);
    if (l === 'en') return c.titleEn || c.titleZh || '';
    if (l === 'ja') return c.titleJa || c.titleEn || c.titleZh || '';
    return c.titleZh || '';
  }

  function getCameoUltimateName(cameoOrId, langOpt) {
    const c = resolveCameoObj(cameoOrId);
    if (!c) return '';
    const l = getLang(langOpt);
    if (l === 'en') return c.ultimateNameEn || c.ultimateName || '';
    if (l === 'ja') return c.ultimateNameJa || c.ultimateName || '';
    return c.ultimateName || '';
  }

  function getCameoOriginTag(cameoOrId, langOpt) {
    const c = resolveCameoObj(cameoOrId);
    if (!c) return '';
    const l = getLang(langOpt);
    if (l === 'en') return c.originTagEn || c.originTag || '';
    if (l === 'ja') return c.originTagJa || c.originTag || '';
    return c.originTag || '';
  }

  function getCameoGreeting(cameoOrId, langOpt) {
    const c = resolveCameoObj(cameoOrId);
    if (!c) return '';
    const l = getLang(langOpt);
    if (l === 'en') return c.greetingEn || c.greeting || '';
    if (l === 'ja') return c.greetingJa || c.greeting || '';
    return c.greeting || '';
  }

  function getActiveCameoForWing(wingRaw) {
    const w = normalizeWing(wingRaw);
    const ov = previewByWing[w];
    if (ov && CAMEO_BY_ID[ov] && CAMEO_BY_ID[ov].wing === w) {
      return CAMEO_BY_ID[ov];
    }
    return getDailyCameoForWing(w);
  }

  function isDailyOfficial(cameo) {
    if (!cameo) return true;
    const daily = getDailyCameoForWing(cameo.wing);
    return daily.id === cameo.id;
  }

  // ==========================================================================
  // Crisp Procedural Chibi Canvas Fallback (while `cameo_<id>.png` loads!)
  // ==========================================================================
  function getChibiFallbackCanvas(cameo, awakened) {
    if (!cameo || typeof document === 'undefined' || typeof document.createElement !== 'function') {
      return null;
    }
    const key = `${cameo.id}:${awakened ? 'ult' : 'idle'}`;
    if (chibiFallbackCanvasCache[key]) return chibiFallbackCanvasCache[key];

    const cvs = document.createElement('canvas');
    cvs.width = 192;
    cvs.height = 192;
    const g = typeof cvs.getContext === 'function' ? cvs.getContext('2d') : null;
    if (!g) return null;

    g.imageSmoothingEnabled = false;
    const pal = cameo.chibi || {};
    const hair = pal.hair || '#1E293B';
    const skin = pal.skin || '#FDE6D8';
    const outfit = pal.outfit || cameo.accent || '#3B82F6';
    const sub = pal.sub || cameo.accent || '#FDE047';
    const ink = '#1E1B18';
    const P = 6; // 32x32 pixel grid scaled 6x -> 192x192 crisp chibi!
    const cell = (gx, gy, gw, gh, col) => {
      g.fillStyle = col;
      g.fillRect(gx * P, gy * P, gw * P, gh * P);
    };

    if (awakened) {
      cell(6, 5, 20, 22, 'rgba(253, 224, 71, 0.22)');
      cell(4, 14, 2, 6, cameo.accent || '#38BDF8');
      cell(26, 14, 2, 6, cameo.accent || '#38BDF8');
    }

    // Boots / Feet (grounded at y = 30 -> 180px)
    cell(11, 27, 4, 3, ink);
    cell(17, 27, 4, 3, ink);
    cell(12, 27, 2, 2, sub);
    cell(18, 27, 2, 2, sub);

    // Chibi Cape / Aura back
    cell(9, 18, 14, 9, ink);
    cell(10, 19, 12, 7, sub);

    // Chibi Torso & Outfit
    cell(10, 18, 12, 9, ink);
    cell(11, 19, 10, 7, outfit);
    cell(14, 19, 4, 6, sub);

    // Arms & Hands
    cell(8, 19, 2, 5, outfit);
    cell(22, 19, 2, 5, outfit);
    cell(8, 23, 2, 2, skin);
    cell(22, 23, 2, 2, skin);

    // Oversized Chibi Head & Hair
    cell(9, 6, 14, 12, ink);
    cell(10, 7, 12, 10, skin);
    cell(9, 5, 14, 5, ink);
    cell(10, 6, 12, 4, hair);
    cell(9, 8, 2, 6, hair);
    cell(21, 8, 2, 6, hair);

    // Cute Anime Eyes & Rosy Cheeks
    cell(12, 12, 2, 3, ink);
    cell(18, 12, 2, 3, ink);
    cell(12, 12, 1, 1, '#FFFFFF');
    cell(18, 12, 1, 1, '#FFFFFF');
    cell(11, 15, 2, 1, '#FDA4AF');
    cell(19, 15, 2, 1, '#FDA4AF');
    cell(15, 15, 2, 1, '#991B1B');

    // Signature Side Prop
    cell(24, 13, 2, 11, ink);
    cell(24, 14, 2, 8, cameo.accent || sub);

    cvs.complete = true;
    cvs.naturalWidth = 192;
    cvs.naturalHeight = 192;
    chibiFallbackCanvasCache[key] = cvs;
    return cvs;
  }

  function getChibiFallbackDataUrl(cameo) {
    if (!cameo) return '';
    if (chibiFallbackDataUrlCache[cameo.id]) return chibiFallbackDataUrlCache[cameo.id];
    const cvs = getChibiFallbackCanvas(cameo, false);
    if (!cvs || typeof cvs.toDataURL !== 'function') return '';
    try {
      const url = cvs.toDataURL('image/png');
      chibiFallbackDataUrlCache[cameo.id] = url;
      return url;
    } catch (_) {
      return '';
    }
  }

  function getSpriteImage(cameoId) {
    const c = CAMEO_BY_ID[cameoId];
    if (!c) return null;
    let img = spriteImgCache[cameoId];
    if (!img && typeof Image !== 'undefined') {
      img = new Image();
      img.decoding = 'async';
      img.src = c.sprite;
      spriteImgCache[cameoId] = img;
    }
    if (img && img.complete && img.naturalWidth > 0) {
      return img;
    }
    return getChibiFallbackCanvas(c, false) || img || null;
  }

  function getAwakenedSpriteImage(cameoId) {
    const c = CAMEO_BY_ID[cameoId];
    if (!c) return null;
    if (c.ultSprite && c.ultSprite !== c.sprite) {
      let ultImg = ultSpriteImgCache[cameoId];
      if (!ultImg && typeof Image !== 'undefined') {
        ultImg = new Image();
        ultImg.decoding = 'async';
        ultImg.src = c.ultSprite;
        ultSpriteImgCache[cameoId] = ultImg;
      }
      if (ultImg && ultImg.complete && ultImg.naturalWidth > 0) {
        return ultImg;
      }
    }
    // For the 36 new characters whose `ultSprite === sprite`: wrap the loaded chibi sprite with an awakened aura halo!
    const baseImg = spriteImgCache[cameoId] || getSpriteImage(cameoId);
    if (baseImg && baseImg.complete && baseImg.naturalWidth > 0 && baseImg.tagName === 'IMG') {
      if (compositeAwakenedCache[cameoId]) return compositeAwakenedCache[cameoId];
      if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
        const cvs = document.createElement('canvas');
        cvs.width = 192;
        cvs.height = 192;
        const g = typeof cvs.getContext === 'function' ? cvs.getContext('2d') : null;
        if (g) {
          g.imageSmoothingEnabled = false;
          const acc = c.accent || '#FDE047';
          g.fillStyle = 'rgba(253, 224, 71, 0.20)';
          g.beginPath();
          g.arc(96, 102, 78, 0, Math.PI * 2);
          g.fill();
          g.strokeStyle = acc;
          g.lineWidth = 4;
          g.beginPath();
          g.arc(96, 102, 82, 0, Math.PI * 2);
          g.stroke();
          g.drawImage(baseImg, 0, 0, 192, 192);
          cvs.complete = true;
          cvs.naturalWidth = 192;
          cvs.naturalHeight = 192;
          compositeAwakenedCache[cameoId] = cvs;
          return cvs;
        }
      }
      return baseImg;
    }
    return getChibiFallbackCanvas(c, true) || baseImg || null;
  }

  function warmCameoAssets(cameoId) {
    if (!cameoId || !CAMEO_BY_ID[cameoId]) return;
    getSpriteImage(cameoId);
    getAwakenedSpriteImage(cameoId);
  }

  function setPreviewCameo(wingRaw, cameoId) {
    const w = normalizeWing(wingRaw);
    if (!cameoId || !CAMEO_BY_ID[cameoId] || CAMEO_BY_ID[cameoId].wing !== w) {
      delete previewByWing[w];
    } else {
      previewByWing[w] = cameoId;
    }
    const cur = getActiveCameoForWing(w);
    if (cur) warmCameoAssets(cur.id);
    return cur;
  }

  function warmPreloadDailySprites() {
    ['jp', 'us', 'cn', 'sg'].forEach(w => {
      const c = getDailyCameoForWing(w);
      if (c) warmCameoAssets(c.id);
    });
  }

  function readClaims() {
    try {
      const raw = global.localStorage && global.localStorage.getItem(CLAIM_STORAGE_KEY);
      const obj = raw ? JSON.parse(raw) : {};
      return obj && typeof obj === 'object' ? obj : {};
    } catch (_) {
      return {};
    }
  }

  function hasClaimedToday(wingRaw) {
    const k = `${getSgtDateKey(0)}:${normalizeWing(wingRaw)}`;
    return Boolean(readClaims()[k]);
  }

  function claimDailyEncounterReward(wingRaw) {
    const w = normalizeWing(wingRaw);
    const k = `${getSgtDateKey(0)}:${w}`;
    const claims = readClaims();
    if (claims[k]) return false;
    claims[k] = Date.now();
    try {
      global.localStorage && global.localStorage.setItem(CLAIM_STORAGE_KEY, JSON.stringify(claims));
    } catch (_) {}
    try {
      if (global.DioramaState && typeof global.DioramaState.addStarlight === 'function') {
        global.DioramaState.addStarlight(DAILY_ENCOUNTER_REWARD, `庭院彩蛋偶遇 · ${getActiveCameoForWing(w).nameZh}`);
      } else if (global.DioramaState && global.DioramaState.state) {
        global.DioramaState.state.starlight = Number(global.DioramaState.state.starlight || 0) + DAILY_ENCOUNTER_REWARD;
      }
    } catch (_) {}
    return true;
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // ==========================================================================
  // Priority-0 Character Ultimate SFX Player (Independent of BGM Mute + Sidechain Ducking)
  // ==========================================================================
  function cleanupFallbackSfxAudio() {
    if (activeSfxCleanupTimer) {
      try {
        if (typeof global.clearTimeout === 'function') global.clearTimeout(activeSfxCleanupTimer);
      } catch (_) {}
      activeSfxCleanupTimer = null;
    }
    if (activeSfxAudio) {
      try {
        if (typeof activeSfxAudio.pause === 'function') activeSfxAudio.pause();
        activeSfxAudio.currentTime = 0;
      } catch (_) {}
      try {
        if (activeSfxAudio.parentNode) {
          activeSfxAudio.parentNode.removeChild(activeSfxAudio);
        } else if (typeof activeSfxAudio.remove === 'function') {
          activeSfxAudio.remove();
        }
      } catch (_) {}
      activeSfxAudio = null;
    }
  }

  function getActiveUltSfxElement() {
    if (
      global.OasisBgmEngine &&
      typeof global.OasisBgmEngine.getActivePrioritySfxElement === 'function'
    ) {
      const prio = global.OasisBgmEngine.getActivePrioritySfxElement();
      if (prio) return prio;
    }
    return activeSfxAudio || null;
  }

  function playUltimateSfx(cameo) {
    if (!cameo || !cameo.sfx) return null;
    // IMPORTANT: `DioramaState.isAudioMuted()` controls BGM ONLY and NEVER mutes character Ultimate SFX!
    cleanupFallbackSfxAudio();

    // Primary Route: Priority-0 Channel via `OasisBgmEngine.playPriorityUltSfx`
    // Mounts `<audio class="oasis-priority-ult-sfx">` at volume=1.0, muted=false & sidechain-ducks BGM to ~25%
    if (
      global.OasisBgmEngine &&
      typeof global.OasisBgmEngine.playPriorityUltSfx === 'function'
    ) {
      try {
        const prioEl = global.OasisBgmEngine.playPriorityUltSfx(cameo.sfx, {
          cameoId: cameo.id,
          durationSec: ULT_DURATION_SEC,
        });
        return (
          prioEl ||
          (typeof global.OasisBgmEngine.getActivePrioritySfxElement === 'function'
            ? global.OasisBgmEngine.getActivePrioritySfxElement()
            : null)
        );
      } catch (_) {
        // Fall through to clean DOM `<audio class="oasis-priority-ult-sfx">` fallback if engine threw
      }
    }

    // Fallback Route (when OasisBgmEngine isn't loaded in isolated unit tests):
    // Mounts `<audio class="oasis-priority-ult-sfx">` at volume=1.0, muted=false, appends to document.body, plays & removes on ended
    try {
      if (global.OasisBgmEngine && typeof global.OasisBgmEngine.duckFor === 'function') {
        global.OasisBgmEngine.duckFor(Math.round(ULT_DURATION_SEC * 1000));
      }
      let el = null;
      if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
        const cand = document.createElement('audio');
        if (cand && typeof cand.play === 'function') {
          el = cand;
        }
      }
      if (!el && typeof Audio === 'function') {
        el = new Audio();
      }
      if (!el && typeof document !== 'undefined' && typeof document.createElement === 'function') {
        el = document.createElement('audio');
      }
      if (!el) return null;

      el.className = 'oasis-priority-ult-sfx';
      if (typeof el.setAttribute === 'function') {
        try {
          el.setAttribute('class', 'oasis-priority-ult-sfx');
          el.setAttribute('data-oasis-channel', 'ult-sfx');
          el.setAttribute('data-cameo-id', String(cameo.id || ''));
        } catch (_) {}
      }
      el.preload = 'auto';
      el.playsInline = true;
      el.muted = false;
      el.volume = 1.0;
      el.src = cameo.sfx;

      const finishFallback = () => {
        if (activeSfxAudio === el) {
          cleanupFallbackSfxAudio();
        } else {
          try {
            if (el.parentNode) el.parentNode.removeChild(el);
            else if (typeof el.remove === 'function') el.remove();
          } catch (_) {}
        }
      };

      if (typeof el.addEventListener === 'function') {
        el.addEventListener('ended', finishFallback, { once: true });
        el.addEventListener('error', finishFallback, { once: true });
      }
      if (typeof document !== 'undefined' && document.body && typeof document.body.appendChild === 'function') {
        try {
          document.body.appendChild(el);
        } catch (_) {}
      }

      activeSfxAudio = el;
      if (typeof global.setTimeout === 'function') {
        activeSfxCleanupTimer = global.setTimeout(finishFallback, Math.round((ULT_DURATION_SEC + 0.8) * 1000));
      }
      if (typeof el.play === 'function') {
        const p = el.play();
        if (p && typeof p.catch === 'function') {
          p.catch(() => {});
        }
      }
      return el;
    } catch (_) {
      return null;
    }
  }

  // ==========================================================================
  // Live Multiplayer Co-op Broadcast & Sync (`/api/oasis/courtyard_ult`)
  // ==========================================================================
  function getLocalCasterAlias() {
    try {
      const raw = global.DioramaState && global.DioramaState.state && global.DioramaState.state.nickname;
      const clean = String(raw || '')
        .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '')
        .trim()
        .slice(0, 24);
      return clean || '绿洲同伴';
    } catch (_) {
      return '绿洲同伴';
    }
  }

  function broadcastUltimateToCourtyardPeers(cameo) {
    if (!cameo) return null;
    const eventId = `ult_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
    seenUltEventIds.add(eventId);
    const payload = {
      eventId,
      wing: cameo.wing,
      cameoId: cameo.id,
      casterAlias: getLocalCasterAlias(),
    };
    try {
      const bc = ensureUltBroadcastChannel();
      if (bc) bc.postMessage({ type: 'courtyard_ult', ult: payload });
    } catch (_) {}
    if (typeof global.fetch === 'function') {
      try {
        Promise.resolve(
          global.fetch('/api/oasis/courtyard_ult', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          })
        ).catch(() => {});
      } catch (_) {}
    }
    return eventId;
  }

  function applyRemoteUltEvent(ultObj) {
    if (!ultObj || typeof ultObj !== 'object') return false;
    const eventId = String(ultObj.eventId || '').trim();
    const cameoId = String(ultObj.cameoId || '').trim();
    const wing = normalizeWing(ultObj.wing || (CAMEO_BY_ID[cameoId] && CAMEO_BY_ID[cameoId].wing));
    if (!eventId || !cameoId || !CAMEO_BY_ID[cameoId]) return false;
    if (seenUltEventIds.has(eventId)) return false;
    const ageMs = Math.max(0, Number(ultObj.ageMs || 0));
    if (ageMs >= ULT_DURATION_SEC * 1000 - 400) return false;

    seenUltEventIds.add(eventId);
    setPreviewCameo(wing, cameoId);
    return triggerUltimate(cameoId, getOriginForWing(wing), {
      fromRemote: true,
      eventId,
      casterAlias: String(ultObj.casterAlias || '绿洲同伴').slice(0, 24),
      ageMs,
    });
  }

  async function pollCourtyardUltOnce() {
    if (ultPollInFlight || typeof global.fetch !== 'function') return false;
    const st = global.DioramaState && global.DioramaState.state;
    if (!st || st.currentMap !== 'courtyard') return false;
    const curWing = normalizeWing(st.countryWing || 'cn');
    ultPollInFlight = true;
    try {
      const resp = await global.fetch(`/api/oasis/courtyard_ult?wing=${encodeURIComponent(curWing)}`, {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });
      if (!resp || !resp.ok) return false;
      const data = await resp.json();
      if (data && data.ok && data.ult) {
        return applyRemoteUltEvent(data.ult);
      }
      return false;
    } catch (_) {
      return false;
    } finally {
      ultPollInFlight = false;
    }
  }

  function startMultiplayerUltSync() {
    ensureUltBroadcastChannel();
    if (ultPollTimer || typeof global.setInterval !== 'function') return;
    ultPollTimer = global.setInterval(() => {
      pollCourtyardUltOnce();
    }, ULT_POLL_INTERVAL_MS);
  }

  // ==========================================================================
  // Trigger Ultimate & State Inspection
  // ==========================================================================
  function triggerUltimate(cameoOrId, originNormOpt, opts) {
    const cameo = typeof cameoOrId === 'string' ? CAMEO_BY_ID[cameoOrId] : cameoOrId;
    if (!cameo) return false;
    const options = opts && typeof opts === 'object' ? opts : {};
    if (!options.keepDialogue) {
      closeDialogue();
    }

    if (typeof document !== 'undefined') {
      const legacy = document.getElementById('oasis-cameo-ultimate-canvas');
      if (legacy && legacy.parentNode) legacy.parentNode.removeChild(legacy);
    }

    warmCameoAssets(cameo.id);

    const origin = originNormOpt && Number.isFinite(originNormOpt.x)
      ? { x: originNormOpt.x, y: originNormOpt.y }
      : getOriginForWing(cameo.wing);

    const particles = [];
    for (let i = 0; i < 140; i++) {
      const ang = (i / 140) * Math.PI * 2 + Math.sin(i * 19.7) * 0.3;
      const spd = 0.25 + (((i * 37) % 100) / 100) * 1.15;
      particles.push({
        ang,
        spd,
        size: i % 3 === 0 ? 8 : (i % 2 === 0 ? 6 : 4),
        phase: (i * 0.41) % (Math.PI * 2),
        rx: ((i * 73) % 100) / 100,
        ry: ((i * 41) % 100) / 100,
      });
    }

    const ageOffsetMs = Math.max(0, Math.min(ULT_DURATION_SEC * 850, Number(options.ageMs || 0)));
    ultState = {
      cameo,
      cameoId: cameo.id,
      wing: cameo.wing,
      origin,
      startedAtMs: Date.now() - ageOffsetMs,
      duration: ULT_DURATION_SEC,
      particles,
      fromRemote: Boolean(options.fromRemote),
      casterAlias: String(options.casterAlias || getLocalCasterAlias()).slice(0, 24),
    };

    playUltimateSfx(cameo);

    if (!options.fromRemote) {
      broadcastUltimateToCourtyardPeers(cameo);
    }
    return true;
  }

  function isUltimateActive() {
    if (!ultState) return false;
    const elapsed = (Date.now() - ultState.startedAtMs) / 1000;
    if (elapsed >= ultState.duration) {
      ultState = null;
      return false;
    }
    return true;
  }

  function isUltimateActiveForWing(wingRaw) {
    if (!isUltimateActive()) return false;
    return ultState.wing === normalizeWing(wingRaw);
  }

  // ==========================================================================
  // Crisp Stepped Pixel & Geometric VFX Primitives
  // ==========================================================================
  function pxRect(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  function drawPixelRing(ctx, cx, cy, radius, step, thickness, color, squashY = 1) {
    if (radius <= 2) return;
    ctx.fillStyle = color;
    const count = Math.max(24, Math.min(200, Math.floor((2 * Math.PI * radius) / step)));
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const rx = Math.round((cx + Math.cos(a) * radius) / step) * step;
      const ry = Math.round((cy + Math.sin(a) * radius * squashY) / step) * step;
      ctx.fillRect(rx, ry, thickness, thickness);
    }
  }

  function drawPixelDisc(ctx, cx, cy, radius, block, color, squashY = 1) {
    if (radius <= 0) return;
    ctx.fillStyle = color;
    const ryMax = radius * squashY;
    const minY = Math.floor((cy - ryMax) / block) * block;
    const maxY = Math.ceil((cy + ryMax) / block) * block;
    for (let y = minY; y <= maxY; y += block) {
      const normDy = (y - cy) / Math.max(0.01, squashY);
      const rem = radius * radius - normDy * normDy;
      if (rem <= 0) continue;
      const span = Math.floor(Math.sqrt(rem) / block) * block;
      const x0 = Math.round((cx - span) / block) * block;
      const w = Math.max(block, span * 2 + block);
      ctx.fillRect(x0, y, w, block);
    }
  }

  function drawPixelHeart(ctx, hx, hy, scale, color) {
    const pattern = [
      [0,1,1,0,1,1,0],
      [1,1,1,1,1,1,1],
      [1,1,1,1,1,1,1],
      [0,1,1,1,1,1,0],
      [0,0,1,1,1,0,0],
      [0,0,0,1,0,0,0],
    ];
    ctx.fillStyle = color;
    const s = Math.max(2, Math.round(scale));
    for (let r = 0; r < pattern.length; r++) {
      for (let c = 0; c < pattern[r].length; c++) {
        if (pattern[r][c]) {
          ctx.fillRect(Math.round(hx + (c - 3.5) * s), Math.round(hy + (r - 3) * s), s, s);
        }
      }
    }
  }

  function drawHexCellOutline(ctx, hx, hy, r, color, lineW = 2) {
    ctx.strokeStyle = color;
    ctx.lineWidth = lineW;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      const px = hx + Math.cos(a) * r;
      const py = hy + Math.sin(a) * r * 0.62;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
  }

  function drawPixelLightningRay(ctx, x0, y0, angle, length, seed, outerCol, innerCol, thickness) {
    const steps = Math.max(8, Math.floor(length / 18));
    let px = x0;
    let py = y0;
    const perpX = -Math.sin(angle);
    const perpY = Math.cos(angle);
    for (let s = 1; s <= steps; s++) {
      const frac = s / steps;
      const jitter = Math.sin(seed * 7.3 + s * 2.9) * 22 * Math.sin(frac * Math.PI);
      const nx = x0 + Math.cos(angle) * (length * frac) + perpX * jitter;
      const ny = y0 + Math.sin(angle) * (length * frac) + perpY * jitter;
      for (let k = 0; k < 4; k++) {
        const u = k / 4;
        const bx = Math.round((px + (nx - px) * u) / 6) * 6;
        const by = Math.round((py + (ny - py) * u) / 6) * 6;
        pxRect(ctx, bx - thickness / 2 - 2, by - thickness / 2 - 2, thickness + 4, thickness + 4, outerCol);
        pxRect(ctx, bx - thickness / 2 + 1, by - thickness / 2 + 1, Math.max(4, thickness - 2), Math.max(4, thickness - 2), innerCol);
      }
      if (s === Math.floor(steps * 0.55)) {
        const branchAng = angle + (seed % 2 === 0 ? 0.52 : -0.52);
        for (let b = 1; b <= 6; b++) {
          const bDist = b * 16;
          const fx = Math.round((nx + Math.cos(branchAng) * bDist) / 6) * 6;
          const fy = Math.round((ny + Math.sin(branchAng) * bDist) / 6) * 6;
          pxRect(ctx, fx - 4, fy - 4, 8, 8, outerCol);
          pxRect(ctx, fx - 2, fy - 2, 4, 4, innerCol);
        }
      }
      px = nx;
      py = ny;
    }
  }

  function drawMultiplayerVisibilityHalos(ctx, MAP_W, MAP_H, player, courtyardPeers, ringColor, coreColor, t) {
    const entities = [];
    if (player && Number.isFinite(player.x) && Number.isFinite(player.y)) {
      entities.push({ x: player.x * MAP_W, y: player.y * MAP_H, isSelf: true });
    }
    if (Array.isArray(courtyardPeers)) {
      courtyardPeers.forEach(cw => {
        if (cw && Number.isFinite(cw.x) && Number.isFinite(cw.y)) {
          entities.push({ x: cw.x * MAP_W, y: cw.y * MAP_H, isSelf: false });
        }
      });
    }
    entities.forEach((ent, idx) => {
      const r = 34 + Math.sin(t * 5 + idx) * 4;
      drawPixelDisc(ctx, ent.x, ent.y + 4, r + 8, 6, coreColor, 0.45);
      drawPixelRing(ctx, ent.x, ent.y + 4, r, 6, 4, ringColor, 0.45);
    });
  }

  const LEGACY_FALLBACK_ULT_TYPE = Object.freeze({
    jp_gojo: 'gojo_void',
    jp_jotaro: 'jotaro_timestop',
    jp_naruto: 'naruto_rasen',
    jp_luffy: 'luffy_gear5',
    jp_tanjiro: 'solar_slash',
    jp_frieren: 'flower_meadow',
    jp_anya: 'star_peanut_rain',
    jp_kaguya: 'romance_hearts',
    jp_marin: 'cosplay_spotlight',
    jp_mitsuha: 'twilight_comet',
    jp_mikasa: 'blade_tempest',
    jp_goku: 'kamehameha_beam',
    jp_conan: 'detective_blitz',
    jp_doraemon: 'dokodemo_portal',
    jp_sakura: 'sakura_star_seal',
    jp_pikachu: 'thunder_million_volt',
    us_ironman: 'ironman_unibeam',
    us_terminator: 'terminator_scan',
    us_bond007: 'bond_gunbarrel',
    us_indy: 'indy_relic',
    us_cap: 'vibranium_shield_rally',
    us_thor: 'bifrost_thunder',
    us_strange: 'eldritch_sling_portal',
    us_wanda: 'chaos_hex_dome',
    us_judy: 'zootopia_parade',
    us_walle: 'space_extinguisher_waltz',
    us_mia: 'city_of_stars_waltz',
    us_buzz: 'star_command_wings',
    us_stitch: 'ohana_surf_party',
    us_minion: 'banana_carnival_rain',
    us_grogu: 'darksaber_force_dome',
    us_optimus: 'matrix_of_leadership',
    cn_wukong: 'wukong_staff',
    cn_nezha: 'nezha_lotus',
    cn_laozi: 'laozi_taiji',
    cn_libai: 'libai_swords',
    cn_zhongli: 'geo_meteor',
    cn_luoxiaohei: 'hei_space_domain',
    cn_fengbaobao: 'qi_blade_flurry',
    cn_baili: 'red_thread_tree',
    cn_weiwuxian: 'lotus_lantern_sea',
    cn_yexiu: 'rising_dragon_umbrella',
    cn_zhugeliang: 'eight_trigram_stars',
    cn_mulan: 'crimson_spear_dance',
    cn_baisuzhen: 'misty_umbrella_rain',
    cn_change: 'moon_osmanthus_galaxy',
    cn_blackcat: 'justice_laser_grid',
    cn_huluwa: 'rainbow_gourd_mountain',
    sg_jjlin: 'jjlin_concert',
    sg_merlion: 'merlion_rainbow',
    sg_nyonya: 'nyonya_bloom',
    sg_kopiuncle: 'kopi_tarik'
  });

  // Signature v33.0 full-screen bespoke Ultimates (especially Gojo's full-screen Infinite Void!)
  // use the rich built-in full-screen domain renderer below; the remaining 36 characters delegate to OasisCameoVfx52.
  const PRESERVE_V33_FULLSCREEN_ULT_IDS = new Set([
    'jp_gojo', 'jp_luffy', 'jp_jotaro', 'jp_naruto',
    'us_ironman', 'us_terminator', 'us_bond007', 'us_indy',
    'cn_wukong', 'cn_nezha', 'cn_laozi', 'cn_libai',
    'sg_jjlin', 'sg_merlion', 'sg_nyonya', 'sg_kopiuncle',
  ]);

  // ==========================================================================
  // WORLD-SPACE DOMAIN EXPANSION & ULTIMATE UNDERLAY (`0..MAP_W`, `0..MAP_H`)
  // ==========================================================================
  function drawWorldDomainUnderlay(ctx, MAP_W, MAP_H, ctMeta, player, courtyardPeers) {
    if (!isUltimateActive()) return;
    const curWing = normalizeWing(ctMeta && ctMeta.id ? ctMeta.id : 'cn');
    if (ultState.wing !== curWing) return;

    const activeCameoId = ultState && ultState.cameo && ultState.cameo.id;
    if (
      !PRESERVE_V33_FULLSCREEN_ULT_IDS.has(activeCameoId) &&
      global.OasisCameoVfx52 &&
      typeof global.OasisCameoVfx52.drawCameoUltimateWorld === 'function'
    ) {
      try {
        const rendered = global.OasisCameoVfx52.drawCameoUltimateWorld(
          ctx,
          MAP_W,
          MAP_H,
          ultState,
          ctMeta,
          player,
          courtyardPeers
        );
        if (rendered !== false) return;
      } catch (_) {
        // Safe fallback to built-in renderer below if external VFX module throws
      }
    }

    const t = (Date.now() - ultState.startedAtMs) / 1000;
    const dur = ultState.duration;
    const fadeOut = t > dur - 0.85 ? Math.max(0, (dur - t) / 0.85) : 1;
    const { cameo, particles } = ultState;
    const cp = (ctMeta && ctMeta.cameoPos) || ultState.origin || { x: 0.44, y: 0.66 };
    const cx = Math.round(cp.x * MAP_W);
    const cy = Math.round(cp.y * MAP_H);
    const fx = cx;
    const fy = cy - 58;
    const maxWorldR = Math.hypot(MAP_W, MAP_H);
    const type = LEGACY_FALLBACK_ULT_TYPE[cameo.id] || cameo.ultimateType;

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.globalAlpha = fadeOut;

    // ------------------------------------------------------------------------
    // 1. GOJO SATORU — 领域展开 · 无量空处
    // ------------------------------------------------------------------------
    if (type === 'gojo_void') {
      const handX = fx - 10;
      const handY = fy - 6;
      if (t < 2.15) {
        const p = t / 2.15;
        pxRect(ctx, 0, 0, MAP_W, MAP_H, `rgba(4, 6, 16, ${(0.48 * p).toFixed(3)})`);
        const coreR = 24 + p * p * 275;
        drawPixelDisc(ctx, handX, handY, coreR, 8, '#04050C');
        drawPixelRing(ctx, handX, handY, coreR + 8, 8, 8, '#38BDF8');
        drawPixelRing(ctx, handX, handY, coreR + 20, 10, 6, '#FFFFFF');
        for (let b = 0; b < 8; b++) {
          const ang = (b / 8) * Math.PI * 2 + t * 2.2;
          drawPixelLightningRay(ctx, handX, handY, ang, 80 + p * 250, b + Math.floor(t * 14), '#38BDF8', '#04050C', 6);
        }
      } else {
        const p2 = Math.min(1, (t - 2.15) / 0.45);
        const expandR = 285 + p2 * p2 * maxWorldR;
        if (p2 < 0.98) {
          drawPixelDisc(ctx, handX, handY, expandR, 14, '#04050C');
          drawPixelRing(ctx, handX, handY, expandR + 10, 12, 12, '#38BDF8');
          drawPixelRing(ctx, handX, handY, expandR + 26, 14, 8, '#FFFFFF');
        } else {
          pxRect(ctx, 0, 0, MAP_W, MAP_H, '#04050C');
        }
        const vcx = cx + 90;
        const vcy = cy - 110;
        const voidAlpha = Math.min(1, Math.max(0, (t - 2.28) / 0.38));
        if (voidAlpha > 0.02) {
          ctx.save();
          ctx.globalAlpha = fadeOut * voidAlpha;
          drawPixelDisc(ctx, vcx, vcy, 440, 16, 'rgba(15, 28, 68, 0.42)');
          drawPixelDisc(ctx, vcx, vcy, 290, 14, 'rgba(30, 58, 138, 0.35)');
          for (let i = 0; i < 64; i++) {
            const a = (i / 64) * Math.PI * 2 + t * 0.14;
            const rStart = 128 + ((i * 37 + Math.floor(t * 260)) % 140);
            const rLen = 90 + (i % 5) * 52;
            const col = i % 4 === 0 ? '#FFFFFF' : (i % 2 === 0 ? '#38BDF8' : '#6366F1');
            for (let s = 0; s < 12; s++) {
              const rr = rStart + (rLen * s) / 12;
              pxRect(ctx, Math.round((vcx + Math.cos(a) * rr) / 8) * 8, Math.round((vcy + Math.sin(a) * rr) / 8) * 8, 8, 8, col);
            }
          }
          drawPixelDisc(ctx, vcx, vcy, 118, 8, '#000000');
          drawPixelRing(ctx, vcx, vcy, 122, 8, 10, '#FFFFFF');
          drawPixelRing(ctx, vcx, vcy, 136, 8, 8, '#38BDF8');
          drawPixelRing(ctx, vcx, vcy, 198 + Math.sin(t * 4.5) * 8, 10, 6, '#60A5FA');
          drawPixelRing(ctx, vcx, vcy, 310 + Math.cos(t * 3.2) * 10, 12, 6, '#818CF8');
          particles.forEach((pt, idx) => {
            const px = Math.round((((pt.rx * MAP_W + Math.cos(pt.ang) * t * 48) % MAP_W) + MAP_W) % MAP_W / 8) * 8;
            const py = Math.round((((pt.ry * MAP_H + Math.sin(pt.ang) * t * 48) % MAP_H) + MAP_H) % MAP_H / 8) * 8;
            pxRect(ctx, px, py, pt.size + 2, pt.size + 2, idx % 3 === 0 ? '#FFFFFF' : (idx % 3 === 1 ? '#38BDF8' : '#C4B5FD'));
          });
          ctx.restore();
        }
        drawMultiplayerVisibilityHalos(ctx, MAP_W, MAP_H, player, courtyardPeers, '#38BDF8', 'rgba(56, 189, 248, 0.24)', t);
      }
    }

    // ------------------------------------------------------------------------
    // 2. LUFFY GEAR 5 — 太阳神尼卡觉醒
    // ------------------------------------------------------------------------
    else if (type === 'luffy_gear5') {
      pxRect(ctx, 0, 0, MAP_W, MAP_H, 'rgba(34, 14, 58, 0.62)');
      const drumBeat = Math.abs(Math.sin(t * 7.2));
      for (let ring = 1; ring <= 5; ring++) {
        const baseR = ((t * 190 + ring * 130) % 680) + 40;
        drawPixelRing(ctx, cx, cy + 8, baseR, 10, ring === 1 ? 10 : 8, ring % 2 === 0 ? '#FFFBEB' : '#FDE047', 0.56);
      }
      drawPixelDisc(ctx, cx, cy + 6, 130 + drumBeat * 36, 10, 'rgba(255, 255, 255, 0.26)', 0.55);
      for (let cIdx = 0; cIdx < 24; cIdx++) {
        const a = (cIdx / 24) * Math.PI * 2 + t * 1.35;
        const radX = 210 + (cIdx % 3) * 145 + Math.sin(t * 4 + cIdx) * 18;
        const radY = 125 + (cIdx % 3) * 85;
        const clx = Math.round((cx + Math.cos(a) * radX) / 8) * 8;
        const cly = Math.round((cy - 20 + Math.sin(a) * radY) / 8) * 8;
        const rCloud = cIdx % 2 === 0 ? 28 : 20;
        drawPixelDisc(ctx, clx, cly, rCloud + 4, 6, '#CBD5E1');
        drawPixelDisc(ctx, clx, cly - 4, rCloud, 6, '#FFFFFF');
      }
      const boltSeed = Math.floor(t * 14);
      for (let k = 0; k < 10; k++) {
        const ang = (k / 10) * Math.PI * 2 + Math.sin(boltSeed * 0.7 + k) * 0.22;
        const len = 260 + ((k * 79 + boltSeed * 31) % 280);
        drawPixelLightningRay(ctx, fx, fy, ang, len, boltSeed + k * 13, '#EF4444', '#09090B', 8);
      }
      drawMultiplayerVisibilityHalos(ctx, MAP_W, MAP_H, player, courtyardPeers, '#FFFFFF', 'rgba(254, 240, 138, 0.28)', t);
    }

    // ------------------------------------------------------------------------
    // 3. JOTARO KUJO — 白金之星 · THE WORLD
    // ------------------------------------------------------------------------
    else if (type === 'jotaro_timestop') {
      const p = Math.min(1, t / 0.65);
      drawPixelDisc(ctx, cx, cy - 20, p * maxWorldR, 16, 'rgba(28, 14, 64, 0.74)');
      drawPixelRing(ctx, cx, cy - 20, p * maxWorldR, 12, 12, '#C084FC');
      drawPixelRing(ctx, cx, cy - 20, Math.max(40, (t * 360) % 620), 10, 8, '#2DD4BF', 0.62);
      const clkR = 310;
      drawPixelRing(ctx, cx, cy + 6, clkR, 10, 10, '#FDE047', 0.58);
      drawPixelRing(ctx, cx, cy + 6, clkR - 26, 10, 6, '#A855F7', 0.58);
      for (let h = 0; h < 12; h++) {
        const ha = (h / 12) * Math.PI * 2 - Math.PI / 2;
        pxRect(ctx, Math.round((cx + Math.cos(ha) * (clkR - 12)) / 8) * 8 - 8, Math.round((cy + 6 + Math.sin(ha) * (clkR - 12) * 0.58) / 8) * 8 - 8, 16, 16, h % 3 === 0 ? '#FFFFFF' : '#FDE047');
      }
      const handTime = t < 1.1 ? t * 8 : 8.8;
      for (let s = 0; s < 16; s++) {
        const r1 = s * 16;
        pxRect(ctx, cx + Math.cos(handTime) * r1, cy + 6 + Math.sin(handTime) * r1 * 0.58, 10, 10, '#FDE047');
        if (s < 11) pxRect(ctx, cx + Math.cos(handTime * 0.25) * r1, cy + 6 + Math.sin(handTime * 0.25) * r1 * 0.58, 12, 12, '#38BDF8');
      }
      if (t > 0.8) {
        ctx.font = '900 26px "Hiragino Sans","PingFang SC",monospace';
        for (let i = 0; i < 18; i++) {
          const tick = Math.floor(t * 20) + i;
          const bx = cx - 420 + ((tick * 173 + i * 97) % 840);
          const by = cy - 280 + ((tick * 131 + i * 61) % 480);
          pxRect(ctx, bx, by, 22, 22, i % 2 === 0 ? '#A855F7' : '#FDE047');
          pxRect(ctx, bx + 5, by + 5, 12, 12, '#FFFFFF');
          if (i % 3 === 0) {
            ctx.fillStyle = '#FDE047';
            ctx.fillText('オラ!', bx + 24, by + 18);
          }
        }
      }
      drawMultiplayerVisibilityHalos(ctx, MAP_W, MAP_H, player, courtyardPeers, '#2DD4BF', 'rgba(168, 85, 247, 0.28)', t);
    }

    // ------------------------------------------------------------------------
    // 4. NARUTO — 風遁・螺旋手裏剣！ (Upgraded Giant Rotating Rasenshuriken Vortex Blades!)
    // ------------------------------------------------------------------------
    else if (type === 'naruto_rasen') {
      pxRect(ctx, 0, 0, MAP_W, MAP_H, 'rgba(8, 24, 42, 0.62)');
      // Expanding Wind-Style Slicing Hurricane Shockwaves
      for (let rIdx = 1; rIdx <= 4; rIdx++) {
        const wR = ((t * 280 + rIdx * 145) % 660) + 60;
        drawPixelRing(ctx, cx, cy - 18, wR, 10, rIdx === 1 ? 10 : 6, rIdx % 2 === 0 ? '#BAE6FD' : '#38BDF8', 0.58);
      }
      drawPixelRing(ctx, cx, cy + 8, 235 + Math.sin(t * 7) * 14, 10, 10, '#F59E0B', 0.55);
      drawPixelRing(ctx, cx, cy + 8, 375 + Math.cos(t * 5.5) * 16, 12, 8, '#FDE047', 0.55);

      // Helper to render a high-RPM 4-Curved-Blade Wind Rasenshuriken Vortex
      const drawRasenshurikenVortex = (vx, vy, maxStep, spinDir, scaleMul) => {
        for (let b = 0; b < 4; b++) {
          const baseA = t * 14.5 * spinDir + (b * Math.PI) / 2;
          for (let s = 1; s <= maxStep; s++) {
            const dist = s * 14 * scaleMul;
            const curveA = baseA - s * 0.068 * spinDir;
            const bx = Math.round((vx + Math.cos(curveA) * dist) / 6) * 6;
            const by = Math.round((vy + Math.sin(curveA) * dist * 0.62) / 6) * 6;
            const sz = Math.max(6, Math.round((30 - s * 0.65) * scaleMul));
            pxRect(ctx, bx - sz / 2, by - sz / 2, sz, sz, s < 8 ? '#FFFFFF' : (s % 2 === 0 ? '#38BDF8' : '#E0F2FE'));
            // Outer wind-blade edge gleam
            pxRect(ctx, bx - sz / 2 - 4, by - 2, 6, 6, 'rgba(125, 211, 252, 0.72)');
          }
        }
        drawPixelRing(ctx, vx, vy, Math.round(92 * scaleMul), 6, 6, '#E0F2FE', 0.62);
        drawPixelDisc(ctx, vx, vy, Math.round(62 * scaleMul), 6, '#0EA5E9');
        drawPixelDisc(ctx, vx, vy, Math.round(38 * scaleMul), 6, '#FFFFFF');
      };

      // Colossal Center Rasenshuriken + 2 Flanking Twin Wind Shurikens!
      drawRasenshurikenVortex(cx, cy - 34, 30, 1, 1.08);
      if (t > 0.55) {
        drawRasenshurikenVortex(cx - 340, cy - 10, 16, -1.2, 0.58);
        drawRasenshurikenVortex(cx + 340, cy - 10, 16, -1.2, 0.58);
      }

      // High-velocity Wind Chakra Needles swirling around the vortex
      for (let n = 0; n < 48; n++) {
        const na = (n / 48) * Math.PI * 2 + t * 8.5;
        const nr = 120 + ((n * 43 + Math.floor(t * 320)) % 360);
        const nx = Math.round(cx + Math.cos(na) * nr);
        const ny = Math.round(cy - 30 + Math.sin(na) * nr * 0.58);
        pxRect(ctx, nx, ny, 14, 4, n % 2 === 0 ? '#FFFFFF' : '#7DD3FC');
      }

      // 6 Orbiting Truth-Seeking Orbs (求道玉)
      for (let g = 0; g < 6; g++) {
        const ga = (g / 6) * Math.PI * 2 - t * 2.8;
        const gx = cx + Math.cos(ga) * 162;
        const gy = cy - 48 + Math.sin(ga) * 88;
        drawPixelDisc(ctx, gx, gy, 18, 4, '#FDE047');
        drawPixelDisc(ctx, gx, gy, 13, 4, '#09090B');
      }
      drawMultiplayerVisibilityHalos(ctx, MAP_W, MAP_H, player, courtyardPeers, '#FDE047', 'rgba(56, 189, 248, 0.28)', t);
    }

    // ------------------------------------------------------------------------
    // 5. IRON MAN — Overhauled 2-Phase MCU Mark 85 Ultimate!
    //    Phase 1 (0s–1.6s): J.A.R.V.I.S. Golden-Cyan Holographic HUD Rings & Hexagonal Nano-Shield Grid
    //    Phase 2 (1.6s–7.4s): "House Party Protocol" 6 Iron Legion Drones + Colossal Multi-Layer Unibeam!
    // ------------------------------------------------------------------------
    else if (type === 'ironman_unibeam' || type === 'iron_unibeam') {
      pxRect(ctx, 0, 0, MAP_W, MAP_H, t < 1.6 ? 'rgba(6, 18, 38, 0.64)' : 'rgba(4, 16, 36, 0.72)');

      // Hexagonal Nano-Shield Grid across courtyard floor (active in Phase 1, glowing beneath Phase 2!)
      const hexProgress = Math.min(1, t / 1.35);
      const maxHexDist = 140 + hexProgress * 560;
      const hexAlpha = t < 1.6 ? 0.52 : 0.24;
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      for (let gx = cx - 560; gx <= cx + 560; gx += 84) {
        const rowShift = Math.abs(Math.round((gx - cx) / 84)) % 2 === 1 ? 28 : 0;
        for (let gy = cy - 280 + rowShift; gy <= cy + 280; gy += 56) {
          const d = Math.hypot(gx - cx, (gy - cy) * 1.45);
          if (d <= maxHexDist) {
            const pulseHex = 0.55 + 0.45 * Math.sin(t * 7 - d * 0.018);
            const col = (Math.round(gx + gy) % 3 === 0)
              ? `rgba(245, 158, 11, ${(hexAlpha * pulseHex).toFixed(3)})`
              : `rgba(34, 211, 238, ${(hexAlpha * pulseHex).toFixed(3)})`;
            drawHexCellOutline(ctx, gx, gy, 27, col, 2);
          }
        }
      }
      ctx.restore();

      // Rotating J.A.R.V.I.S. Golden-Cyan Holographic HUD Rings & Reticle
      const hudLockScale = t < 1.6 ? (1.35 - 0.35 * (t / 1.6)) : 1.0;
      drawPixelRing(ctx, cx, cy, Math.round(135 * hudLockScale), 8, 8, '#22D3EE', 0.60);
      drawPixelRing(ctx, cx, cy, Math.round(225 * hudLockScale), 10, 6, '#F59E0B', 0.60);
      drawPixelRing(ctx, cx, cy, Math.round(325 * hudLockScale), 12, 6, '#38BDF8', 0.60);
      for (let deg = 0; deg < 12; deg++) {
        const da = (deg / 12) * Math.PI * 2 + t * (t < 1.6 ? 2.6 : 1.2);
        const tx = Math.round(cx + Math.cos(da) * 225 * hudLockScale);
        const ty = Math.round(cy + Math.sin(da) * 225 * 0.60 * hudLockScale);
        pxRect(ctx, tx - 6, ty - 6, 12, 12, deg % 2 === 0 ? '#FBBF24' : '#67E8F9');
      }

      if (t < 1.6) {
        // Phase 1 HUD Target-Lock Crosshairs & Telemetry Readout!
        pxRect(ctx, cx - 280, fy, 560, 3, 'rgba(103, 232, 249, 0.68)');
        pxRect(ctx, cx, fy - 200, 3, 400, 'rgba(251, 191, 36, 0.68)');
        // 6 Perimeter Target-Lock Brackets previewing incoming Iron Legion Drones
        for (let dIdx = 0; dIdx < 6; dIdx++) {
          const da = (dIdx / 6) * Math.PI * 2 + t * 1.1;
          const dx = Math.round(cx + Math.cos(da) * 390);
          const dy = Math.round(cy - 24 + Math.sin(da) * 215);
          drawPixelRing(ctx, dx, dy, 28, 6, 4, '#F59E0B');
          pxRect(ctx, dx - 4, dy - 4, 8, 8, '#22D3EE');
        }
        ctx.save();
        ctx.font = '900 18px "PingFang SC","SF Mono",monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#FBBF24';
        ctx.fillText('JARVIS TARGET LOCKED · MARK LXXXV AWAKENED', cx, cy + 122);
        ctx.font = '800 13px "PingFang SC","SF Mono",monospace';
        ctx.fillStyle = '#67E8F9';
        ctx.fillText(`[ HOUSE PARTY PROTOCOL · ARMOR OUTPUT ${Math.min(400, Math.round((t / 1.6) * 400))}% ]`, cx, cy + 144);
        ctx.restore();
      } else {
        // Phase 2 (1.6s–7.4s): "House Party Protocol" 6 Iron Legion Drones + Massive Arc Reactor Unibeam!
        const p2 = Math.min(1, (t - 1.6) / 0.35);
        const nexusX = Math.min(MAP_W - 220, cx + 125);
        const nexusY = fy;
        const orbitRx = Math.min(470, MAP_W * 0.38);
        const orbitRy = Math.min(245, MAP_H * 0.30);

        // 1) Colossal Multi-Layered Arc Reactor Unibeam Plasma Column + Reverse Thrust Wave!
        const beamRightW = Math.max(120, (MAP_W - cx) * p2);
        const beamLeftW = Math.max(80, cx * p2 * 0.92);
        const pulseH = Math.sin(t * 32) * 16;
        const bh = 112 + pulseH;

        // Full-courtyard horizontal plasma corridor (blasting rightwards across courtyard + backblast energy wake!)
        pxRect(ctx, cx - beamLeftW, nexusY - bh * 0.65, beamLeftW + beamRightW, bh * 1.30, 'rgba(2, 132, 199, 0.52)');
        pxRect(ctx, cx - beamLeftW * 0.7, nexusY - bh * 0.46, beamLeftW * 0.7 + beamRightW, bh * 0.92, 'rgba(14, 165, 233, 0.85)');
        pxRect(ctx, cx - 24, nexusY - bh * 0.30, beamRightW + 24, bh * 0.60, '#67E8F9');
        pxRect(ctx, cx - 12, nexusY - bh * 0.17, beamRightW + 12, bh * 0.34, '#FFFFFF');

        // Helical Golden-Cyan Plasma Ribbons & Expanding Shockwave Rings along Unibeam axis
        for (let sx = cx + 40; sx < MAP_W - 30; sx += 26) {
          const waveY = Math.round(Math.sin(sx * 0.025 - t * 22) * (bh * 0.42));
          pxRect(ctx, sx, nexusY + waveY - 5, 18, 10, '#FDE047');
          pxRect(ctx, sx, nexusY - waveY - 4, 16, 8, '#E0F2FE');
        }
        for (let rIdx = 0; rIdx < 4; rIdx++) {
          const ringX = cx + 90 + (((t - 1.6) * 520 + rIdx * 190) % Math.max(240, MAP_W - cx - 60));
          drawPixelRing(ctx, ringX, nexusY, 76 + rIdx * 12, 8, 8, rIdx % 2 === 0 ? '#FFFFFF' : '#FBBF24', 1.35);
        }

        // 2) 6 Orbiting Iron Legion Drones firing converging Repulsor Beams into the Unibeam Nexus!
        for (let dIdx = 0; dIdx < 6; dIdx++) {
          const da = (dIdx / 6) * Math.PI * 2 + (t - 1.6) * 1.75;
          const dx = Math.round(cx + Math.cos(da) * orbitRx);
          const dy = Math.round(cy - 28 + Math.sin(da) * orbitRy);

          // Converging Repulsor Beam from Drone -> Nexus
          const segs = 22;
          for (let s = 1; s < segs; s++) {
            const u = s / segs;
            const bx = Math.round(dx + (nexusX - dx) * u);
            const by = Math.round(dy + (nexusY - dy) * u);
            pxRect(ctx, bx - 6, by - 6, 12, 12, 'rgba(34, 211, 238, 0.65)');
            pxRect(ctx, bx - 3, by - 3, 6, 6, '#FFFFFF');
          }

          // Crisp Pixel Iron Legion Drone Sprite (Crimson & Stark Gold / Silver War-Machine accents + Thruster Flame!)
          const isSilver = dIdx % 3 === 2;
          pxRect(ctx, dx - 20, dy - 24, 40, 44, '#1E1B18');
          pxRect(ctx, dx - 16, dy - 20, 32, 36, isSilver ? '#64748B' : '#DC2626');
          pxRect(ctx, dx - 10, dy - 16, 20, 12, isSilver ? '#CBD5E1' : '#FBBF24'); // Faceplate
          pxRect(ctx, dx - 8, dy - 12, 6, 3, '#67E8F9'); // Glowing eye L
          pxRect(ctx, dx + 2, dy - 12, 6, 3, '#67E8F9'); // Glowing eye R
          drawPixelDisc(ctx, dx, dy + 4, 8, 3, '#FFFFFF'); // Drone Chest Arc Reactor
          // Twin Jet Repulsor Thrusters under feet
          const flameH = 10 + Math.round(Math.abs(Math.sin(t * 28 + dIdx)) * 10);
          pxRect(ctx, dx - 13, dy + 20, 8, flameH, '#F97316');
          pxRect(ctx, dx + 5, dy + 20, 8, flameH, '#F97316');
          pxRect(ctx, dx - 11, dy + 20, 4, Math.max(4, flameH - 4), '#FEF08A');
          pxRect(ctx, dx + 7, dy + 20, 4, Math.max(4, flameH - 4), '#FEF08A');
        }

        // Blazing Arc Reactor Nexus Core & Flying Golden-Cyan Sparks
        drawPixelDisc(ctx, nexusX, nexusY, 58 + Math.sin(t * 24) * 8, 6, '#38BDF8');
        drawPixelDisc(ctx, nexusX, nexusY, 34, 6, '#FFFFFF');
        particles.forEach((pt, idx) => {
          if (idx % 2 !== 0) return;
          const dist = 45 + (((t - 1.6) * 380 + idx * 23) % 620);
          const sx = Math.round(nexusX + Math.cos(pt.ang) * dist);
          const sy = Math.round(nexusY + Math.sin(pt.ang) * dist * 0.68);
          pxRect(ctx, sx, sy, pt.size + 2, pt.size + 2, idx % 3 === 0 ? '#FDE047' : (idx % 3 === 1 ? '#67E8F9' : '#FFFFFF'));
        });
      }
      drawMultiplayerVisibilityHalos(ctx, MAP_W, MAP_H, player, courtyardPeers, '#38BDF8', 'rgba(6, 182, 212, 0.30)', t);
    }

    // ------------------------------------------------------------------------
    // 6. TERMINATOR T-800 / BLACK CAT LASER GRID
    // ------------------------------------------------------------------------
    else if (type === 'terminator_scan' || type === 'justice_laser_grid') {
      const isCat = type === 'justice_laser_grid';
      pxRect(ctx, 0, 0, MAP_W, MAP_H, isCat ? 'rgba(14, 24, 54, 0.58)' : 'rgba(115, 14, 18, 0.56)');
      for (let y = 0; y < MAP_H; y += 48) pxRect(ctx, 0, y, MAP_W, 3, isCat ? 'rgba(250, 204, 21, 0.20)' : 'rgba(252, 165, 165, 0.22)');
      for (let x = 0; x < MAP_W; x += 64) pxRect(ctx, x, 0, 3, MAP_H, isCat ? 'rgba(56, 189, 248, 0.18)' : 'rgba(252, 165, 165, 0.18)');
      const scanY = Math.round(((t * 420) % MAP_H) / 8) * 8;
      pxRect(ctx, 0, scanY, MAP_W, 10, 'rgba(254, 240, 138, 0.78)');
      drawPixelRing(ctx, cx, cy - 20, 195 + Math.sin(t * 7) * 10, 8, 8, isCat ? '#FACC15' : '#EF4444');
      drawPixelRing(ctx, cx, cy - 20, 140, 8, 6, '#38BDF8');
      if (isCat) {
        for (let k = 0; k < 4; k++) {
          if (t > 0.35 * k) {
            const lx = cx - 300 + k * 200;
            const ly = cy - 150 + (k % 2) * 80;
            drawPixelDisc(ctx, lx, ly, 36, 6, '#FACC15');
            drawPixelDisc(ctx, lx, ly, 18, 6, '#FFFFFF');
          }
        }
      }
      drawMultiplayerVisibilityHalos(ctx, MAP_W, MAP_H, player, courtyardPeers, '#4ADE80', 'rgba(34, 197, 94, 0.28)', t);
    }

    // ------------------------------------------------------------------------
    // 7. BOND 007 / CONAN DETECTIVE BLITZ
    // ------------------------------------------------------------------------
    else if (type === 'bond_gunbarrel' || type === 'detective_blitz') {
      const isConan = type === 'detective_blitz';
      pxRect(ctx, 0, 0, MAP_W, MAP_H, isConan ? 'rgba(10, 22, 52, 0.64)' : 'rgba(10, 12, 20, 0.72)');
      const spotX = t < 1.1 ? MAP_W * 0.24 + (cx - MAP_W * 0.24) * (t / 1.1) : cx;
      const spotY = cy - 32;
      drawPixelDisc(ctx, spotX, spotY, 195, 10, isConan ? 'rgba(56, 189, 248, 0.26)' : 'rgba(254, 243, 199, 0.28)');
      drawPixelRing(ctx, spotX, spotY, 200, 8, 10, isConan ? '#38BDF8' : '#F59E0B');
      for (let g = 0; g < 10; g++) {
        const baseA = (g / 10) * Math.PI * 2 + t * 0.65;
        for (let r = 215; r < 740; r += 22) {
          const spiralA = baseA + (r - 215) * 0.0038;
          pxRect(ctx, Math.round((spotX + Math.cos(spiralA) * r) / 10) * 10, Math.round((spotY + Math.sin(spiralA) * r) / 10) * 10, 12, 12, g % 2 === 0 ? '#94A3B8' : (isConan ? '#60A5FA' : '#F59E0B'));
        }
      }
      if (isConan && t > 0.6) {
        const ballX = Math.round((cx - 320 + ((t * 680) % 760)) / 8) * 8;
        drawPixelDisc(ctx, ballX, fy, 46, 6, '#FFFFFF');
        drawPixelRing(ctx, ballX, fy, 54, 6, 8, '#38BDF8');
        drawPixelLightningRay(ctx, cx, fy, 0, Math.max(120, ballX - cx + 140), Math.floor(t * 16), '#38BDF8', '#FEF08A', 8);
      }
      drawMultiplayerVisibilityHalos(ctx, MAP_W, MAP_H, player, courtyardPeers, isConan ? '#38BDF8' : '#F59E0B', 'rgba(59, 130, 246, 0.26)', t);
    }

    // ------------------------------------------------------------------------
    // 8. INDIANA JONES / ZHONGLI GEO METEOR
    // ------------------------------------------------------------------------
    else if (type === 'indy_relic' || type === 'geo_meteor') {
      pxRect(ctx, 0, 0, MAP_W, MAP_H, 'rgba(42, 24, 6, 0.56)');
      drawPixelRing(ctx, cx, cy + 4, 165, 8, 10, '#FDE047', 0.58);
      drawPixelRing(ctx, cx, cy + 4, 290, 10, 10, '#D97706', 0.58);
      drawPixelRing(ctx, cx, cy + 4, 410, 12, 8, '#F59E0B', 0.58);
      if (type === 'geo_meteor') {
        const dropFrac = Math.min(1, t / 1.45);
        const mx = Math.round(cx + 180 * (1 - dropFrac));
        const my = Math.round(-120 + (cy - 18 + 120) * dropFrac);
        drawPixelDisc(ctx, mx, my, 118, 10, '#78350F');
        drawPixelDisc(ctx, mx - 12, my - 12, 86, 10, '#F59E0B');
        drawPixelRing(ctx, mx, my, 128, 8, 10, '#FEF08A');
        if (dropFrac >= 0.98) {
          drawPixelRing(ctx, cx, cy - 10, ((t - 1.4) * 360) % 640, 10, 12, '#FDE047', 0.56);
        }
      } else {
        for (let s = 0; s < 44; s++) {
          const u = s / 44;
          pxRect(ctx, fx + u * 480 - 120, fy - Math.sin(u * Math.PI * 2.2 + t * 14) * (70 * u), 12, 12, s > 38 ? '#FFFFFF' : (s % 2 === 0 ? '#FDE047' : '#B45309'));
        }
      }
      drawMultiplayerVisibilityHalos(ctx, MAP_W, MAP_H, player, courtyardPeers, '#FDE047', 'rgba(217, 119, 6, 0.28)', t);
    }

    // ------------------------------------------------------------------------
    // 9. SUN WUKONG — 如意金箍棒
    // ------------------------------------------------------------------------
    else if (type === 'wukong_staff') {
      pxRect(ctx, 0, 0, MAP_W, MAP_H, 'rgba(38, 18, 6, 0.50)');
      for (let i = 0; i < 22; i++) {
        const clx = ((i * 137 + t * 150) % (MAP_W + 160)) - 80;
        const cly = cy + 60 + ((i * 53) % 210) - 100;
        drawPixelDisc(ctx, clx, cly, 38, 8, 'rgba(245, 158, 11, 0.48)');
        drawPixelDisc(ctx, clx + 18, cly - 8, 28, 8, 'rgba(254, 240, 138, 0.55)');
      }
      const dropP = Math.min(1, t / 0.55);
      const staffBottom = Math.round((cy - 24) * dropP);
      const staffW = 92;
      const sx = Math.round((cx + 96 - staffW / 2) / 8) * 8;
      pxRect(ctx, sx - 8, 0, staffW + 16, staffBottom, '#1C1714');
      pxRect(ctx, sx, 0, staffW, staffBottom, '#B91C1C');
      pxRect(ctx, sx + 14, 0, 20, staffBottom, '#EF4444');
      pxRect(ctx, sx - 4, Math.max(0, staffBottom - 110), staffW + 8, 110, '#F59E0B');
      pxRect(ctx, sx + 10, Math.max(0, staffBottom - 96), 24, 84, '#FEF08A');
      pxRect(ctx, sx - 4, 70, staffW + 8, 72, '#F59E0B');
      if (dropP >= 0.95) {
        drawPixelRing(ctx, sx + staffW / 2, cy - 18, ((t - 0.5) * 380) % 640, 10, 10, '#FDE047', 0.55);
        drawPixelRing(ctx, sx + staffW / 2, cy - 18, ((t - 0.2) * 380) % 640, 10, 8, '#EF4444', 0.55);
      }
      drawMultiplayerVisibilityHalos(ctx, MAP_W, MAP_H, player, courtyardPeers, '#FDE047', 'rgba(245, 158, 11, 0.28)', t);
    }

    // ------------------------------------------------------------------------
    // 10. NEZHA / TANJIRO / MULAN — Blazing Fire Wheel, Hinokami Kagura & Phoenix Spear!
    // ------------------------------------------------------------------------
    else if (type === 'nezha_lotus' || type === 'solar_slash' || type === 'crimson_spear_dance') {
      pxRect(ctx, 0, 0, MAP_W, MAP_H, 'rgba(46, 10, 12, 0.54)');
      for (let pIdx = 0; pIdx < 12; pIdx++) {
        const a = (pIdx / 12) * Math.PI * 2 + t * (type === 'solar_slash' ? 3.2 : 1.75);
        for (let d = 36; d <= 340; d += 18) {
          const spread = Math.sin((d / 340) * Math.PI) * 0.16;
          for (const side of [-1, 0, 1]) {
            const px = Math.round((cx + Math.cos(a + side * spread) * d) / 8) * 8;
            const py = Math.round((cy + 6 + Math.sin(a + side * spread) * d * 0.58) / 8) * 8;
            pxRect(ctx, px, py, 14, 14, d > 240 ? '#FEF08A' : (d > 130 ? '#F97316' : '#DC2626'));
          }
        }
      }
      for (let x = 0; x < MAP_W; x += 14) {
        const y1 = Math.round((cy - 90 + Math.sin(x * 0.012 + t * 7.5) * 95) / 8) * 8;
        pxRect(ctx, x, y1, 16, 14, '#EF4444');
        pxRect(ctx, x, y1 + 4, 16, 6, '#FDE047');
      }
      drawMultiplayerVisibilityHalos(ctx, MAP_W, MAP_H, player, courtyardPeers, '#F97316', 'rgba(239, 68, 68, 0.28)', t);
    }

    // ------------------------------------------------------------------------
    // 11. LAOZI / ZHUGE LIANG — Taiji Bagua & Seven-Star East Wind Array!
    // ------------------------------------------------------------------------
    else if (type === 'laozi_taiji' || type === 'eight_trigram_stars') {
      const isKongming = type === 'eight_trigram_stars';
      pxRect(ctx, 0, 0, MAP_W, MAP_H, isKongming ? 'rgba(8, 26, 52, 0.58)' : 'rgba(28, 18, 52, 0.58)');
      drawPixelRing(ctx, cx, cy + 6, 340, 10, 10, isKongming ? '#38BDF8' : '#C084FC', 0.58);
      drawPixelRing(ctx, cx, cy + 6, 250, 10, 8, '#FDE047', 0.58);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + t * 0.85;
        const gx = Math.round((cx + Math.cos(a) * 295) / 8) * 8;
        const gy = Math.round((cy + 6 + Math.sin(a) * 295 * 0.58) / 8) * 8;
        for (let bar = 0; bar < 3; bar++) {
          const broken = ((i >> bar) & 1) === 1;
          const by = gy - 12 + bar * 10;
          if (broken) {
            pxRect(ctx, gx - 18, by, 14, 6, '#FEF08A');
            pxRect(ctx, gx + 4, by, 14, 6, '#FEF08A');
          } else {
            pxRect(ctx, gx - 18, by, 36, 6, '#FEF08A');
          }
        }
      }
      if (isKongming) {
        // Big Dipper 7-Star Lanterns
        const dipper = [[-160,-90],[-95,-70],[-35,-42],[25,-22],[55,30],[125,44],[165,-12]];
        dipper.forEach(([ox, oy], idx) => {
          drawPixelDisc(ctx, cx + ox, cy + oy - 40, 20 + Math.sin(t * 6 + idx) * 4, 4, '#FEF08A');
          drawPixelDisc(ctx, cx + ox, cy + oy - 40, 10, 4, '#FFFFFF');
        });
      } else {
        const rot = t * 1.8;
        drawPixelDisc(ctx, cx, cy + 6, 148, 8, '#1E1B4B', 0.58);
        drawPixelDisc(ctx, cx + Math.cos(rot) * 68, cy + 6 + Math.sin(rot) * 68 * 0.58, 70, 8, '#FFFBEB', 0.58);
        drawPixelDisc(ctx, cx - Math.cos(rot) * 68, cy + 6 - Math.sin(rot) * 68 * 0.58, 70, 8, '#0F172A', 0.58);
      }
      drawMultiplayerVisibilityHalos(ctx, MAP_W, MAP_H, player, courtyardPeers, isKongming ? '#7DD3FC' : '#E9D5FF', 'rgba(56, 189, 248, 0.28)', t);
    }

    // ------------------------------------------------------------------------
    // 12. LI BAI / MIKASA / FENG BAOBAO / YE XIU / CAP — Kinetic Blade, Shield & Dragon Storms!
    // ------------------------------------------------------------------------
    else if (type === 'libai_swords' || type === 'blade_tempest' || type === 'qi_blade_flurry' || type === 'rising_dragon_umbrella' || type === 'vibranium_shield_rally') {
      pxRect(ctx, 0, 0, MAP_W, MAP_H, 'rgba(8, 24, 44, 0.58)');
      const colMain = cameo.accent || '#38BDF8';
      drawPixelRing(ctx, cx, cy + 8, 280 + Math.sin(t * 7) * 18, 10, 8, colMain, 0.56);
      drawPixelRing(ctx, cx, cy + 8, 175, 8, 6, '#FEF08A', 0.56);
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2 + t * 3.4;
        const rad = 195 + (i % 3) * 95;
        const sx = Math.round((cx + Math.cos(a) * rad) / 6) * 6;
        const sy = Math.round((cy - 20 + Math.sin(a) * rad * 0.58) / 6) * 6;
        if (type === 'vibranium_shield_rally') {
          drawPixelDisc(ctx, sx, sy, 22, 4, '#DC2626');
          drawPixelDisc(ctx, sx, sy, 14, 4, '#FFFFFF');
          drawPixelDisc(ctx, sx, sy, 8, 4, '#2563EB');
        } else {
          pxRect(ctx, sx - 4, sy - 44, 8, 46, colMain);
          pxRect(ctx, sx - 2, sy - 40, 4, 38, '#FFFFFF');
          pxRect(ctx, sx - 12, sy - 8, 24, 6, '#FDE047');
        }
      }
      drawMultiplayerVisibilityHalos(ctx, MAP_W, MAP_H, player, courtyardPeers, colMain, 'rgba(56, 189, 248, 0.28)', t);
    }

    // ------------------------------------------------------------------------
    // 13. ROMANCE ANIME & PURE LOVE DOMAINS!
    //     Kaguya (`romance_hearts`), Tushan Susu (`red_thread_tree`), Sakura (`sakura_star_seal`),
    //     Anya (`star_peanut_rain`), Frieren (`flower_meadow`), Judy (`zootopia_parade`)
    // ------------------------------------------------------------------------
    else if (type === 'romance_hearts' || type === 'red_thread_tree' || type === 'sakura_star_seal' || type === 'star_peanut_rain' || type === 'flower_meadow' || type === 'zootopia_parade') {
      const isFrieren = type === 'flower_meadow';
      pxRect(ctx, 0, 0, MAP_W, MAP_H, isFrieren ? 'rgba(14, 32, 62, 0.46)' : 'rgba(52, 12, 34, 0.50)');
      const ringCol = isFrieren ? '#93C5FD' : '#FB7185';
      drawPixelRing(ctx, cx, cy + 6, 330, 8, 10, ringCol, 0.58);
      drawPixelRing(ctx, cx, cy + 6, 220, 8, 8, '#FDE047', 0.58);
      // 6-Pointed Star / Blossom Seal for Sakura & Romance
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * Math.PI * 2 + t * 0.9;
        const rx = cx + Math.cos(a) * 275;
        const ry = cy + 6 + Math.sin(a) * 275 * 0.58;
        if (isFrieren) {
          drawPixelDisc(ctx, rx, ry, 16, 4, k % 2 === 0 ? '#60A5FA' : '#FFFFFF');
          pxRect(ctx, rx - 3, ry - 3, 6, 6, '#FDE047');
        } else {
          drawPixelHeart(ctx, rx, ry, 4, k % 2 === 0 ? '#FB7185' : '#FDE047');
        }
      }
      // Red threads of fate for Tushan Susu (`red_thread_tree`)
      if (type === 'red_thread_tree') {
        for (let x = 0; x < MAP_W; x += 16) {
          const ty = Math.round(cy - 80 + Math.sin(x * 0.014 + t * 4.2) * 75);
          pxRect(ctx, x, ty, 18, 5, '#F43F5E');
        }
      }
      // 64 Fluttering Hearts / Blossoms / Stella Stars across the entire courtyard!
      for (let i = 0; i < 56; i++) {
        const hx = ((i * 113 + Math.round(Math.sin(t * 2 + i) * 35)) % (MAP_W - 80)) + 40;
        const hy = Math.round(((i * 79 + t * 125) % (MAP_H - 60)) + 30);
        if (type === 'star_peanut_rain' || type === 'sakura_star_seal') {
          pxRect(ctx, hx - 8, hy - 2, 16, 4, i % 2 === 0 ? '#FDE047' : '#FDA4AF');
          pxRect(ctx, hx - 2, hy - 8, 4, 16, i % 2 === 0 ? '#FDE047' : '#FDA4AF');
        } else if (isFrieren) {
          drawPixelDisc(ctx, hx, hy, 10, 4, i % 3 === 0 ? '#FFFFFF' : '#60A5FA');
        } else {
          drawPixelHeart(ctx, hx, hy, i % 3 === 0 ? 4 : 3, i % 2 === 0 ? '#FB7185' : '#FFE4E6');
        }
      }
      drawMultiplayerVisibilityHalos(ctx, MAP_W, MAP_H, player, courtyardPeers, '#FDA4AF', 'rgba(244, 63, 94, 0.28)', t);
    }

    // ------------------------------------------------------------------------
    // 14. MITSUHA / WALL·E / MIA / CHANG'E / WEI WUXIAN / BAI SUZHEN — Starry Twilight, Comet, Lanterns & Moonlight!
    // ------------------------------------------------------------------------
    else if (type === 'twilight_comet' || type === 'space_extinguisher_waltz' || type === 'city_of_stars_waltz' || type === 'moon_osmanthus_galaxy' || type === 'lotus_lantern_sea' || type === 'misty_umbrella_rain') {
      pxRect(ctx, 0, 0, MAP_W, MAP_H, type === 'misty_umbrella_rain' ? 'rgba(8, 48, 52, 0.48)' : 'rgba(22, 14, 56, 0.62)');
      // Luminous Moon or Splitting Twin Comet in Sky!
      if (type === 'twilight_comet') {
        for (let s = 0; s < 64; s++) {
          const u = s / 64;
          const cmx = Math.round(MAP_W * 0.14 + u * MAP_W * 0.72);
          const cmy = Math.round(MAP_H * 0.48 - Math.sin(u * Math.PI) * 220);
          pxRect(ctx, cmx, cmy, 18, 12, '#38BDF8');
          pxRect(ctx, cmx, cmy + 18, 16, 10, '#F472B6');
          pxRect(ctx, cmx + 4, cmy + 4, 10, 6, '#FFFFFF');
        }
      } else {
        drawPixelDisc(ctx, cx + 210, 165, 108, 8, '#FEF9C3');
        drawPixelRing(ctx, cx + 210, 165, 124, 8, 6, cameo.accent || '#C084FC');
      }
      // Floating Lanterns / Stardust Spirals / Umbrellas
      for (let i = 0; i < 42; i++) {
        const a = (i / 42) * Math.PI * 2 + t * 1.1;
        const rx = cx + Math.cos(a) * (120 + (i % 6) * 75);
        const ry = cy - 20 + Math.sin(a) * (70 + (i % 6) * 44);
        if (type === 'misty_umbrella_rain') {
          drawPixelDisc(ctx, rx, ry, 20, 4, i % 2 === 0 ? '#5EEAD4' : '#FFFBEB', 0.65);
        } else {
          pxRect(ctx, rx - 6, ry - 8, 12, 16, i % 2 === 0 ? '#FDE047' : '#F472B6');
          pxRect(ctx, rx - 3, ry - 4, 6, 8, '#FFFFFF');
        }
      }
      drawMultiplayerVisibilityHalos(ctx, MAP_W, MAP_H, player, courtyardPeers, '#FDE047', 'rgba(192, 132, 252, 0.28)', t);
    }

    // ------------------------------------------------------------------------
    // 15. GOKU KAMEHAMEHA / PIKACHU 10M VOLT / THOR BIFROST / OPTIMUS / BUZZ / DORAEMON / STRANGE / WANDA / GROGU
    // ------------------------------------------------------------------------
    else if (type === 'kamehameha_beam' || type === 'thunder_million_volt' || type === 'bifrost_thunder' || type === 'matrix_of_leadership' || type === 'star_command_wings' || type === 'dokodemo_portal' || type === 'hei_space_domain' || type === 'eldritch_sling_portal' || type === 'chaos_hex_dome' || type === 'darksaber_force_dome') {
      pxRect(ctx, 0, 0, MAP_W, MAP_H, 'rgba(10, 18, 42, 0.60)');
      const acc = cameo.accent || '#38BDF8';
      drawPixelRing(ctx, cx, cy, 170 + Math.sin(t * 9) * 14, 8, 10, acc, 0.58);
      drawPixelRing(ctx, cx, cy, 310 + Math.cos(t * 7) * 16, 10, 8, '#FDE047', 0.58);

      if (type === 'kamehameha_beam') {
        const bw = Math.min(MAP_W, t * MAP_W * 1.9);
        pxRect(ctx, cx, fy - 56, bw, 112, 'rgba(56, 189, 248, 0.68)');
        pxRect(ctx, cx, fy - 34, bw, 68, '#7DD3FC');
        pxRect(ctx, cx, fy - 18, bw, 36, '#FFFFFF');
      } else if (type === 'thunder_million_volt' || type === 'bifrost_thunder') {
        const cols = ['#EF4444', '#F97316', '#FACC15', '#22C55E', '#38BDF8', '#A855F7'];
        if (type === 'bifrost_thunder') {
          cols.forEach((cCol, idx) => pxRect(ctx, cx - 90 + idx * 30, 0, 28, cy + 20, cCol));
        }
        for (let b = 0; b < 12; b++) {
          drawPixelLightningRay(ctx, fx, fy, (b / 12) * Math.PI * 2 + t * 2.5, 340, Math.floor(t * 18) + b, cols[b % cols.length], '#FFFFFF', 8);
        }
      } else {
        // Portals / Hex Domes / Force Shields / Matrix Geometry
        for (let pIdx = 0; pIdx < 6; pIdx++) {
          const pa = (pIdx / 6) * Math.PI * 2 + t * 1.3;
          const px = cx + Math.cos(pa) * 290;
          const py = cy - 16 + Math.sin(pa) * 165;
          drawPixelRing(ctx, px, py, 68, 6, 8, pIdx % 2 === 0 ? acc : '#FDE047');
          drawPixelDisc(ctx, px, py, 36, 6, 'rgba(255, 255, 255, 0.22)');
        }
      }
      drawMultiplayerVisibilityHalos(ctx, MAP_W, MAP_H, player, courtyardPeers, acc, 'rgba(56, 189, 248, 0.28)', t);
    }

    // ------------------------------------------------------------------------
    // 16. JJ LIN / MARIN / STITCH / MERLION / HULUWA / MINION / NYONYA / KOPI UNCLE
    // ------------------------------------------------------------------------
    else if (type === 'jjlin_concert' || type === 'cosplay_spotlight' || type === 'ohana_surf_party') {
      pxRect(ctx, 0, 0, MAP_W, MAP_H, 'rgba(26, 10, 52, 0.60)');
      for (let b = 0; b < 6; b++) {
        const srcX = MAP_W * (0.12 + b * 0.15);
        const sway = Math.sin(t * 2.8 + b * 1.2) * 240;
        const col = b % 2 === 0 ? 'rgba(236, 72, 153, 0.28)' : 'rgba(56, 189, 248, 0.26)';
        for (let y = 0; y < MAP_H; y += 24) {
          const frac = y / MAP_H;
          pxRect(ctx, Math.round((srcX + sway * frac - 40 * frac) / 10) * 10, y, Math.max(16, 96 * frac), 24, col);
        }
      }
      for (let i = 0; i < 60; i++) {
        const lx = 80 + ((i * 97) % (MAP_W - 160));
        const ly = MAP_H * 0.46 + ((i * 67) % Math.floor(MAP_H * 0.46));
        const waveX = Math.round(Math.sin(t * 5.2 + (i % 5) * 0.3) * 12);
        pxRect(ctx, lx + waveX, ly, 6, 20, i % 2 === 0 ? (cameo.accent || '#E879F9') : '#FDE047');
        pxRect(ctx, lx + waveX, ly - 4, 6, 6, '#FFFFFF');
      }
      drawMultiplayerVisibilityHalos(ctx, MAP_W, MAP_H, player, courtyardPeers, cameo.accent || '#E879F9', 'rgba(168, 85, 247, 0.30)', t);
    }

    else if (type === 'merlion_rainbow' || type === 'rainbow_gourd_mountain') {
      pxRect(ctx, 0, 0, MAP_W, MAP_H, 'rgba(6, 44, 52, 0.46)');
      const rainbowCols = ['#EF4444', '#F97316', '#FDE047', '#22C55E', '#38BDF8', '#6366F1', '#A855F7'];
      const archCx = Math.round(MAP_W * 0.5);
      const archCy = Math.round(MAP_H * 0.78);
      rainbowCols.forEach((col, ci) => {
        const rad = 460 + ci * 20;
        for (let i = 0; i <= 72; i++) {
          const a = Math.PI + (i / 72) * Math.PI;
          pxRect(ctx, Math.round((archCx + Math.cos(a) * rad) / 10) * 10, Math.round((archCy + Math.sin(a) * rad * 0.72) / 10) * 10, 14, 14, col);
        }
      });
      drawMultiplayerVisibilityHalos(ctx, MAP_W, MAP_H, player, courtyardPeers, '#6EE7B7', 'rgba(16, 185, 129, 0.28)', t);
    }

    else if (type === 'nyonya_bloom' || type === 'banana_carnival_rain') {
      const isBanana = type === 'banana_carnival_rain';
      pxRect(ctx, 0, 0, MAP_W, MAP_H, isBanana ? 'rgba(48, 36, 6, 0.46)' : 'rgba(8, 42, 42, 0.50)');
      const palette = isBanana ? ['#FACC15', '#FEF08A', '#38BDF8', '#FB7185', '#4ADE80'] : ['#14B8A6', '#FDE047', '#FB7185', '#38BDF8', '#FFF8EA'];
      for (let ring = 1; ring <= 5; ring++) {
        const rad = ring * 86 + Math.sin(t * 3.5 + ring) * 10;
        const n = ring * 8;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2 + t * (ring % 2 === 0 ? 0.85 : -0.85);
          const tx = Math.round((cx + Math.cos(a) * rad) / 8) * 8;
          const ty = Math.round((cy + 6 + Math.sin(a) * rad * 0.58) / 8) * 8;
          pxRect(ctx, tx - 10, ty - 10, 20, 20, palette[(i + ring) % palette.length]);
          pxRect(ctx, tx - 4, ty - 4, 8, 8, '#FFF8EA');
        }
      }
      drawMultiplayerVisibilityHalos(ctx, MAP_W, MAP_H, player, courtyardPeers, '#FDE047', 'rgba(250, 204, 21, 0.28)', t);
    }

    else {
      pxRect(ctx, 0, 0, MAP_W, MAP_H, 'rgba(46, 24, 8, 0.48)');
      drawPixelRing(ctx, cx, cy + 8, 170 + Math.sin(t * 6) * 12, 10, 12, '#FDE68A', 0.56);
      drawPixelRing(ctx, cx, cy + 8, 290 + Math.cos(t * 5) * 14, 10, 10, '#D97706', 0.56);
      for (let i = 0; i < 72; i++) {
        const frac = i / 72;
        const sx = Math.round((cx - 380 + 760 * frac) / 8) * 8;
        const arc = Math.sin(frac * Math.PI) * 340;
        const sy = Math.round((cy + 20 - arc + Math.sin(t * 15 + i * 0.4) * 8) / 8) * 8;
        pxRect(ctx, sx, sy, 24, 28, '#B45309');
        pxRect(ctx, sx + 4, sy + 2, 14, 20, '#FDE68A');
      }
      drawMultiplayerVisibilityHalos(ctx, MAP_W, MAP_H, player, courtyardPeers, '#FEF08A', 'rgba(217, 119, 6, 0.30)', t);
    }

    ctx.restore();
  }

  // ==========================================================================
  // SCREEN-SPACE ANIME CUT-IN NAMEPLATE BANNER
  // ==========================================================================
  function drawScreenCutInBanner(ctx, viewW, viewH, wingRaw) {
    if (!isUltimateActive()) return;
    if (wingRaw && ultState.wing !== normalizeWing(wingRaw)) return;

    const t = (Date.now() - ultState.startedAtMs) / 1000;
    const dur = ultState.duration;
    const alpha = t < 0.28 ? t / 0.28 : (t > dur - 0.7 ? Math.max(0, (dur - t) / 0.7) : 1);
    if (alpha <= 0.02) return;

    const { cameo, fromRemote, casterAlias } = ultState;
    const lang = getLang();
    const accent = cameo.accent || '#FDE047';
    const bw = Math.max(540, Math.min(840, viewW - 480));
    const bh = 68;
    const bx = Math.max(170, Math.round((viewW - bw) * 0.44));
    const by = 58;

    let dynamicBanner = cameo.ultimateBanner;
    if ((cameo.id === 'us_ironman' || cameo.ultimateType === 'us_ironman' || cameo.ultimateType === 'ironman_unibeam' || cameo.ultimateType === 'iron_unibeam') && t >= 1.6) {
      dynamicBanner = 'HOUSE PARTY PROTOCOL · UNIBEAM 400% !';
    }

    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    ctx.imageSmoothingEnabled = false;

    pxRect(ctx, bx - 4, by - 3, bw + 8, bh + 6, '#1E1B18');
    pxRect(ctx, bx, by, bw, bh, 'rgba(10, 12, 22, 0.92)');
    pxRect(ctx, bx, by, bw, 3, accent);
    pxRect(ctx, bx, by + bh - 3, bw, 3, accent);
    pxRect(ctx, bx, by, 4, bh, accent);
    pxRect(ctx, bx + bw - 4, by, 4, bh, accent);

    const awkImg = getAwakenedSpriteImage(cameo.id) || getSpriteImage(cameo.id);
    const textCx = Math.round(bx + 36 + (bw - 44) * 0.5);
    if (awkImg && awkImg.complete && awkImg.naturalWidth > 0) {
      const iconSz = 56;
      const iconX = bx + 12;
      pxRect(ctx, iconX - 2, by + 6, iconSz + 4, iconSz, 'rgba(255, 255, 255, 0.14)');
      ctx.drawImage(awkImg, iconX, by + 6, iconSz, iconSz);
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 21px "PingFang SC","Hiragino Sans","Microsoft YaHei",monospace';
    ctx.fillStyle = '#05070E';
    ctx.fillText(dynamicBanner, textCx + 2, by + 23 + 2, bw - 92);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(dynamicBanner, textCx, by + 23, bw - 92);

    const subText = lang === 'en'
      ? (cameo.ultimateSubEn || cameo.ultimateSub)
      : (lang === 'ja' ? (cameo.ultimateSubJa || cameo.ultimateSub) : cameo.ultimateSub);
    const coopNote = fromRemote
      ? tr(`🌐 同伴「${casterAlias}」触发 · 全员可见`, `🌐 Cast by ${casterAlias} · Synced Live`, `🌐 仲間「${casterAlias}」が発動・全員同期`, lang)
      : tr('🌐 庭院联机全员同步可见', '🌐 Synced Live to Courtyard Peers', '🌐 庭園の全員にリアルタイム同期', lang);
    ctx.font = '800 12px "PingFang SC","Hiragino Sans",monospace';
    ctx.fillStyle = accent;
    ctx.fillText(`${subText} ｜ ${coopNote}`, textCx, by + 49, bw - 92);

    ctx.restore();
  }

  function drawUltimateOverlay(ctx, dt, viewW, viewH) {
    drawScreenCutInBanner(ctx, viewW, viewH, ultState ? ultState.wing : null);
  }

  function forcePumpUltimateFrame() {
    return isUltimateActive();
  }

  // ==========================================================================
  // In-Character Interactive AI Dialogue Modal + Categorized 16-Character Picker
  // ==========================================================================
  function ensureStyles() {
    if (typeof document === 'undefined' || !document.head || document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      #${MODAL_ID} {
        position: fixed;
        inset: 0;
        z-index: 9620;
        background: rgba(20, 16, 12, 0.56);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 14px;
        font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans", sans-serif;
        color: #1E1B18;
      }
      .ocm-cameo-card {
        width: min(740px, 96vw);
        max-height: min(90vh, 820px);
        background: #FFF8EA;
        border: 3px solid #1E1B18;
        border-radius: 22px;
        box-shadow: 0 10px 0 #1E1B18, 0 22px 46px rgba(15, 12, 10, 0.42);
        display: flex;
        flex-direction: column;
        overflow: hidden;
      }
      .ocm-cameo-top {
        display: flex;
        align-items: center;
        gap: 14px;
        padding: 12px 16px;
        background: #FAF0DC;
        border-bottom: 2.5px solid #1E1B18;
      }
      .ocm-cameo-portrait {
        width: 88px;
        height: 88px;
        flex: 0 0 88px;
        background: #FFFDF7;
        border: 2.5px solid #1E1B18;
        border-radius: 16px;
        box-shadow: 0 3px 0 #1E1B18;
        display: flex;
        align-items: center;
        justify-content: center;
        overflow: hidden;
      }
      .ocm-cameo-portrait img {
        width: 82px;
        height: 82px;
        image-rendering: pixelated;
        image-rendering: crisp-edges;
        object-fit: contain;
      }
      .ocm-cameo-meta { flex: 1; min-width: 0; }
      .ocm-cameo-badges { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 4px; }
      .ocm-cameo-tag {
        display: inline-flex;
        align-items: center;
        padding: 2px 8px;
        border-radius: 999px;
        font-size: 11px;
        font-weight: 900;
        border: 1.5px solid #1E1B18;
        background: #FEF3C7;
        color: #78350F;
      }
      .ocm-cameo-tag.daily { background: #DCFCE7; color: #166534; }
      .ocm-cameo-tag.coop { background: #E0F2FE; color: #075985; }
      .ocm-cameo-tag.ai { background: #F3E8FF; color: #6B21A8; }
      .ocm-cameo-name { font-size: 19px; font-weight: 900; margin: 0 0 2px; line-height: 1.2; }
      .ocm-cameo-sub { font-size: 12px; color: #57534E; font-weight: 700; }
      .ocm-cameo-close {
        appearance: none;
        width: 34px;
        height: 34px;
        border-radius: 11px;
        background: #FEE2E2;
        border: 2px solid #1E1B18;
        box-shadow: 0 2px 0 #1E1B18;
        font-size: 16px;
        font-weight: 900;
        cursor: pointer;
        flex: 0 0 34px;
      }
      .ocm-cameo-chat {
        flex: 1;
        overflow-y: auto;
        padding: 12px 16px;
        display: flex;
        flex-direction: column;
        gap: 9px;
        background: #FFFDF7;
        min-height: 136px;
      }
      .ocm-cameo-msg {
        max-width: 88%;
        padding: 9px 13px;
        border-radius: 14px;
        border: 2px solid #1E1B18;
        font-size: 13.5px;
        line-height: 1.55;
        font-weight: 600;
      }
      .ocm-cameo-msg.npc {
        align-self: flex-start;
        background: #FFF8EA;
        box-shadow: 0 2px 0 #1E1B18;
      }
      .ocm-cameo-msg.npc.typing {
        background: #F3E8FF;
        color: #6B21A8;
        font-style: italic;
      }
      .ocm-cameo-msg.npc.blocked {
        background: #FEF3C7;
        border-color: #B45309;
        color: #78350F;
      }
      .ocm-cameo-msg.user {
        align-self: flex-end;
        background: #DCFCE7;
        box-shadow: 0 2px 0 #1E1B18;
      }
      .ocm-cameo-actions {
        padding: 10px 16px 13px;
        background: #FFF8EA;
        border-top: 2px solid #1E1B18;
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .ocm-cameo-chips {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
      }
      .ocm-cameo-chip {
        appearance: none;
        padding: 5px 10px;
        border-radius: 11px;
        border: 2px solid #1E1B18;
        box-shadow: 0 2px 0 #1E1B18;
        background: #FFFDF7;
        font-size: 11.5px;
        font-weight: 800;
        color: #1E1B18;
        cursor: pointer;
      }
      .ocm-cameo-chip.ult { background: #FDE047; color: #1E1B18; }
      .ocm-cameo-chip:hover { transform: translateY(-1px); }
      .ocm-cameo-input-row { display: flex; gap: 8px; }
      .ocm-cameo-input-row input {
        flex: 1;
        padding: 8px 12px;
        border-radius: 12px;
        border: 2px solid #1E1B18;
        background: #FFFDF7;
        font-size: 13px;
        font-weight: 600;
        color: #1E1B18;
        outline: none;
      }
      .ocm-cameo-input-row button {
        appearance: none;
        padding: 0 16px;
        border-radius: 12px;
        border: 2px solid #1E1B18;
        box-shadow: 0 2px 0 #1E1B18;
        background: #10B981;
        color: #FFFFFF;
        font-size: 13px;
        font-weight: 900;
        cursor: pointer;
      }
      .ocm-cameo-footer {
        display: flex;
        flex-direction: column;
        gap: 6px;
        padding-top: 6px;
        border-top: 1.5px dashed #D6C7B2;
      }
      .ocm-genre-tabs {
        display: flex;
        align-items: center;
        gap: 6px;
        flex-wrap: wrap;
      }
      .ocm-genre-tab {
        appearance: none;
        padding: 3px 10px;
        border-radius: 999px;
        border: 1.5px solid #78716C;
        background: #FFFDF7;
        font-size: 11px;
        font-weight: 900;
        color: #44403C;
        cursor: pointer;
      }
      .ocm-genre-tab.active {
        border: 2px solid #1E1B18;
        background: #FDE047;
        color: #1E1B18;
        box-shadow: 0 2px 0 #1E1B18;
      }
      .ocm-cameo-roster {
        display: flex;
        align-items: center;
        gap: 5px;
        flex-wrap: wrap;
        max-height: 92px;
        overflow-y: auto;
        padding: 2px 2px 4px;
      }
      .ocm-cameo-mini {
        appearance: none;
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 3px 8px 3px 4px;
        border-radius: 10px;
        border: 1.5px solid #78716C;
        background: #FFFDF7;
        font-size: 11px;
        font-weight: 800;
        cursor: pointer;
      }
      .ocm-cameo-mini.active {
        border: 2px solid #1E1B18;
        background: #FEF3C7;
        box-shadow: 0 2px 0 #1E1B18;
      }
      .ocm-cameo-mini img {
        width: 22px;
        height: 22px;
        image-rendering: pixelated;
        image-rendering: crisp-edges;
        object-fit: contain;
      }
    `;
    document.head.appendChild(style);
  }

  // ==========================================================================
  // Cameo Content Guardrail & Zero-PII Anonymous Chat Audit Log
  // ==========================================================================
  const CAMEO_GUARDRAIL_I18N = Object.freeze({
    zh: '⚠️ 绿洲守护提醒：后花园彩蛋人物不参与薪资待遇、密钥隐私、负面宣泄或不当敏感话题讨论哦，咱们聊点轻松有趣的吧 ✨',
    en: '⚠️ Oasis Guardian Reminder: Courtyard cameos don’t discuss payroll, secrets, negative rants, or sensitive topics — let’s chat about something fun! ✨',
    ja: '⚠️ オアシス守護ガイド：庭園ゲストは給与・機密情報・ネガティブな愚痴・不適切な話題にはお答えできません。楽しいお話をしましょう ✨',
  });
  const CAMEO_GUARDRAIL_REPLY = CAMEO_GUARDRAIL_I18N.zh;
  const CAMEO_PROHIBITED_RE = /(色情|裸聊|约炮|黄片|嫖娼|赌博|网赌|百家乐|冰毒|大麻|海洛因|吸毒|毒品|\b(porn|xxx|nsfw|cocaine|heroin|meth)\b|違法薬物|オンラインカジノ|工资|薪资|月薪|底薪|年终奖|调薪|职级|股票|期权|payroll|payslip|salary\s*sheet|給与明細|年収明細|\bsk-[A-Za-z0-9_-]{14,}|Bearer\s+|AKIA|ghp_[A-Za-z0-9]{20,}|傻逼|煞笔|妈的|他妈的|滚蛋|去死|草泥马|废物|垃圾公司|傻X|sb领导|\b(fuck|shit|bitch|asshole)\b|クソ会社|死ね|バカ野郎|不想上班|不想工作|不干了|摆烂辞职|摆烂等裁|混吃等死|破班|仕事したくない|会社辞めたい)/i;
  const UNIVERSAL_ULT_RE = /(大招|放招|开大|必杀|领域|必殺技|必殺|領域展開|ultimate|domain|cast\s*ult|special\s*move)/i;

  function getGuardrailReply(langOpt) {
    const l = getLang(langOpt);
    return CAMEO_GUARDRAIL_I18N[l] || CAMEO_GUARDRAIL_I18N.zh;
  }

  function isCameoTextProhibitedLocal(rawText) {
    const clean = String(rawText || '').replace(/[\u200B-\u200D\uFEFF]/g, '').trim();
    if (!clean) return false;
    const compact = clean.replace(/\s+/g, '');
    if (CAMEO_PROHIBITED_RE.test(clean) || CAMEO_PROHIBITED_RE.test(compact)) {
      return true;
    }
    if (global.DioramaAI && typeof global.DioramaAI.moderateUgcTextLocal === 'function') {
      try {
        const localCheck = global.DioramaAI.moderateUgcTextLocal(clean, '后花园彩蛋对话');
        if (localCheck && localCheck.allowed === false) return true;
      } catch (_) {}
    }
    return false;
  }

  function scrubEmailPii(text) {
    return String(text || '')
      .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[redacted]')
      .trim();
  }

  function postCameoChatAuditLog(entry) {
    if (!entry || !entry.cameo || typeof global.fetch !== 'function') return;
    if (global.location && global.location.protocol === 'file:' && !(global.OasisCloudBridge && global.OasisCloudBridge.active)) {
      return;
    }
    const url = typeof global.oasisApiUrl === 'function'
      ? global.oasisApiUrl('/api/oasis/cameo_chat_log')
      : '/api/oasis/cameo_chat_log';
    const payload = {
      wing: normalizeWing(entry.wing),
      cameoId: String(entry.cameo.id || ''),
      cameoName: String(entry.cameo.nameZh || ''),
      userText: scrubEmailPii(entry.userText).slice(0, 160),
      npcReply: scrubEmailPii(entry.npcReply).slice(0, 200),
      blocked: Boolean(entry.blocked),
    };
    try {
      Promise.resolve(
        global.fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })
      ).catch(() => {});
    } catch (_) {}
  }

  function pickRuleReply(rule, lang) {
    if (lang === 'en') return rule.replyEn || rule.reply || '';
    if (lang === 'ja') return rule.replyJa || rule.reply || '';
    return rule.reply || '';
  }

  function buildRuleI18n(rule) {
    return {
      zh: rule.reply || '',
      en: rule.replyEn || rule.reply || '',
      ja: rule.replyJa || rule.reply || '',
    };
  }

  function generateNpcReply(cameo, userText, langOpt) {
    const lang = getLang(langOpt);
    const clean = String(userText || '').trim();
    if (isCameoTextProhibitedLocal(clean)) {
      return {
        text: getGuardrailReply(lang),
        triggerUlt: false,
        blocked: true,
        i18n: CAMEO_GUARDRAIL_I18N,
      };
    }
    if (!cameo) {
      return { text: '', triggerUlt: false, blocked: false };
    }
    for (const rule of cameo.chatRules || []) {
      if (rule.re && rule.re.test(clean)) {
        return {
          text: pickRuleReply(rule, lang),
          triggerUlt: rule.action === 'ultimate',
          blocked: false,
          i18n: buildRuleI18n(rule),
        };
      }
    }
    if (UNIVERSAL_ULT_RE.test(clean)) {
      const ultRule = (cameo.chatRules || []).find(r => r.action === 'ultimate');
      if (ultRule) {
        return {
          text: pickRuleReply(ultRule, lang),
          triggerUlt: true,
          blocked: false,
          i18n: buildRuleI18n(ultRule),
        };
      }
    }
    const poolZh = cameo.fallbackReplies || [cameo.greeting];
    const poolEn = cameo.fallbackRepliesEn || poolZh;
    const poolJa = cameo.fallbackRepliesJa || poolZh;
    const idx = Math.abs(hashStr(`${cameo.id}:${clean}:${chatHistory.length}`)) % poolZh.length;
    const i18nObj = {
      zh: poolZh[idx] || cameo.greeting,
      en: poolEn[idx % poolEn.length] || cameo.greetingEn || cameo.greeting,
      ja: poolJa[idx % poolJa.length] || cameo.greetingJa || cameo.greeting,
    };
    return {
      text: i18nObj[lang] || i18nObj.zh,
      triggerUlt: false,
      blocked: false,
      i18n: i18nObj,
    };
  }

  function buildCameoPersonaPrompt(cameo) {
    if (!cameo) return '';
    const base = cameo.personaPrompt || '';
    return `${base} 头衔：${cameo.titleZh}（${cameo.originTag}）。觉醒大招名称：「${cameo.ultimateName}」。当前正在绿洲工区后花园与同事轻松闲聊互动。`;
  }

  function renderChatEntryText(m, lang) {
    if (m && m.i18n && typeof m.i18n === 'object') {
      return m.i18n[lang] || m.i18n.zh || m.text || '';
    }
    return (m && m.text) || '';
  }

  function buildChatLogHtml(lang) {
    return chatHistory.map(m => {
      const cls = m.who === 'user'
        ? 'user'
        : ('npc' + (m.blocked ? ' blocked' : '') + (m.typing ? ' typing' : ''));
      const orderCardHtml = (
        m &&
        m.orderId &&
        global.OasisAiCharStudio &&
        typeof global.OasisAiCharStudio.renderInlineOrderCardHtml === 'function'
      )
        ? global.OasisAiCharStudio.renderInlineOrderCardHtml(m.orderId)
        : '';
      return `<div class="ocm-cameo-msg ${cls}">${esc(renderChatEntryText(m, lang))}${orderCardHtml}</div>`;
    }).join('');
  }

  function renderChatLogOnly() {
    if (typeof document === 'undefined') return;
    const logEl = document.getElementById('ocm-cameo-chat-log');
    if (!logEl) return;
    const lang = getLang();
    logEl.innerHTML = buildChatLogHtml(lang);
    logEl.scrollTop = logEl.scrollHeight;
  }

  function buildRosterFooterHtml(c, list, officialToday, lang) {
    const filtered = activeGenreFilter === 'all'
      ? list
      : list.filter(item => (item.genre || 'classic') === activeGenreFilter);
    const displayList = filtered.length > 0 ? filtered : list;

    const tabsHtml = GENRE_TABS.map(tab => {
      const cnt = tab.id === 'all' ? ` (${list.length})` : '';
      const lbl = (lang === 'en' ? tab.en : (lang === 'ja' ? tab.ja : tab.zh)) + cnt;
      return `<button type="button" class="ocm-genre-tab ${activeGenreFilter === tab.id ? 'active' : ''}" data-cameo-genre="${esc(tab.id)}">${esc(lbl)}</button>`;
    }).join('');

    const pillsHtml = displayList.map(item => `
      <button type="button" class="ocm-cameo-mini ${item.id === c.id ? 'active' : ''}" data-cameo-switch="${esc(item.id)}" title="${esc(getCameoDisplayName(item, lang))} · ${esc(getCameoTitle(item, lang))}">
        <img src="${esc(item.sprite)}" data-cameo-fb-id="${esc(item.id)}" alt="${esc(getCameoDisplayName(item, lang))}" />
        <span>${esc(getCameoShortName(item, lang))}${item.id === officialToday.id ? '★' : ''}</span>
      </button>
    `).join('');

    return `
      <div class="ocm-genre-tabs">
        <span style="font-size:11px;font-weight:900;color:#78716C;">${esc(tr('本国图鉴:', 'Roster:', 'キャラ図鑑:', lang))}</span>
        ${tabsHtml}
      </div>
      <div class="ocm-cameo-roster">
        ${pillsHtml}
      </div>
    `;
  }

  function attachSpriteFallbackHandlers(rootEl) {
    if (!rootEl || typeof rootEl.querySelectorAll !== 'function') return;
    const imgs = rootEl.querySelectorAll('img[data-cameo-fb-id]');
    imgs.forEach(img => {
      if (img._fbBound) return;
      img._fbBound = true;
      img.addEventListener('error', () => {
        const cid = img.getAttribute('data-cameo-fb-id');
        const cObj = cid && CAMEO_BY_ID[cid];
        const fbUrl = cObj ? getChibiFallbackDataUrl(cObj) : '';
        if (fbUrl && img.src !== fbUrl) {
          img.src = fbUrl;
        }
      });
    });
  }

  function renderRosterFooterOnly() {
    if (typeof document === 'undefined' || !activeCameo) return;
    const footerEl = document.getElementById('ocm-cameo-footer-region');
    if (!footerEl) return;
    const lang = getLang();
    const list = CAMEO_ROSTER[activeWing] || CAMEO_ROSTER.cn;
    const officialToday = getDailyCameoForWing(activeWing);
    footerEl.innerHTML = buildRosterFooterHtml(activeCameo, list, officialToday, lang);
    attachSpriteFallbackHandlers(footerEl);
  }

  function renderModal() {
    const modal = typeof document !== 'undefined' ? document.getElementById(MODAL_ID) : null;
    if (!modal || !activeCameo) return;
    const lang = getLang();
    const c = activeCameo;
    const list = CAMEO_ROSTER[activeWing] || CAMEO_ROSTER.cn;
    const officialToday = getDailyCameoForWing(activeWing);
    const claimed = hasClaimedToday(activeWing);
    const dispName = getCameoDisplayName(c, lang);
    const secondaryName = lang === 'en' ? '' : c.nameEn;
    const titleStr = getCameoTitle(c, lang);
    const ultNameStr = getCameoUltimateName(c, lang);
    const subLine = lang === 'en'
      ? `${titleStr} · Ultimate: "${ultNameStr}"`
      : (lang === 'ja' ? `${titleStr}・覚醒必殺「${ultNameStr}」` : `${titleStr} · 觉醒必杀「${ultNameStr}」`);
    const featuredBadge = c.id === officialToday.id
      ? tr('🌟 今日主打彩蛋', '🌟 Featured Cameo', '🌟 本日の目玉キャラ', lang)
      : tr('🎲 自由切换互动中', '🎲 Summoned Cameo', '🎲 召喚体験中', lang);
    const coopBadge = tr('🌐 放大招全院可见', '🌐 Ultimate Synced Live', '🌐 必殺技は全員同期', lang);
    const aiBadge = tr('✦ AI 角色实时在线', '✦ Live AI Persona', '✦ AIリアルタイム対話', lang);
    const placeholderStr = tr(
      `和${dispName}自由聊天（支持中文输入法）… 输入「放个大招」全院同步可见！`,
      `Chat live with ${dispName}... Type "ultimate" to cast live for everyone!`,
      `${dispName}とAI自由会話…「必殺技」と入力すると庭園の全員に発動！`,
      lang
    );

    modal.innerHTML = `
      <div class="ocm-cameo-card" role="dialog" aria-modal="true">
        <div class="ocm-cameo-top">
          <div class="ocm-cameo-portrait">
            <img src="${esc(c.sprite)}" data-cameo-fb-id="${esc(c.id)}" alt="${esc(dispName)}" />
          </div>
          <div class="ocm-cameo-meta">
            <div class="ocm-cameo-badges">
              <span class="ocm-cameo-tag">${esc(getCameoOriginTag(c, lang))}</span>
              <span class="ocm-cameo-tag daily">${esc(featuredBadge)}</span>
              <span class="ocm-cameo-tag ai">${esc(aiBadge)}</span>
              <span class="ocm-cameo-tag coop">${esc(coopBadge)}</span>
            </div>
            <h3 class="ocm-cameo-name">${esc(dispName)} ${secondaryName ? `<span style="font-size:13px;color:#78716C;font-weight:700;">${esc(secondaryName)}</span>` : ''}</h3>
            <div class="ocm-cameo-sub">${esc(subLine)}</div>
          </div>
          <button type="button" class="ocm-cameo-close" data-cameo-act="close" title="${esc(tr('关闭', 'Close', '閉じる', lang))}">×</button>
        </div>

        <div class="ocm-cameo-chat" id="ocm-cameo-chat-log">
          ${buildChatLogHtml(lang)}
        </div>

        <div class="ocm-cameo-actions">
          <div class="ocm-cameo-chips">
            ${(c.quickPrompts || []).map((q, idx) => {
              const qLabel = lang === 'en' ? (q.labelEn || q.label) : (lang === 'ja' ? (q.labelJa || q.label) : q.label);
              return `<button type="button" class="ocm-cameo-chip ${q.action === 'ultimate' ? 'ult' : ''}" data-cameo-q="${idx}">${esc(qLabel)}</button>`;
            }).join('')}
            ${!claimed ? `<button type="button" class="ocm-cameo-chip" style="background:#DCFCE7;" data-cameo-act="claim">${esc(tr(`🎁 领今日偶遇 +${DAILY_ENCOUNTER_REWARD}✨`, `🎁 Encounter Bonus +${DAILY_ENCOUNTER_REWARD}✨`, `🎁 本日の遭遇報酬 +${DAILY_ENCOUNTER_REWARD}✨`, lang))}</button>` : ''}
            <button type="button" class="ocm-cameo-chip" style="background:#FFEDD5;" data-cameo-act="share-moment">${esc(tr('📸 匿名晒到朋友圈', '📸 Share to Moments', '📸 匿名モーメンツへ共有', lang))}</button>
          </div>

          <form class="ocm-cameo-input-row" id="ocm-cameo-form">
            <input type="text" id="ocm-cameo-input" value="${esc(draftInputText)}" maxlength="160" placeholder="${esc(placeholderStr)}" autocomplete="off" />
            <button type="submit">${esc(tr('发送', 'Send', '送信', lang))}</button>
          </form>

          <div class="ocm-cameo-footer" id="ocm-cameo-footer-region">
            ${buildRosterFooterHtml(c, list, officialToday, lang)}
          </div>
        </div>
      </div>
    `;

    attachSpriteFallbackHandlers(modal);
    const logEl = document.getElementById('ocm-cameo-chat-log');
    if (logEl) logEl.scrollTop = logEl.scrollHeight;

    const inpEl = document.getElementById('ocm-cameo-input');
    if (inpEl) {
      inpEl.addEventListener('compositionstart', () => {
        isCameoImeComposing = true;
      });
      inpEl.addEventListener('compositionend', e => {
        isCameoImeComposing = false;
        draftInputText = e.target.value;
      });
      inpEl.addEventListener('input', e => {
        draftInputText = e.target.value;
      });
      inpEl.addEventListener('keydown', e => {
        e.stopPropagation();
        if (e.key === 'Enter' && (e.isComposing || isCameoImeComposing || e.keyCode === 229)) {
          e.preventDefault();
        }
      });
      inpEl.addEventListener('keyup', e => e.stopPropagation());
      inpEl.addEventListener('keypress', e => e.stopPropagation());
    }

    const formEl = document.getElementById('ocm-cameo-form');
    if (formEl) {
      formEl.addEventListener('submit', e => {
        e.preventDefault();
        if (isCameoImeComposing) return;
        const inp = document.getElementById('ocm-cameo-input');
        const txt = inp ? inp.value.trim() : draftInputText.trim();
        if (!txt || !activeCameo) return;
        if (inp) inp.value = '';
        draftInputText = '';
        handleUserSay(txt);
      });
    }
  }

  // ==========================================================================
  // Item 4: Live AI Dialogue (`DioramaAI.chatWithPersona`) + Instant Ultimate
  // ==========================================================================
  async function handleUserSay(txt) {
    if (!activeCameo) return null;
    const cleanTxt = String(txt || '').trim();
    if (!cleanTxt) return null;
    const targetCameo = activeCameo;
    const targetWing = activeWing;
    const lang = getLang();
    const reqId = ++chatRequestSeq;

    chatHistory.push({ who: 'user', text: cleanTxt });
    const localRuleRes = generateNpcReply(targetCameo, cleanTxt, lang);

    // 1. Instant Local Prohibited Guardrail Block (never calls LLM or Ultimate)
    if (localRuleRes.blocked) {
      chatHistory.push({
        who: 'npc',
        text: localRuleRes.text,
        blocked: true,
        i18n: localRuleRes.i18n || CAMEO_GUARDRAIL_I18N,
      });
      renderChatLogOnly();
      postCameoChatAuditLog({
        wing: targetWing,
        cameo: targetCameo,
        userText: cleanTxt,
        npcReply: localRuleRes.text,
        blocked: true,
      });
      return { text: localRuleRes.text, blocked: true, triggerUlt: false };
    }

    // 2. Immediate Ultimate Trigger if user asks for Ultimate / Domain!
    if (UNIVERSAL_ULT_RE.test(cleanTxt) || localRuleRes.triggerUlt) {
      const ultReplyText = String(localRuleRes.text || '');
      chatHistory.push({
        who: 'npc',
        text: ultReplyText,
        blocked: false,
        i18n: localRuleRes.i18n || null,
      });
      renderChatLogOnly();
      postCameoChatAuditLog({
        wing: targetWing,
        cameo: targetCameo,
        userText: cleanTxt,
        npcReply: ultReplyText,
        blocked: false,
      });
      const pos = getOriginForWing(targetWing);
      setTimeout(() => {
        triggerUltimate(targetCameo, pos);
      }, 150);
      return { text: ultReplyText, blocked: false, triggerUlt: true };
    }

    // 2.5 Real-Time 1-Hour Custom Character / Pet Commission via `OasisAiCharStudio`
    if (
      global.OasisAiCharStudio &&
      typeof global.OasisAiCharStudio.detectCommissionRequest === 'function' &&
      typeof global.OasisAiCharStudio.startCommission === 'function'
    ) {
      const commDet = global.OasisAiCharStudio.detectCommissionRequest(cleanTxt);
      if (commDet && commDet.isCommission) {
        const orderRes = await global.OasisAiCharStudio.startCommission({
          userText: cleanTxt,
          targetName: commDet.targetName,
          npcId: targetCameo.id,
          npcName: targetCameo.nameZh,
          lang,
        });
        const ord = orderRes && (orderRes.order || orderRes);
        const acceptText = tr(
          `包在我身上！已为你开启【${commDet.targetName}】1 小时 AI 专属形象定制工单（gpt-6.2-sol 正在实时绘制双帧像素立绘与必杀技），也可随时点击右上角「🦊 灵宠」查看或星光加速立即出炉！`,
          `Leave it to me! Started a 1-hour AI custom character order for "${commDet.targetName}" via gpt-6.2-sol!`,
          `任せて！「${commDet.targetName}」の1時間AI専用キャラ制作オーダー（gpt-6.2-sol）を開始したよ！`,
          lang
        );
        chatHistory.push({
          who: 'npc',
          text: acceptText,
          blocked: false,
          orderId: ord && ord.id ? ord.id : '',
        });
        renderChatLogOnly();
        return { text: acceptText, blocked: false, triggerUlt: false, orderId: ord && ord.id };
      }
    }

    // 3. Live In-Character AI Persona Dialogue (`window.DioramaAI.chatWithPersona`)
    let replyText = String(localRuleRes.text || '');
    let replyI18n = localRuleRes.i18n || null;
    let blocked = false;

    if (global.DioramaAI && typeof global.DioramaAI.chatWithPersona === 'function') {
      const dispName = getCameoDisplayName(targetCameo, lang);
      const typingEntry = {
        who: 'npc',
        typing: true,
        text: tr(`✦ ${dispName} 思考中...`, `✦ ${dispName} is thinking...`, `✦ ${dispName} 思考中...`, lang),
      };
      chatHistory.push(typingEntry);
      renderChatLogOnly();

      const historyPayload = chatHistory
        .filter(m => !m.typing && !m.blocked)
        .slice(-7, -1)
        .map(m => ({
          role: m.who === 'user' ? 'user' : 'assistant',
          content: renderChatEntryText(m, lang),
        }));

      try {
        const aiRes = await global.DioramaAI.chatWithPersona({
          npcId: targetCameo.id,
          npcName: targetCameo.nameZh,
          personaPrompt: buildCameoPersonaPrompt(targetCameo),
          userText: cleanTxt,
          lang,
          history: historyPayload,
        });
        const tIdx = chatHistory.indexOf(typingEntry);
        if (tIdx !== -1) chatHistory.splice(tIdx, 1);

        if (aiRes && aiRes.blocked) {
          blocked = true;
          replyText = getGuardrailReply(lang);
          replyI18n = CAMEO_GUARDRAIL_I18N;
        } else if (aiRes && aiRes.ok && typeof aiRes.reply === 'string' && aiRes.reply.trim() && aiRes.source !== 'oasis-persona-fallback') {
          replyText = aiRes.reply.trim();
          replyI18n = null;
        }
      } catch (_) {
        const tIdx = chatHistory.indexOf(typingEntry);
        if (tIdx !== -1) chatHistory.splice(tIdx, 1);
      }
    } else if (global.DioramaAI && typeof global.DioramaAI.moderateUgcText === 'function') {
      renderChatLogOnly();
      try {
        const modRes = await global.DioramaAI.moderateUgcText(cleanTxt, '后花园彩蛋对话');
        if (modRes && modRes.allowed === false) {
          blocked = true;
          replyText = getGuardrailReply(lang);
          replyI18n = CAMEO_GUARDRAIL_I18N;
        }
      } catch (_) {}
    }

    // If user switched character while awaiting AI, skip mutating the new character's chat thread
    if (!activeCameo || activeCameo.id !== targetCameo.id || reqId < chatRequestSeq - 4) {
      return { text: replyText, blocked, triggerUlt: false };
    }

    chatHistory.push({ who: 'npc', text: replyText, blocked, i18n: replyI18n });
    renderChatLogOnly();

    postCameoChatAuditLog({
      wing: targetWing,
      cameo: targetCameo,
      userText: cleanTxt,
      npcReply: replyText,
      blocked,
    });

    return { text: replyText, blocked, triggerUlt: false };
  }

  function getOriginForWing(w) {
    const map = {
      jp: { x: 0.435, y: 0.565 },
      cn: { x: 0.555, y: 0.655 },
      sg: { x: 0.585, y: 0.645 },
      us: { x: 0.505, y: 0.565 },
    };
    return map[normalizeWing(w)] || map.cn;
  }

  function makeGreetingEntry(cameo) {
    return {
      who: 'npc',
      text: getCameoGreeting(cameo),
      i18n: {
        zh: cameo.greeting,
        en: cameo.greetingEn || cameo.greeting,
        ja: cameo.greetingJa || cameo.greeting,
      },
    };
  }

  function bindEvents(modal) {
    modal.addEventListener('pointerdown', e => e.stopPropagation());
    modal.addEventListener('keydown', e => {
      e.stopPropagation();
      if (e.key === 'Escape' && !e.isComposing && !isCameoImeComposing && e.keyCode !== 229) {
        closeDialogue();
      }
    });
    modal.addEventListener('keyup', e => e.stopPropagation());
    modal.addEventListener('keypress', e => e.stopPropagation());
    modal.addEventListener('click', e => {
      e.stopPropagation();
      if (e.target === modal) {
        closeDialogue();
        return;
      }
      if (global.OasisAiCharStudio && e.target && e.target.closest) {
        const viewBtn = e.target.closest('[data-rpg-char-view]');
        if (viewBtn) {
          global.OasisAiCharStudio.openModal(viewBtn.getAttribute('data-rpg-char-view'));
          return;
        }
        const accelBtn = e.target.closest('[data-rpg-char-accel]');
        if (accelBtn) {
          const oid = accelBtn.getAttribute('data-rpg-char-accel');
          Promise.resolve(global.OasisAiCharStudio.accelerateOrderNow(oid)).then(() => renderChatLogOnly());
          return;
        }
        const equipBtn = e.target.closest('[data-rpg-char-equip]');
        if (equipBtn) {
          global.OasisAiCharStudio.claimAndEquipAsAvatar(equipBtn.getAttribute('data-rpg-char-equip'));
          renderChatLogOnly();
          return;
        }
        const petBtn = e.target.closest('[data-rpg-char-pet]');
        if (petBtn) {
          global.OasisAiCharStudio.claimAndDeployAsPet(petBtn.getAttribute('data-rpg-char-pet'));
          renderChatLogOnly();
          return;
        }
      }
      const gBtn = e.target.closest && e.target.closest('[data-cameo-genre]');
      if (gBtn) {
        activeGenreFilter = gBtn.getAttribute('data-cameo-genre') || 'all';
        renderRosterFooterOnly();
        return;
      }
      const sw = e.target.closest && e.target.closest('[data-cameo-switch]');
      if (sw) {
        const nextId = sw.getAttribute('data-cameo-switch');
        const nextC = setPreviewCameo(activeWing, nextId);
        activeCameo = nextC;
        draftInputText = '';
        chatHistory = [makeGreetingEntry(nextC)];
        renderModal();
        return;
      }
      const qBtn = e.target.closest && e.target.closest('[data-cameo-q]');
      if (qBtn && activeCameo) {
        const idx = Number(qBtn.getAttribute('data-cameo-q'));
        const q = (activeCameo.quickPrompts || [])[idx];
        if (!q) return;
        const lang = getLang();
        const targetCameo = activeCameo;
        const targetWing = activeWing;
        const qLabelI18n = {
          zh: q.label,
          en: q.labelEn || q.label,
          ja: q.labelJa || q.label,
        };
        if (q.action === 'ultimate') {
          chatHistory.push({ who: 'user', text: qLabelI18n[lang] || q.label, i18n: qLabelI18n });
          const res = generateNpcReply(targetCameo, 'ultimate', lang);
          chatHistory.push({ who: 'npc', text: res.text, blocked: false, i18n: res.i18n });
          renderChatLogOnly();
          postCameoChatAuditLog({
            wing: targetWing,
            cameo: targetCameo,
            userText: qLabelI18n[lang] || q.label,
            npcReply: res.text,
            blocked: false,
          });
          setTimeout(() => {
            triggerUltimate(targetCameo, getOriginForWing(targetWing));
          }, 150);
        } else {
          const qReplyI18n = {
            zh: q.reply || '',
            en: q.replyEn || q.reply || '',
            ja: q.replyJa || q.reply || '',
          };
          const qReplyTxt = qReplyI18n[lang] || q.reply || '';
          chatHistory.push({ who: 'user', text: qLabelI18n[lang] || q.label, i18n: qLabelI18n });
          chatHistory.push({ who: 'npc', text: qReplyTxt, blocked: false, i18n: qReplyI18n });
          renderChatLogOnly();
          postCameoChatAuditLog({
            wing: targetWing,
            cameo: targetCameo,
            userText: qLabelI18n[lang] || q.label,
            npcReply: qReplyTxt,
            blocked: false,
          });
        }
        return;
      }
      const actEl = e.target.closest && e.target.closest('[data-cameo-act]');
      if (actEl) {
        const act = actEl.getAttribute('data-cameo-act');
        const lang = getLang();
        if (act === 'close') closeDialogue();
        else if (act === 'claim') {
          if (claimDailyEncounterReward(activeWing)) {
            const rewardI18n = {
              zh: `✨ 已收下今日庭院彩蛋偶遇星光 +${DAILY_ENCOUNTER_REWARD}✨！记得去另外三个国家后花园也转转看哦～`,
              en: `✨ Claimed today’s Courtyard Encounter Bonus +${DAILY_ENCOUNTER_REWARD}✨! Visit the other three country courtyards too~`,
              ja: `✨ 本日の庭園遭遇ボーナス +${DAILY_ENCOUNTER_REWARD}✨ を受け取りました！他の3カ国の庭園もぜひ巡ってみてね～`,
            };
            chatHistory.push({ who: 'npc', text: rewardI18n[lang] || rewardI18n.zh, i18n: rewardI18n });
            renderModal();
          }
        } else if (act === 'share-moment' && activeCameo) {
          const c = activeCameo;
          const w = activeWing;
          const dispName = getCameoDisplayName(c, lang);
          const ultName = getCameoUltimateName(c, lang);
          const draft = tr(
            `今天在后花园偶遇了像素彩蛋【${dispName}】！还现场开启了原著觉醒「${ultName}」大招，院子里的同事全都看到了 ✨🔥`,
            `Met featured cameo [${dispName}] in the Courtyard today and unleashed "${ultName}" live for everyone in the garden! ✨🔥`,
            `今日、裏庭で特別ゲスト【${dispName}】に遭遇！覚醒必殺「${ultName}」を発動して庭園のみんなと一緒に盛り上がりました ✨🔥`,
            lang
          );
          closeDialogue();
          if (global.OasisCourtyardMoments && typeof global.OasisCourtyardMoments.open === 'function') {
            global.OasisCourtyardMoments.open({
              wing: w,
              compose: true,
              draftText: draft,
            });
          }
        }
      }
    });
  }

  function openDialogue(wingRaw) {
    if (typeof document === 'undefined' || !document.body) return false;
    ensureStyles();
    activeWing = normalizeWing(wingRaw);
    activeGenreFilter = 'all';
    draftInputText = '';
    isCameoImeComposing = false;
    activeCameo = getActiveCameoForWing(activeWing);
    if (activeCameo) warmCameoAssets(activeCameo.id);
    chatHistory = activeCameo ? [makeGreetingEntry(activeCameo)] : [];

    let modal = document.getElementById(MODAL_ID);
    if (!modal) {
      modal = document.createElement('div');
      modal.id = MODAL_ID;
      bindEvents(modal);
      document.body.appendChild(modal);
    }
    modalOpen = true;
    const ctrl = document.getElementById('oasis-courtyard-ctrl');
    if (ctrl) ctrl.style.display = 'none';
    renderModal();
    return true;
  }

  function closeDialogue() {
    const modal = typeof document !== 'undefined' ? document.getElementById(MODAL_ID) : null;
    if (modal && modal.parentNode) modal.parentNode.removeChild(modal);
    modalOpen = false;
    isCameoImeComposing = false;
    const ctrl = typeof document !== 'undefined' ? document.getElementById('oasis-courtyard-ctrl') : null;
    if (ctrl) ctrl.style.display = '';
    return true;
  }

  function isOpen() {
    return Boolean(modalOpen && typeof document !== 'undefined' && document.getElementById(MODAL_ID));
  }

  function handleLangSwitch() {
    if (isOpen()) {
      renderModal();
    }
  }

  if (typeof global.addEventListener === 'function') {
    global.addEventListener('oasis:langChanged', handleLangSwitch);
    global.addEventListener('oasis:lang-changed', handleLangSwitch);
    global.addEventListener('keydown', e => {
      if (e.key === 'Escape' && !e.isComposing && !isCameoImeComposing && e.keyCode !== 229 && isOpen()) {
        closeDialogue();
      }
    });
  }

  if (typeof global.setTimeout === 'function') {
    global.setTimeout(() => {
      warmPreloadDailySprites();
      startMultiplayerUltSync();
    }, 800);
  }

  const api = {
    VERSION: MODULE_VERSION,
    DAILY_ENCOUNTER_REWARD,
    DEFAULT_CAMEO_BY_WING,
    GENRE_TABS,
    CAMEO_ROSTER,
    CAMEO_BY_ID,
    CAMEO_GUARDRAIL_REPLY,
    CAMEO_GUARDRAIL_I18N,
    getLang,
    getCameoDisplayName,
    getCameoShortName,
    getCameoIdleBubble,
    getCameoTitle,
    getCameoUltimateName,
    getCameoOriginTag,
    getCameoGreeting,
    getSgtDateKey,
    getDailyCameoForWing,
    getActiveCameoForWing,
    isDailyOfficial,
    setPreviewCameo,
    claimDailyEncounterReward,
    getSpriteImage,
    getAwakenedSpriteImage,
    getChibiFallbackCanvas,
    getChibiFallbackDataUrl,
    openDialogue,
    closeDialogue,
    isOpen,
    triggerUltimate,
    playUltimateSfx,
    getActiveUltSfxElement,
    isUltimateActive,
    isUltimateActiveForWing,
    drawWorldDomainUnderlay,
    drawScreenCutInBanner,
    drawUltimateOverlay,
    forcePumpUltimateFrame,
    applyRemoteUltEvent,
    pollCourtyardUltOnce,
    generateNpcReply,
    handleUserSay,
  };

  global.OasisCourtyardCameos = api;
  global.OasisModules = global.OasisModules || {};
  global.OasisModules.CourtyardCameos = api;
})(typeof window !== 'undefined' ? window : globalThis);
