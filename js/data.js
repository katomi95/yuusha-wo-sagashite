// 台本・マップ・旅の記録。文字列 '話者|台詞'（話者なしは '|地の文'）
// 地形: . 草  , 花  P 道  W 水  B 橋  T 木  R 岩  F 柵  D 畑  C 崖  M 沼  S 砂利
(function () {
  'use strict';

  const LOOKS = {
    roy: { hair: '#6b3e1f', body: '#c0473a', legs: '#4a3b2e', cape: '#8e2f27' },
    nel: { hair: '#3b2b5a', body: '#5465c8', legs: '#3a3f7a', hat: 'witch', hatc: '#3d4590' },
    tio: { hair: '#e3c06a', body: '#f3f1e8', legs: '#d8d4c4', trim: '#3aa37a' },
    priest: { hair: '#d8d8d8', body: '#f5f2ea', legs: '#e0dccf', trim: '#c9a640', old: true },
    bard: { hair: '#a0522d', body: '#3f8f4f', legs: '#5a4630', hat: 'cap', hatc: '#2f6b3a' },
    kid1: { hair: '#4a2e1a', body: '#e0a030', legs: '#5a4a3a', small: true },
    kid2: { hair: '#c86a30', body: '#5aa0d0', legs: '#5a4a3a', small: true },
    woman: { hair: '#7a4a2a', body: '#c46a8a', legs: '#7a3a5a' },
    woman2: { hair: '#2e2a26', body: '#8a9a5a', legs: '#5a6a3a' },
    man: { hair: '#2e2a26', body: '#7a8aa0', legs: '#4a4a5a' },
    smith: { hair: '#1e1a16', body: '#8a5a3a', legs: '#3a2e26' },
    oldman: { hair: '#cfcfcf', body: '#7a6a5a', legs: '#4a3e32', old: true },
    oldwoman: { hair: '#e0e0e0', body: '#8a6a8a', legs: '#5a4a5a', old: true },
    hunter: { hair: '#bdbdbd', body: '#6a5236', legs: '#3e3426', hat: 'hood', hatc: '#4e5a32', old: true },
    hunter2: { hair: '#4a3420', body: '#6a7a40', legs: '#3e3426' },
    chief: { hair: '#e8e8e8', body: '#6a4a8a', legs: '#3e2e4a', old: true },
    ferry: { hair: '#bdbdbd', body: '#3e6a8a', legs: '#2e3e4a', hat: 'cap', hatc: '#c8b070', old: true },
    merchant: { hair: '#5a3a1a', body: '#b08a40', legs: '#5a4a2a', hat: 'cap', hatc: '#7a4a20' },
    soldier: { hair: '#333', body: '#5e5a52', legs: '#3a3632', hat: 'helm', hatc: '#77736a' },
    girl: { hair: '#e0a050', body: '#f08a8a', legs: '#c06a6a' },
    leader: { hair: '#3a2a1a', body: '#8a3a6a', legs: '#3a2a3a', hat: 'cap', hatc: '#c04a3a' },
    actor: { hair: '#e8c040', body: '#e8c24a', legs: '#b08a2a', cape: '#3a6ac0', trim: '#fff6c0' },
    monk: { hair: '#6a5a4a', body: '#8a8070', legs: '#6a6050', hat: 'hood', hatc: '#7a7060' },
  };

  const JOURNAL = {
    legend: { title: '勇者の伝説', text: '吟遊詩人リュートの歌より。\n・北のハルナ村で、黒角の魔獣を一太刀で討った\n・南のセナ村で、手をかざして疫病を祓った\n・戦場で「恐れるな。夜明けは必ず来る」と人々を励ました\n・崩れ落ちる橋を支え、子供たちを渡らせた' },
    statue: { title: '広場の銅像', text: 'リーデンの勇者像。台座に「恐れるな。夜明けは必ず来る」。兜の面頬は下ろされている。' },
    harna_chief: { title: 'ハルナ村の村長', text: '勇者様は黒角の魔獣を一太刀で斬り伏せた、と村の皆が言う。村長自身は、その夜は家にいた。' },
    harna_tavern: { title: 'ハルナ村の若者', text: '勇者様は三日三晩、魔獣と戦い続けた、という。' },
    harna_kids: { title: 'ハルナ村の子供たち', text: '勇者様の鎧は金色だった。いや、青いマントだった。' },
    gord: { title: '老猟師ゴード', text: '魔獣は猟師たちが三晩かけて掘った落とし穴で仕留めた。最後に槍を入れたのは鍛冶屋の倅のバル（故人）。' },
    ledger: { title: '猟の記録帳', text: '魔獣狩りの夜の頁。罠の配置図と、八人の猟師の名前。末尾に別の筆跡で「バル、よくやった」。' },
    horn: { title: '魔獣の碑', text: '「勇者、この地に黒角の魔獣を討つ」。飾られた角の付け根に、杭の跡のような穴。' },
    sena_priest: { title: 'セナ村の司祭', text: '十年前の流行り病。勇者様が病人の額に手を当てると、熱が引いていったという。' },
    martha: { title: '元患者のマーサ', text: '覚えているのは苦い薬の味。誰かが毎晩、匙で飲ませてくれた。' },
    oldwoman: { title: 'セナ村の老婆', text: '流行り病の頃、森の外れの小屋に薬師が住んでいた。病が収まった頃にいなくなった。名前は誰も知らない。' },
    notes: { title: '薬師の覚え書き', text: '「青苔草：沼の北岸、水際の石の陰。煎じて朝晩」。几帳面な字。署名はない。' },
    ferry: { title: '渡し守', text: '「恐れるな、夜明けは必ず来る」は、渡し守の亡き母の口癖。橋が落ちた日、子供たちを向こう岸へ運んだのは渡し守の舟。' },
    merchant: { title: '旅の商人', text: '勇者様の記録は、白壁の修道院にすべて集められているという。' },
    actor: { title: '勇者役の役者', text: '宿場町ミロの一座で勇者を演じる。先代も先々代も、勇者様に会ったことはない。' },
    play: { title: '勇者さま一代記', text: 'ミロの芝居。毎年少しずつ場面が増える。去年は〈崩れる橋〉、来年は〈セナ村の疫病〉を足す予定。' },
    archive: { title: '修道院の記録', text: 'ハルナ村の魔獣討伐と同じ月に、遠い港町で海竜を退けた記録がある。生まれ年の記録は三つ、七十年ほど離れている。' },
    portraits: { title: '肖像画', text: '若い顔、髭の顔、女の人のような顔、子供のような顔。札にはどれも「勇者様」。' },
    oldest: { title: '最古の記録', text: 'ほとんど読めない。残っていたのは「ヨルの村より、ひとり、北へ発つ」の一行だけ。名前はない。' },
    eda: { title: '老婆エダ', text: '勇者様は二十年前に村を出た自分の息子だという。手紙はもう来ない。' },
    witness: { title: '木こりハンス', text: 'ひと月前、峠道を北へ登る人影を見た。遠くて姿ははっきりしない。峠の先には、魔王軍の砦にほど近いトウカ村がある。' },
    soldier: { title: '北の峠', text: '魔王軍の兵卒と戦った。崖崩れがなければ、勝てなかった。' },
  };

  const PLACES = {
    liden: { name: 'リーデンの町', x: 50, y: 88 },
    harna: { name: 'ハルナ村', x: 18, y: 66 },
    miro: { name: '宿場町ミロ', x: 46, y: 64 },
    sena: { name: 'セナ村', x: 80, y: 68 },
    abbey: { name: '白壁の修道院', x: 82, y: 38 },
    yoru: { name: 'ヨル村', x: 28, y: 34 },
    pass: { name: '北の峠', x: 52, y: 18 },
    toka: { name: 'トウカ村', x: 54, y: 6 },
  };

  const has = (g, k) => !!g.flags[k];

  // ─── 目的（画面上部に常に表示）──────────────────
  function objective(g) {
    const m = g.map;
    if (m === 'liden') {
      if (!has(g, 'met_priest')) return '教会の司祭に会う';
      if (!has(g, 'heard_bard')) return '広場の吟遊詩人に話を聞く';
      if (!has(g, 'harna_arrived')) return '南の門から、ハルナ村へ旅立つ';
    }
    if (m === 'harna') {
      if (!has(g, 'harna_chief')) return '村長に話を聞く';
      if (!has(g, 'boar_done')) return '東の畑を荒らすイノシシを追い払う';
      if (!has(g, 'gord')) return '老猟師に話を聞く';
      if (!has(g, 'harna_reward')) return '村長に報告する';
      if (!has(g, 'miro_arrived')) return '西の出口から、宿場町ミロへ向かう';
    }
    if (m === 'miro') {
      if (!has(g, 'miro_leader')) return '一座の座長に話を聞く';
      if (!has(g, 'dogs_done')) return '東の外れの荷車を見に行く';
      if (!has(g, 'miro_play')) return '広場の舞台で芝居を観る';
      if (!has(g, 'sena_arrived')) return '西の出口から、セナ村へ向かう';
    }
    if (m === 'abbey') {
      if (!has(g, 'abbey_archivist')) return '記録係の修道士に話を聞く';
      if (!has(g, 'spider_done')) return '地下書庫で最古の記録を探す';
      if (!has(g, 'abbey_done')) return '記録係に最古の記録を渡す';
      if (!has(g, 'yoru_arrived')) return '南の門から、ヨル村へ向かう';
    }
    if (m === 'yoru') {
      if (!has(g, 'yoru_chief')) return '村長に話を聞く';
      if (!has(g, 'woodcutter')) return '峠を見たという木こりに話を聞く';
      if (!has(g, 'pass_arrived')) return '村の門から、北の峠へ向かう';
    }
    if (m === 'sena') {
      if (!has(g, 'sena_priest')) return '礼拝堂の司祭に話を聞く';
      if (!has(g, 'notes')) return '青苔草の生えている場所を探す';
      if (!has(g, 'turtle_done')) return '南東の沼で青苔草を採る';
      if (!has(g, 'sena_done')) return '司祭に青苔草を届ける';
      if (!has(g, 'merchant')) return '村の入り口にいる商人に話を聞く';
      if (!has(g, 'abbey_arrived')) return '西の出口から、白壁の修道院へ向かう';
    }
    if (m === 'pass') return '峠を越える';
    if (m === 'toka') return '村長に会う';
    return '旅を続ける';
  }

  // ─── 噂（最後の村）──────────────────────
  function rumor(g, kind) {
    const st = g.stats;
    const sc = (st.soldier && st.soldier.cards) || {};
    const top = Object.entries(sc).sort((a, b) => b[1] - a[1])[0];
    const topId = top ? top[0] : 'slash';
    if (kind === 'style') {
      if (topId === 'guard') return '村の娘|峠の兵の剣を、剣士様が片手で受け止めたって本当ですか？';
      if (topId === 'heal' || topId === 'pray') return '村の娘|神官様の祈りで、倒れた人が立ち上がったって聞きました！';
      if (topId === 'fire') return '村の娘|魔術師様の炎は、峠の岩まで溶かしたんですって？';
      if (topId === 'combo') return '村の娘|お三方が息を合わせると、どんな敵も声ひとつ上げられないとか！';
      return '村の娘|剣士様の剣は、魔王軍の鎧も紙みたいに斬るって！';
    }
    if (kind === 'fell') {
      if (st.soldier && st.soldier.fell) return '男の子|ねえ、峠の兵をやっつけたとき、誰もケガしなかったんでしょ？';
      return '男の子|ねえ、峠の兵って、勇者様たちを見たら逃げちゃったんでしょ？';
    }
    if (kind === 'retry') {
      if (st.soldier && st.soldier.retries > 0) return '若者|峠の兵を、ひと太刀で黙らせたと聞きました。';
      return '若者|峠の兵を、汗ひとつかかずに倒したと聞きました。';
    }
    return '';
  }

  // ─── マップ ──────────────────────────
  const MAPS = {};

  MAPS.liden = {
    name: 'リーデンの町', bgm: 'town',
    rows: [
      'TTTTTTTTTTTTTTTT',
      'T..............T',
      'T..............T',
      'T..............T',
      'T..,...PP......T',
      'T.PPPPPPPPPPPP.T',
      'T.....PPPP...,.T',
      'T..,,.PPPP.....T',
      'T.....PPPP.....T',
      'T......PP...,,.T',
      'T,.....PP......T',
      'TTTTTTTPPTTTTTTT',
    ],
    houses: [
      { x: 1, y: 1, w: 4, h: 3, roof: '#b5523b', sign: '宿' },
      { x: 11, y: 1, w: 4, h: 3, roof: '#6d7fae', church: true },
      { x: 11, y: 7, w: 3, h: 2, roof: '#8a6a3a', sign: '武' },
    ],
    deco: [
      { x: 7, y: 2, w: 2, h: 2, type: 'statue' },
      { x: 5, y: 4, type: 'board' },
      { x: 2, y: 8, type: 'barrel' }, { x: 3, y: 9, type: 'barrel' },
    ],
    exits: [{ x: 7, y: 11 }, { x: 8, y: 11 }],
    start: { x: 7, y: 8, dir: 'up' },
    npcs: [
      {
        id: 'priest', x: 13, y: 4, look: 'priest',
        important: (g) => !has(g, 'met_priest'),
        talk: (g) => has(g, 'met_priest')
          ? ['司祭|勇者様の足取りは、吟遊詩人のリュートが詳しいはずです。どうか、お気をつけて。']
          : [
            '司祭|よく来てくださいました。依頼を受けてくださったのは、あなた方ですね。',
            'ロイ|はい。剣士のロイです。こっちは魔術師のネルと、神官見習いのティオ。',
            '司祭|……勇者様が、お姿を消されたのです。ひと月前から、どこからも便りが届かなくなりました。',
            '司祭|腕の立つ冒険者は、皆、魔王軍の前線へ出ています。この町に残っていたのが……あなた方でした。',
            'ネル|正直ね。',
            '司祭|失礼を。ですが、探すだけでいいのです。勇者様が見つかれば、あとはきっと、あの方がなんとかしてくださる。',
            'ティオ|お任せください。必ず見つけます。',
            '司祭|勇者様の足取りなら、広場の吟遊詩人リュートが詳しいはず。あの者は勇者様の歌ばかり歌っておりますから。',
            { flag: 'met_priest' },
          ],
      },
      {
        id: 'bard', x: 9, y: 7, look: 'bard', dir: 'left',
        important: (g) => has(g, 'met_priest') && !has(g, 'heard_bard'),
        talk: (g) => {
          if (!has(g, 'met_priest')) return ['吟遊詩人|やあ、旅の人。一曲いかが？ ……と言いたいけど、今は教会の司祭様が冒険者を探しているよ。'];
          if (has(g, 'heard_bard')) return ['吟遊詩人|歌は北のハルナ村から始まる。勇者様の旅の始まりの地さ。南の門から街道を行くといい。'];
          return [
            '吟遊詩人|勇者様を探しに？ それなら、歌から始めるのがいい。',
            { sfx: 'lute' },
            '吟遊詩人|♪ 北のハルナに黒き角　ひと太刀にて地に伏せり',
            '吟遊詩人|♪ 南のセナに病の影　御手をかざせば熱は引く',
            '吟遊詩人|♪ 戦の野辺に声ひとつ　「恐れるな、夜明けは必ず来る」',
            '吟遊詩人|♪ 崩れる橋を両の腕で　子らを渡して笑いけり',
            'ティオ|わあ……。',
            '吟遊詩人|歌はハルナ村から始まる。勇者様の旅の始まりの地、と言われているね。',
            'ロイ|じゃあ、まずはハルナ村だ。',
            { journal: 'legend' }, { flag: 'heard_bard' }, { unlock: 'harna' },
            '|（旅の記録に書き留めた。南の門から旅立てる）',
          ];
        },
      },
      {
        id: 'inn', x: 3, y: 4, look: 'woman',
        talk: () => [
          '宿のおかみ|勇者様？ うちに泊まったって話は、よく聞くよ。',
          '宿のおかみ|どの部屋だったのかは、誰も知らないんだけどね。お客さんには「全部の部屋」って言ってるのさ。',
        ],
      },
      {
        id: 'kid1', x: 3, y: 7, look: 'kid1',
        talk: () => ['男の子|ぼくが勇者な！ おまえ、魔王な！', '女の子|えー、また魔王？ ……いいよ。でも次はわたしが勇者だからね！'],
      },
      { id: 'kid2', x: 4, y: 8, look: 'kid2', dir: 'up', talk: () => ['女の子|勇者ごっこしてるの。勇者はね、いっつも最後に勝つんだよ。'] },
      {
        id: 'smith', x: 12, y: 9, look: 'smith', dir: 'up',
        talk: () => [
          '武器屋|勇者様の剣は、うちの爺さんが打った……って、町じゃ言われてる。',
          '武器屋|爺さんは死ぬまで「覚えがない」って言ってたけどな。商売には悪くない話だから、黙ってるよ。',
        ],
      },
      {
        id: 'guard', x: 9, y: 10, look: 'man', dir: 'left',
        talk: (g) => has(g, 'heard_bard')
          ? ['門番|ハルナ村へ？ 森の街道は最近ネズミが出る。気をつけてな。']
          : ['門番|町の外は物騒だ。用がないなら、広場でゆっくりしていきな。'],
      },
    ],
    points: [
      {
        id: 'statue', x: 7, y: 2, w: 2, h: 2, label: '勇者の銅像',
        talk: () => [
          '|勇者の銅像だ。剣を高く掲げている。',
          '|台座には「恐れるな。夜明けは必ず来る」と刻まれている。',
          '|兜の面頬は下ろされていて、顔は見えない。',
          { journal: 'statue' },
        ],
      },
      {
        id: 'board', x: 5, y: 4, label: '掲示板',
        talk: () => [
          '|掲示板だ。',
          '|「冒険者募集　魔王軍前線の補給路警護」',
          '|「勇者様の消息を求む　リーデン教会」',
        ],
      },
    ],
    onEnter: (g) => has(g, 'intro') ? null : [
      { flag: 'intro' },
      'ロイ|ここが依頼にあった広場か。',
      'ネル|立派な銅像。……あれが勇者様？',
      'ティオ|依頼主は教会の司祭様だよ。右上の教会に行ってみよう。',
      '|（地面をクリック／タップすると移動。人や物を選ぶと話す・調べる）',
    ],
  };

  MAPS.harna = {
    name: 'ハルナ村', bgm: 'village',
    rows: [
      'TTTTTTTTTTTTTTTT',
      'TT.....TT....TTT',
      'T..............T',
      'T..............T',
      'T......PP......T',
      'PPPPPPPPPPPPPP.T',
      'T......PP...DDDF',
      'T.,....PP...DDDF',
      'T.TT...PP...DDDF',
      'T.TT...PP......T',
      'T...,..PP..,,..T',
      'TTTTTTTTTTTTTTTT',
    ],
    houses: [
      { x: 2, y: 1, w: 3, h: 3, roof: '#7a5a3a' },
      { x: 10, y: 1, w: 3, h: 3, roof: '#5a6a3a', sign: '猟' },
    ],
    deco: [
      { x: 7, y: 2, type: 'horn' },
      { x: 13, y: 4, type: 'table' },
      { x: 4, y: 9, type: 'pit' },
      { x: 5, y: 2, type: 'logs' },
    ],
    exits: [{ x: 0, y: 5 }],
    start: { x: 1, y: 5, dir: 'right' },
    npcs: [
      {
        id: 'chief', x: 3, y: 4, look: 'chief',
        important: (g) => !has(g, 'harna_chief') || (has(g, 'boar_done') && has(g, 'gord') && !has(g, 'harna_reward')),
        talk: (g) => {
          if (!has(g, 'harna_chief')) return [
            '村長|ようこそハルナ村へ。勇者様をお探しで……そうですか、勇者様が。',
            '村長|ええ、ええ。あの方はこの村の恩人です。黒角の魔獣を、一太刀で斬り伏せてくださった。',
            'ネル|村長さんは、それを見たんですか？',
            '村長|わしは……その夜は家で震えておりました。ですが、皆がそう申しますから。',
            '村長|そうだ、旅の方。厚かましいお願いですが……東の畑をイノシシが荒らしておりまして。',
            '村長|猟師たちも年寄りばかりで、近ごろは追い払うのも難儀なのです。',
            'ロイ|任せてください。イノシシなら、俺たちでもなんとか。',
            { flag: 'harna_chief' }, { journal: 'harna_chief' },
          ];
          if (!has(g, 'boar_done')) return ['村長|東の畑です。柵のあたりに、よく出るそうで。'];
          if (!has(g, 'gord')) return [
            '村長|イノシシを！ ありがとうございます。',
            '村長|ゴードにも声をかけてやってください。猟師小屋の前におります。畑の柵は、あの人が毎年直しておるのです。',
          ];
          if (!has(g, 'harna_reward')) return [
            '村長|本当に助かりました。これはゴードから預かったものです。',
            '村長|昔、バルという若者が使っていた手袋だそうで。「使ってくれる者がいるなら」と。',
            { item: 'glove' },
            '|（ロイは〈猟師の手袋〉を身につけた。〈斬る〉の威力が少し上がった）',
            '村長|勇者様の話なら、南のセナ村にもございます。病を祓ってくださったと。',
            '村長|途中の宿場町ミロでは、毎年勇者様のお芝居をやっておるそうですよ。',
            '村長|西の出口から街道へ出られます。どうか勇者様を見つけてください。',
            { flag: 'harna_reward' }, { unlock: 'miro' },
          ];
          return ['村長|ミロへは西の出口から。勇者様に会えたら、ハルナ村は元気だとお伝えください。'];
        },
      },
      {
        id: 'gord', x: 11, y: 4, look: 'hunter',
        important: (g) => !has(g, 'gord'),
        talk: (g) => has(g, 'gord')
          ? ['老猟師ゴード|手袋は使ってくれ。バルの奴も、そのほうが喜ぶ。']
          : [
            '老猟師ゴード|……勇者を探しに来た？ 魔獣の話か。',
            '老猟師ゴード|あれはな、わしらが仕留めた。三晩かけて穴を掘って、底に杭を立てて、皆で追い込んだんだ。',
            '老猟師ゴード|最後に槍を入れたのは、鍛冶屋の倅のバルだ。もう死んだがな。',
            'ロイ|じゃあ、勇者様は……。',
            '老猟師ゴード|勇者？ ……あの晩、見慣れん剣士が一人いた気もする。いや、あれは隣村の若いのだったか。',
            '老猟師ゴード|まあ、村の連中がそう言うなら、それでいい。',
            '老猟師ゴード|あの晩は皆、「勇者様が来てくださる」と言い合って穴を掘っとった。それで誰も逃げなかった。',
            ...(has(g, 'boar_done') ? ['老猟師ゴード|イノシシ、追い払ってくれたそうだな。礼を言う。村長に、渡すものを預けてある。'] : ['老猟師ゴード|ところで、畑のイノシシの件、頼まれたか？ わしの足じゃ、もう追いつけんでな。']),
            { flag: 'gord' }, { journal: 'gord' },
          ],
      },
      {
        id: 'wife', x: 9, y: 7, look: 'woman2', dir: 'left',
        talk: () => [
          '猟師の妻|止めを刺したのは勇者様だって、皆言うのよ。',
          '猟師の妻|うちの人？ 何も言わないわ。あの晩のことは、あんまり話したがらないの。',
        ],
      },
      {
        id: 'kidA', x: 4, y: 6, look: 'kid1',
        talk: () => ['男の子|勇者様の鎧はね、金ぴかだったんだって！', { journal: 'harna_kids' }],
      },
      {
        id: 'kidB', x: 5, y: 7, look: 'kid2', dir: 'left',
        talk: () => ['女の子|ちがうよ、青いマントだよ。じいちゃんがそう言ってたもん。', { journal: 'harna_kids' }],
      },
      {
        id: 'youth', x: 9, y: 10, look: 'hunter2', dir: 'left',
        talk: (g) => [
          '村の若者|勇者様はな、三日三晩、魔獣と戦い続けたんだ。一睡もせずにだぞ。',
          ...(has(g, 'boar_done') ? ['村の若者|あんたたちもイノシシをやっつけたんだって？ やるじゃないか！'] : []),
          { journal: 'harna_tavern' },
        ],
      },
    ],
    points: [
      {
        id: 'horn', x: 7, y: 2, label: '魔獣の碑',
        talk: () => [
          '|石碑に「勇者、この地に黒角の魔獣を討つ」と刻まれている。',
          '|大きな黒い角が飾られている。角の付け根に、杭が刺さったような穴が開いている。',
          { journal: 'horn' },
        ],
      },
      {
        id: 'ledger', x: 13, y: 4, label: '作業台の帳面',
        talk: () => [
          '|猟師小屋の前の作業台に、使い込まれた帳面が置いてある。',
          '|猟の記録帳だ。魔獣狩りの夜の頁には、罠の配置図と、八人の猟師の名前が並んでいる。',
          '|最後の行に、別の筆跡で「バル、よくやった」と書き足されている。',
          { journal: 'ledger' },
        ],
      },
      {
        id: 'pit', x: 4, y: 9, label: '窪地',
        talk: () => ['|草に埋もれた大きな窪地だ。朽ちた杭が何本も、底から突き出ている。'],
      },
      {
        id: 'field', x: 13, y: 9, label: '荒らされた畑',
        important: (g) => has(g, 'harna_chief') && !has(g, 'boar_done'),
        talk: (g) => {
          if (has(g, 'boar_done')) return ['|掘り返された畑。もうイノシシの気配はない。'];
          if (!has(g, 'harna_chief')) return ['|畑がひどく掘り返されている。獣の足跡だらけだ。'];
          return [
            '|畑がひどく掘り返されている。',
            'ネル|……来た。大きいわよ。',
            { battle: 'boar' },
            'ティオ|はあ……みんな、無事？',
            'ロイ|なんとかな。イノシシ一頭でこれか……。',
            { flag: 'boar_done' },
          ];
        },
      },
    ],
    onEnter: (g) => has(g, 'harna_arrived') ? null : [
      { flag: 'harna_arrived' },
      '村人|おや、旅の方かい？ ようこそハルナ村へ！',
      '村人|ここは勇者様が魔獣を討ってくださった村さ。村長の家は左手だよ。',
    ],
  };

  MAPS.sena = {
    name: 'セナ村', bgm: 'village',
    rows: [
      'TTTTTTTTTTTTTTTT',
      'T..............T',
      'T..............T',
      'T......PP......T',
      'PPPPPPPPPPPPPP.T',
      'T......PP......T',
      'T......PP......T',
      'WWWWWWWBBWWWWWWW',
      'WWWWWWWBBWWWWWWW',
      'T......PP...MMMT',
      'T,,....PP...MMMT',
      'TTTTTTTTTTTTTTTT',
    ],
    houses: [
      { x: 2, y: 1, w: 3, h: 2, roof: '#e8e2d0', church: true, small: true },
      { x: 10, y: 1, w: 3, h: 2, roof: '#5a8aa0' },
      { x: 1, y: 9, w: 3, h: 2, roof: '#6a6a5a', old: true },
    ],
    deco: [
      { x: 5, y: 5, type: 'stone' },
      { x: 13, y: 7, type: 'boat' },
      { x: 12, y: 2, type: 'mill' },
      { x: 9, y: 2, type: 'barrel' },
    ],
    exits: [{ x: 0, y: 4 }],
    start: { x: 1, y: 4, dir: 'right' },
    npcs: [
      {
        id: 'spriest', x: 3, y: 3, look: 'priest',
        important: (g) => !has(g, 'sena_priest') || (has(g, 'turtle_done') && !has(g, 'sena_done')),
        talk: (g) => {
          if (!has(g, 'sena_priest')) return [
            '司祭|リーデンから、勇者様を探しに……。それは遠いところを。',
            '司祭|十年前、この村を流行り病が襲いました。勇者様が村を訪れ、病人の額に手を当てると、熱が引いていったのです。',
            'ティオ|手を当てるだけで……。',
            '司祭|ええ。……実は今も、あの病の名残で咳の出る者がおりましてな。',
            '司祭|沼に生える〈青苔草〉という草を煎じると、不思議と効くのです。昔、誰かが摘んできてくれた草で。',
            '司祭|ですが、沼のどこに生えているのか、今では誰も知らぬのです。',
            'ネル|探してみます。知っている人がいないか、聞いてみましょう。',
            { flag: 'sena_priest' }, { journal: 'sena_priest' },
          ];
          if (!has(g, 'turtle_done')) return ['司祭|青苔草のことを知っている者がいれば……村の年寄りなら、何か覚えているかもしれません。'];
          if (!has(g, 'sena_done')) return [
            '司祭|これは……青苔草！ ありがとうございます。',
            '司祭|ああ、この匂い。十年前も、村じゅうがこの匂いでした。',
            'ティオ|あの、咳の出る方に会わせてもらえますか。煎じ方、覚え書きに書いてあったので。',
            '|（ティオは咳き込む子供の背をさすり、薬湯を飲ませた）',
            'ティオ|大丈夫。きっと、よくなりますから。',
            '司祭|……まるで勇者様のようだ。',
            { flag: 'sena_done' },
            '|（その夜、一行は礼拝堂に泊めてもらった）',
            'ネル|……ねえ、ロイ。勇者様って、どんな顔だと思う？',
            'ロイ|なんだよ、急に。',
            'ネル|ハルナ村では金の鎧。青いマント。ここでは白い外套だって。',
            'ティオ|聞く人ごとに、少しずつ違うんだよね。',
            'ロイ|……会えば分かるさ。',
            'ネル|……そうね。',
            '|（翌朝。村の入り口に、旅の商人が来ているらしい）',
          ];
          return ['司祭|咳はずいぶん楽になったそうです。旅のご無事を祈っております。'];
        },
      },
      {
        id: 'martha', x: 11, y: 3, look: 'woman',
        talk: () => [
          'マーサ|十年前の病？ わたしもかかったのよ。何日も熱にうかされて。',
          'マーサ|覚えているのは……苦い薬の味だけ。誰かが毎晩、匙で飲ませてくれたの。',
          'マーサ|勇者様だったのかしらね。顔は、ぼんやりしていて思い出せないの。',
          { journal: 'martha' },
        ],
      },
      {
        id: 'oldw', x: 6, y: 2, look: 'oldwoman',
        important: (g) => has(g, 'sena_priest') && !has(g, 'oldwoman'),
        talk: (g) => [
          '老婆|青苔草？ 懐かしい名前じゃな。',
          '老婆|あの頃は、川向こうの森の外れの小屋に、薬師が住んでおってな。毎日、沼から草を摘んできては、家々を回っておった。',
          '老婆|病が収まった頃に、ふらっといなくなってしもうた。',
          'ロイ|その人の名前は？',
          '老婆|名前？ ……はて。誰も聞かんかったのう。皆、それどころじゃなかったからの。',
          ...(has(g, 'notes') ? [] : ['老婆|小屋は今も、川向こうの左手に残っとるはずじゃよ。']),
          { flag: 'oldwoman' }, { journal: 'oldwoman' },
        ],
      },
      {
        id: 'ferry', x: 12, y: 6, look: 'ferry', dir: 'down',
        important: (g) => !has(g, 'ferry'),
        talk: () => [
          '渡し守|「恐れるな、夜明けは必ず来る」？ ははあ、町の銅像に彫ってあるやつか。',
          '渡し守|ありゃあ、死んだお袋の口癖だ。洪水の夜も、流行り病の夜も、そう言っとった。',
          'ネル|お母さんの……？',
          '渡し守|勇者様も同じことを言ったんなら、偉い人は皆、同じことを考えるもんなんだろう。',
          '渡し守|ああ、それと橋の話か。勇者様が崩れる橋を支えたってやつ。',
          '渡し守|あの日、子供らを向こう岸へ運んだのは、わしの舟だよ。……まあ、勇者様が橋を支えとったのかもしれん。わしには見えんかったがな。',
          { flag: 'ferry' }, { journal: 'ferry' },
        ],
      },
      {
        id: 'skid', x: 9, y: 5, look: 'kid2',
        talk: (g) => has(g, 'sena_done')
          ? ['女の子|お姉ちゃんのお薬、にがかった！ でも、もう咳出ないよ！']
          : ['女の子|ここはね、勇者様が病気を治してくれた村なんだよ！'],
      },
      {
        id: 'miller', x: 9, y: 10, look: 'man', dir: 'left',
        talk: () => [
          '粉屋|勇者様の言葉は町の銅像にも彫られてるんだろ？ この村から広まったんだって、皆自慢してるよ。',
          '粉屋|沼？ 南東の沼は大きなカメが出る。近づくなら気をつけな。',
        ],
      },
      {
        id: 'merchant', x: 2, y: 5, look: 'merchant', dir: 'up',
        visible: (g) => has(g, 'sena_done'),
        important: (g) => has(g, 'sena_done') && !has(g, 'merchant'),
        talk: (g) => has(g, 'merchant')
          ? ['旅の商人|修道院は西の出口から、東の丘の上だ。記録係の修道士を訪ねるといい。']
          : [
            '旅の商人|勇者様を探してる？ ああ、聞いたことがあるよ。',
            '旅の商人|足取りを追うなら、白壁の修道院へ行ってみな。勇者様の記録が、何から何まで集めてあるって話だ。',
            'ネル|記録……。見てみたいわね。',
            { flag: 'merchant' }, { journal: 'merchant' }, { unlock: 'abbey' },
          ],
      },
    ],
    points: [
      {
        id: 'hut', x: 4, y: 10, label: '古い小屋',
        important: (g) => has(g, 'sena_priest') && !has(g, 'notes'),
        talk: (g) => has(g, 'notes')
          ? ['|薬師の小屋。棚には乾いた薬草が、きちんと束ねて並べてある。']
          : [
            '|埃をかぶった小屋だ。棚に、乾いた薬草の束がきちんと並んでいる。',
            '|机の上に、紐で綴じた覚え書きが残されている。',
            '|「熱には柳の皮。咳には青苔草——沼の北岸、水際の石の陰。煎じて朝晩」',
            '|几帳面な字が、何十頁も続いている。署名はどこにもない。',
            'ティオ|すごい……分かりやすい。わたし、これ、もっと読みたい。',
            '|（ティオは覚え書きを読み込んだ。〈癒し〉の効きが少し良くなった）',
            { item: 'notes' }, { flag: 'notes' }, { journal: 'notes' },
          ],
      },
      {
        id: 'stone', x: 5, y: 5, label: '奇跡の碑',
        talk: () => [
          '|「勇者の御手、ここに病を祓う」と刻まれた碑だ。',
          '|碑の足元に、誰かが小さな薬草の束を供えている。',
        ],
      },
      {
        id: 'swamp', x: 11, y: 9, label: '沼のほとり',
        important: (g) => has(g, 'notes') && !has(g, 'turtle_done'),
        talk: (g) => {
          if (has(g, 'turtle_done')) return ['|静かな沼だ。水際の石の陰に、青い苔のような草がまだ残っている。'];
          if (!has(g, 'notes')) return ['|濁った沼だ。どこに何が生えているのか、見当もつかない。'];
          return [
            'ティオ|北の岸、水際の石の陰……あった！ 青苔草！',
            'ロイ|待て、何か動いた。',
            { battle: 'turtle' },
            'ネル|甲羅、固すぎ……。',
            'ティオ|青苔草、ちゃんと採れたよ。司祭様に届けよう。',
            { flag: 'turtle_done' },
          ];
        },
      },
    ],
    onEnter: (g) => has(g, 'sena_arrived') ? null : [
      { flag: 'sena_arrived' },
      '女の子|旅の人！ ようこそセナ村へ！',
      '女の子|ここはね、勇者様が病気を治してくれた村なんだよ。司祭様は左の礼拝堂にいるよ！',
    ],
  };

  MAPS.miro = {
    name: '宿場町ミロ', bgm: 'town',
    rows: [
      'TTTTTTTTTTTTTTTT',
      'T..............T',
      'T..............T',
      'T..............T',
      'T......PP......T',
      'PPPPPPPPPPPPPP.T',
      'T......PP......T',
      'T......PP......T',
      'T..,...PP...,..T',
      'T......PP......T',
      'T,.....PP.....,T',
      'TTTTTTTTTTTTTTTT',
    ],
    houses: [
      { x: 1, y: 1, w: 3, h: 3, roof: '#b5523b', sign: '宿' },
      { x: 12, y: 1, w: 3, h: 3, roof: '#c08a30', sign: '土' },
    ],
    deco: [
      { x: 5, y: 8, w: 6, h: 2, type: 'stage' },
      { x: 9, y: 3, type: 'board' },
      { x: 14, y: 5, type: 'cart' },
      { x: 5, y: 2, type: 'barrel' },
    ],
    exits: [{ x: 0, y: 5 }],
    start: { x: 1, y: 5, dir: 'right' },
    npcs: [
      {
        id: 'leader', x: 4, y: 7, look: 'leader', dir: 'right',
        important: (g) => !has(g, 'miro_leader') || (has(g, 'dogs_done') && !has(g, 'miro_play')),
        talk: (g) => {
          if (!has(g, 'miro_leader')) return [
            '座長|おや、旅の方。今夜の芝居を観ていくかい？ ……と言いたいところだが、困ったことになってね。',
            '座長|小道具を積んだ荷車が、東の外れで野犬に囲まれちまった。勇者様の剣も、あの中さ。',
            'ロイ|勇者様の剣？',
            '座長|小道具のね。木に銀紙を貼ったやつだ。……あれがないと、勇者様が魔獣を斬れない。',
            'ネル|それは困るわね。',
            '座長|頼めるかい？ 荷車は街道の東の外れに置いてある。',
            { flag: 'miro_leader' },
          ];
          if (!has(g, 'dogs_done')) return ['座長|荷車は東の外れだ。野犬は群れで来る。気をつけてな。'];
          if (!has(g, 'miro_play')) return ['座長|おお、剣が戻った！ ありがとう。もうすぐ幕が開く。舞台の前で観ていってくれ。'];
          return ['座長|セナ村の話、楽しみにしてるよ。来年の芝居が、またひとつ豪華になる。'];
        },
      },
      {
        id: 'actor', x: 11, y: 7, look: 'actor', dir: 'left',
        talk: (g) => has(g, 'miro_play')
          ? ['役者|観てくれたかい？ 今夜の客は、いい顔してたなあ。']
          : [
            '役者|やあ。今夜、勇者をやる者だよ。',
            '役者|勇者様に会ったことがあるかって？ ないない。俺の前に勇者をやってた先輩も、その前の人も、会ったことはないってさ。',
            '役者|でも、どう演じればいいかは分かるんだ。客席の顔を見ればね。',
            { journal: 'actor' },
          ],
      },
      {
        id: 'shop', x: 13, y: 4, look: 'merchant', dir: 'down',
        talk: () => [
          '土産物屋|いらっしゃい！ 勇者様の剣のかけら、勇者様の盾のかけら、勇者様が腰かけた石のかけら！',
          '土産物屋|どれも本物さ。……本物の、かけらの、写しだけどね。',
        ],
      },
      {
        id: 'mirinn', x: 2, y: 4, look: 'oldman',
        talk: () => [
          '宿の主人|勇者様は、うちにも泊まったって話でね。',
          '宿の主人|……リーデンの宿でも同じことを言ってた？ そりゃあ、勇者様は旅をなさるお方だから。',
        ],
      },
      { id: 'mkid', x: 3, y: 10, look: 'kid1', dir: 'up', talk: () => ['男の子|ぼく、大きくなったら勇者役をやるんだ！ 勇者様は無理でも、勇者役ならなれるって、母ちゃんが。'] },
      { id: 'traveler', x: 12, y: 9, look: 'man', dir: 'left', talk: () => ['旅人|毎年この芝居を観に来るんだ。', '旅人|去年より、勇者様がまた少し強くなってたよ。来年はもっと強くなるだろうな。'] },
    ],
    points: [
      { id: 'poster', x: 9, y: 3, label: '芝居の貼り紙', talk: () => ['|芝居の貼り紙だ。', '|「勇者さま一代記　好評につき〈崩れる橋〉の場面も再演！」'] },
      {
        id: 'cart', x: 14, y: 5, label: '荷車',
        important: (g) => has(g, 'miro_leader') && !has(g, 'dogs_done'),
        talk: (g) => {
          if (has(g, 'dogs_done')) return ['|空になった荷車。車輪に、野犬の歯形が残っている。'];
          if (!has(g, 'miro_leader')) return ['|木箱を積んだ荷車。まわりを痩せた野犬がうろついている。近づかないほうがよさそうだ。'];
          return [
            '|荷車のまわりを、痩せた野犬が何匹もうろついている。',
            'ティオ|……こっちに気づいた！',
            { battle: 'dogs' },
            '|荷台の木箱から、銀紙を貼った剣が顔を出している。',
            'ロイ|……これが、勇者様の剣か。',
            'ネル|軽いわね。',
            { flag: 'dogs_done' },
          ];
        },
      },
      {
        id: 'stage', x: 5, y: 8, w: 6, h: 2, label: '舞台',
        important: (g) => has(g, 'dogs_done') && !has(g, 'miro_play'),
        talk: (g) => {
          if (!has(g, 'dogs_done')) return ['|木組みの舞台。幕は下りたままだ。'];
          if (has(g, 'miro_play')) return ['|片づけの済んだ舞台。張りぼての魔獣が、袖で横になっている。'];
          return [
            { silence: 500 },
            '|日が暮れ、舞台に灯がともった。広場は人でいっぱいだ。',
            '語り手|昔々、北のハルナに、黒き角の魔獣ありき——',
            '勇者役|ゆくぞ、魔獣め！ この剣で、ひと太刀に！',
            '|銀紙の剣が振り下ろされると、張りぼての魔獣が倒れた。客席から拍手が湧く。',
            'ネル|……落とし穴、出てこないわね。',
            'ロイ|しっ。',
            '語り手|戦の野辺に立ち、勇者は言った——',
            '勇者役|恐れるな！ 夜明けは、必ず来る！',
            '|客席の老人が、目もとを押さえている。子供たちが同じ台詞を叫んでいる。',
            'ティオ|……みんな、本当に楽しそう。',
            '|芝居が終わると、座長が一行のもとへやって来た。',
            '座長|どうだった？ 毎年、少しずつ場面を足してるんだ。去年は〈崩れる橋〉を足した。',
            '座長|来年は、セナ村の疫病の場面を入れるつもりでね。ただ、どんな話だったか詳しく知らなくて。',
            '座長|あんたたち、南のセナ村へ行くなら、どんな話か聞いてきてくれないか。きっといい場面になる。',
            'ロイ|ちょうど、勇者様の足取りを追ってるところです。行ってみます。',
            '座長|助かる！ そうだ、これは礼だ。予備の小道具だが、持っていってくれ。',
            { item: 'prop' },
            '|（〈勇者の剣（小道具）〉をもらった。木に銀紙が貼ってある）',
            { flag: 'miro_play' }, { journal: 'play' }, { unlock: 'sena' },
          ];
        },
      },
    ],
    onEnter: (g) => has(g, 'miro_arrived') ? null : [
      { flag: 'miro_arrived' },
      '呼び込み|いらっしゃい！ 宿場町ミロへようこそ！',
      '呼び込み|今夜は名物、勇者様のお芝居だよ！ 広場の舞台でやるからね！',
    ],
  };

  MAPS.abbey = {
    name: '白壁の修道院', bgm: 'village', grass: '#9ccf7c',
    rows: [
      'TTTTTTTTTTTTTTTT',
      'T..............T',
      'T..............T',
      'T..............T',
      'T......PP......T',
      'T......PP......T',
      'T,.....PP.....,T',
      'T......PP......T',
      'T..PPPPPPPPPP..T',
      'T..P........P..T',
      'T..P...PP...P..T',
      'TTTTTTTPPTTTTTTT',
    ],
    houses: [
      { x: 4, y: 1, w: 8, h: 3, roof: '#8a95a8', church: true },
    ],
    deco: [
      { x: 2, y: 5, type: 'hatch' },
      { x: 13, y: 5, type: 'portraits' },
      { x: 6, y: 9, type: 'flowers' }, { x: 9, y: 9, type: 'flowers' },
    ],
    exits: [{ x: 7, y: 11 }, { x: 8, y: 11 }],
    start: { x: 7, y: 10, dir: 'up' },
    npcs: [
      {
        id: 'archivist', x: 10, y: 4, look: 'monk', dir: 'down',
        important: (g) => !has(g, 'abbey_archivist') || (has(g, 'spider_done') && !has(g, 'abbey_done')),
        talk: (g) => {
          if (!has(g, 'abbey_archivist')) return [
            '記録係|勇者様の記録をお探しで？ ええ、ここにはすべてが集められております。',
            '記録係|各地から届いた証言、手紙、歌の写し。棚にして、四十三段。',
            'ネル|見せてもらえますか？',
            '記録係|もちろん。……こちらがハルナ村の魔獣討伐。その秋の記録です。',
            '記録係|同じ月に、東の港町で海竜を退けたという記録も、こちらに。',
            'ロイ|同じ月に？ ハルナ村から港町まで、歩いて二月はかかるんじゃ……。',
            '記録係|勇者様ですから。',
            '記録係|お生まれの年の記録は、三つございます。いちばん古いものと新しいものとでは、七十年ほど離れておりますが。',
            'ティオ|七十年……。',
            '記録係|ただ、いちばん古い記録だけは、地下書庫にしまったまま、誰も確かめておりません。',
            '記録係|近ごろ地下に大きな蜘蛛が巣を張りまして、私どもでは下りられないのです。もしよろしければ……。',
            { flag: 'abbey_archivist' }, { journal: 'archive' },
          ];
          if (!has(g, 'spider_done')) return ['記録係|地下書庫の入口は、中庭の左手にございます。どうかお気をつけて。'];
          if (!has(g, 'abbey_done')) return [
            '記録係|これが……最古の記録。ありがとうございます。',
            '|革の表紙はぼろぼろで、ほとんどの頁が水に濡れて読めない。',
            '|かろうじて、一行だけが残っている。',
            '|「ヨルの村より、ひとり、北へ発つ」',
            '記録係|ヨル村……北の峠の手前の村ですね。勇者様の生まれ故郷と言われております。',
            'ネル|名前は、書いてないのね。',
            '記録係|……この先は、読めませんね。',
            { flag: 'abbey_done' }, { journal: 'oldest' }, { unlock: 'yoru' },
          ];
          return ['記録係|ヨル村へは、南の門から。勇者様にお会いできましたら、ぜひ記録に加えさせてください。'];
        },
      },
      {
        id: 'abbess', x: 5, y: 5, look: 'priest', dir: 'right',
        talk: () => [
          '院長|毎年、勇者様にお会いしたという手紙が、いくつも届くのですよ。',
          '院長|どれも嬉しそうな字でね。私どもは、それを一通ずつ棚に納めるのです。',
        ],
      },
      {
        id: 'pilgrim', x: 12, y: 7, look: 'woman2', dir: 'left',
        talk: () => [
          '巡礼者|これから勇者様の生まれ故郷、ヨル村へ巡礼に行くところでね。',
          '巡礼者|生家が三つもあるそうだよ。ありがたいことに、ご利益も三倍さ。',
        ],
      },
      {
        id: 'gardener', x: 3, y: 9, look: 'oldman', dir: 'right',
        talk: () => [
          '庭師|勇者様の記録？ わしは字が読めんでな。',
          '庭師|……でも、わしのじいさんも勇者様に会ったと言っとったよ。年寄りは、皆そう言うんだ。',
        ],
      },
    ],
    points: [
      {
        id: 'portraits', x: 13, y: 5, label: '肖像画',
        talk: () => [
          '|回廊の壁に、勇者様の肖像画が何枚も掛けられている。',
          '|若い顔。髭の顔。女の人のような顔。子供のような顔。',
          '|額の札には、どれも「勇者様」とだけ書かれている。',
          { journal: 'portraits' },
        ],
      },
      {
        id: 'hatch', x: 2, y: 5, label: '地下書庫の入口',
        important: (g) => has(g, 'abbey_archivist') && !has(g, 'spider_done'),
        talk: (g) => {
          if (has(g, 'spider_done')) return ['|地下書庫の入口。ひんやりした空気が上がってくる。'];
          if (!has(g, 'abbey_archivist')) return ['|石の床に、重い木の扉がはめこまれている。鍵はかかっていないようだ。', 'ティオ|……勝手に開けるのは、やめておこう。'];
          return [
            '|石段を下りると、埃と古い紙の匂いがした。棚という棚に、蜘蛛の糸が張っている。',
            'ネル|……上。',
            { battle: 'spider' },
            'ロイ|奥の棚だ。いちばん古い記録は……これか。',
            'ネル|ねえ、こっちの棚。古い魔導書がある。',
            '|（院長の許しを得て、ネルは古い魔導書を借りることにした。〈火球〉の威力が少し上がった）',
            { item: 'tome' }, { flag: 'spider_done' },
          ];
        },
      },
    ],
    onEnter: (g) => has(g, 'abbey_arrived') ? null : [
      { flag: 'abbey_arrived' },
      '|白い壁の修道院。鐘の音が、静かに響いている。',
      'ティオ|ここに、勇者様の記録が全部……。',
    ],
  };

  MAPS.yoru = {
    name: 'ヨル村', bgm: 'village', grass: '#9cc98a',
    rows: [
      'TTTTTTTTTTTTTTTT',
      'T..............T',
      'T..............T',
      'T..............T',
      'T.PPPPPPPPPPPP.T',
      'T......PP......T',
      'T.,....PP....,.T',
      'T......PP......T',
      'T......PP......T',
      'T......PP......T',
      'T.,....PP......T',
      'TTTTTTTPPTTTTTTT',
    ],
    houses: [
      { x: 1, y: 1, w: 3, h: 2, roof: '#7a5a3a', sign: '生' },
      { x: 6, y: 1, w: 3, h: 2, roof: '#8a4a3a', sign: '元' },
      { x: 11, y: 1, w: 3, h: 2, roof: '#5a6a4a', sign: '幼' },
      { x: 11, y: 7, w: 3, h: 2, roof: '#6a6a5a', old: true },
    ],
    deco: [
      { x: 4, y: 2, type: 'board' }, { x: 9, y: 2, type: 'board' }, { x: 14, y: 2, type: 'board' },
      { x: 2, y: 9, type: 'logs' },
    ],
    exits: [{ x: 7, y: 11 }, { x: 8, y: 11 }],
    start: { x: 7, y: 10, dir: 'up' },
    npcs: [
      {
        id: 'ychief', x: 5, y: 5, look: 'chief', dir: 'right',
        important: (g) => !has(g, 'yoru_chief'),
        talk: (g) => has(g, 'yoru_chief')
          ? ['村長|生家は三軒とも、遠慮なく見ていってください。峠を見たというのは、木こりのハンスです。']
          : [
            '村長|勇者様の生家を見に？ ええ、三軒とも見ていってください。',
            'ネル|三軒とも？',
            '村長|どれも、そうだという話がありましてな。村としては、どれか一つに決めるのも角が立つもので。',
            '村長|勇者様のお姿なら、ひと月ほど前、木こりのハンスが北の峠へ向かう人影を見たそうです。',
            { flag: 'yoru_chief' },
          ],
      },
      {
        id: 'hans', x: 3, y: 8, look: 'hunter2', dir: 'right',
        important: (g) => has(g, 'yoru_chief') && !has(g, 'woodcutter'),
        talk: (g) => {
          if (has(g, 'woodcutter')) return ['木こりハンス|峠は、村の門を出て北だ。……あれは勇者様だった。きっとそうだ。'];
          if (!has(g, 'yoru_chief')) return ['木こりハンス|よう、旅の人。北の山はもう冷えるぞ。'];
          return [
            '木こりハンス|ああ、見たよ。ひと月前の朝だ。峠道を北へ登っていく人影をな。',
            'ロイ|勇者様でしたか？',
            '木こりハンス|遠かったからなあ。背が高かったような……鎧だったかどうかも、はっきりとは。',
            '木こりハンス|……でも、あれは勇者様だった。こんな時に峠を越えて、砦のほうへ行く奴なんて、勇者様のほかにいるもんか。',
            '木こりハンス|峠の先にはトウカって村がある。砦の目と鼻の先だ。あそこの連中は、毎晩眠れずにいるだろうよ。',
            'ロイ|行こう。勇者様がいるなら、そこだ。',
            { flag: 'woodcutter' }, { journal: 'witness' }, { unlock: 'pass' },
          ];
        },
      },
      {
        id: 'eda', x: 12, y: 9, look: 'oldwoman', dir: 'up',
        important: (g) => !has(g, 'eda'),
        talk: (g) => has(g, 'eda')
          ? ['老婆エダ|寒くなったねえ。あの子も、どこかで風邪をひいてなきゃいいけど。']
          : [
            '老婆エダ|おや、旅の人。勇者様のお話を聞きに来たのかい？',
            '老婆エダ|勇者様はね、うちの息子なんだよ。二十年前に、剣を担いでこの村を出ていってね。',
            '老婆エダ|セナ村では病を治したんだって。ハルナ村では魔獣を退治して。……あの子は小さい頃から、優しくて、力持ちだったから。',
            'ティオ|……優しい方、だったんですね。',
            '老婆エダ|ああ。手紙はもう来ないけれどね。忙しいんだよ、勇者様だから。',
            { flag: 'eda' }, { journal: 'eda' },
          ],
      },
      {
        id: 'neighbor', x: 9, y: 9, look: 'woman', dir: 'left',
        talk: (g) => has(g, 'eda')
          ? [
            '村の女|エダさんの話、聞いたのかい。',
            '村の女|……あの人の息子さんはね、兵隊に取られて、それっきりなのさ。',
            '村の女|でも、いいんだよ。あの人がそう思っていられるなら。言わないでやっておくれ。',
          ]
          : ['村の女|寒いだろう？ 北の村は、秋が短いのさ。'],
      },
      { id: 'ykid', x: 10, y: 5, look: 'kid2', dir: 'left', talk: () => ['女の子|わたしのひいおじいちゃんが勇者様なんだって！', '女の子|……向こうの家の子も、そう言ってるけど。'] },
    ],
    points: [
      { id: 'sign1', x: 4, y: 2, label: '立て札', talk: () => ['|立て札に「勇者生誕の家」とある。'] },
      { id: 'sign2', x: 9, y: 2, label: '立て札', talk: () => ['|立て札に「元祖　勇者生誕の家」とある。', '|すぐ下に、小さな字で「こちらが本当の」と書き足されている。'] },
      { id: 'sign3', x: 14, y: 2, label: '立て札', talk: () => ['|立て札に「勇者が幼き日を過ごした家（※生誕の家ではありません）」とある。', 'ネル|……気を遣ってるのね。'] },
    ],
    onEnter: (g) => has(g, 'yoru_arrived') ? null : [
      { flag: 'yoru_arrived' },
      '|北の山の麓の、小さな村。風が冷たい。',
      'ティオ|ここが、勇者様の生まれ故郷……。',
    ],
  };

  MAPS.pass = {
    name: '北の峠', bgm: 'pass',
    rows: [
      'CCCCCCCPPCCCCCCC',
      'CCCCCCCPPCCCCCCC',
      'CCCCCC.PP.CCCCCC',
      'CCCCC..PP..CCCCC',
      'CCCCC.SPPS.CCCCC',
      'CCCC..SPPS..CCCC',
      'CCCC..SPPS.RCCCC',
      'CCCCC.SPPS.CCCCC',
      'CCCCC..PP..CCCCC',
      'CCCCCC.PP.CCCCCC',
      'CCCCCC.PP.CCCCCC',
      'CCCCCCCPPCCCCCCC',
    ],
    houses: [],
    deco: [
      { x: 5, y: 6, type: 'spears' },
      { x: 10, y: 8, type: 'cart' },
    ],
    exits: [{ x: 7, y: 11 }, { x: 8, y: 11 }],
    start: { x: 7, y: 10, dir: 'up' },
    npcs: [
      { id: 'soldier', x: 7, y: 2, look: 'soldier', dir: 'down', visible: (g) => !has(g, 'soldier_done'), talk: () => null },
    ],
    points: [
      { id: 'spears', x: 5, y: 6, label: '折れた槍', talk: () => ['|折れた槍が何本も転がっている。どれも、人間の村で作られたものだ。'] },
      { id: 'cart', x: 10, y: 8, label: '壊れた荷車', talk: () => ['|横倒しになった荷車。積み荷は持ち去られている。', 'ネル|……最近のものね。'] },
    ],
    triggers: [
      {
        when: (g, p) => p.y <= 6 && !has(g, 'soldier_done'),
        script: () => [
          { face: 'soldier' },
          '|峠道の先に、ひとりの兵が立っている。',
          '|飾りのない兜。使い込まれた剣。どこにでもいそうな、魔王軍の兵卒だ。',
          'ロイ|魔王軍……！',
          'ネル|ひとりだけ？',
          '兵卒|峠を越える者は通すなと言われている。……悪く思うな。',
          { battle: 'soldier', checkpoint: true },
          { flag: 'soldier_done' }, { journal: 'soldier' },
          { silence: 1600 },
          { slow: 'ロイ|……勝った、のか？' },
          { slow: 'ネル|もう一人いたら、終わってた……。' },
          { silence: 2600 },
          'ティオ|……手当て、しないと。',
          'ティオ|峠の向こうに、村が見えるよ。',
          'ロイ|……行こう。',
          { go: 'toka' },
        ],
      },
    ],
    onEnter: (g) => has(g, 'pass_arrived') ? null : [
      { flag: 'pass_arrived' },
      'ロイ|この峠を越えれば、トウカ村だ。',
    ],
  };

  MAPS.toka = {
    name: 'トウカ村', bgm: 'toka', slow: true, noExit: true,
    rows: [
      'TTTTTTTTTTTTTTTT',
      'T,,..........,,T',
      'T..............T',
      'T..,...PP...,..T',
      'T......PP......T',
      'T,..PPPPPPPP..,T',
      'T...P......P...T',
      'T...P......P...T',
      'T...PPPPPPPP...T',
      'T,.....PP.....,T',
      'T......PP......T',
      'TTTTTTTPPTTTTTTT',
    ],
    houses: [
      { x: 6, y: 1, w: 4, h: 2, roof: '#d0703a', sign: '集' },
      { x: 1, y: 1, w: 3, h: 2, roof: '#e0a040' },
      { x: 12, y: 1, w: 3, h: 2, roof: '#5aa0c0' },
    ],
    deco: [
      { x: 6, y: 6, w: 4, h: 2, type: 'flowerbed' },
      { x: 10, y: 3, type: 'banner' },
      { x: 3, y: 3, type: 'flowers' }, { x: 12, y: 9, type: 'flowers' },
    ],
    exits: [{ x: 7, y: 11 }, { x: 8, y: 11 }],
    start: { x: 7, y: 10, dir: 'up' },
    npcs: [
      {
        id: 'tchief', x: 7, y: 3, look: 'chief', dir: 'down',
        important: () => true,
        talk: () => [
          { slow: '村長|ようこそ、トウカ村へ。お噂は、峠を越えて届いております。' },
          { slow: '村長|ハルナ村の魔獣を討ち、セナ村の病を祓い……そして、峠の魔王軍まで退けてくださった。' },
          { slow: '村長|この村には、もう戦える者がおりません。砦の兵がいつ山を下りてくるかと、皆、夜も眠れずにおりました。' },
          { slow: '村長|ですが、ようやく……。' },
          { crowd: true },
          { ending: '村長|よろしくお願いします。勇者様' },
        ],
      },
      { id: 'tinn', x: 2, y: 4, look: 'woman', talk: () => ['宿のおかみ|お部屋は一番いいのを用意してありますからね。お代なんて、とんでもない！', '宿のおかみ|そうそう、宿場町ミロの一座が、来年の芝居に皆さまの場面を入れるんですって！'] },
      {
        id: 'told', x: 13, y: 4, look: 'oldman', dir: 'left',
        talk: () => [
          '老人|峠の向こうの砦にはな、ああいう兵が何百と詰めておる。',
          '老人|……じゃが、もう安心じゃ。あんた方が来てくださったんじゃからな。',
        ],
      },
      { id: 'tmom', x: 3, y: 9, look: 'woman2', dir: 'right', talk: () => ['母親|この子ったら、皆さまのお話を聞いてから、ずっと勇者ごっこなんですよ。'] },
      { id: 'tkid', x: 4, y: 10, look: 'kid1', dir: 'up', talk: (g) => [rumor(g, 'fell'), 'ロイ|いや、それは……。', '男の子|やっぱりすごいや！ ぼくも大きくなったら、勇者様みたいになる！'] },
      { id: 'tgirl', x: 12, y: 8, look: 'girl', dir: 'left', talk: (g) => [rumor(g, 'style'), 'ティオ|あの、ちょっと違って……。', '村の娘|わあ、謙遜までなさるなんて！'] },
      {
        id: 'tyouth', x: 13, y: 10, look: 'hunter2', dir: 'left',
        talk: (g) => [
          rumor(g, 'retry'),
          '若者|それに、セナ村でおっしゃったんでしょう？ 「恐れるな、夜明けは必ず来る」って。',
          'ネル|…………。',
        ],
      },
    ],
    points: [
      { id: 'banner', x: 10, y: 3, label: '手書きの看板', talk: () => ['|「歓迎　勇者様ご一行」と、大きな手書きの文字。', '|絵の具がまだ乾ききっていない。'] },
      { id: 'flowerbed', x: 6, y: 6, w: 4, h: 2, label: '花壇', talk: () => ['|色とりどりの花が咲いている。よく手入れされている。'] },
    ],
    onEnter: (g) => has(g, 'toka_arrived') ? null : [
      { flag: 'toka_arrived' },
      { silence: 700 },
      '村人|……旅の方？ もしや、峠を越えて……？',
      '村人|みんな！ 来てくださったぞ！ 峠の魔王軍を倒した方々だ！',
      { crowdIn: true },
      '村の女|ハルナ村の魔獣を、一撃で仕留めた方々でしょう？',
      'ロイ|魔獣じゃなくて、イノシシ——',
      '村の男|セナ村では、病人を癒して回ったと聞きましたよ！',
      '村人|峠の岩山を一振りで崩して、魔王軍の兵を埋めてしまったとか！',
      'ネル|あれは、たまたま——',
      '村人|さあさあ、村長がお待ちです！ 広場の奥へどうぞ！',
    ],
  };

  // 移動時の道中イベント（初回のみ）
  const ROADS = {
    harna: (g) => has(g, 'road_rat') ? null : [
      { flag: 'road_rat' },
      '|森の街道。木漏れ日の下を、一行は北へ歩いた。',
      'ティオ|……何か、茂みが動いた。',
      'ロイ|来るぞ！',
      { battle: 'rat', tutorial: true },
      'ネル|ふう。肩慣らしにはちょうどいいわね。',
    ],
  };

  window.GameData = { LOOKS, JOURNAL, PLACES, MAPS, ROADS, objective, rumor };
})();
