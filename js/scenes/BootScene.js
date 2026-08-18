export default class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  preload() {
    // v0.9 uses procedurally generated pixel textures so local file loading
    // is optional and the game works cleanly even from a simple static host.
  }

  create() {
    // --- Character / equipment ---
    // Original Realmforged hero closely matching the readable proportions of the
    // reference: bright square head, green tunic, blue legs, dark pixel outline.
    const playerPalette = {
      k: 0x171717,
      Y: 0xffea72,
      y: 0xd8b648,
      f: 0xf1cb7b,
      e: 0x202020,
      G: 0x75d34f,
      g: 0x3f9639,
      B: 0x3778df,
      b: 0x2455ad,
      '.': null,
    };

    this._generatePixelTexture('player', [
      '...kkkkk...',
      '..kYYYYYk..',
      '.kYfffffYk.',
      '.kYfe.efYk.',
      '.kYfffffYk.',
      '..kGGGGGk..',
      '.kGGgggGGk.',
      '.kGGgggGGk.',
      '..kBB.BBk..',
      '.kBB...BBk.',
      '..kk...kk..',
    ], playerPalette, 3);

    this._generatePixelTexture('player_walk1', [
      '...kkkkk...',
      '..kYYYYYk..',
      '.kYfffffYk.',
      '.kYfe.efYk.',
      '.kYfffffYk.',
      '..kGGGGGk..',
      '.kGGgggGGk.',
      '.kGGgggGGk.',
      '..kBB.BBk..',
      '.kB....BBk.',
      '.kk.....k..',
    ], playerPalette, 3);

    this._generatePixelTexture('player_walk2', [
      '...kkkkk...',
      '..kYYYYYk..',
      '.kYfffffYk.',
      '.kYfe.efYk.',
      '.kYfffffYk.',
      '..kGGGGGk..',
      '.kGGgggGGk.',
      '.kGGgggGGk.',
      '..kBB.BBk..',
      '.kBB....Bk.',
      '..k.....kk.',
    ], playerPalette, 3);

    this._generatePixelTexture('equip_blade', [
      '..m.',
      '.mm.',
      '.mm.',
      '..m.',
      '..m.',
      '..h.',
      '.hhh',
    ], { m: 0xdde7ef, h: 0x86603d, '.': null }, 3);
    this._generatePixelTexture('equip_greatblade', [
      '.mmm.',
      '.mmmm',
      '..mmm',
      '..mmm',
      '...m.',
      '..hhh',
      '...h.',
      '...h.',
    ], { m: 0xdde7ef, h: 0x86603d, '.': null }, 3);
    this._generatePixelTexture('equip_spear', [
      '....m',
      '...mm',
      '...m.',
      '...m.',
      '...m.',
      '...m.',
      'hhh..',
    ], { m: 0xdde7ef, h: 0x8b5a2b, '.': null }, 3);
    this._generatePixelTexture('equip_hammer', [
      '.mmmm',
      '.mmmm',
      '...m.',
      '...m.',
      '...m.',
      '..hh.',
      '..hh.',
    ], { m: 0xcdd4db, h: 0x8b5a2b, '.': null }, 3);
    this._generatePixelTexture('equip_pickaxe', [
      '..mm.',
      '.mmmm',
      '...m.',
      '...m.',
      '...m.',
      '..hh.',
      '..hh.',
    ], { m: 0xcdd4db, h: 0x8b5a2b, '.': null }, 3);
    this._generatePixelTexture('equip_fishing_rod', [
      '....l.',
      '...ll.',
      '...l..',
      '..l...',
      '..l..s',
      '.l...s',
      'h....s',
    ], { l: 0xd8bd84, h: 0x7a4b24, s: 0xd9f4ff, '.': null }, 3);

    this._generatePixelTexture('equip_helm', [
      '..mmm..',
      '.mmmmm.',
      'mmmmmmm',
      '.m...m.',
    ], { m: 0xd4b36f, '.': null }, 3);
    this._generatePixelTexture('equip_hood', [
      '..mmm..',
      '.mmmmm.',
      'mmmmmmm',
      '.mmmmm.',
    ], { m: 0x5aa05a, '.': null }, 3);
    this._generatePixelTexture('equip_crown', [
      'm.m.m',
      'mmmmm',
      '.mmm.',
    ], { m: 0x87dfff, '.': null }, 3);
    this._generatePixelTexture('equip_chest_light', [
      '.mmmm.',
      'mmmmmm',
      'mmmmmm',
      '.mmmm.',
    ], { m: 0x886544, '.': null }, 3);
    this._generatePixelTexture('equip_chest_heavy', [
      '.m..m.',
      'mmmmmm',
      'mmmmmm',
      'mmmmmm',
    ], { m: 0xadb7c0, '.': null }, 3);
    this._generatePixelTexture('equip_boots', [
      'mm..mm',
      'mmm.m.',
    ], { m: 0x7e8e9e, '.': null }, 3);
    this._generatePixelTexture('equip_pack', [
      '.mmmm.',
      'mmmmmm',
      'mmmmmm',
      '.mmmm.',
    ], { m: 0x9d7146, '.': null }, 3);


    // --- Loot / inventory icon art ---
    this._generatePixelTexture('loot_chest', [
      '..gggggg..',
      '.gYYYYYYg.',
      'gYYYYYYYYg',
      'gYYooooYYg',
      'gYYoYYoYYg',
      'gYYYYYYYYg',
      '.gggggggg.',
    ], { g:0x71451f, Y:0xc78b35, o:0xffdc72, '.':null }, 4);

    this._generatePixelTexture('inv_sword', [
      '.....m..',
      '....mm..',
      '...mm...',
      '..mm....',
      '.mm.....',
      '..h.....',
      '.hhh....',
      '..h.....',
    ], { m:0xffffff, h:0x7d552f, '.':null }, 3);
    this._generatePixelTexture('inv_axe', [
      '..mmmm..',
      '.mmmmmm.',
      '..mmmm..',
      '...h....',
      '...h....',
      '..hh....',
      '..hh....',
    ], { m:0xffffff, h:0x7d552f, '.':null }, 3);
    this._generatePixelTexture('inv_wand', [
      '.....m..',
      '....mmm.',
      '.....m..',
      '....h...',
      '...h....',
      '..h.....',
      '.h......',
    ], { m:0xffffff, h:0x916f45, '.':null }, 3);
    this._generatePixelTexture('inv_dagger', [
      '..m..m..',
      '.mm.mm..',
      '..h..h..',
      '..h..h..',
      '.hhh.hhh',
    ], { m:0xffffff, h:0x795036, '.':null }, 3);
    this._generatePixelTexture('inv_pickaxe', [
      '.mmmm...',
      'mmmmmm..',
      '...h....',
      '...h....',
      '..hh....',
      '..hh....',
    ], { m:0xffffff, h:0x795036, '.':null }, 3);
    this._generatePixelTexture('inv_rod', [
      '......m.',
      '.....m..',
      '....m...',
      '...m....',
      '..m....s',
      '.m.....s',
      'h......s',
    ], { m:0xd9be88, h:0x795036, s:0xc9f3ff, '.':null }, 3);
    this._generatePixelTexture('inv_helm', [
      '..mmmm..',
      '.mmmmmm.',
      'mmmmmmmm',
      'mm....mm',
    ], { m:0xffffff, '.':null }, 3);
    this._generatePixelTexture('inv_chestarmor', [
      '.m....m.',
      'mmmmmmmm',
      'mmmmmmmm',
      '.mmmmmm.',
      '..mmmm..',
    ], { m:0xffffff, '.':null }, 3);
    this._generatePixelTexture('inv_boots', [
      'mm...mm.',
      'mm...mm.',
      'mmm..mmm',
    ], { m:0xffffff, '.':null }, 3);
    this._generatePixelTexture('inv_pack', [
      '.mmmmmm.',
      'mmmmmmmm',
      'mmmmmmmm',
      '.mmmmmm.',
    ], { m:0xffffff, '.':null }, 3);
    this._generatePixelTexture('inv_resource', [
      '...mm...',
      '..mmmm..',
      '.mmmmmm.',
      '..mmmm..',
      '...mm...',
    ], { m:0xffffff, '.':null }, 3);

    // --- Resources / props ---
    this._generatePixelTexture('tree', [
      '....gg....',
      '..ggGGgg..',
      '.ggGGGGgg.',
      '.gGGGGGGg.',
      '..ggGGgg..',
      '....tt....',
      '....tt....',
    ], { g: 0x5ea14e, G: 0x86c86a, t: 0x7c5331, '.': null }, 4);

    this._generatePixelTexture('rock', [
      '..rrrr..',
      '.rrRRrr.',
      'rrRRRRrr',
      '.rrRRrr.',
      '..rrrr..',
    ], { r: 0x8b8d96, R: 0xb3b6bd, '.': null }, 4);

    this._generatePixelTexture('slime', [
      '...gg...',
      '..gGGg..',
      '.gGkkGg.',
      '.gGGGGg.',
      '..gGGg..',
      '...gg...',
    ], { g: 0x4cbf5a, G: 0x7adf7a, k: 0x17311c, '.': null }, 4);

    this._generatePixelTexture('ore_copper', [
      '.rrrrrr.',
      'rrcrrcrr',
      'rcrrrrcr',
      'rrcrcrrr',
      '.rrrrrr.',
    ], { r: 0x777177, c: 0xd37a3f, '.': null }, 4);
    this._generatePixelTexture('ore_iron', [
      '.rrrrrr.',
      'rriirrri',
      'rirrrirr',
      'rrirriir',
      '.rrrrrr.',
    ], { r: 0x727780, i: 0xcfd8df, '.': null }, 4);
    this._generatePixelTexture('ore_silver', [
      '.rrrrrr.',
      'rrsrrsrr',
      'rsrrssrr',
      'rrssrrsr',
      '.rrrrrr.',
    ], { r: 0x6f7782, s: 0xf7fbff, '.': null }, 4);
    this._generatePixelTexture('ore_crystal', [
      '..c.c...',
      '.ccc.c..',
      '.rcccr..',
      '.rrcrr..',
      '..rrrr..',
    ], { r: 0x58637a, c: 0x84f5ff, '.': null }, 4);
    this._generatePixelTexture('ore_obsidian', [
      '.oooooo.',
      'ooovvooo',
      'ovooooov',
      'ooovvvoo',
      '.oooooo.',
    ], { o: 0x241f2c, v: 0x8f57ff, '.': null }, 4);
    this._generatePixelTexture('ore_emberstone', [
      '.eeeeee.',
      'eefeeffe',
      'eeffeeee',
      'effeeefe',
      '.eeeeee.',
    ], { e: 0x4b2e28, f: 0xff8a1d, '.': null }, 4);

    this._generatePixelTexture('ore_tin', [
      '.rrrrrr.',
      'rrtrtrrr',
      'rtrrrtrr',
      'rrrttrrr',
      '.rrrrrr.',
    ], { r:0x62666c, t:0xaeb8c2, '.':null }, 4);
    this._generatePixelTexture('ore_verdantite', [
      '..v.v...',
      '.vvv.v..',
      '.rvvvr..',
      '.rrvrr..',
      '..rrrr..',
    ], { r:0x48584c, v:0x78df72, '.':null }, 4);
    this._generatePixelTexture('ore_gold', [
      '.rrrrrr.',
      'rrgrgrrr',
      'rgrrrgrr',
      'rrrgggrr',
      '.rrrrrr.',
    ], { r:0x675f55, g:0xffd75b, '.':null }, 4);
    this._generatePixelTexture('ore_cobalt', [
      '.rrrrrr.',
      'rrcccrrr',
      'rcrrrccr',
      'rrccrrrr',
      '.rrrrrr.',
    ], { r:0x39495c, c:0x438bff, '.':null }, 4);
    this._generatePixelTexture('ore_moonstone', [
      '..m.mm..',
      '.mMMm...',
      '.rmMMr..',
      '.rrmrr..',
      '..rrrr..',
    ], { r:0x50576b, m:0xbecbff, M:0xf5f2ff, '.':null }, 4);
    this._generatePixelTexture('ore_starsteel', [
      '..s.s...',
      '.ssSss..',
      '.rSSSrr.',
      '.rrSrr..',
      '..rrrr..',
    ], { r:0x393846, s:0x75e6ff, S:0xfff39a, '.':null }, 4);

    this._generatePixelTexture('cache_crypt', [
      '.mmmmmm.',
      '.mggggm.',
      '.mggggm.',
      '.mmmmmm.',
    ], { m: 0x6f7b63, g: 0xb8b46d, '.': null }, 4);
    this._generatePixelTexture('cache_grotto', [
      '.mmmmmm.',
      '.mccccm.',
      '.mccccm.',
      '.mmmmmm.',
    ], { m: 0x4a3c71, c: 0x78e9ff, '.': null }, 4);
    this._generatePixelTexture('cache_ember', [
      '.mmmmmm.',
      '.mffffm.',
      '.mffffm.',
      '.mmmmmm.',
    ], { m: 0x6a3a28, f: 0xff8a1d, '.': null }, 4);

    this._generatePixelTexture('portal_crypt', [
      '..gggg..',
      '.g....g.',
      'g......g',
      '.g....g.',
      '..gggg..',
    ], { g: 0x9be28f, '.': null }, 6);
    this._generatePixelTexture('portal_grotto', [
      '..cccc..',
      '.c....c.',
      'c......c',
      '.c....c.',
      '..cccc..',
    ], { c: 0x76efff, '.': null }, 6);
    this._generatePixelTexture('portal_ember', [
      '..ffff..',
      '.f....f.',
      'f......f',
      '.f....f.',
      '..ffff..',
    ], { f: 0xff8a47, '.': null }, 6);

    this._generatePixelTexture('decor_grass', [
      '..g..',
      '.gg..',
      '..g..',
      '.g.g.',
    ], { g: 0x6fb65b, '.': null }, 3);
    this._generatePixelTexture('decor_flower', [
      '.p.p.',
      '..y..',
      '..g..',
      '..g..',
    ], { p: 0xff7cd6, y: 0xfff3a5, g: 0x4da04d, '.': null }, 3);
    this._generatePixelTexture('decor_shell', [
      '.bbb.',
      'bbbbb',
      '.bbb.',
    ], { b: 0xf0eadb, '.': null }, 3);
    this._generatePixelTexture('decor_bush', [
      '.gggg.',
      'ggGGgg',
      '.gggg.',
    ], { g: 0x5d9a52, G: 0x80c06f, '.': null }, 4);
    this._generatePixelTexture('decor_pebbles', [
      'r.r.r',
      '.r.r.',
      'r...r',
    ], { r: 0xa7acb0, '.': null }, 3);
    this._generatePixelTexture('decor_stump', [
      '.ttt.',
      'ttTtt',
      '.ttt.',
    ], { t: 0x8d6038, T: 0xb07b49, '.': null }, 4);
    this._generatePixelTexture('decor_fern', [
      '..g..',
      '.ggg.',
      'ggggg',
      '.g.g.',
    ], { g: 0x5ca36d, '.': null }, 3);
    this._generatePixelTexture('decor_reeds', [
      '.ggg.',
      '.ggg.',
      '.ggg.',
    ], { g: 0xa6c26e, '.': null }, 3);
    this._generatePixelTexture('decor_dead_shrub', [
      '.bbb.',
      'bbbbb',
      '.b.b.',
    ], { b: 0x8f7a5f, '.': null }, 3);

    // --- UI / inventory icon textures (reference-inspired, procedural) ---
    this._generatePixelTexture('pq_resource', [
      '..oo..',
      '.oooo.',
      '.oOOo.',
      '.oooo.',
      '..oo..',
    ], { o:0x9ea6a9, O:0xcfd6d8, '.':null }, 4);
    this._generatePixelTexture('pq_pickaxe', [
      '..mm..',
      '.mmmm.',
      '...m..',
      '...m..',
      '..wh..',
      '..wh..',
    ], { m:0x9aa7b7, w:0xf4dc84, h:0x8b5c33, '.':null }, 4);
    this._generatePixelTexture('pq_sword', [
      '...m...',
      '..mmm..',
      '..mmm..',
      '...m...',
      '...m...',
      '..whw..',
      '...h...',
    ], { m:0xdfe8ef, w:0xf1c95e, h:0x84572f, '.':null }, 4);
    this._generatePixelTexture('pq_axe', [
      '.mmm...',
      'mmmmm..',
      '.mmm...',
      '...m...',
      '...m...',
      '..wh...',
      '..hh...',
    ], { m:0xcad6de, w:0xf0c860, h:0x8a5b31, '.':null }, 4);
    this._generatePixelTexture('pq_wand', [
      '...s...',
      '..sss..',
      '...s...',
      '...g...',
      '..wh...',
      '...h...',
      '...h...',
    ], { s:0x76efff, g:0x95f08c, w:0xf7dd88, h:0x89562d, '.':null }, 4);
    this._generatePixelTexture('pq_dagger', [
      '..m....',
      '.mmm...',
      '..m....',
      '..m....',
      '.whw...',
      '..h....',
    ], { m:0xf2a7d9, w:0xffe178, h:0x86552d, '.':null }, 4);
    this._generatePixelTexture('pq_helm', [
      '..mmm..',
      '.mMMM..',
      'mMMMMm.',
      '.m...m.',
      '..mmm..',
    ], { m:0xb88a42, M:0xe4c561, '.':null }, 4);
    this._generatePixelTexture('pq_chest', [
      '.mmmm..',
      'mMMMMm.',
      'mMmmMm.',
      '.m..m..',
      '.m..m..',
    ], { m:0xb24f58, M:0xd9d5d2, '.':null }, 4);
    this._generatePixelTexture('pq_boots', [
      '.bb.bb.',
      '.bb.bb.',
      '.BB.BB.',
      '..b.b..',
    ], { b:0x7d5632, B:0xb78658, '.':null }, 4);
    this._generatePixelTexture('pq_pack', [
      '..bb...',
      '.bGGb..',
      '.bGGb..',
      '.bggb..',
      '..bb...',
    ], { b:0x8c5b33, G:0x78a4d8, g:0x40607c, '.':null }, 4);
    this._generatePixelTexture('pq_tool', [
      '..bb...',
      '.brrb..',
      '.brrb..',
      '.byyb..',
      '..bb...',
    ], { b:0x85562f, r:0xc94747, y:0xe0d47f, '.':null }, 4);
    this._generatePixelTexture('pq_starweapon', [
      '...m....',
      '..mmm...',
      '..mmm.ss',
      '...m..ss',
      '...m...s',
      '..whw...',
      '...h....',
      '.yy.....',
    ], { m:0x78f068, s:0xffd96d, w:0xf4d06d, h:0x8b5a31, y:0xffe991, '.':null }, 4);
    this._generatePixelTexture('pq_decor', [
      '..pp..',
      '.pPPp.',
      '..gg..',
      '.bbbb.',
      '.bbbb.',
    ], { p:0xff99cf, P:0xffe6a6, g:0x6fb55e, b:0x8b5b32, '.':null }, 4);

    // --- Enemy textures ---
    this._generatePixelTexture('enemy_slime', [
      '..gggg..',
      '.gGGGGg.',
      'gGGggGGg',
      'gGeeeeGg',
      '.gggggg.',
    ], { g:0x55c067, G:0x8fe08e, e:0x222222, '.':null }, 4);
    this._generatePixelTexture('enemy_crypt_slime', [
      '..mmmm..',
      '.mMMMMm.',
      'mMMmmMMm',
      'mMeeeeMm',
      '.mmmmmm.',
    ], { m:0x60795b, M:0x93b087, e:0x1c1c1c, '.':null }, 4);
    this._generatePixelTexture('enemy_crystal_slime', [
      '..cccc..',
      '.cCCCCc.',
      'cCCccCCc',
      'cCeeeeCc',
      '.cccccc.',
    ], { c:0x57c5db, C:0x8df1ff, e:0x202020, '.':null }, 4);
    this._generatePixelTexture('enemy_ember_slime', [
      '..ffff..',
      '.fFFFFf.',
      'fFFffFFf',
      'fFeeeeFf',
      '.ffffff.',
    ], { f:0xd35f2e, F:0xff9e58, e:0x241814, '.':null }, 4);
    this._generatePixelTexture('enemy_boar', [
      '.bbbb...',
      'bBbbBb..',
      'bBeeBb..',
      '.bbbbbb.',
      '.w.ww.w.',
    ], { b:0x795033, B:0xa66b43, e:0x1f1f1f, w:0xe7e1d5, '.':null }, 4);
    this._generatePixelTexture('enemy_beetle', [
      '..pp....',
      '.pPPp...',
      '.pPPp...',
      '.pppp...',
      '.l..l...',
    ], { p:0x8a64d8, P:0xb899f2, l:0x2a2a2a, '.':null }, 4);
    this._generatePixelTexture('enemy_wisp', [
      '...cc...',
      '..cCCc..',
      '.cCeeCc.',
      '..cCCc..',
      '...cc...',
      '..c..c..',
    ], { c:0x74d6ff, C:0xd4fbff, e:0x1b1b1b, '.':null }, 4);
    this._generatePixelTexture('enemy_skeleton', [
      '..ww....',
      '.wWWw...',
      '.wWew...',
      '.wwww...',
      '..b.b...',
      '.b...b..',
    ], { w:0xe6e2dc, W:0xf8f6f2, e:0x1b1b1b, b:0x7c5a3b, '.':null }, 4);

    // --- Additional survival building / trap textures ---
    this._generatePixelTexture('build_chair', ['.bb.','bbbb','.bb.','b..b'], {b:0x9a653c,'.':null}, 5);
    this._generatePixelTexture('build_table', ['rrrrrr','rRRRRr','..rr..','..rr..'], {r:0x77777f,R:0xa8a8ae,'.':null}, 5);
    this._generatePixelTexture('build_torch', ['..f..','.fff.','..f..','..h..','..h..'], {f:0xffa329,h:0x75502f,'.':null}, 5);
    this._generatePixelTexture('build_flower', ['.p.p.','..y..','..g..','.bbb.','.bbb.'], {p:0xff86cf,y:0xffec7d,g:0x5aa552,b:0x9a5e38,'.':null}, 4);
    this._generatePixelTexture('build_rug', ['rrrrrrrr','ryyyyyyr','ryrrrryr','ryrrrryr','ryyyyyyr','rrrrrrrr'], {r:0x9e323a,y:0xe1ad55}, 5);
    this._generatePixelTexture('build_banner', ['.gggg.','.gGGg.','.gGGg.','.gGGg.','..gg..','..gg..'], {g:0x2f7d3d,G:0x58b866,'.':null}, 5);
    this._generatePixelTexture('build_bookshelf', ['bbbbbb','brrrrb','bgyygb','brrrrb','bbyybb','bbbbbb'], {b:0x74462c,r:0xb15c42,g:0x5ca86b,y:0xd9b64a}, 5);
    this._generatePixelTexture('build_lantern', ['..y..','.yyy.','.ywy.','..h..','.hhh.'], {y:0xffdd69,w:0xfff8c5,h:0x6c5a48,'.':null}, 5);
    this._generatePixelTexture('build_bed', ['rrrrrr','rwwwwr','rbbbbR','rbbbbR'], {r:0x8b4a38,w:0xe9e3d8,b:0x4f7dc0,R:0x6a3428}, 5);
    this._generatePixelTexture('build_crate', ['bbbbbb','bBbbBb','bbBBbb','bBbbBb','bbbbbb'], {b:0x8a5d35,B:0xb47b47}, 5);
    this._generatePixelTexture('build_fence', ['b..b..b','bbbbbbb','b..b..b','b..b..b'], {b:0x9a6338,'.':null}, 5);
    this._generatePixelTexture('build_wood_wall', ['bbbbbbbb','bBbbBbbb','bbbbbbbb','bbBbbBbb','bbbbbbbb'], {b:0x74482e,B:0x9e6941}, 5);
    this._generatePixelTexture('build_stone_wall', ['rrrrrrrr','rRRrrRRr','rrrrrrrr','RRrrRRrr','rrrrrrrr'], {r:0x757984,R:0xa8adb6}, 5);
    this._generatePixelTexture('build_barricade', ['s...s...s','.s.s.s.s.','bbbbbbbb','bbbbbbbb'], {s:0xc6c8ce,b:0x7f4c2d,'.':null}, 5);
    this._generatePixelTexture('build_spike_trap', ['s.s.s.s.','.s.s.s.s','s.s.s.s.','rrrrrrrr'], {s:0xc9ced5,r:0x6f6f75,'.':null}, 5);
    this._generatePixelTexture('build_frost_trap', ['..cccc..','.cCCCCc.','cCCwwCCc','.cCCCCc.','..cccc..'], {c:0x58bfe5,C:0x92efff,w:0xeafcff,'.':null}, 5);
    this._generatePixelTexture('build_ember_trap', ['..ffff..','.fFFFFf.','fFFyyFFf','.fFFFFf.','..ffff..'], {f:0xc84f2c,F:0xff7c37,y:0xffd45c,'.':null}, 5);
    this._generatePixelTexture('build_campfire', ['..fFf..','.fFFFf.','..bbb..','.bbbbb.'], {f:0xff762c,F:0xffd254,b:0x795038,'.':null}, 5);
    this._generatePixelTexture('build_cabin', ['...rr...','..rrrr..','.rrrrrr.','bbbbbbbb','bwwddwwb','bwwddwwb','bbbbbbbb'], {r:0x74452e,b:0x95603b,w:0xd6e8ef,d:0x54311f,'.':null}, 7);
    this._generatePixelTexture('build_watchtower', ['..bbbb..','.bbbbbb.','...bb...','...bb...','..b..b..','.b....b.'], {b:0x875534,'.':null}, 6);
    this._generatePixelTexture('build_scarecrow', ['..h..','..o..','.oooo.','..b..','..b..','.b.b.'], {h:0xd5b25f,o:0x86603b,b:0x6a472c,'.':null}, 5);
    this._generatePixelTexture('build_trophy_moss', ['..g..','.gGg.','ggGgg','..b..','.bbb.'], {g:0x67a55d,G:0xa4d18f,b:0xb98d52,'.':null}, 5);
    this._generatePixelTexture('build_trophy_prism', ['..c..','.cCc.','cCwCc','..b..','.bbb.'], {c:0x64d8ec,C:0x9bf4ff,w:0xffffff,b:0xb98d52,'.':null}, 5);
    this._generatePixelTexture('build_trophy_ember', ['..f..','.fFf.','fFyFf','..b..','.bbb.'], {f:0xe45a2e,F:0xff8b3f,y:0xffe26a,b:0xb98d52,'.':null}, 5);
    this._generatePixelTexture('build_trophy_mire', ['..g..','.gGg.','gGwGg','..b..','.bbb.'], {g:0x4e8b4b,G:0x84d276,w:0xe0ffd8,b:0xb98d52,'.':null}, 5);
    this._generatePixelTexture('build_trophy_frost', ['..c..','.cCc.','cCwCc','..b..','.bbb.'], {c:0x8ac4e0,C:0xc8f1ff,w:0xffffff,b:0xb98d52,'.':null}, 5);
    this._generatePixelTexture('build_bench', ['bbbbbbbb','bBBBBBBb','..b..b..','..b..b..'], {b:0x80502f,B:0xae7448,'.':null}, 5);
    this._generatePixelTexture('build_weapon_rack', ['b....b','bbbbbb','.smas.','.smas.','b....b'], {b:0x75482b,s:0xdce3e8,m:0x8b653e,a:0xc89444,'.':null}, 5);
    this._generatePixelTexture('build_moon_lamp', ['..mmm..','.mMwm.','mMwwwMm','.mMwm.','..hhh..'], {m:0x8f9fe0,M:0xcbd4ff,w:0xffffff,h:0x6f6b8a,'.':null}, 5);
    this._generatePixelTexture('build_star_obelisk', ['...s...','..sSs..','..sSs..','.sSSSs.','..sSs..','..bbb..','.bbbbb.'], {s:0x6eddf0,S:0xffe985,b:0x666778,'.':null}, 6);
    this._generatePixelTexture('build_cobalt_gate', ['c.c.c.c','ccccccc','cCCCCCc','cC...Cc','cC...Cc','cC...Cc'], {c:0x356ac7,C:0x659dff,'.':null}, 6);
    this._generatePixelTexture('build_moon_trap', ['..mmmm..','.mMMMMm.','mMMwwMMm','.mMMMMm.','..mmmm..'], {m:0x8f9bd5,M:0xcbd3ff,w:0xffffff,'.':null}, 5);
    this._generatePixelTexture('build_star_mine', ['..ssss..','.sSSSSs.','sSSyySSs','.sSSSSs.','..ssss..'], {s:0x54cce6,S:0x94efff,y:0xffec79,'.':null}, 5);

    // --- Night enemy + boss textures ---
    this._generatePixelTexture('enemy_bat', ['b.....b','.b...b.','bbbbb','beebe','.b.b.'], {b:0x655095,e:0xff6e9e,'.':null}, 5);
    this._generatePixelTexture('enemy_stalker', ['..pp..','.pPPp.','pPeep','..pp..','.p..p.'], {p:0x372949,P:0x61457a,e:0xd47cff,'.':null}, 5);
    this._generatePixelTexture('enemy_grave_knight', ['..mmm..','.mMMMm.','mMeeeMm','mMMMMMm','.m.m.m.'], {m:0x565b66,M:0x888f9b,e:0xc4ff79,'.':null}, 5);
    this._generatePixelTexture('enemy_void_eye', ['..ppp..','.pPPPp.','pPPePPp','.pPPPp.','..ppp..'], {p:0x50377b,P:0x8a62c9,e:0xffd6ff,'.':null}, 5);
    this._generatePixelTexture('enemy_hound', ['.pp...','.pPpp.','pPeep','ppppp','.p.p.'], {p:0x362444,P:0x60406f,e:0xff6e7d,'.':null}, 5);
    this._generatePixelTexture('enemy_projectile', ['.cc.','cCCc','cCCc','.cc.'], {c:0x74dcff,C:0xffffff,'.':null}, 3);
    this._generatePixelTexture('enemy_marsh_crawler', [
      '..ggg...',
      '.gGGGg..',
      'gGe.eGg.',
      '.ggggg..',
      'l.l.l.l.',
    ], { g:0x477c46, G:0x7ab76a, e:0x202020, l:0x2a3a2a, '.':null }, 5);
    this._generatePixelTexture('enemy_frost_wolf', [
      '.ww...w.',
      'wWWw.ww.',
      'wWeewWw.',
      '.wWWWWw.',
      '.w.w..w.',
    ], { w:0xa9c8dc, W:0xe4f5ff, e:0x24455d, '.':null }, 5);
    this._generatePixelTexture('enemy_gold_golem', [
      '..ggg...',
      '.gGGGg..',
      'gGeeGGg.',
      'gGGGGGg.',
      '.g.g.g..',
    ], { g:0xb68b2e, G:0xffd65b, e:0x2b2414, '.':null }, 5);
    this._generatePixelTexture('enemy_star_sprite', [
      '..s.s...',
      '.sssss..',
      '..sSs...',
      '.s.e.s..',
      '..s.s...',
    ], { s:0x74dfff, S:0xffef86, e:0x182031, '.':null }, 5);

    this._generatePixelTexture('boss_moss', ['...ggg...','..gGGGg..','.gGggGGg.','gGGeeeeGg','gGGGGGGGg','.ggGgGgg.','..g.g.g..'], {g:0x476f42,G:0x83b879,e:0x251c17,'.':null}, 6);
    this._generatePixelTexture('boss_prism', ['...ccc...','..cCCCc..','.cCwwwCc.','cCCeeeeCc','cCCCCCcC.','.ccCccC..','..c.c.c..'], {c:0x4db9d2,C:0x8ef2ff,w:0xeaffff,e:0x37304b,'.':null}, 6);
    this._generatePixelTexture('boss_ember', ['...fff...','..fFFFf..','.fFyyyFf.','fFFeeeeFf','fFFFFFFFf','.ffFfFff.','..f.f.f..'], {f:0xbe4929,F:0xff7534,y:0xffd454,e:0x3a1b16,'.':null}, 6);
    this._generatePixelTexture('boss_moon', ['...ppp...','..pPPPp..','.pPwwwPp.','pPPeeeePp','pPPPPPPPp','.ppPpPpp.','..p.p.p..'], {p:0x493967,P:0x8870b4,w:0xded8ff,e:0x271d35,'.':null}, 6);

    // --- Terrain tiles in a brighter medieval/pixel style ---
    this._generatePixelTexture('grass_meadow', [
      'abbabbab',
      'bbababbb',
      'abbbabba',
      'bababbab',
      'abbababb',
      'bbabbaba',
      'ababbbab',
      'bbababba',
    ], { a: 0x5d9448, b: 0x6fa655 }, 8);
    this._generatePixelTexture('grass_forest', [
      'abbcbbab',
      'bbababbb',
      'abbbcbba',
      'bababbab',
      'abbababb',
      'bbabbaba',
      'abacbbab',
      'bbababba',
    ], { a: 0x4c7d42, b: 0x5f914d, c: 0x6ea859 }, 8);
    this._generatePixelTexture('grass_highlands', [
      'abbabbab',
      'bbacbbbb',
      'abbbabba',
      'bababbab',
      'abbabacb',
      'bbabbaba',
      'ababbbab',
      'bbacabba',
    ], { a: 0x6f8f48, b: 0x7ea157, c: 0x92af67 }, 8);
    this._generatePixelTexture('grass_crystal', [
      'abbabbab',
      'bbacbbbb',
      'abbbcbba',
      'bacabbab',
      'abbabacb',
      'bbabbaba',
      'abacbbab',
      'bbababba',
    ], { a: 0x588f5f, b: 0x67a76c, c: 0x88d4c6 }, 8);
    this._generatePixelTexture('grass_ash', [
      'abbabbab',
      'bbacbbbb',
      'abbbcbba',
      'bacabbab',
      'abbabacb',
      'bbabbaba',
      'abacbbab',
      'bbababba',
    ], { a: 0x758353, b: 0x8b8d58, c: 0xad7148 }, 8);
    this._generatePixelTexture('grass_marsh', [
      'abbcbbab',
      'bbababbb',
      'abcbabba',
      'babdbbab',
      'abbabacb',
      'bbabbaba',
      'abacbbab',
      'bbababba',
    ], { a:0x4e7350, b:0x5f8758, c:0x789b63, d:0x3f5e45 }, 8);
    this._generatePixelTexture('grass_frost', [
      'abbcbbab',
      'bbababbb',
      'abcbabba',
      'bababbab',
      'abbabacb',
      'bbabbaba',
      'abacbbab',
      'bbababba',
    ], { a:0x7ea89b, b:0x91bcae, c:0xc9e5dd }, 8);

    this._generatePixelTexture('sand_tile', [
      'abbabbab',
      'bbababbb',
      'abbbabba',
      'bababbab',
      'abbababb',
      'bbabbaba',
      'ababbbab',
      'bbababba',
    ], { a: 0xcbb46e, b: 0xdeca88 }, 8);
    this._generatePixelTexture('water_shallow', [
      'abbabbab',
      'bbababbb',
      'abbbabba',
      'bababbab',
      'abbababb',
      'bbabbaba',
      'ababbbab',
      'bbababba',
    ], { a: 0x417fcd, b: 0x5293dd }, 8);
    this._generatePixelTexture('water_deep', [
      'abbabbab',
      'bbababbb',
      'abbbabba',
      'bababbab',
      'abbababb',
      'bbabbaba',
      'ababbbab',
      'bbababba',
    ], { a: 0x3157b8, b: 0x3c66c5 }, 8);

    // dungeon floors resemble the reference's stone interior.
    this._generatePixelTexture('dungeon_wall', [
      'aaaaaaaa',
      'abbbbbba',
      'abccccba',
      'abccccba',
      'abccccba',
      'abccccba',
      'abbbbbba',
      'aaaaaaaa',
    ], { a:0x5b5b67, b:0x8c8c97, c:0xbdbdc7 }, 8);
    this._generatePixelTexture('dungeon_carpet', [
      'aaaaaaab',
      'accccccb',
      'acddddcb',
      'acddddcb',
      'acddddcb',
      'acddddcb',
      'accccccb',
      'baaaaaaa',
    ], { a:0xb48b4d, b:0xe1b95f, c:0x7c1a1a, d:0xa62c2c }, 8);
    this._generatePixelTexture('dungeon_torch', [
      '..m..',
      '..f..',
      '.fff.',
      '..h..',
      '..h..',
    ], { m:0x6f6f6f, f:0xffb347, h:0x585858, '.':null }, 4);
    this._generatePixelTexture('dungeon_statue', [
      '..ss..',
      '.ssss.',
      '.sSSs.',
      '.ssss.',
      '..bb..',
      '..bb..',
    ], { s:0xcfcfd8, S:0xe8e8ef, b:0x8e8e96, '.':null }, 4);

    this._generatePixelTexture('dungeon_moss', [
      'aabcaabc',
      'bbabbaab',
      'cbaabbca',
      'abbaabbb',
      'aabcaabc',
      'bbabbaab',
      'cbaabbca',
      'abbaabbb',
    ], { a: 0xb5b2b6, b: 0xc8c6ca, c: 0x97949b }, 8);
    this._generatePixelTexture('dungeon_crystal', [
      'aabdaabc',
      'bbabbaab',
      'cbaabbca',
      'abbaabbb',
      'aabcaadc',
      'bbabbaab',
      'cbaabbca',
      'abbaabbb',
    ], { a: 0xb8b7c0, b: 0xcbc9d3, c: 0x9a99a6, d: 0x84dfff }, 8);
    this._generatePixelTexture('dungeon_ember', [
      'aabdaabc',
      'bbabbaab',
      'cbaabbca',
      'abbaabbb',
      'aabcaadc',
      'bbabbaab',
      'cbaabbca',
      'abbaabbb',
    ], { a: 0xb5afab, b: 0xc9c2bf, c: 0x968f8e, d: 0xe58d59 }, 8);

    this.scene.start('WorldScene');
    this.scene.launch('UIScene');
  }

  _generatePixelTexture(key, rows, palette, scale = 2) {
    if (this.textures.exists(key)) this.textures.remove(key);
    const width = rows[0].length * scale;
    const height = rows.length * scale;
    const g = this.make.graphics({ x: 0, y: 0, add: false });
    rows.forEach((row, y) => {
      [...row].forEach((char, x) => {
        const color = palette[char];
        if (color === null || color === undefined) return;
        g.fillStyle(color, 1);
        g.fillRect(x * scale, y * scale, scale, scale);
      });
    });
    g.generateTexture(key, width, height);
    g.destroy();
  }
}
