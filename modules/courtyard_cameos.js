/* ============================================================================
 * 《绿洲工区 · 四国后花园每日像素彩蛋、原著觉醒变身 & 联机大招引擎》 v32.4
 * File: modules/courtyard_cameos.js
 *
 * v32.4 Upgrades:
 *   1. 16 Canon Awakened Ultimate Pixel Sprites (`sprites/cameos/ult_<id>.png`):
 *      - Luffy transforms into white-haired Gear 5 Sun God Nika!
 *      - Gojo unmasks his glowing cyan Six Eyes (`🤞` Muryokusho)!
 *      - Jotaro manifests purple-gold Star Platinum behind him!
 *      - Naruto enters golden Six Paths Kurama Chakra Mode!
 *      - Nezha enters Three-Heads Six-Arms lotus form, Wukong dons Golden Armor & Cloud, etc.
 *   2. 16 Real Original Anime / Movie / Cultural Ultimate MP3 SFX (`media/sfx/ult_<id>.mp3`)
 *      with automatic BGM ducking (`OasisBgmEngine.duckFor`).
 *   3. World-Space Domain Underlay (`drawWorldDomainUnderlay`):
 *      Rendered ABOVE the courtyard map background and BELOW all players, online coworkers,
 *      pets, and cameos — so when Infinite Void or any Domain covers the courtyard,
 *      every colleague in the multiplayer courtyard STILL clearly sees each other!
 *   4. Live Multiplayer Co-op Broadcast (`POST/GET /api/oasis/courtyard_ult`):
 *      When any colleague triggers an ultimate in a courtyard, all other online colleagues
 *      in that same country courtyard see the character transform & cast the Domain live!
 * ============================================================================ */
(function (global) {
  'use strict';

  const MODULE_VERSION = '32.6';
  const ASSET_VER = '32.5';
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

  const CAMEO_ROSTER = Object.freeze({
    jp: Object.freeze([
      {
        id: 'jp_gojo',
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
        ultimateType: 'gojo_void',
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
        ultimateType: 'jotaro_timestop',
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
        ultimateBanner: '六 道 仙 法 · 螺 旋 手 裏 剣 ！',
        ultimateSub: 'KURAMA SIX PATHS · 九喇嘛金身觉醒 + 求道玉螺旋手里剑！',
        ultimateSubEn: 'KURAMA SIX PATHS · Golden Chakra Mode & Giant Rasenshuriken!',
        ultimateSubJa: '六道仙人モード・九喇嘛チャクラ覚醒＋超大玉螺旋手裏剣！',
        ultimateType: 'naruto_rasen',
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
        ultimateType: 'luffy_gear5',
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
    ]),

    us: Object.freeze([
      {
        id: 'us_ironman',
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
        ultimateName: '纳米战甲合体 · 方舟聚能炮全开',
        ultimateNameEn: 'Mark LXXXV Nano-Armor: 400% Unibeam',
        ultimateNameJa: 'ナノテク装着・アーク・ユニビーム全開',
        ultimateBanner: 'I AM IRON MAN · UNIBEAM 400%!',
        ultimateSub: 'MARK LXXXV · 面甲闭合纳米浮游炮展开，方舟聚能光束横贯全场！',
        ultimateSubEn: 'MARK LXXXV · Nano-wings deployed & 400% Arc Reactor Unibeam!',
        ultimateSubJa: 'マーク85装着・ナノウイング展開＆400%ユニビーム照射！',
        ultimateType: 'ironman_unibeam',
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
        ultimateType: 'terminator_scan',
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
        ultimateType: 'bond_gunbarrel',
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
        ultimateType: 'indy_relic',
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
    ]),

    cn: Object.freeze([
      {
        id: 'cn_wukong',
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
        ultimateType: 'wukong_staff',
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
        ultimateType: 'nezha_lotus',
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
        ultimateType: 'laozi_taiji',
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
        ultimateType: 'libai_swords',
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
    ]),

    sg: Object.freeze([
      {
        id: 'sg_jjlin',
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
        ultimateType: 'jjlin_concert',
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
        ultimateType: 'merlion_rainbow',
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
        ultimateType: 'nyonya_bloom',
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
        ultimateType: 'kopi_tarik',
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
  // Preloaded Image caches (normal + awakened ultimate sprites)
  const spriteImgCache = Object.create(null);
  const ultSpriteImgCache = Object.create(null);
  const sfxAudioCache = Object.create(null);

  // Dialogue state
  let modalOpen = false;
  let activeWing = 'jp';
  let activeCameo = null;
  let chatHistory = [];

  // Active Courtyard Ultimate state (rendered inside scene_engine world underlay + cut-in banner!)
  let ultState = null;
  let activeSfxAudio = null;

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
    // Normal live gameplay (no explicit dateKeyOpt): return country's signature default hero!
    if (dateKeyOpt === undefined || dateKeyOpt === null || dateKeyOpt === '') {
      const defId = DEFAULT_CAMEO_BY_WING[w];
      if (defId && CAMEO_BY_ID[defId]) return CAMEO_BY_ID[defId];
      return list[0];
    }
    // Explicit dateKeyOpt passed (deterministic calendar roll): cycle non-repeating by date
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

  function getSpriteImage(cameoId) {
    const c = CAMEO_BY_ID[cameoId];
    if (!c) return null;
    if (spriteImgCache[cameoId]) return spriteImgCache[cameoId];
    if (typeof Image === 'undefined') return null;
    const img = new Image();
    img.decoding = 'async';
    img.src = c.sprite;
    spriteImgCache[cameoId] = img;
    return img;
  }

  function getAwakenedSpriteImage(cameoId) {
    const c = CAMEO_BY_ID[cameoId];
    if (!c || !c.ultSprite) return null;
    if (ultSpriteImgCache[cameoId]) return ultSpriteImgCache[cameoId];
    if (typeof Image === 'undefined') return null;
    const img = new Image();
    img.decoding = 'async';
    img.src = c.ultSprite;
    ultSpriteImgCache[cameoId] = img;
    return img;
  }

  function warmCameoAssets(cameoId) {
    if (!cameoId || !CAMEO_BY_ID[cameoId]) return;
    getSpriteImage(cameoId);
    getAwakenedSpriteImage(cameoId);
    if (typeof Audio !== 'undefined' && !sfxAudioCache[cameoId]) {
      try {
        const a = new Audio();
        a.preload = 'metadata';
        a.src = CAMEO_BY_ID[cameoId].sfx;
        sfxAudioCache[cameoId] = a;
      } catch (_) {}
    }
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
  // Real Downloaded Original Anime/Movie/Cultural MP3 SFX Player
  // ==========================================================================
  function playUltimateSfx(cameo) {
    if (!cameo) return;
    try {
      if (global.OasisBgmEngine && typeof global.OasisBgmEngine.duckFor === 'function') {
        global.OasisBgmEngine.duckFor(7500);
      }
      if (activeSfxAudio) {
        try {
          activeSfxAudio.pause();
          activeSfxAudio.currentTime = 0;
        } catch (_) {}
        activeSfxAudio = null;
      }
      if (typeof Audio !== 'undefined' && cameo.sfx) {
        const audio = sfxAudioCache[cameo.id] || new Audio(cameo.sfx);
        sfxAudioCache[cameo.id] = audio;
        audio.volume = 0.84;
        try { audio.currentTime = 0; } catch (_) {}
        activeSfxAudio = audio;
        const p = audio.play();
        if (p && typeof p.catch === 'function') {
          p.catch(() => {});
        }
      }
    } catch (_) {}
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
    // Sync courtyard visitor sprite to the exact character summoned by the coworker!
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

    // Ensure any legacy full-screen blocker canvas from older sessions is purged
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
  // Crisp Stepped Pixel Drawing Primitives (`imageSmoothingEnabled = false`)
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

  // Stepped pixel lightning ray between two world coordinates (organic radial forks!)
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
      // Interpolate 4 pixel blocks per segment for continuous stepped bolt
      for (let k = 0; k < 4; k++) {
        const u = k / 4;
        const bx = Math.round((px + (nx - px) * u) / 6) * 6;
        const by = Math.round((py + (ny - py) * u) / 6) * 6;
        pxRect(ctx, bx - thickness / 2 - 2, by - thickness / 2 - 2, thickness + 4, thickness + 4, outerCol);
        pxRect(ctx, bx - thickness / 2 + 1, by - thickness / 2 + 1, Math.max(4, thickness - 2), Math.max(4, thickness - 2), innerCol);
      }
      // Fork branch midway!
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

  // Crisp glowing foot-ring under self player & every online coworker so multiplayer teammates stand out clearly inside any dark Domain!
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

  // ==========================================================================
  // WORLD-SPACE DOMAIN EXPANSION UNDERLAY (`0..MAP_W`, `0..MAP_H`)
  // Drawn ABOVE courtyard floor/sky, BELOW all players, online coworkers & cameos!
  // ==========================================================================
  function drawWorldDomainUnderlay(ctx, MAP_W, MAP_H, ctMeta, player, courtyardPeers) {
    if (!isUltimateActive()) return;
    const curWing = normalizeWing(ctMeta && ctMeta.id ? ctMeta.id : 'cn');
    if (ultState.wing !== curWing) return;

    const t = (Date.now() - ultState.startedAtMs) / 1000;
    const dur = ultState.duration;
    const fadeOut = t > dur - 0.85 ? Math.max(0, (dur - t) / 0.85) : 1;
    const { cameo, particles } = ultState;
    const cp = (ctMeta && ctMeta.cameoPos) || ultState.origin || { x: 0.44, y: 0.66 };
    const cx = Math.round(cp.x * MAP_W);
    const cy = Math.round(cp.y * MAP_H);
    // Emitter point at awakened sprite chest / fingertips
    const fx = cx;
    const fy = cy - 58;
    const maxWorldR = Math.hypot(MAP_W, MAP_H);
    const type = cameo.ultimateType;

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.globalAlpha = fadeOut;

    // ------------------------------------------------------------------------
    // 1. GOJO SATORU — 领域展开 · 无量空处 (Black fingertip burst -> Full Void Cosmos!)
    // ------------------------------------------------------------------------
    if (type === 'gojo_void') {
      const handX = fx - 10;
      const handY = fy - 6;

      if (t < 2.15) {
        // Phase 1 (0..2.15s, synced 1:1 to Nakamura Yuichi's 「領域展開……無量空処」):
        // Pitch-black cursed energy + Six-Eyes cyan arcs gather & erupt from Gojo's crossed fingertips!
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
        // Phase 2 (2.15..7.4s, synced 1:1 to the Domain Barrier Boom):
        // Infinite Void swallows the entire courtyard background while keeping all players visible on top!
        const p2 = Math.min(1, (t - 2.15) / 0.45);
        const expandR = 285 + p2 * p2 * maxWorldR;
        if (p2 < 0.98) {
          drawPixelDisc(ctx, handX, handY, expandR, 14, '#04050C');
          drawPixelRing(ctx, handX, handY, expandR + 10, 12, 12, '#38BDF8');
          drawPixelRing(ctx, handX, handY, expandR + 26, 14, 8, '#FFFFFF');
        } else {
          pxRect(ctx, 0, 0, MAP_W, MAP_H, '#04050C');
        }

        // Giant Infinite Void Black-Hole Eye & Cosmic Information Streams centered behind Gojo!
        const vcx = cx + 90;
        const vcy = cy - 110;
        const voidAlpha = Math.min(1, Math.max(0, (t - 2.28) / 0.38));
        if (voidAlpha > 0.02) {
          ctx.save();
          ctx.globalAlpha = fadeOut * voidAlpha;
          // Subtle cosmic nebula bands
          drawPixelDisc(ctx, vcx, vcy, 440, 16, 'rgba(15, 28, 68, 0.42)');
          drawPixelDisc(ctx, vcx, vcy, 290, 14, 'rgba(30, 58, 138, 0.35)');

          // 64 crisp radiating Infinite Void information speed-lines
          for (let i = 0; i < 64; i++) {
            const a = (i / 64) * Math.PI * 2 + t * 0.14;
            const rStart = 128 + ((i * 37 + Math.floor(t * 260)) % 140);
            const rLen = 90 + (i % 5) * 52;
            const col = i % 4 === 0 ? '#FFFFFF' : (i % 2 === 0 ? '#38BDF8' : '#6366F1');
            for (let s = 0; s < 12; s++) {
              const rr = rStart + (rLen * s) / 12;
              const bx = Math.round((vcx + Math.cos(a) * rr) / 8) * 8;
              const by = Math.round((vcy + Math.sin(a) * rr) / 8) * 8;
              pxRect(ctx, bx, by, 8, 8, col);
            }
          }

          // Pure black Event Horizon + blazing white-cyan accretion ring!
          drawPixelDisc(ctx, vcx, vcy, 118, 8, '#000000');
          drawPixelRing(ctx, vcx, vcy, 122, 8, 10, '#FFFFFF');
          drawPixelRing(ctx, vcx, vcy, 136, 8, 8, '#38BDF8');
          drawPixelRing(ctx, vcx, vcy, 198 + Math.sin(t * 4.5) * 8, 10, 6, '#60A5FA');
          drawPixelRing(ctx, vcx, vcy, 310 + Math.cos(t * 3.2) * 10, 12, 6, '#818CF8');

          // Infinite Void pixel starfield across the entire courtyard
          particles.forEach((pt, idx) => {
            const px = Math.round((((pt.rx * MAP_W + Math.cos(pt.ang) * t * 48) % MAP_W) + MAP_W) % MAP_W / 8) * 8;
            const py = Math.round((((pt.ry * MAP_H + Math.sin(pt.ang) * t * 48) % MAP_H) + MAP_H) % MAP_H / 8) * 8;
            pxRect(ctx, px, py, pt.size + 2, pt.size + 2, idx % 3 === 0 ? '#FFFFFF' : (idx % 3 === 1 ? '#38BDF8' : '#C4B5FD'));
          });
          ctx.restore();
        }

        // Ensure self player & every online coworker have luminous Six-Eyes cyan foot halos inside the dark Void!
        drawMultiplayerVisibilityHalos(ctx, MAP_W, MAP_H, player, courtyardPeers, '#38BDF8', 'rgba(56, 189, 248, 0.24)', t);
      }
    }

    // ------------------------------------------------------------------------
    // 2. LUFFY GEAR 5 — 太阳神尼卡觉醒 (Rubberized Floor + Joyboy Clouds + Black-Red Haki Bolts!)
    // ------------------------------------------------------------------------
    else if (type === 'luffy_gear5') {
      //Canon Onigashima twilight-violet sky tint (courtyard bridges/trees still visible underneath!)
      pxRect(ctx, 0, 0, MAP_W, MAP_H, 'rgba(34, 14, 58, 0.62)');

      // Bouncy Rubberized Courtyard Ground Rings pulsing to Drums of Liberation ("咚咚哒哒")!
      const drumBeat = Math.abs(Math.sin(t * 7.2));
      for (let ring = 1; ring <= 5; ring++) {
        const baseR = ((t * 190 + ring * 130) % 680) + 40;
        const col = ring % 2 === 0 ? '#FFFBEB' : '#FDE047';
        drawPixelRing(ctx, cx, cy + 8, baseR, 10, ring === 1 ? 10 : 8, col, 0.56);
      }
      drawPixelDisc(ctx, cx, cy + 6, 130 + drumBeat * 36, 10, 'rgba(255, 255, 255, 0.26)', 0.55);

      // Billowing pure-white Sun God Nika Joyboy cloud puffs orbiting courtyard & Luffy!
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

      // 10 Organic Radial Branching Black-and-Crimson Conqueror's Haki Lightning Bolts!
      // (100% Canon One Piece Wano/Egghead Black-Red Haki — ZERO vertical yellow lines!)
      const boltSeed = Math.floor(t * 14);
      for (let k = 0; k < 10; k++) {
        const ang = (k / 10) * Math.PI * 2 + Math.sin(boltSeed * 0.7 + k) * 0.22;
        const len = 260 + ((k * 79 + boltSeed * 31) % 280);
        drawPixelLightningRay(ctx, fx, fy, ang, len, boltSeed + k * 13, '#EF4444', '#09090B', 8);
      }

      // Floating Joyboy Heartbeat Sparks ("ドンドットット!")
      particles.forEach((pt, idx) => {
        if (idx % 2 !== 0) return;
        const dist = 60 + ((t * 210 + idx * 19) % 560);
        const sx = Math.round((fx + Math.cos(pt.ang) * dist) / 8) * 8;
        const sy = Math.round((fy + Math.sin(pt.ang) * dist * 0.72) / 8) * 8;
        pxRect(ctx, sx, sy, pt.size + 4, pt.size + 4, idx % 4 === 0 ? '#EF4444' : (idx % 4 === 2 ? '#FDE047' : '#FFFFFF'));
      });

      drawMultiplayerVisibilityHalos(ctx, MAP_W, MAP_H, player, courtyardPeers, '#FFFFFF', 'rgba(254, 240, 138, 0.28)', t);
    }

    // ------------------------------------------------------------------------
    // 3. JOTARO KUJO — 白金之星 · THE WORLD (Negative Time-Stop Dome + Giant Frozen Clock + ORA!)
    // ------------------------------------------------------------------------
    else if (type === 'jotaro_timestop') {
      const p = Math.min(1, t / 0.65);
      drawPixelDisc(ctx, cx, cy - 20, p * maxWorldR, 16, 'rgba(28, 14, 64, 0.74)');
      drawPixelRing(ctx, cx, cy - 20, p * maxWorldR, 12, 12, '#C084FC');
      drawPixelRing(ctx, cx, cy - 20, Math.max(40, (t * 360) % 620), 10, 8, '#2DD4BF', 0.62);

      // Giant 12-Hour Pixel Clock Face frozen on the courtyard ground!
      const clkR = 310;
      drawPixelRing(ctx, cx, cy + 6, clkR, 10, 10, '#FDE047', 0.58);
      drawPixelRing(ctx, cx, cy + 6, clkR - 26, 10, 6, '#A855F7', 0.58);
      for (let h = 0; h < 12; h++) {
        const ha = (h / 12) * Math.PI * 2 - Math.PI / 2;
        const tx = Math.round((cx + Math.cos(ha) * (clkR - 12)) / 8) * 8;
        const ty = Math.round((cy + 6 + Math.sin(ha) * (clkR - 12) * 0.58) / 8) * 8;
        pxRect(ctx, tx - 8, ty - 8, 16, 16, h % 3 === 0 ? '#FFFFFF' : '#FDE047');
      }
      // Minute & Hour Hands (tick rapidly until t=1.1s, then SNAP FROZEN!)
      const handTime = t < 1.1 ? t * 8 : 8.8;
      for (let s = 0; s < 16; s++) {
        const r1 = s * 16;
        pxRect(ctx, cx + Math.cos(handTime) * r1, cy + 6 + Math.sin(handTime) * r1 * 0.58, 10, 10, '#FDE047');
        if (s < 11) {
          pxRect(ctx, cx + Math.cos(handTime * 0.25) * r1, cy + 6 + Math.sin(handTime * 0.25) * r1 * 0.58, 12, 12, '#38BDF8');
        }
      }

      // Star Platinum ORA-ORA Pixel Fist Flurry & Katakana!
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
    // 4. NARUTO — 六道九尾 · 超大玉螺旋手里剑 (Kurama Golden Aura + 4-Blade Rasenshuriken + Gudodama!)
    // ------------------------------------------------------------------------
    else if (type === 'naruto_rasen') {
      pxRect(ctx, 0, 0, MAP_W, MAP_H, 'rgba(12, 26, 46, 0.58)');
      // Golden Six-Paths Kurama ground seal rings
      drawPixelRing(ctx, cx, cy + 8, 220 + Math.sin(t * 6) * 14, 10, 10, '#F59E0B', 0.55);
      drawPixelRing(ctx, cx, cy + 8, 360 + Math.cos(t * 5) * 16, 12, 8, '#FDE047', 0.55);

      // Giant spinning 4-Curved-Blade Wind Rasenshuriken!
      const shurikenY = cy - 30;
      for (let b = 0; b < 4; b++) {
        const baseA = t * 10.5 + (b * Math.PI) / 2;
        for (let s = 1; s <= 26; s++) {
          const dist = s * 15;
          const curveA = baseA - s * 0.055;
          const bx = Math.round((cx + Math.cos(curveA) * dist) / 8) * 8;
          const by = Math.round((shurikenY + Math.sin(curveA) * dist * 0.65) / 8) * 8;
          const sz = Math.max(8, 26 - Math.floor(s * 0.65));
          pxRect(ctx, bx - sz / 2, by - sz / 2, sz, sz, s < 8 ? '#FFFFFF' : (s % 2 === 0 ? '#38BDF8' : '#BAE6FD'));
        }
      }
      drawPixelDisc(ctx, cx, shurikenY, 64, 8, '#38BDF8');
      drawPixelDisc(ctx, cx, shurikenY, 38, 6, '#FFFFFF');

      // 6 Orbiting Black Truth-Seeking Orbs (求道玉) with golden rims!
      for (let g = 0; g < 6; g++) {
        const ga = (g / 6) * Math.PI * 2 - t * 2.6;
        const gx = cx + Math.cos(ga) * 155;
        const gy = cy - 48 + Math.sin(ga) * 86;
        drawPixelDisc(ctx, gx, gy, 18, 4, '#FDE047');
        drawPixelDisc(ctx, gx, gy, 13, 4, '#09090B');
      }
      drawMultiplayerVisibilityHalos(ctx, MAP_W, MAP_H, player, courtyardPeers, '#FDE047', 'rgba(249, 115, 22, 0.25)', t);
    }

    // ------------------------------------------------------------------------
    // 5. TERMINATOR T-800 — Cyberdyne Crimson Tactical Grid + Ally Protection Lock!
    // ------------------------------------------------------------------------
    else if (type === 'terminator_scan') {
      pxRect(ctx, 0, 0, MAP_W, MAP_H, 'rgba(115, 14, 18, 0.56)');
      // Perspective tactical grid across courtyard floor
      for (let y = 0; y < MAP_H; y += 48) {
        pxRect(ctx, 0, y, MAP_W, 3, 'rgba(252, 165, 165, 0.22)');
      }
      for (let x = 0; x < MAP_W; x += 64) {
        pxRect(ctx, x, 0, 3, MAP_H, 'rgba(252, 165, 165, 0.18)');
      }
      const scanY = Math.round(((t * 420) % MAP_H) / 8) * 8;
      pxRect(ctx, 0, scanY, MAP_W, 10, 'rgba(254, 240, 138, 0.78)');

      // Giant locking HUD reticle centered on T-800
      drawPixelRing(ctx, cx, cy - 20, 190 + Math.sin(t * 7) * 10, 8, 8, '#EF4444');
      drawPixelRing(ctx, cx, cy - 20, 140, 8, 6, '#FEF08A');
      pxRect(ctx, cx - 230, cy - 22, 460, 4, '#FCA5A5');
      pxRect(ctx, cx - 2, cy - 250, 4, 460, '#FCA5A5');

      // Green `[ALLY PROTECTED]` tactical brackets around self & every online coworker!
      drawMultiplayerVisibilityHalos(ctx, MAP_W, MAP_H, player, courtyardPeers, '#4ADE80', 'rgba(34, 197, 94, 0.28)', t);
    }

    // ------------------------------------------------------------------------
    // 6. JAMES BOND 007 — Spiraling Rifled Gunbarrel Grooves + Golden Spotlight
    // ------------------------------------------------------------------------
    else if (type === 'bond_gunbarrel') {
      pxRect(ctx, 0, 0, MAP_W, MAP_H, 'rgba(10, 12, 20, 0.72)');
      // Golden spotlight tracking onto 007
      const spotX = t < 1.3 ? MAP_W * 0.2 + (cx - MAP_W * 0.2) * (t / 1.3) : cx;
      const spotY = cy - 32;
      drawPixelDisc(ctx, spotX, spotY, 195, 10, 'rgba(254, 243, 199, 0.28)');
      drawPixelRing(ctx, spotX, spotY, 200, 8, 10, '#F59E0B');
      drawPixelRing(ctx, spotX, spotY, 224, 10, 6, '#FFFFFF');

      // 10 Spiraling Gunbarrel Rifling Grooves radiating across the courtyard!
      for (let g = 0; g < 10; g++) {
        const baseA = (g / 10) * Math.PI * 2 + t * 0.55;
        for (let r = 215; r < 760; r += 20) {
          const spiralA = baseA + (r - 215) * 0.0038;
          const gx = Math.round((spotX + Math.cos(spiralA) * r) / 10) * 10;
          const gy = Math.round((spotY + Math.sin(spiralA) * r) / 10) * 10;
          pxRect(ctx, gx, gy, 12, 12, g % 2 === 0 ? '#94A3B8' : '#F59E0B');
        }
      }
      drawMultiplayerVisibilityHalos(ctx, MAP_W, MAP_H, player, courtyardPeers, '#F59E0B', 'rgba(245, 158, 11, 0.26)', t);
    }

    // ------------------------------------------------------------------------
    // 7. INDIANA JONES — Ancient Golden Sun-Temple Glyphs + Cracking Bullwhip
    // ------------------------------------------------------------------------
    else if (type === 'indy_relic') {
      pxRect(ctx, 0, 0, MAP_W, MAP_H, 'rgba(42, 24, 6, 0.52)');
      // Rotating Mayan/Ark golden temple rings on courtyard ground
      drawPixelRing(ctx, cx, cy + 4, 160, 8, 10, '#FDE047', 0.58);
      drawPixelRing(ctx, cx, cy + 4, 280, 10, 10, '#D97706', 0.58);
      drawPixelRing(ctx, cx, cy + 4, 390, 12, 8, '#F59E0B', 0.58);
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * Math.PI * 2 + t * 0.8;
        const rx = cx + Math.cos(a) * 220;
        const ry = cy + 4 + Math.sin(a) * 220 * 0.58;
        pxRect(ctx, rx - 8, ry - 8, 16, 16, '#FEF08A');
      }
      // Cracking golden bullwhip arc
      for (let s = 0; s < 44; s++) {
        const u = s / 44;
        const wx = fx + u * 480 - 120;
        const wy = fy - Math.sin(u * Math.PI * 2.2 + t * 14) * (70 * u);
        pxRect(ctx, wx, wy, 12, 12, s > 38 ? '#FFFFFF' : (s % 2 === 0 ? '#FDE047' : '#B45309'));
      }
      drawMultiplayerVisibilityHalos(ctx, MAP_W, MAP_H, player, courtyardPeers, '#FDE047', 'rgba(217, 119, 6, 0.26)', t);
    }

    // ------------------------------------------------------------------------
    // 8. IRON MAN — Mark LXXXV Nano-Wings HUD + Colossal Cyan Unibeam!
    // ------------------------------------------------------------------------
    else if (type === 'ironman_unibeam') {
      pxRect(ctx, 0, 0, MAP_W, MAP_H, 'rgba(8, 22, 42, 0.58)');
      // Rotating J.A.R.V.I.S. holographic cyan-gold rings
      drawPixelRing(ctx, cx, cy, 130 + Math.sin(t * 10) * 8, 8, 8, '#22D3EE', 0.6);
      drawPixelRing(ctx, cx, cy, 230, 10, 6, '#F59E0B', 0.6);
      // 6 Floating Nano-Repulsor Funnel Nodes around Iron Man
      for (let n = 0; n < 6; n++) {
        const na = (n / 6) * Math.PI * 2 + t * 2.4;
        const nx = fx + Math.cos(na) * 140;
        const ny = fy + Math.sin(na) * 85;
        drawPixelDisc(ctx, nx, ny, 18, 4, '#DC2626');
        drawPixelDisc(ctx, nx, ny, 10, 4, '#67E8F9');
      }
      // Blazing Full-Power Unibeam Cannon sweeping across courtyard!
      if (t > 0.45) {
        const bw = Math.min(MAP_W, (t - 0.45) * MAP_W * 2.4);
        const bh = 82 + Math.sin(t * 26) * 14;
        pxRect(ctx, 0, fy - bh / 2 - 14, bw, bh + 28, 'rgba(2, 132, 199, 0.72)');
        pxRect(ctx, 0, fy - bh / 2, bw, bh, '#38BDF8');
        pxRect(ctx, 0, fy - bh / 4, bw, bh / 2, '#FFFFFF');
      }
      drawMultiplayerVisibilityHalos(ctx, MAP_W, MAP_H, player, courtyardPeers, '#38BDF8', 'rgba(6, 182, 212, 0.28)', t);
    }

    // ------------------------------------------------------------------------
    // 9. SUN WUKONG — Golden Somersault Cloud Sea + Colossal Ruyi Jingu Bang!
    // ------------------------------------------------------------------------
    else if (type === 'wukong_staff') {
      pxRect(ctx, 0, 0, MAP_W, MAP_H, 'rgba(38, 18, 6, 0.50)');
      // Rolling Golden Somersault Clouds across courtyard
      for (let i = 0; i < 22; i++) {
        const clx = ((i * 137 + t * 150) % (MAP_W + 160)) - 80;
        const cly = cy + 60 + ((i * 53) % 210) - 100;
        drawPixelDisc(ctx, clx, cly, 38, 8, 'rgba(245, 158, 11, 0.48)');
        drawPixelDisc(ctx, clx + 18, cly - 8, 28, 8, 'rgba(254, 240, 138, 0.55)');
      }
      // Colossal Sky-Piercing Ruyi Jingu Bang (`如意金箍棒`) Pillar right behind Wukong!
      const dropP = Math.min(1, t / 0.55);
      const staffBottom = Math.round((cy - 24) * dropP);
      const staffW = 92;
      const sx = Math.round((cx + 96 - staffW / 2) / 8) * 8;
      pxRect(ctx, sx - 8, 0, staffW + 16, staffBottom, '#1C1714');
      pxRect(ctx, sx, 0, staffW, staffBottom, '#B91C1C');
      pxRect(ctx, sx + 14, 0, 20, staffBottom, '#EF4444');
      // Ornate Golden Hoop Bands at base & upper shaft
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
    // 10. NEZHA — Three-Heads Six-Arms + 12-Petal Sacred Fire Lotus & Huntian Ling!
    // ------------------------------------------------------------------------
    else if (type === 'nezha_lotus') {
      pxRect(ctx, 0, 0, MAP_W, MAP_H, 'rgba(46, 10, 12, 0.52)');
      // Giant Blooming 12-Petal Crimson-Gold Fire Lotus Mandala under Nezha!
      for (let pIdx = 0; pIdx < 12; pIdx++) {
        const a = (pIdx / 12) * Math.PI * 2 + t * 1.65;
        for (let d = 36; d <= 340; d += 18) {
          const spread = Math.sin((d / 340) * Math.PI) * 0.16;
          for (const side of [-1, 0, 1]) {
            const px = Math.round((cx + Math.cos(a + side * spread) * d) / 8) * 8;
            const py = Math.round((cy + 6 + Math.sin(a + side * spread) * d * 0.58) / 8) * 8;
            pxRect(ctx, px, py, 14, 14, d > 240 ? '#FEF08A' : (d > 130 ? '#F97316' : '#DC2626'));
          }
        }
      }
      // Flowing Crimson Huntian Ling (`混天绫`) Silk Ribbons across courtyard!
      for (let x = 0; x < MAP_W; x += 14) {
        const y1 = Math.round((cy - 90 + Math.sin(x * 0.012 + t * 7.5) * 95) / 8) * 8;
        const y2 = Math.round((cy + 70 + Math.cos(x * 0.012 - t * 6.5) * 85) / 8) * 8;
        pxRect(ctx, x, y1, 16, 14, '#EF4444');
        pxRect(ctx, x, y1 + 4, 16, 6, '#FDE047');
        pxRect(ctx, x, y2, 16, 12, '#DC2626');
      }
      drawMultiplayerVisibilityHalos(ctx, MAP_W, MAP_H, player, courtyardPeers, '#F97316', 'rgba(239, 68, 68, 0.28)', t);
    }

    // ------------------------------------------------------------------------
    // 11. LAOZI — 紫气东来三万里 + Rotating Pixel Yin-Yang Taiji & 8 Bagua Trigrams!
    // ------------------------------------------------------------------------
    else if (type === 'laozi_taiji') {
      pxRect(ctx, 0, 0, MAP_W, MAP_H, 'rgba(28, 18, 52, 0.58)');
      const tcx = cx;
      const tcy = cy + 6;
      // Flowing Eastern Purple Clouds (`紫气东来`)
      for (let i = 0; i < 18; i++) {
        const px = MAP_W - (((i * 150 + t * 170) % (MAP_W + 200)) - 100);
        const py = 120 + ((i * 77) % (MAP_H - 220));
        drawPixelDisc(ctx, px, py, 44, 10, 'rgba(168, 85, 247, 0.32)');
      }
      // Giant Rotating Bagua Outer Ring + 8 Authentic 3-Line Trigrams!
      drawPixelRing(ctx, tcx, tcy, 330, 10, 10, '#C084FC', 0.58);
      drawPixelRing(ctx, tcx, tcy, 250, 10, 8, '#FDE047', 0.58);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + t * 0.75;
        const gx = Math.round((tcx + Math.cos(a) * 290) / 8) * 8;
        const gy = Math.round((tcy + Math.sin(a) * 290 * 0.58) / 8) * 8;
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
      // Rotating Yin-Yang Taiji Core
      const rot = t * 1.8;
      drawPixelDisc(ctx, tcx, tcy, 150, 8, '#1E1B4B', 0.58);
      drawPixelDisc(ctx, tcx + Math.cos(rot) * 68, tcy + Math.sin(rot) * 68 * 0.58, 72, 8, '#FFFBEB', 0.58);
      drawPixelDisc(ctx, tcx - Math.cos(rot) * 68, tcy - Math.sin(rot) * 68 * 0.58, 72, 8, '#0F172A', 0.58);
      drawPixelDisc(ctx, tcx + Math.cos(rot) * 68, tcy + Math.sin(rot) * 68 * 0.58, 22, 6, '#0F172A', 0.58);
      drawPixelDisc(ctx, tcx - Math.cos(rot) * 68, tcy - Math.sin(rot) * 68 * 0.58, 22, 6, '#FFFBEB', 0.58);
      drawMultiplayerVisibilityHalos(ctx, MAP_W, MAP_H, player, courtyardPeers, '#E9D5FF', 'rgba(192, 132, 252, 0.28)', t);
    }

    // ------------------------------------------------------------------------
    // 12. LI BAI — 青莲剑歌 · Full Moon Reflection + 24 Orbiting Spirit Swords!
    // ------------------------------------------------------------------------
    else if (type === 'libai_swords') {
      pxRect(ctx, 0, 0, MAP_W, MAP_H, 'rgba(8, 24, 44, 0.58)');
      // Luminous Full Moon high in courtyard sky + Cyan Green-Lotus floor ring
      drawPixelDisc(ctx, cx + 180, 175, 115, 8, '#FEF9C3');
      drawPixelRing(ctx, cx + 180, 175, 130, 8, 6, '#38BDF8');
      drawPixelRing(ctx, cx, cy + 8, 260, 10, 8, '#2DD4BF', 0.56);
      drawPixelRing(ctx, cx, cy + 8, 170, 8, 6, '#BAE6FD', 0.56);

      // 24 Cyan-White Immortal Spirit Swords orbiting & diving in formation!
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2 + t * 2.8;
        const rad = 210 + (i % 3) * 85;
        const sx = Math.round((cx + Math.cos(a) * rad) / 6) * 6;
        const sy = Math.round((cy - 20 + Math.sin(a) * rad * 0.58) / 6) * 6;
        // Vertical crisp pixel spirit sword (blade + golden guard + pommel)
        pxRect(ctx, sx - 4, sy - 46, 8, 48, '#38BDF8');
        pxRect(ctx, sx - 2, sy - 42, 4, 40, '#FFFFFF');
        pxRect(ctx, sx - 12, sy - 8, 24, 6, '#FDE047');
        pxRect(ctx, sx - 3, sy - 2, 6, 10, '#92400E');
      }
      drawMultiplayerVisibilityHalos(ctx, MAP_W, MAP_H, player, courtyardPeers, '#38BDF8', 'rgba(45, 212, 191, 0.28)', t);
    }

    // ------------------------------------------------------------------------
    // 13. JJ LIN — 圣所世界巡回 · Purple Lightstick Ocean + Stadium Lasers!
    // ------------------------------------------------------------------------
    else if (type === 'jjlin_concert') {
      pxRect(ctx, 0, 0, MAP_W, MAP_H, 'rgba(26, 10, 52, 0.62)');
      // Sweeping Purple-Cyan Stadium Laser Cones from top of courtyard
      for (let b = 0; b < 6; b++) {
        const srcX = MAP_W * (0.12 + b * 0.15);
        const sway = Math.sin(t * 2.8 + b * 1.2) * 240;
        const col = b % 2 === 0 ? 'rgba(168, 85, 247, 0.30)' : 'rgba(56, 189, 248, 0.26)';
        for (let y = 0; y < MAP_H; y += 24) {
          const frac = y / MAP_H;
          const bx = Math.round((srcX + sway * frac - 40 * frac) / 10) * 10;
          pxRect(ctx, bx, y, Math.max(16, 96 * frac), 24, col);
        }
      }
      // Sanctuary Purple Lightstick Ocean waving in unison!
      for (let i = 0; i < 64; i++) {
        const lx = 80 + ((i * 97) % (MAP_W - 160));
        const ly = MAP_H * 0.48 + ((i * 67) % Math.floor(MAP_H * 0.46));
        const waveX = Math.round(Math.sin(t * 5.2 + (i % 5) * 0.3) * 12);
        pxRect(ctx, lx + waveX, ly, 6, 22, i % 3 === 0 ? '#E879F9' : '#A855F7');
        pxRect(ctx, lx + waveX, ly - 4, 6, 6, '#FFFFFF');
      }
      drawPixelRing(ctx, cx, cy + 6, 220 + Math.sin(t * 8) * 18, 10, 8, '#C084FC', 0.56);
      drawMultiplayerVisibilityHalos(ctx, MAP_W, MAP_H, player, courtyardPeers, '#E879F9', 'rgba(168, 85, 247, 0.30)', t);
    }

    // ------------------------------------------------------------------------
    // 14. MERLION PRINCE — Marina Bay 7-Color Pixel Rainbow Arch + Emerald Lagoon!
    // ------------------------------------------------------------------------
    else if (type === 'merlion_rainbow') {
      pxRect(ctx, 0, 0, MAP_W, MAP_H, 'rgba(6, 44, 52, 0.46)');
      // Expanding emerald lagoon fountain rings
      for (let r = 1; r <= 4; r++) {
        drawPixelRing(ctx, cx, cy + 8, ((t * 160 + r * 120) % 520) + 40, 10, 8, '#34D399', 0.55);
      }
      // Giant 7-Band Pixel Rainbow Arch spanning across the courtyard!
      const rainbowCols = ['#EF4444', '#F97316', '#FDE047', '#22C55E', '#38BDF8', '#6366F1', '#A855F7'];
      const archCx = Math.round(MAP_W * 0.5);
      const archCy = Math.round(MAP_H * 0.78);
      rainbowCols.forEach((col, ci) => {
        const rad = 460 + ci * 20;
        for (let i = 0; i <= 72; i++) {
          const a = Math.PI + (i / 72) * Math.PI;
          const rx = Math.round((archCx + Math.cos(a) * rad) / 10) * 10;
          const ry = Math.round((archCy + Math.sin(a) * rad * 0.72) / 10) * 10;
          pxRect(ctx, rx, ry, 14, 14, col);
        }
      });
      drawMultiplayerVisibilityHalos(ctx, MAP_W, MAP_H, player, courtyardPeers, '#6EE7B7', 'rgba(16, 185, 129, 0.28)', t);
    }

    // ------------------------------------------------------------------------
    // 15. PERANAKAN NYONYA — Ornate Peranakan Tile Mandala & Orchid Carpet!
    // ------------------------------------------------------------------------
    else if (type === 'nyonya_bloom') {
      pxRect(ctx, 0, 0, MAP_W, MAP_H, 'rgba(8, 42, 42, 0.50)');
      const palette = ['#14B8A6', '#FDE047', '#FB7185', '#38BDF8', '#FFF8EA'];
      for (let ring = 1; ring <= 5; ring++) {
        const rad = ring * 86 + Math.sin(t * 3.5 + ring) * 10;
        const n = ring * 8;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2 + t * (ring % 2 === 0 ? 0.65 : -0.65);
          const tx = Math.round((cx + Math.cos(a) * rad) / 8) * 8;
          const ty = Math.round((cy + 6 + Math.sin(a) * rad * 0.58) / 8) * 8;
          pxRect(ctx, tx - 12, ty - 12, 24, 24, '#1E1B18');
          pxRect(ctx, tx - 10, ty - 10, 20, 20, palette[(i + ring) % palette.length]);
          pxRect(ctx, tx - 4, ty - 4, 8, 8, '#FFF8EA');
        }
      }
      drawMultiplayerVisibilityHalos(ctx, MAP_W, MAP_H, player, courtyardPeers, '#FDE047', 'rgba(20, 184, 166, 0.28)', t);
    }

    // ------------------------------------------------------------------------
    // 16. KOPI UNCLE — Twin High-Arc Golden Teh Tarik Waterfalls + Energized Foam!
    // ------------------------------------------------------------------------
    else {
      pxRect(ctx, 0, 0, MAP_W, MAP_H, 'rgba(46, 24, 8, 0.48)');
      // Creamy golden Teh Tarik foam rings swirling on floor
      drawPixelRing(ctx, cx, cy + 8, 170 + Math.sin(t * 6) * 12, 10, 12, '#FDE68A', 0.56);
      drawPixelRing(ctx, cx, cy + 8, 290 + Math.cos(t * 5) * 14, 10, 10, '#D97706', 0.56);

      // Twin sky-high parabolic golden pixel Teh Tarik streams arcing across courtyard!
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
  // SCREEN-SPACE ANIME CUT-IN NAMEPLATE BANNER (Never covers players in center!)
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
    const bw = Math.max(520, Math.min(820, viewW - 500));
    const bh = 68;
    const bx = Math.max(170, Math.round((viewW - bw) * 0.44));
    const by = 58;

    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    ctx.imageSmoothingEnabled = false;

    // Centered pixel cut-in plaque (never overlaps left guide pill or right courtyard switcher!)
    pxRect(ctx, bx - 4, by - 3, bw + 8, bh + 6, '#1E1B18');
    pxRect(ctx, bx, by, bw, bh, 'rgba(10, 12, 22, 0.92)');
    pxRect(ctx, bx, by, bw, 3, accent);
    pxRect(ctx, bx, by + bh - 3, bw, 3, accent);
    pxRect(ctx, bx, by, 4, bh, accent);
    pxRect(ctx, bx + bw - 4, by, 4, bh, accent);

    // Draw Awakened Pixel Portrait inside the left side of the cut-in plaque!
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
    ctx.font = '900 22px "PingFang SC","Hiragino Sans","Microsoft YaHei",monospace';
    ctx.fillStyle = '#05070E';
    ctx.fillText(cameo.ultimateBanner, textCx + 2, by + 23 + 2, bw - 92);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(cameo.ultimateBanner, textCx, by + 23, bw - 92);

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

  // Backward-compatible alias
  function drawUltimateOverlay(ctx, dt, viewW, viewH) {
    drawScreenCutInBanner(ctx, viewW, viewH, ultState ? ultState.wing : null);
  }

  function forcePumpUltimateFrame() {
    return isUltimateActive();
  }

  // ==========================================================================
  // In-Character Interactive Dialogue Modal (Warm Storybook Parchment)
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
        padding: 16px;
        font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans", sans-serif;
        color: #1E1B18;
      }
      .ocm-cameo-card {
        width: min(680px, 95vw);
        max-height: min(86vh, 760px);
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
        padding: 14px 16px;
        background: #FAF0DC;
        border-bottom: 2.5px solid #1E1B18;
      }
      .ocm-cameo-portrait {
        width: 96px;
        height: 96px;
        flex: 0 0 96px;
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
        width: 88px;
        height: 88px;
        image-rendering: pixelated;
        image-rendering: crisp-edges;
        object-fit: contain;
      }
      .ocm-cameo-meta { flex: 1; min-width: 0; }
      .ocm-cameo-badges { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 5px; }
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
      .ocm-cameo-name { font-size: 20px; font-weight: 900; margin: 0 0 2px; line-height: 1.2; }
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
        padding: 14px 16px;
        display: flex;
        flex-direction: column;
        gap: 10px;
        background: #FFFDF7;
        min-height: 150px;
      }
      .ocm-cameo-msg {
        max-width: 88%;
        padding: 10px 13px;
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
        padding: 12px 16px 14px;
        background: #FFF8EA;
        border-top: 2px solid #1E1B18;
        display: flex;
        flex-direction: column;
        gap: 9px;
      }
      .ocm-cameo-chips {
        display: flex;
        flex-wrap: wrap;
        gap: 7px;
      }
      .ocm-cameo-chip {
        appearance: none;
        padding: 6px 11px;
        border-radius: 11px;
        border: 2px solid #1E1B18;
        box-shadow: 0 2px 0 #1E1B18;
        background: #FFFDF7;
        font-size: 12px;
        font-weight: 800;
        color: #1E1B18;
        cursor: pointer;
      }
      .ocm-cameo-chip.ult {
        background: #FDE047;
        color: #1E1B18;
      }
      .ocm-cameo-chip:hover { transform: translateY(-1px); }
      .ocm-cameo-input-row {
        display: flex;
        gap: 8px;
      }
      .ocm-cameo-input-row input {
        flex: 1;
        padding: 9px 12px;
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
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 8px;
        padding-top: 6px;
        border-top: 1.5px dashed #D6C7B2;
      }
      .ocm-cameo-roster {
        display: flex;
        align-items: center;
        gap: 6px;
        flex-wrap: wrap;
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
  const UNIVERSAL_ULT_RE = /(大招|放招|开大|必杀|必殺技|必殺|領域展開|ultimate|domain\s*expansion|cast\s*ult|special\s*move)/i;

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
    // Strict Zero-PII payload: NO peerId, NO userName, NO email, NO nickname!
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

  function renderChatEntryText(m, lang) {
    if (m && m.i18n && typeof m.i18n === 'object') {
      return m.i18n[lang] || m.i18n.zh || m.text || '';
    }
    return (m && m.text) || '';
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
      : tr('🎲 临时召唤体验中', '🎲 Summoned Cameo', '🎲 召喚体験中', lang);
    const coopBadge = tr('🌐 放大招全庭院联机可见', '🌐 Ultimate Visible to All Peers', '🌐 必殺技は庭園全員に同期表示', lang);
    const placeholderStr = tr(
      `和${dispName}聊两句… 试试输入「放个大招」（院内同事同步可见）！`,
      `Chat with ${dispName}... Try typing "ultimate" (synced live to courtyard peers)!`,
      `${dispName}と話そう…「必殺技」と入力してみて（庭園の仲間に同期表示）！`,
      lang
    );

    modal.innerHTML = `
      <div class="ocm-cameo-card" role="dialog" aria-modal="true">
        <div class="ocm-cameo-top">
          <div class="ocm-cameo-portrait">
            <img src="${esc(c.sprite)}" alt="${esc(dispName)}" />
          </div>
          <div class="ocm-cameo-meta">
            <div class="ocm-cameo-badges">
              <span class="ocm-cameo-tag">${esc(getCameoOriginTag(c, lang))}</span>
              <span class="ocm-cameo-tag daily">${esc(featuredBadge)}</span>
              <span class="ocm-cameo-tag coop">${esc(coopBadge)}</span>
            </div>
            <h3 class="ocm-cameo-name">${esc(dispName)} ${secondaryName ? `<span style="font-size:13px;color:#78716C;font-weight:700;">${esc(secondaryName)}</span>` : ''}</h3>
            <div class="ocm-cameo-sub">${esc(subLine)}</div>
          </div>
          <button type="button" class="ocm-cameo-close" data-cameo-act="close" title="${esc(tr('关闭', 'Close', '閉じる', lang))}">×</button>
        </div>

        <div class="ocm-cameo-chat" id="ocm-cameo-chat-log">
          ${chatHistory.map(m => `<div class="ocm-cameo-msg ${m.who === 'user' ? 'user' : ('npc' + (m.blocked ? ' blocked' : ''))}">${esc(renderChatEntryText(m, lang))}</div>`).join('')}
        </div>

        <div class="ocm-cameo-actions">
          <div class="ocm-cameo-chips">
            ${(c.quickPrompts || []).map((q, idx) => {
              const qLabel = lang === 'en' ? (q.labelEn || q.label) : (lang === 'ja' ? (q.labelJa || q.label) : q.label);
              return `
                <button type="button" class="ocm-cameo-chip ${q.action === 'ultimate' ? 'ult' : ''}" data-cameo-q="${idx}">${esc(qLabel)}</button>
              `;
            }).join('')}
            ${!claimed ? `<button type="button" class="ocm-cameo-chip" style="background:#DCFCE7;" data-cameo-act="claim">${esc(tr(`🎁 领今日偶遇 +${DAILY_ENCOUNTER_REWARD}✨`, `🎁 Encounter Bonus +${DAILY_ENCOUNTER_REWARD}✨`, `🎁 本日の遭遇報酬 +${DAILY_ENCOUNTER_REWARD}✨`, lang))}</button>` : ''}
            <button type="button" class="ocm-cameo-chip" style="background:#FFEDD5;" data-cameo-act="share-moment">${esc(tr('📸 匿名晒到朋友圈', '📸 Share to Moments', '📸 匿名モーメンツへ共有', lang))}</button>
          </div>

          <form class="ocm-cameo-input-row" id="ocm-cameo-form">
            <input type="text" id="ocm-cameo-input" maxlength="160" placeholder="${esc(placeholderStr)}" autocomplete="off" />
            <button type="submit">${esc(tr('发送', 'Send', '送信', lang))}</button>
          </form>

          <div class="ocm-cameo-footer">
            <div class="ocm-cameo-roster">
              <span style="font-size:11px;font-weight:900;color:#78716C;">${esc(tr('本国图鉴:', 'Roster:', 'キャラ図鑑:', lang))}</span>
              ${list.map(item => `
                <button type="button" class="ocm-cameo-mini ${item.id === c.id ? 'active' : ''}" data-cameo-switch="${esc(item.id)}" title="${esc(getCameoDisplayName(item, lang))}">
                  <img src="${esc(item.sprite)}" alt="${esc(getCameoDisplayName(item, lang))}" />
                  <span>${esc(getCameoShortName(item, lang))}${item.id === officialToday.id ? '★' : ''}</span>
                </button>
              `).join('')}
            </div>
          </div>
        </div>
      </div>
    `;

    const logEl = document.getElementById('ocm-cameo-chat-log');
    if (logEl) logEl.scrollTop = logEl.scrollHeight;
    const formEl = document.getElementById('ocm-cameo-form');
    if (formEl) {
      formEl.addEventListener('submit', e => {
        e.preventDefault();
        const inp = document.getElementById('ocm-cameo-input');
        const txt = inp ? inp.value.trim() : '';
        if (!txt || !activeCameo) return;
        inp.value = '';
        handleUserSay(txt);
      });
    }
  }

  async function handleUserSay(txt) {
    if (!activeCameo) return null;
    const cleanTxt = String(txt || '').trim();
    if (!cleanTxt) return null;
    const targetCameo = activeCameo;
    const targetWing = activeWing;
    const lang = getLang();

    chatHistory.push({ who: 'user', text: cleanTxt });
    let res = generateNpcReply(targetCameo, cleanTxt, lang);

    if (!res.blocked && global.DioramaAI && typeof global.DioramaAI.moderateUgcText === 'function') {
      renderModal();
      try {
        const modRes = await global.DioramaAI.moderateUgcText(cleanTxt, '后花园彩蛋对话');
        if (modRes && modRes.allowed === false) {
          res = {
            text: getGuardrailReply(getLang()),
            triggerUlt: false,
            blocked: true,
            i18n: CAMEO_GUARDRAIL_I18N,
          };
        }
      } catch (_) {}
    }

    const replyText = String(res.text || '');
    const blocked = Boolean(res.blocked);
    chatHistory.push({ who: 'npc', text: replyText, blocked, i18n: res.i18n || null });
    renderModal();

    postCameoChatAuditLog({
      wing: targetWing,
      cameo: targetCameo,
      userText: cleanTxt,
      npcReply: replyText,
      blocked,
    });

    if (!blocked && res.triggerUlt) {
      const pos = getOriginForWing(targetWing);
      setTimeout(() => {
        triggerUltimate(targetCameo, pos);
      }, 160);
    }
    return { text: replyText, blocked, triggerUlt: Boolean(!blocked && res.triggerUlt) };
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
    modal.addEventListener('click', e => {
      e.stopPropagation();
      if (e.target === modal) {
        closeDialogue();
        return;
      }
      const sw = e.target.closest && e.target.closest('[data-cameo-switch]');
      if (sw) {
        const nextId = sw.getAttribute('data-cameo-switch');
        const nextC = setPreviewCameo(activeWing, nextId);
        activeCameo = nextC;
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
          renderModal();
          postCameoChatAuditLog({
            wing: targetWing,
            cameo: targetCameo,
            userText: qLabelI18n[lang] || q.label,
            npcReply: res.text,
            blocked: false,
          });
          setTimeout(() => {
            triggerUltimate(targetCameo, getOriginForWing(targetWing));
          }, 160);
        } else {
          const qReplyI18n = {
            zh: q.reply || '',
            en: q.replyEn || q.reply || '',
            ja: q.replyJa || q.reply || '',
          };
          const qReplyTxt = qReplyI18n[lang] || q.reply || '';
          chatHistory.push({ who: 'user', text: qLabelI18n[lang] || q.label, i18n: qLabelI18n });
          chatHistory.push({ who: 'npc', text: qReplyTxt, blocked: false, i18n: qReplyI18n });
          renderModal();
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
            `今天在后花园偶遇了像素主打彩蛋【${dispName}】！还现场开启了原著觉醒「${ultName}」大招，院子里的同事全都看到了 ✨🔥`,
            `Met featured pixel cameo [${dispName}] in the Courtyard today and unleashed "${ultName}" live for everyone in the garden! ✨🔥`,
            `今日、裏庭で目玉ドット絵ゲスト【${dispName}】に遭遇！覚醒必殺「${ultName}」を発動して庭園のみんなと一緒に盛り上がりました ✨🔥`,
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
      if (e.key === 'Escape' && isOpen()) {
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
    openDialogue,
    closeDialogue,
    isOpen,
    triggerUltimate,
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
