// 原创矢量美术生成器：《变化与对应》第三版 · 七幕视觉小说
// 全部图形由本文件生成，不依赖外部图片、字体或联网资源。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = (...p) => { const f = path.join(ROOT, ...p); fs.mkdirSync(path.dirname(f), { recursive: true }); return f; };
const save = (file, body) => fs.writeFileSync(out(...file), body, 'utf8');
const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice">${body}</svg>\n`;

// ---------------------------------------------------------------------------
// 七幕背景：用几何形、渐变、剪影与纹理搭建，不写任何文字。
// ---------------------------------------------------------------------------
const bg = [];
const tex = `<pattern id="grain" width="18" height="18" patternUnits="userSpaceOnUse"><circle cx="3" cy="4" r=".55" fill="#fff" opacity=".18"/><circle cx="12" cy="2" r=".35" fill="#fff" opacity=".12"/><circle cx="9" cy="12" r=".6" fill="#1b100a" opacity=".12"/><circle cx="16" cy="15" r=".4" fill="#fff" opacity=".12"/></pattern>`;
const vig = (id, c = '#0c0806', op = '.82') => `<radialGradient id="${id}" cx="50%" cy="46%" r="76%"><stop offset=".42" stop-color="${c}" stop-opacity="0"/><stop offset="1" stop-color="${c}" stop-opacity="${op}"/></radialGradient>`;
const stars = (n, seed = 1) => { let s = seed, r = (() => { let x = s; return () => { x = (x * 9301 + 49297) % 233280; return x / 233280; }; })(); let o = ''; for (let i = 0; i < n; i++) o += `<circle cx="${(r() * 1600).toFixed(0)}" cy="${(40 + r() * 360).toFixed(0)}" r="${(.7 + r() * 1.8).toFixed(1)}" fill="#ffe9b0" opacity="${(.25 + r() * .55).toFixed(2)}"/>`; return o; };

// 第一幕 · 尼普尔泥板室：幼发拉底河畔的赭色黄昏。
bg.push(svg(1600, 900, `<defs>
  <linearGradient id="sky" x2="0" y2="1"><stop stop-color="#1f2733"/><stop offset=".42" stop-color="#7a4233"/><stop offset=".72" stop-color="#db8741"/><stop offset="1" stop-color="#f1c178"/></linearGradient>
  <radialGradient id="sun"><stop stop-color="#ffe9b0" stop-opacity=".95"/><stop offset=".32" stop-color="#ffc56c" stop-opacity=".55"/><stop offset="1" stop-color="#ffb058" stop-opacity="0"/></radialGradient>
  <linearGradient id="floor" x2="0" y2="1"><stop stop-color="#7a452c"/><stop offset="1" stop-color="#241511"/></linearGradient>
  <linearGradient id="wall" x2="1" y2="1"><stop stop-color="#6f3b27"/><stop offset="1" stop-color="#3a211b"/></linearGradient>
  <linearGradient id="door" x2="0" y2="1"><stop stop-color="#170f0d"/><stop offset="1" stop-color="#552a1d"/></linearGradient>
  <pattern id="brick" width="112" height="58" patternUnits="userSpaceOnUse"><path d="M0 58H112M56 0V58" stroke="#e4a268" stroke-opacity=".24" stroke-width="2"/><path d="M0 2H112" stroke="#1b100d" stroke-opacity=".25" stroke-width="3"/></pattern>
  <pattern id="zig" width="84" height="26" patternUnits="userSpaceOnUse"><path d="M0 24l14-18 14 18 14-18 14 18 14-18 14 18" fill="none" stroke="#f3cca0" stroke-width="3" opacity=".45"/></pattern>
  ${tex}${vig('v')}</defs>
  <rect width="1600" height="900" fill="url(#sky)"/>
  <circle cx="1230" cy="295" r="310" fill="url(#sun)"/><circle cx="1230" cy="295" r="74" fill="#ffe4a3" opacity=".88"/>
  <path d="M0 538 Q230 470 480 510 T910 480 T1320 510 T1600 470V680H0Z" fill="#432624" opacity=".8"/>
  <!-- 远处的塔庙与民居 -->
  <g fill="#3b2424" opacity=".8"><rect x="1130" y="450" width="300" height="240"/><rect x="1160" y="375" width="240" height="85"/><rect x="1200" y="310" width="160" height="75"/><rect x="1240" y="250" width="80" height="70"/><path d="M1260 250h40l-8-62h-24Z"/><path d="M1170 540h60v150h-60zM1295 510h45v180h-45z" fill="#211416" opacity=".55"/></g>
  <g fill="#2f1c1c" opacity=".78"><path d="M0 530h180v-96h135v108h112v-70h142v250H0z"/><path d="M62 480h34v34H62zM300 503h38v39h-38zM40 580h44v60H40z" fill="#a5623b" opacity=".5"/></g>
  <!-- 近景：砖墙拱门与柱子 -->
  <rect x="0" y="0" width="1600" height="900" fill="url(#wall)" opacity=".27"/>
  <rect x="0" y="0" width="1600" height="88" fill="#2b1714"/><rect x="0" y="88" width="1600" height="42" fill="#9d5a36"/><rect x="0" y="100" width="1600" height="24" fill="url(#zig)"/>
  <g opacity=".9"><rect x="48" y="148" width="70" height="630" fill="#49271f"/><rect x="30" y="132" width="106" height="32" fill="#975a39"/><rect x="42" y="752" width="82" height="36" fill="#975a39"/><path d="M84 168v590" stroke="#e0a166" stroke-opacity=".25" stroke-width="5"/></g>
  <g opacity=".92"><rect x="1470" y="148" width="74" height="630" fill="#40221c"/><rect x="1450" y="132" width="114" height="32" fill="#875032"/></g>
  <path d="M1270 900V535Q1270 370 1410 360Q1550 370 1550 535V900Z" fill="#160e0d"/><path d="M1270 900V535Q1270 370 1410 360Q1550 370 1550 535" fill="none" stroke="#c1814d" stroke-width="18" opacity=".6"/>
  <rect x="220" y="170" width="1040" height="480" fill="url(#brick)" opacity=".22"/>
  <!-- 晾在梁上的灯与铜盘 -->
  <g><path d="M1160 70v150M1040 100v190" stroke="#2a1815" stroke-width="4"/><circle cx="1160" cy="252" r="72" fill="#ffba67" opacity=".18"/><path d="M1132 238q28-40 56 0l10 38h-76z" fill="#df9a48"/><rect x="1153" y="274" width="14" height="18" fill="#8c4e2b"/></g>
  <g opacity=".8"><ellipse cx="850" cy="246" rx="42" ry="33" fill="none" stroke="#e3b073" stroke-width="5"/><ellipse cx="850" cy="246" rx="25" ry="17" fill="#c78a55" opacity=".5"/></g>
  <!-- 地面与陶罐、泥板剪影 -->
  <path d="M0 710H1600V900H0Z" fill="url(#floor)"/><path d="M0 710H1600" stroke="#e7b177" stroke-opacity=".3" stroke-width="3"/>
  <g opacity=".85"><path d="M138 711h185l52 189H72Z" fill="#5b3324"/><path d="M132 780h202" stroke="#d18d58" opacity=".25" stroke-width="4"/><ellipse cx="244" cy="780" rx="80" ry="25" fill="#341b17"/><path d="M215 770q0-85 15-130h28q15 45 15 130Z" fill="#8d5134"/></g>
  <g transform="translate(1000 750) rotate(-7)" opacity=".96"><rect width="240" height="144" rx="22" fill="#b57e52"/><rect x="8" y="8" width="224" height="128" rx="18" fill="none" stroke="#e8ba88" stroke-opacity=".55" stroke-width="3"/><g stroke="#5f3b29" stroke-width="3" opacity=".7"><path d="M40 48h160M40 76h160M40 104h160M90 30v92M140 30v92M180 30v60"/></g></g>
  <g opacity=".5" stroke="#240f0c" stroke-width="8" fill="none"><path d="M208 390v0"/></g>
  <g fill="#1f160f" opacity=".74"><path d="M260 610q18-265-41-408 27 194-22 408Z"/><g transform="translate(190 200)"><path d="M36 60Q-30-20-112-38M36 60Q50-50-22-100M36 60Q100-40 170-50M36 60Q130 20 210 70M36 60Q-80 50-130 112M36 60Q80 110 70 176M36 60Q-30 130-18 186" fill="none" stroke="#1e2018" stroke-width="16" stroke-linecap="round"/></g></g>
  <rect width="1600" height="900" fill="url(#grain)"/><rect width="1600" height="900" fill="url(#v)"/>
`));

// 第二幕 · 笛卡尔的书房：一扇通往清晨巴黎的拱窗，案上是解析几何的雏形。
bg.push(svg(1600, 900, `<defs>
  <linearGradient id="room" x2="1" y2="1"><stop stop-color="#142a2c"/><stop offset=".6" stop-color="#293f3e"/><stop offset="1" stop-color="#0e1a1d"/></linearGradient>
  <linearGradient id="dusk" x2="0" y2="1"><stop stop-color="#243e58"/><stop offset=".55" stop-color="#a26d4f"/><stop offset="1" stop-color="#f1c889"/></linearGradient>
  <linearGradient id="desk" x2="0" y2="1"><stop stop-color="#6b3c28"/><stop offset="1" stop-color="#271713"/></linearGradient>
  <linearGradient id="curtain" x2="1" y2="1"><stop stop-color="#6d2e2c"/><stop offset="1" stop-color="#27141c"/></linearGradient>
  <linearGradient id="brass" x2="0" y2="1"><stop stop-color="#ffe0a4"/><stop offset="1" stop-color="#a36832"/></linearGradient>
  <radialGradient id="candle"><stop stop-color="#ffe8aa" stop-opacity=".92"/><stop offset=".35" stop-color="#ffb15e" stop-opacity=".33"/><stop offset="1" stop-color="#ff9a45" stop-opacity="0"/></radialGradient>
  <pattern id="damask" width="72" height="86" patternUnits="userSpaceOnUse"><path d="M36 8C12 30 20 62 36 76C52 62 60 30 36 8ZM36 24C27 38 28 52 36 61C44 52 45 38 36 24Z" fill="none" stroke="#b9935c" stroke-width="1.4" opacity=".13"/></pattern>
  ${tex}${vig('v')}</defs>
  <rect width="1600" height="900" fill="url(#room)"/><rect width="1600" height="690" fill="url(#damask)"/>
  <rect x="0" y="690" width="1600" height="210" fill="#1a1514"/><path d="M0 690H1600" stroke="#d3a36a" stroke-opacity=".3" stroke-width="3"/>
  <!-- 拱窗 -->
  <path d="M655 710V310Q655 80 930 80Q1205 80 1205 310V710Z" fill="#0c1317" stroke="#996f43" stroke-width="16"/>
  <path d="M670 700V312Q670 97 930 97Q1190 97 1190 312V700Z" fill="url(#dusk)"/>
  <circle cx="1025" cy="280" r="68" fill="#ffe6b3" opacity=".85"/><circle cx="1025" cy="280" r="135" fill="#ffd08c" opacity=".15"/>
  <g fill="#1c242d"><path d="M670 708h520V586l-56-24-52 30-75-63-92 69-69-44-78 55-62-38-36 20Z"/><path d="M876 541h38V387h-38zM1151 500h32v-90h-32z"/><path d="M884 387l13-18 13 18zM1159 410l8-13 8 13z"/></g>
  <g fill="#f6d39e" opacity=".8"><rect x="860" y="500" width="12" height="15"/><rect x="910" y="515" width="12" height="15"/><rect x="1122" y="550" width="10" height="14"/><rect x="720" y="620" width="10" height="13"/></g>
  <g stroke="#171b1d" stroke-width="13" opacity=".8"><path d="M930 110V710M682 440H1200M682 310h517"/></g>
  <!-- 帷幔 -->
  <path d="M603 65Q580 360 632 720H710Q650 380 687 105Z" fill="url(#curtain)"/><path d="M1260 65Q1285 360 1240 720H1163Q1216 380 1182 105Z" fill="url(#curtain)"/>
  <path d="M601 86Q640 220 620 375Q690 310 700 92ZM1268 86Q1228 220 1250 375Q1170 310 1162 92Z" fill="#33131c" opacity=".8"/>
  <path d="M586 78Q930 22 1280 78" fill="none" stroke="#b68a5d" stroke-width="14"/><circle cx="576" cy="79" r="19" fill="url(#brass)"/><circle cx="1286" cy="79" r="19" fill="url(#brass)"/>
  <!-- 左侧书架 -->
  <rect x="0" y="180" width="505" height="520" fill="#1a2325"/><g fill="none" stroke="#926d4a" stroke-width="13"><path d="M0 298H500M0 427H500M0 556H500M0 690H500M486 185V698"/></g>
  <g opacity=".92">${[[18,212,35,76,'#a86543'],[57,226,28,62,'#365c66'],[94,204,42,84,'#7e573b'],[144,248,25,40,'#b6985e'],[175,192,35,96,'#394851'],[220,225,29,63,'#8e5a38'],[264,200,51,88,'#305259'],[325,232,25,56,'#b37643'],[360,210,41,78,'#67423c'],[412,242,30,46,'#b49a6a']].map(([x,y,w,h,c])=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="${c}"/><path d="M${x+7} ${y+10}v${h-20}" stroke="#f7daa4" opacity=".35" stroke-width="2"/>`).join('')}</g>
  <g opacity=".86">${[[25,322,40,93,'#2c555a'],[72,334,29,81,'#8f5c3e'],[110,306,37,109,'#5a3c36'],[157,350,49,65,'#ad7e4b'],[221,330,27,85,'#3f6270'],[256,307,39,108,'#a0663c'],[309,343,35,72,'#6d4c48']].map(([x,y,w,h,c])=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="${c}"/>`).join('')}</g>
  <g transform="translate(192 585) rotate(-8)"><rect width="160" height="108" fill="#d0bb91" opacity=".72"/><path d="M24 78L154 18M30 58h56M30 68h36" stroke="#485451" stroke-width="4" opacity=".65"/><circle cx="95" cy="52" r="25" fill="none" stroke="#965438" stroke-width="4"/></g>
  <!-- 吊灯与书案 -->
  <path d="M920 0v80" stroke="#271915" stroke-width="5"/><g transform="translate(920 142)"><ellipse rx="164" ry="22" fill="#d2a35d"/><path d="M-148 7Q0 82 148 7" fill="none" stroke="#d2a35d" stroke-width="6"/><g fill="#ffe0a1"><circle cx="-118" cy="78" r="10"/><circle cx="-68" cy="98" r="10"/><circle cx="0" cy="105" r="10"/><circle cx="68" cy="98" r="10"/><circle cx="118" cy="78" r="10"/></g><circle cy="62" r="225" fill="url(#candle)" opacity=".8"/></g>
  <rect x="510" y="692" width="1090" height="52" rx="4" fill="url(#desk)"/><path d="M592 742h950l38 158H550Z" fill="#2e1a16"/>
  <g transform="translate(530 596)"><path d="M0 133h270" stroke="#d6a86e" stroke-opacity=".3" stroke-width="4"/><rect x="30" y="74" width="205" height="58" fill="#c7b086" transform="skewY(-4)"/><path d="M48 106q35-44 82-8t90-12" fill="none" stroke="#25464b" stroke-width="4"/><path d="M82 106V82M131 105V70M185 93V67" stroke="#9b4739" stroke-width="3"/></g>
  <g transform="translate(1290 570)"><path d="M0 138h142" stroke="#d6a86e" stroke-opacity=".3" stroke-width="4"/><rect x="53" y="40" width="24" height="94" fill="#dfc495"/><path d="M65 34Q53 12 68 0Q83 14 68 35Z" fill="#ffd988"/><circle cx="67" cy="30" r="110" fill="url(#candle)" opacity=".62"/><rect x="35" y="131" width="60" height="10" rx="3" fill="#c19153"/></g>
  <!-- 圆规、墨水瓶与羽毛笔 -->
  <g transform="translate(1030 690)"><path d="M0 132L119 0L152 18Z" fill="#d5ba89" opacity=".55"/><path d="M22 117q70-83 111-104M80 64l41-28" stroke="#a36b45" stroke-width="4" fill="none"/><path d="M102 65L180 5" stroke="#e4d8bf" stroke-width="5"/><path d="M147 34l31-29-8 42Z" fill="#e4d8bf"/></g>
  <rect width="1600" height="900" fill="url(#grain)"/><rect width="1600" height="900" fill="url(#v)"/>
`));

// 第三幕 · 伍尔斯索普的黄昏：苹果树下，变化的“此刻”正要被看见。
bg.push(svg(1600, 900, `<defs>
  <linearGradient id="sky" x2="0" y2="1"><stop stop-color="#1d2d3b"/><stop offset=".42" stop-color="#4b5450"/><stop offset=".7" stop-color="#c98d52"/><stop offset="1" stop-color="#f3c780"/></linearGradient>
  <radialGradient id="sun"><stop stop-color="#fff2c2" stop-opacity=".95"/><stop offset=".33" stop-color="#ffc27b" stop-opacity=".55"/><stop offset="1" stop-color="#ffb060" stop-opacity="0"/></radialGradient>
  <linearGradient id="grass" x2="0" y2="1"><stop stop-color="#3b422f"/><stop offset="1" stop-color="#131a16"/></linearGradient>
  <linearGradient id="trunk"><stop stop-color="#3b2b22"/><stop offset="1" stop-color="#120d0b"/></linearGradient>
  <linearGradient id="leaf" x2="1" y2="1"><stop stop-color="#42513a"/><stop offset="1" stop-color="#1a251c"/></linearGradient>
  ${tex}${vig('v')}</defs>
  <rect width="1600" height="900" fill="url(#sky)"/>${stars(34, 7)}
  <circle cx="330" cy="480" r="310" fill="url(#sun)"/><circle cx="330" cy="480" r="65" fill="#ffe7a8" opacity=".86"/>
  <g fill="#f3d9a0" opacity=".18"><ellipse cx="470" cy="260" rx="190" ry="24"/><ellipse cx="1100" cy="180" rx="240" ry="28"/><ellipse cx="830" cy="360" rx="150" ry="17"/></g>
  <!-- 远处的庄园 -->
  <g fill="#24292a" opacity=".9"><path d="M60 590V459l58-35 58 35v131h97V420l43-26 43 26v170z"/><path d="M88 383l30-44 30 44zM173 388l33-39 33 39z"/><path d="M242 505h70v85h-70z"/></g>
  <g fill="#ffd792" opacity=".85"><rect x="109" y="464" width="23" height="34" rx="2"/><rect x="153" y="464" width="23" height="34" rx="2"/><rect x="252" y="465" width="17" height="27"/><rect x="280" y="465" width="17" height="27"/></g>
  <g fill="#16201e"><ellipse cx="180" cy="290" rx="55" ry="18"/><ellipse cx="260" cy="310" rx="50" ry="15"/><ellipse cx="630" cy="225" rx="70" ry="20"/><ellipse cx="720" cy="245" rx="52" ry="15"/></g>
  <!-- 石墙与草地 -->
  <path d="M0 640Q320 592 680 630T1200 610T1600 620V900H0Z" fill="url(#grass)"/>
  <g fill="#31382d"><path d="M1430 645h185v120h-185z"/><path d="M1460 645v-36h54v36zM1550 645v-50h42v50z"/><path d="M1430 686h185" stroke="#111713" stroke-width="8"/></g>
  <path d="M0 820Q420 761 870 810T1600 790V900H0Z" fill="#0e1512" opacity=".8"/>
  <!-- 苹果树 -->
  <path d="M1290 900C1295 794 1265 689 1280 571C1288 518 1308 457 1305 389L1362 376C1372 450 1355 512 1358 571C1362 667 1405 791 1450 900Z" fill="url(#trunk)"/>
  <path d="M1316 505C1220 455 1145 405 1060 370M1342 480C1409 405 1468 322 1520 262M1332 431C1292 340 1244 251 1180 190M1360 495C1427 465 1505 436 1568 405" stroke="url(#trunk)" stroke-width="28" fill="none" stroke-linecap="round"/>
  <g fill="url(#leaf)"><ellipse cx="1000" cy="270" rx="345" ry="200"/><ellipse cx="1290" cy="185" rx="270" ry="175"/><ellipse cx="1480" cy="365" rx="190" ry="155"/><ellipse cx="1090" cy="360" rx="190" ry="118"/><ellipse cx="1320" cy="80" rx="212" ry="105"/></g>
  <g fill="#66704c" opacity=".5"><ellipse cx="1080" cy="180" rx="168" ry="66"/><ellipse cx="1390" cy="255" rx="150" ry="66"/><ellipse cx="1225" cy="280" rx="110" ry="42"/></g>
  <g fill="#c0452e" stroke="#5e201c" stroke-width="3">${[[945,255,16],[1040,322,13],[1120,142,15],[1230,340,13],[1310,210,17],[1420,286,14],[1510,332,15],[1170,238,10],[1380,152,11],[980,338,11],[1270,122,12],[1570,260,12]].map(([x,y,r])=>`<circle cx="${x}" cy="${y}" r="${r}"/><path d="M${x} ${y-r}q3-6 8-8" fill="none"/>`).join('')}</g>
  <g fill="none" stroke="#1b1e17" stroke-width="4" opacity=".6"><path d="M1450 900q15-68 48-92M1510 900q-7-64 25-104M380 900q4-35 20-55M60 900q20-50 44-64M720 900q-3-30-18-54"/></g>
  <!-- 飘落的叶子 -->
  <g fill="#b9814e" opacity=".75"><ellipse cx="790" cy="500" rx="11" ry="5" transform="rotate(-28 790 500)"/><ellipse cx="880" cy="590" rx="8" ry="4" transform="rotate(35 880 590)"/><ellipse cx="990" cy="460" rx="10" ry="4" transform="rotate(62 990 460)"/><ellipse cx="700" cy="620" rx="8" ry="3" transform="rotate(12 700 620)"/></g>
  <rect width="1600" height="900" fill="url(#grain)"/><rect width="1600" height="900" fill="url(#v)"/>
`));

// 第四幕 · 柏林的音乐沙龙：弦的振动里藏着函数的定义域与周期。
bg.push(svg(1600, 900, `<defs>
  <linearGradient id="wall" x2="1" y2="1"><stop stop-color="#163d47"/><stop offset=".5" stop-color="#23555a"/><stop offset="1" stop-color="#102a31"/></linearGradient>
  <linearGradient id="sky" x2="0" y2="1"><stop stop-color="#172b49"/><stop offset="1" stop-color="#81617a"/></linearGradient>
  <linearGradient id="floor"><stop stop-color="#4f3425"/><stop offset="1" stop-color="#1c1210"/></linearGradient>
  <linearGradient id="drape" x2="1" y2="1"><stop stop-color="#772f43"/><stop offset="1" stop-color="#2c1729"/></linearGradient>
  <radialGradient id="lamp"><stop stop-color="#ffe5a3" stop-opacity=".92"/><stop offset=".3" stop-color="#ffc36c" stop-opacity=".36"/><stop offset="1" stop-color="#ffb75c" stop-opacity="0"/></radialGradient>
  <linearGradient id="gold"><stop stop-color="#ffe3a5"/><stop offset="1" stop-color="#b37b3c"/></linearGradient>
  <pattern id="paper" width="64" height="64" patternUnits="userSpaceOnUse"><path d="M0 64L64 0M0 46L46 0M18 64L64 18" stroke="#d8b77a" stroke-opacity=".11" stroke-width="1"/><circle cx="32" cy="32" r="8" fill="none" stroke="#e1c88f" opacity=".12"/></pattern>
  ${tex}${vig('v')}</defs>
  <rect width="1600" height="900" fill="url(#wall)"/><rect width="1600" height="900" fill="url(#paper)"/>
  <path d="M0 722H1600V900H0Z" fill="url(#floor)"/><path d="M0 722H1600" stroke="#d4a96e" stroke-opacity=".45" stroke-width="4"/>
  <!-- 拱窗与月夜 -->
  <path d="M520 704V286Q520 66 800 58Q1080 66 1080 286V704Z" fill="#102729" stroke="#b98f58" stroke-width="14"/>
  <path d="M540 690V288Q540 88 800 79Q1060 88 1060 288V690Z" fill="url(#sky)"/>
  <circle cx="935" cy="222" r="56" fill="#ffe9b4"/><circle cx="913" cy="206" r="56" fill="#28385a" opacity=".82"/>
  <g fill="#ecdcb4" opacity=".7">${stars(28, 11)}</g>
  <g fill="#1b2735"><path d="M540 690V590l87-48 52 34 68-64 73 48 78-95 82 80 70-60 110 92v23Z"/></g>
  <g fill="#ffd898" opacity=".75"><rect x="682" y="610" width="10" height="14"/><rect x="770" y="600" width="11" height="15"/><rect x="884" y="562" width="11" height="16"/><rect x="970" y="592" width="10" height="14"/></g>
  <g stroke="#152b2e" stroke-width="11"><path d="M800 86V690M534 320H1072M534 490H1072M652 95q0 595 0 595M946 95v595"/></g>
  <!-- 厚重的帷幔 -->
  <path d="M484 80Q540 100 620 70Q584 280 650 356Q632 522 620 720H515Q486 391 483 92Z" fill="url(#drape)"/>
  <path d="M1113 80Q1050 100 979 70Q1017 280 950 356Q970 522 982 720H1088Q1115 391 1113 82Z" fill="url(#drape)"/>
  <path d="M465 79Q800 22 1134 79" stroke="#b68a59" stroke-width="13" fill="none"/><circle cx="454" cy="79" r="17" fill="url(#gold)"/><circle cx="1144" cy="79" r="17" fill="url(#gold)"/>
  <!-- 吊灯 -->
  <path d="M800 0v52" stroke="#251816" stroke-width="5"/><g transform="translate(800 117)"><path d="M-168 0H168" stroke="url(#gold)" stroke-width="12"/><g fill="none" stroke="url(#gold)" stroke-width="5"><path d="M-168 0q20 82 0 112M-100 0q18 60 0 92M-32 0q12 55 0 74M32 0q-12 55 0 74M100 0q-18 60 0 92M168 0q-20 82 0 112"/></g><g fill="#ffe4a4"><circle cx="-168" cy="115" r="9"/><circle cx="-100" cy="95" r="9"/><circle cx="-32" cy="77" r="9"/><circle cx="32" cy="77" r="9"/><circle cx="100" cy="95" r="9"/><circle cx="168" cy="115" r="9"/></g><circle cy="90" r="345" fill="url(#lamp)" opacity=".75"/></g>
  <!-- 墙上的金色振弦曲线 -->
  <g opacity=".72"><path d="M80 420q65-145 130 0t130 0 130 0" fill="none" stroke="url(#gold)" stroke-width="4"/><path d="M80 458q65-52 130 0t130 0 130 0" fill="none" stroke="url(#gold)" stroke-width="2" opacity=".6"/><path d="M80 494q65-24 130 0t130 0 130 0" fill="none" stroke="url(#gold)" stroke-width="2" opacity=".35"/></g>
  <g transform="translate(1170 450)" opacity=".9"><path d="M62 276q46-82 14-152-22-48 20-99 12 27 62 22-60 15-49 62 30 103-8 167Z" fill="#c38845"/><rect x="52" y="271" width="103" height="18" rx="8" transform="rotate(13 52 271)" fill="#77312c"/><g fill="#f1d39d"><circle cx="128" cy="108" r="7"/><circle cx="139" cy="139" r="7"/></g></g>
  <!-- 乐谱台、翻开的乐谱、弦的剪影 -->
  <g transform="translate(1288 673)"><rect x="12" y="112" width="16" height="119" fill="#24191a"/><path d="M20 228L-48 360h164l-84-132z" fill="#191415" opacity=".5"/><path d="M-40 97L42 32l56 80-93 46z" fill="#c7b18a"/><path d="M-22 109L55 52M-7 128l77-55M17 161l49-39" stroke="#917445" stroke-width="4" fill="none"/><g fill="#251e1c"><ellipse cx="2" cy="98" rx="8" ry="5" transform="rotate(-25 2 98)"/><ellipse cx="52" cy="76" rx="8" ry="5" transform="rotate(-25 52 76)"/><ellipse cx="24" cy="120" rx="8" ry="5" transform="rotate(-25 24 120)"/></g></g>
  <g fill="#a4774e" opacity=".65"><rect x="50" y="715" width="390" height="185" rx="15"/><path d="M73 793h344M73 825h344M73 857h344" stroke="#3a2521" stroke-width="3"/></g>
  <g fill="#b4d0c4" opacity=".22"><path d="M1180 770q30-110 80 0t80 0 80 0" fill="none" stroke="#d4ecdf" stroke-width="3"/><path d="M1180 792q30-61 80 0t80 0 80 0" fill="none" stroke="#d4ecdf" stroke-width="2"/></g>
  <rect width="1600" height="900" fill="url(#grain)"/><rect width="1600" height="900" fill="url(#v)"/>
`));

// 第五幕 · 柏林讲堂：傅里叶的热流与狄利克雷的“对应”。
bg.push(svg(1600, 900, `<defs>
  <linearGradient id="room" x2="1" y2="1"><stop stop-color="#301c19"/><stop offset=".56" stop-color="#523127"/><stop offset="1" stop-color="#1a1111"/></linearGradient>
  <linearGradient id="board" x2="1" y2="1"><stop stop-color="#193e39"/><stop offset="1" stop-color="#0a2425"/></linearGradient>
  <linearGradient id="floor"><stop stop-color="#4a2b20"/><stop offset="1" stop-color="#190e0d"/></linearGradient>
  <radialGradient id="lamp"><stop stop-color="#ffe1a1" stop-opacity=".9"/><stop offset=".35" stop-color="#ffbc6f" stop-opacity=".28"/><stop offset="1" stop-color="#ffb15c" stop-opacity="0"/></radialGradient>
  <linearGradient id="brass" x2="0" y2="1"><stop stop-color="#f8d591"/><stop offset="1" stop-color="#8d5e32"/></linearGradient>
  ${tex}${vig('v')}</defs>
  <rect width="1600" height="900" fill="url(#room)"/>
  <rect x="0" y="0" width="1600" height="62" fill="#160d0d"/>
  <g opacity=".18" stroke="#dfb17d" stroke-width="1"><path d="M0 80H1600M0 104H1600M80 0V900M1500 0V900"/></g>
  <rect x="0" y="712" width="1600" height="188" fill="url(#floor)"/><path d="M0 712H1600" stroke="#b88050" stroke-opacity=".5" stroke-width="4"/>
  <!-- 大黑板与木框 -->
  <g transform="rotate(-1 900 350)"><rect x="480" y="112" width="1000" height="520" rx="6" fill="#6b4830"/><rect x="500" y="132" width="960" height="480" rx="3" fill="url(#board)"/><rect x="500" y="132" width="960" height="480" rx="3" fill="none" stroke="#b38a57" stroke-opacity=".3" stroke-width="5"/></g>
  <g fill="none" stroke="#e6ead6" opacity=".62" stroke-linecap="round">
    <path d="M592 223h292" stroke-width="3" stroke-dasharray="2 0 0"/><path d="M592 256h236M592 283h262" stroke-width="2" opacity=".55"/>
    <g stroke-width="3"><path d="M700 565V328M593 512H1127"/><path d="M1142 482H1070M1142 482v-61"/></g>
    <path d="M620 476q56-157 106-36t102-98 123 86 117-47" stroke-width="4"/>
    <path d="M620 479q56-107 106-24t102-71 123 55 117-35" stroke-width="1.5" opacity=".48"/>
    <g stroke-width="2" opacity=".72"><path d="M1206 214q29-92 55 0t55 0 55 0 55 0"/><path d="M1206 398h262M1206 467h262M1206 350v201M1314 398v69M1420 398v69"/></g>
    <g stroke-width="2.5" opacity=".65"><path d="M842 219q-19 39 0 58t0 58M1284 210q41 24 0 39t0 39M1298 508q45-31 0-49"/></g>
    <g stroke-width="1.7" opacity=".4"><path d="M640 302h1M660 310h1M675 300h1M710 211h1M720 212h1M733 212h1M950 600h1M990 615h1M1110 320h1"/></g>
  </g>
  <rect x="513" y="614" width="922" height="15" fill="#8a5e39" opacity=".85"/><rect x="600" y="606" width="52" height="8" rx="3" fill="#e8d8b0"/><rect x="680" y="607" width="36" height="7" rx="3" fill="#c8a778"/><rect x="1102" y="605" width="42" height="9" rx="3" fill="#e6d5a8"/>
  <!-- 讲台 -->
  <path d="M1052 685h280l48 140h-370Z" fill="#3b211b"/><rect x="1018" y="673" width="348" height="32" rx="7" fill="#75482e"/><path d="M1100 772h226" stroke="#b58155" opacity=".3" stroke-width="4"/>
  <!-- 暖灯 -->
  <g><path d="M0 150L310 150" stroke="#120b0a" stroke-width="7"/><path d="M60 150v156M310 150v150" stroke="#120b0a" stroke-width="5"/><g transform="translate(60 324)"><path d="M-75 0h150l-35-44h-80Z" fill="#b58750"/><ellipse rx="78" ry="15" fill="#e7ba76"/><circle cy="30" r="250" fill="url(#lamp)"/></g><g transform="translate(310 302) scale(.8)"><path d="M-75 0h150l-35-44h-80Z" fill="#b58750"/><ellipse rx="78" ry="15" fill="#e7ba76"/><circle cy="30" r="250" fill="url(#lamp)"/></g></g>
  <!-- 前景学生长凳 -->
  <g opacity=".9"><path d="M0 802h430l65 98H0Z" fill="#241614"/><rect x="0" y="792" width="447" height="27" rx="5" fill="#69422a"/><path d="M70 837v45M320 837v45" stroke="#1a100e" stroke-width="12"/></g>
  <g opacity=".7"><path d="M1175 839h425v61h-425z" fill="#231513"/><rect x="1150" y="833" width="450" height="22" rx="5" fill="#60402d"/></g>
  <rect width="1600" height="900" fill="url(#grain)"/><rect width="1600" height="900" fill="url(#v)"/>
`));

// 第六幕 · 分析学的夜课：窗外的冷月、粉笔的 ε 邻域与一个被单独圈出的空心点。
bg.push(svg(1600, 900, `<defs>
  <linearGradient id="wall" x2="1" y2="1"><stop stop-color="#0e1e2d"/><stop offset=".58" stop-color="#1c3447"/><stop offset="1" stop-color="#08131d"/></linearGradient>
  <linearGradient id="sky" x2="0" y2="1"><stop stop-color="#0a1830"/><stop offset=".7" stop-color="#334d68"/><stop offset="1" stop-color="#a28580"/></linearGradient>
  <linearGradient id="floor"><stop stop-color="#142333"/><stop offset="1" stop-color="#060b11"/></linearGradient>
  <radialGradient id="moon"><stop stop-color="#f4edcf" stop-opacity=".55"/><stop offset="1" stop-color="#c5d8e7" stop-opacity="0"/></radialGradient>
  <radialGradient id="lamp"><stop stop-color="#ffe1a1" stop-opacity=".85"/><stop offset=".45" stop-color="#ffbd6f" stop-opacity=".22"/><stop offset="1" stop-color="#ffb15c" stop-opacity="0"/></radialGradient>
  <pattern id="stone" width="160" height="66" patternUnits="userSpaceOnUse"><path d="M0 66H160M80 0V66" stroke="#b4d1de" stroke-opacity=".07" stroke-width="2"/></pattern>
  ${tex}${vig('v', '#030910', '.9')}</defs>
  <rect width="1600" height="900" fill="url(#wall)"/><rect width="1600" height="720" fill="url(#stone)"/>
  <rect x="0" y="720" width="1600" height="180" fill="url(#floor)"/><path d="M0 720H1600" stroke="#8bb2ca" stroke-opacity=".24" stroke-width="3"/>
  <!-- 尖拱窗 -->
  <g><path d="M84 716V338Q84 100 292 28Q500 100 500 338V716Z" fill="#07111a" stroke="#52788e" stroke-width="12"/><path d="M104 704V342Q104 122 292 52Q480 122 480 342V704Z" fill="url(#sky)"/><circle cx="370" cy="238" r="132" fill="url(#moon)"/><circle cx="370" cy="238" r="51" fill="#f3ecd0"/><g fill="#e3ecf0">${stars(28, 29)}</g><g fill="#142534"><path d="M104 704V588l80-54 43 23 50-42 53 47 62-59 88 82v119Z"/></g><g stroke="#142635" stroke-width="11"><path d="M292 60V704M104 340H480M104 530H480M186 136q0 570 0 570M394 136v570"/></g></g>
  <!-- 右窗 -->
  <g><path d="M606 716V286Q606 134 730 73Q854 134 854 286V716Z" fill="#07111a" stroke="#52788e" stroke-width="11"/><path d="M624 704V290Q624 152 730 95Q836 152 836 290V704Z" fill="url(#sky)" opacity=".88"/><circle cx="773" cy="208" r="30" fill="#e5e8d5" opacity=".7"/><g stroke="#132535" stroke-width="9"><path d="M730 100V704M624 338H836M624 512H836"/></g></g>
  <!-- 挂灯 -->
  <path d="M1060 0v100" stroke="#050a10" stroke-width="5"/><g transform="translate(1060 159)"><path d="M-102 0h204l-42-53h-120Z" fill="#3d5260"/><ellipse rx="103" ry="16" fill="#d3b881"/><circle cy="35" r="270" fill="url(#lamp)"/></g>
  <!-- 冷光中的石板黑板 -->
  <g transform="rotate(1 1094 400)"><rect x="824" y="249" width="625" height="374" rx="8" fill="#14232d"/><rect x="824" y="249" width="625" height="374" rx="8" fill="none" stroke="#52738b" stroke-width="12"/><rect x="840" y="265" width="593" height="342" rx="4" fill="#17313e"/></g>
  <g stroke="#d6e8e7" opacity=".68" fill="none" stroke-linecap="round">
    <path d="M904 458h440" stroke-width="3"/><path d="M976 526V363M892 488H1330" stroke-width="3"/>
    <path d="M945 481c43-78 92-77 142 0" stroke-width="2.2" stroke-dasharray="7 8"/>
    <path d="M1045 461v-30M1090 420v58M1045 431h45" stroke-width="2" opacity=".8"/>
    <path d="M968 451q85-64 166-49t145 20" stroke-width="2.5" opacity=".65"/>
    <g stroke-width="2.5"><path d="M1177 304q14-16 30 0t30 0 30 0 30 0"/><path d="M1190 352h143M1205 389h112M1228 422h86M1205 309v181M1262 352v52"/></g>
    <g stroke-width="2" opacity=".46"><path d="M866 292h154M870 315h93M1250 531h155M1272 553h93"/></g>
  </g>
  <!-- 讲桌与半开的书 -->
  <rect x="860" y="671" width="610" height="34" rx="5" fill="#47657a"/><path d="M890 705h548l27 195H863Z" fill="#0d1a24"/><path d="M887 765h562" stroke="#7fa1b3" opacity=".23" stroke-width="3"/>
  <g transform="translate(985 648)" fill="#d8d3ba"><path d="M0 23Q55-10 112 14V84Q57 59 0 91Z"/><path d="M239 23Q184-10 127 14V84Q182 59 239 91Z"/></g>
  <g transform="translate(985 648)" stroke="#78867d" stroke-width="2" opacity=".7" fill="none"><path d="M19 35q40-18 78 0M19 46q40-18 78 0M19 58q40-18 78 0M142 35q38-17 77-1M142 47q38-17 77-1M142 59q38-17 77-1"/></g>
  <!-- 小桌灯 -->
  <g transform="translate(1370 558)"><path d="M57 115V63" stroke="#c39b55" stroke-width="8"/><ellipse cx="57" cy="118" rx="49" ry="10" fill="#c09c58"/><path d="M-25 64Q57-20 139 64Z" fill="#1a3341" stroke="#c39b55" stroke-width="4"/><circle cx="57" cy="44" r="120" fill="url(#lamp)" opacity=".74"/></g>
  <g opacity=".6" fill="#7c99a7" stroke="#07121a" stroke-width="3"><path d="M1130 180l17-103 17 103z"/><rect x="1143" y="178" width="8" height="38"/></g>
  <rect width="1600" height="900" fill="url(#grain)"/><rect width="1600" height="900" fill="url(#v)"/>
`));

// 第七幕 · 闭馆前的数学史馆：玻璃幕墙、城市晚霞和“函数与我”的展台。
bg.push(svg(1600, 900, `<defs>
  <linearGradient id="sky" x2="0" y2="1"><stop stop-color="#1c2d4a"/><stop offset=".46" stop-color="#77536d"/><stop offset=".8" stop-color="#e39168"/><stop offset="1" stop-color="#f6cf94"/></linearGradient>
  <linearGradient id="hall" x2="0" y2="1"><stop stop-color="#102532"/><stop offset=".67" stop-color="#173e49"/><stop offset="1" stop-color="#0b1f29"/></linearGradient>
  <linearGradient id="floor" x2="0" y2="1"><stop stop-color="#38505b"/><stop offset="1" stop-color="#0e2029"/></linearGradient>
  <linearGradient id="glass" x2="0" y2="1"><stop stop-color="#9ebccc" stop-opacity=".24"/><stop offset=".6" stop-color="#ffce9a" stop-opacity=".06"/><stop offset="1" stop-color="#ffce9a" stop-opacity=".18"/></linearGradient>
  <radialGradient id="sun"><stop stop-color="#ffe5ae" stop-opacity=".9"/><stop offset=".3" stop-color="#ffb771" stop-opacity=".5"/><stop offset="1" stop-color="#ff9c6b" stop-opacity="0"/></radialGradient>
  <radialGradient id="lamp"><stop stop-color="#ffe6a6" stop-opacity=".9"/><stop offset=".35" stop-color="#ffc36c" stop-opacity=".28"/><stop offset="1" stop-color="#ffb75c" stop-opacity="0"/></radialGradient>
  <linearGradient id="panel" x2="1" y2="1"><stop stop-color="#204b55"/><stop offset="1" stop-color="#102a36"/></linearGradient>
  ${tex}${vig('v', '#041018', '.8')}</defs>
  <rect width="1600" height="900" fill="url(#hall)"/>
  <!-- 玻璃幕墙与城市 -->
  <rect x="0" y="0" width="1600" height="684" fill="url(#sky)"/><circle cx="1120" cy="505" r="330" fill="url(#sun)"/><circle cx="1120" cy="505" r="55" fill="#ffe6ae" opacity=".82"/>
  <g fill="#1d2d3c"><path d="M0 684V572h112v-76h82v108h95v-123h68v78h103v-155h86v148h61v-61h88v126h110v-141h111v190h82v-133h96v192h102v-90h69v116h109v-77h120v94Z"/><path d="M960 342h31v-64h-31zM1021 425h23v-45h-23zM1355 424h21v-40h-21z"/></g>
  <g fill="#f7cf86" opacity=".74">${[[1260,546,12,16],[1290,552,8,12],[1140,580,9,15],[1240,601,11,13],[1430,532,10,14],[480,560,8,11],[730,512,11,15],[820,520,8,12],[945,491,8,11]].map(([x,y,w,h])=>`<rect x="${x}" y="${y}" width="${w}" height="${h}"/>`).join('')}</g>
  <rect x="0" y="0" width="1600" height="684" fill="url(#glass)"/>
  <g stroke="#b9d6dd" stroke-opacity=".42" stroke-width="6"><path d="M0 475H1600M0 250H1600M330 0V684M690 0V684M1050 0V684M1390 0V684"/></g>
  <!-- 室内地面 -->
  <path d="M0 684H1600V900H0Z" fill="url(#floor)"/><path d="M0 684H1600" stroke="#c0d8d8" stroke-opacity=".42" stroke-width="3"/>
  <g opacity=".22" stroke="#c8dedc" stroke-width="1.2"><path d="M0 720H1600M0 772H1600M0 835H1600M180 684L-130 900M510 684L385 900M850 684L800 900M1100 684L1200 900M1420 684L1610 900"/></g>
  <!-- 顶梁与轨道灯 -->
  <rect x="0" y="0" width="1600" height="42" fill="#0c1b25"/>
  <g stroke="#7b9aa1" stroke-width="6"><path d="M0 70H1600"/><path d="M320 42v45M690 42v45M1050 42v45M1390 42v45"/></g>
  <g fill="#e6c083">${[300,515,760,980,1210,1410].map((x,i)=>`<rect x="${x}" y="58" width="85" height="18" rx="7" transform="rotate(${i%2?8:-8} ${x} 60)"/>`).join('')}</g>
  <g><circle cx="305" cy="108" r="180" fill="url(#lamp)" opacity=".47"/><circle cx="1410" cy="120" r="190" fill="url(#lamp)" opacity=".43"/></g>
  <!-- 左展墙：七块几何画框 -->
  <g transform="translate(35 226)"><rect width="232" height="360" rx="10" fill="url(#panel)" stroke="#75a4a2" stroke-width="5"/><g fill="none" stroke="#f1d5a4" stroke-width="4" opacity=".86"><path d="M38 72h156M38 111h105M38 146h134"/><path d="M36 296V182H196"/><path d="M40 263q48-123 86-34t51-56" stroke-width="5"/></g><g fill="#dc8f70" opacity=".9"><circle cx="167" cy="173" r="7"/><circle cx="110" cy="215" r="5"/></g></g>
  <g transform="translate(292 219) rotate(2)"><rect width="226" height="252" rx="10" fill="#d4b989"/><rect x="14" y="14" width="198" height="224" rx="4" fill="#f0dfb9"/><path d="M39 183L105 84l34 61 22-37 31 75Z" fill="#5d8781" opacity=".8"/><path d="M43 197h145" stroke="#92734c" stroke-width="5"/><circle cx="166" cy="83" r="19" fill="#d27b5c"/></g>
  <!-- 右侧展台：函数与我 -->
  <g transform="translate(1310 300)"><rect width="250" height="345" rx="11" fill="url(#panel)" stroke="#75a4a2" stroke-width="5"/><g fill="none" stroke="#f1d5a4" opacity=".8"><path d="M34 67h175M34 102h100" stroke-width="4"/><path d="M46 278V167H202" stroke-width="4"/><path d="M48 257q41-112 74-30t84-44" stroke="#e5a288" stroke-width="6"/><circle cx="150" cy="186" r="7" fill="#fff1c4" stroke="none"/><circle cx="82" cy="242" r="5" fill="#fff1c4" stroke="none"/></g></g>
  <!-- 中央展台：屋顶花园模型 -->
  <g transform="translate(665 600)"><ellipse cx="223" cy="186" rx="258" ry="50" fill="#06151d" opacity=".65"/><path d="M-5 103L94 4h261l75 99-75 80H94Z" fill="#1d4a56"/><path d="M-5 103l99-99v176h326l75-75" fill="none" stroke="#9bc2c0" stroke-width="5" opacity=".48"/><g transform="translate(72 -15)"><path d="M29 110h216v78H29Z" fill="#d0b890"/><path d="M29 110l43-52h216l-41 52Z" fill="#edd5a6"/><path d="M245 110l42-52v80l-42 52Z" fill="#987e5e"/><g><path d="M62 110h25v-22h-25zM112 110h25v-22h-25zM164 110h25v-22h-25zM212 110h25v-22h-25z" fill="#16333d"/></g><ellipse cx="88" cy="62" rx="33" ry="29" fill="#5b8661"/><ellipse cx="132" cy="47" rx="38" ry="24" fill="#7aa072"/><circle cx="102" cy="55" r="10" fill="#dd8974"/><circle cx="141" cy="44" r="8" fill="#f0c57b"/><ellipse cx="200" cy="62" rx="41" ry="29" fill="#3e6f61"/></g><g fill="#e9c883"><circle cx="45" cy="154" r="7"/><circle cx="380" cy="134" r="7"/><circle cx="408" cy="164" r="5"/></g><g fill="none" stroke="#0f2934" stroke-width="7"><path d="M29 191v76M279 191v64M58 225v57M302 221v58"/></g></g>
  <!-- 前景吊牌与导览灯 -->
  <g transform="translate(1368 83)"><path d="M0 0v34" stroke="#9eb4b7" stroke-width="3"/><rect x="-97" y="30" width="194" height="54" rx="6" fill="#193844" stroke="#9fb9b8" stroke-width="3"/><path d="M-48 56h96M-34 68h68" stroke="#dbcfad" stroke-width="3" opacity=".65"/></g>
  <g opacity=".25" fill="#b3d5d8"><ellipse cx="400" cy="762" rx="205" ry="18"/><ellipse cx="1184" cy="797" rx="247" ry="23"/></g>
  <rect width="1600" height="900" fill="url(#grain)"/><rect width="1600" height="900" fill="url(#v)"/>
`));

const BGS = ['w1', 'w2', 'w3', 'w4', 'w5', 'w6', 'w7'];
BGS.forEach((id, i) => save(['art', 'backgrounds', id + '.svg'], bg[i]));

// ---------------------------------------------------------------------------
// 角色立绘：统一的“近代版画 × 现代扁平绘本”造型语法，逐个给出发色、服饰、
// 发型、头饰与配饰。立绘 440×640，透明底，供舞台直接叠加到场景上。
// ---------------------------------------------------------------------------
const INK = '#261a17';
function charSvg(c) {
  const skin = c.skin, skinD = c.skinD, hair = c.hair, hairD = c.hairD || c.hair;
  const coat = c.coat, coatD = c.coatD, trim = c.trim || '#d6ad72', shirt = c.shirt || '#eadcc2';
  const id = c.id;
  const strokes = `stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"`;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 440 640" role="img" aria-label="${c.name}立绘">
  <defs>
    <linearGradient id="coat-${id}" x2="1" y2="1"><stop stop-color="${coat}"/><stop offset="1" stop-color="${coatD}"/></linearGradient>
    <linearGradient id="skin-${id}" x2="1" y2="1"><stop stop-color="${skin}"/><stop offset="1" stop-color="${skinD}"/></linearGradient>
    <linearGradient id="hair-${id}" x2="1" y2="1"><stop stop-color="${hair}"/><stop offset="1" stop-color="${hairD}"/></linearGradient>
    <radialGradient id="cheek-${id}"><stop stop-color="#d87365" stop-opacity=".36"/><stop offset="1" stop-color="#d87365" stop-opacity="0"/></radialGradient>
    <linearGradient id="shirt-${id}" x2="1" y2="1"><stop stop-color="${shirt}"/><stop offset="1" stop-color="${shade(shirt)}"/></linearGradient>
  </defs>`;
  // 后层长发 / 假发体积
  if (['long', 'waves', 'wig', 'longdark'].includes(c.haircut)) {
    const big = c.haircut === 'wig' || c.haircut === 'waves';
    s += `<path d="M108 255C68 316 70 478 113 574Q220 626 327 574C370 478 372 316 332 255Q220 185 108 255Z" fill="url(#hair-${id})" ${strokes}/>`;
    if (big) s += `<g fill="url(#hair-${id})" ${strokes}>${[[95,324,36],[91,382,38],[100,440,36],[110,498,32],[345,324,36],[349,382,38],[340,440,36],[330,498,32],[115,548,31],[325,548,31]].map(([x,y,r])=>`<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>`;
    if (big) s += `<g fill="none" stroke="${hairD}" stroke-width="4" opacity=".65"><path d="M99 332q18 22 30 5M91 402q20 21 33 2M105 468q18 17 31 1M342 335q-20 20-32 3M348 400q-21 22-34 3M338 462q-19 18-32 2"/></g>`;
  }
  if (c.haircut === 'curly') s += `<g fill="url(#hair-${id})" ${strokes}>${[[139,249,36],[160,199,43],[209,170,46],[256,175,44],[296,207,39],[312,259,31],[128,287,22],[315,298,22]].map(([x,y,r])=>`<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>`;
  if (c.haircut === 'bob') s += `<path d="M118 283C96 352 105 445 144 478L172 430 165 296Z" fill="url(#hair-${id})" ${strokes}/><path d="M322 283C344 352 335 445 296 478L268 430 275 296Z" fill="url(#hair-${id})" ${strokes}/>`;
  if (c.haircut === 'bun' || c.haircut === 'braid') s += `<circle cx="220" cy="178" r="42" fill="url(#hair-${id})" ${strokes}/>`;
  // 躯干与肩
  s += `<path d="M22 640C30 555 81 513 158 493L177 475H263L282 493C359 513 410 555 418 640Z" fill="url(#coat-${id})" ${strokes}/>`;
  // 织物的主褶
  s += `<path d="M82 555Q90 591 76 640M356 545Q350 592 365 640M117 627Q220 602 322 625" fill="none" stroke="${coatD}" stroke-width="8" opacity=".46" stroke-linecap="round"/>`;
  // 内衬 / 领口
  s += `<path d="M177 474L220 571L263 474L251 461H189Z" fill="url(#shirt-${id})" ${strokes}/>`;
  // 大氅式翻领
  if (c.lapel !== false) s += `<path d="M164 492Q136 552 139 622L190 640Q184 571 220 571L176 525Z" fill="${coatD}" ${strokes}/><path d="M277 492Q305 552 302 622L251 640Q256 571 220 571L264 525Z" fill="${coatD}" ${strokes}/><path d="M161 506Q149 542 152 588M279 506Q292 542 288 588" fill="none" stroke="${trim}" stroke-width="5" opacity=".76"/>`;
  // 领饰
  if (c.collar === 'cravat') s += `<path d="M202 481Q220 521 238 481L253 511Q235 552 220 584Q205 552 187 511Z" fill="${shirt}" ${strokes}/><path d="M187 511q32 22 66 0M199 529q19 12 42 0M204 551q16 9 32 0" fill="none" stroke="${shade(shirt)}" stroke-width="4"/>`;
  if (c.collar === 'ruff') s += `<g fill="${shirt}" ${strokes}><ellipse cx="181" cy="499" rx="26" ry="15" transform="rotate(-25 181 499)"/><ellipse cx="259" cy="499" rx="26" ry="15" transform="rotate(25 259 499)"/><ellipse cx="189" cy="518" rx="25" ry="14" transform="rotate(-34 189 518)"/><ellipse cx="251" cy="518" rx="25" ry="14" transform="rotate(34 251 518)"/><ellipse cx="201" cy="532" rx="24" ry="13"/><ellipse cx="239" cy="532" rx="24" ry="13"/></g>`;
  if (c.collar === 'band') s += `<path d="M180 481L174 513H266L260 481Z" fill="${shirt}" ${strokes}/><path d="M191 486q29 21 58 0" fill="none" stroke="${trim}" stroke-width="5"/>`;
  if (c.collar === 'open') s += `<path d="M185 481L205 542L220 564L235 542L255 481L239 494L220 521L201 494Z" fill="${skin}" ${strokes}/><path d="M184 485L203 540M257 485L237 540" stroke="${trim}" stroke-width="6" fill="none"/>`;
  if (c.collar === 'shawl') s += `<path d="M166 490Q218 540 274 490L298 548Q260 600 220 580Q180 600 142 548Z" fill="${c.accent || trim}" ${strokes}/><path d="M148 548q70 25 144 0" fill="none" stroke="${shade(c.accent || trim)}" stroke-width="6"/>`;
  // 脖子
  s += `<path d="M194 406V486Q220 506 246 486V406Z" fill="url(#skin-${id})" ${strokes}/><path d="M196 442q24 21 48 0" fill="none" stroke="${skinD}" stroke-width="5" opacity=".55"/>`;
  // 耳朵与头部
  s += `<ellipse cx="144" cy="316" rx="16" ry="24" fill="url(#skin-${id})" ${strokes}/><ellipse cx="296" cy="316" rx="16" ry="24" fill="url(#skin-${id})" ${strokes}/>`;
  s += `<path d="M148 274Q148 183 220 178Q292 183 292 274Q297 343 268 381Q245 412 220 416Q195 412 172 381Q143 343 148 274Z" fill="url(#skin-${id})" ${strokes}/>`;
  // 腮红与面部阴影
  s += `<ellipse cx="175" cy="344" rx="25" ry="15" fill="url(#cheek-${id})"/><ellipse cx="265" cy="344" rx="25" ry="15" fill="url(#cheek-${id})"/>`;
  // 发际与发型前部
  if (c.haircut === 'wig' || c.haircut === 'waves') s += `<path d="M141 291Q144 201 220 187Q296 201 299 291Q281 243 247 232Q231 260 212 231Q171 249 141 291Z" fill="url(#hair-${id})" ${strokes}/><g fill="url(#hair-${id})" ${strokes}>${[[170,230,25],[207,212,26],[246,211,27],[279,235,25]].map(([x,y,r])=>`<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>`;
  else if (c.haircut === 'short') s += `<path d="M145 280Q147 191 220 184Q293 191 295 280Q280 230 248 222Q229 240 210 219Q175 222 145 280Z" fill="url(#hair-${id})" ${strokes}/>`;
  else if (c.haircut === 'long') s += `<path d="M143 293Q142 195 220 184Q298 195 297 293Q285 238 253 228Q220 252 188 228Q159 239 143 293Z" fill="url(#hair-${id})" ${strokes}/>`;
  else if (c.haircut === 'longdark') s += `<path d="M145 300Q147 197 220 183Q293 197 295 300Q284 237 253 226Q220 249 187 226Q158 239 145 300Z" fill="url(#hair-${id})" ${strokes}/>`;
  else if (c.haircut === 'curly') s += `<path d="M145 275Q158 211 220 189Q291 213 297 280Q272 243 245 236Q222 254 198 231Q167 236 145 275Z" fill="url(#hair-${id})" ${strokes}/>`;
  else if (c.haircut === 'bob') s += `<path d="M142 300Q140 194 220 184Q300 194 298 300Q280 240 250 229Q220 250 190 229Q160 240 142 300Z" fill="url(#hair-${id})" ${strokes}/>`;
  else if (c.haircut === 'bun' || c.haircut === 'braid') s += `<path d="M143 286Q144 192 220 183Q296 192 297 286Q285 230 248 228Q220 248 190 226Q160 230 143 286Z" fill="url(#hair-${id})" ${strokes}/><path d="M160 202Q200 164 250 183" fill="none" stroke="${c.ribbon || hairD}" stroke-width="8"/>`;
  else if (c.haircut === 'veil') s += `<path d="M107 392Q82 237 151 169Q220 119 289 169Q358 237 333 392L290 374Q320 280 285 220Q255 193 220 191Q185 193 155 220Q120 280 150 374Z" fill="${c.veil || '#ebe2cd'}" ${strokes}/><path d="M132 354q24-82 9-137M308 354q-24-82-9-137" fill="none" stroke="${shade(c.veil || '#ebe2cd')}" stroke-width="5"/>`;
  else if (c.haircut === 'tonsure') s += `<path d="M147 269Q140 275 139 307M293 269Q300 275 301 307M151 248Q170 201 220 197Q270 201 289 248" fill="none" stroke="url(#hair-${id})" stroke-width="16" stroke-linecap="round"/>`;
  else if (c.haircut === 'silver') s += `<path d="M144 290Q143 186 220 174Q300 185 297 290Q285 237 257 227Q243 209 218 218Q190 212 173 243Q153 255 144 290Z" fill="url(#hair-${id})" ${strokes}/>`;
  // 头饰
  if (c.hat === 'turban') s += `<path d="M126 236Q118 147 220 120Q323 147 314 236Q280 191 220 190Q161 191 126 236Z" fill="${c.hatColor}" ${strokes}/><g fill="none" stroke="${trim}" stroke-width="6"><path d="M138 208Q204 156 296 191M147 177Q210 137 280 158"/></g><circle cx="220" cy="174" r="17" fill="${c.jewel || '#4aa7a0'}" ${strokes}/>`;
  if (c.hat === 'widehat') s += `<path d="M85 232Q220 158 355 232Q330 273 220 252Q110 273 85 232Z" fill="${c.hatColor || '#1b1718'}" ${strokes}/><path d="M145 230Q153 153 220 145Q287 153 295 230Q260 205 220 206Q180 205 145 230Z" fill="${c.hatColor || '#1b1718'}" ${strokes}/><path d="M156 218Q220 190 288 218" stroke="${trim}" stroke-width="6" fill="none"/><path d="M300 203q30-26 38-6-1 20-31 17Z" fill="#f0e0bd" ${strokes}/>`;
  if (c.hat === 'cap') s += `<path d="M132 226Q139 152 220 144Q297 152 301 214Q314 231 327 232L137 243Z" fill="${c.hatColor}" ${strokes}/><path d="M146 216Q185 195 246 205" stroke="${trim}" stroke-width="5" fill="none"/>`;
  if (c.hat === 'flatcap') s += `<path d="M129 225Q136 165 221 150Q294 158 300 209Q320 231 330 241L138 244Z" fill="${c.hatColor}" ${strokes}/><path d="M152 215Q204 193 286 213" stroke="${trim}" stroke-width="5" fill="none"/>`;
  if (c.hat === 'laurel') s += `<g fill="${c.hatColor}" ${strokes}>${[0,1,2,3,4].map(i=>`<ellipse cx="${151+i*30}" cy="${168-Math.sin(i/4*Math.PI)*26}" rx="15" ry="8" transform="rotate(${-50+i*25} ${151+i*30} ${168-Math.sin(i/4*Math.PI)*26})"/>`).join('')}</g>`;
  // 胡须
  if (c.beard === 'full' || c.beard === 'short') { const d = c.beard === 'full' ? 'M153 334Q151 432 220 447Q291 431 287 335Q275 380 253 386Q249 409 220 416Q193 409 190 386Q164 378 153 334Z' : 'M161 357Q173 407 220 422Q269 408 280 357Q262 386 238 390Q220 399 202 390Q178 386 161 357Z'; s += `<path d="${d}" fill="url(#hair-${id})" ${strokes}/>`; }
  if (c.beard === 'goatee' || c.beard === 'mustache') s += `<path d="M189 365Q220 349 251 365Q239 384 220 384Q201 384 189 365Z" fill="url(#hair-${id})" ${strokes}/>` + (c.beard === 'goatee' ? `<path d="M201 392Q220 398 239 392L228 439Q220 453 212 439Z" fill="url(#hair-${id})" ${strokes}/>` : '');
  // 眉眼
  const eyeY = 305, eyeDx = 34;
  s += `<path d="M166 282Q187 271 208 282M232 282Q253 271 274 282" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>`;
  s += `<ellipse cx="${220-eyeDx}" cy="${eyeY}" rx="15" ry="9" fill="#fff8e7" stroke="${INK}" stroke-width="2.5"/><ellipse cx="${220+eyeDx}" cy="${eyeY}" rx="15" ry="9" fill="#fff8e7" stroke="${INK}" stroke-width="2.5"/><circle cx="${220-eyeDx+2}" cy="${eyeY}" r="6" fill="${c.eyes || '#2e211b'}"/><circle cx="${220+eyeDx+2}" cy="${eyeY}" r="6" fill="${c.eyes || '#2e211b'}"/><circle cx="${220-eyeDx-1}" cy="${eyeY-2}" r="1.8" fill="#fff"/><circle cx="${220+eyeDx-1}" cy="${eyeY-2}" r="1.8" fill="#fff"/>`;
  // 鼻子与嘴
  s += `<path d="M220 307Q213 332 224 338" fill="none" stroke="${skinD}" stroke-width="4.5" stroke-linecap="round"/>`;
  s += `<path d="M204 359Q220 370 236 359" fill="none" stroke="${c.lips || '#8d4d45'}" stroke-width="5" stroke-linecap="round"/>`;
  if (c.glasses) s += `<g fill="none" stroke="${c.glassesColor || '#3c2b24'}" stroke-width="4"><circle cx="${220-eyeDx}" cy="${eyeY}" r="24"/><circle cx="${220+eyeDx}" cy="${eyeY}" r="24"/><path d="M${220-eyeDx+24} ${eyeY}h20M${220-eyeDx-24} ${eyeY-4}L146 300M${220+eyeDx+24} ${eyeY-4}L294 300"/></g>`;
  // 徽章、挂绳、项链
  if (c.lanyard) s += `<path d="M176 489L205 600L233 620M264 489L232 594" fill="none" stroke="${c.lanyard}" stroke-width="7"/><rect x="222" y="592" width="58" height="71" rx="7" fill="#f3e4c6" ${strokes}/><path d="M234 611h34M234 625h22M234 639h30" stroke="${shade(c.lanyard)}" stroke-width="4"/>`;
  if (c.pendant) s += `<path d="M201 448q19 24 38 0" fill="none" stroke="${c.pendant}" stroke-width="4"/><circle cx="220" cy="464" r="10" fill="${c.pendant}" ${strokes}/>`;
  if (c.brooch) s += `<circle cx="294" cy="566" r="13" fill="${c.brooch}" ${strokes}/><circle cx="290" cy="562" r="4" fill="#fff2c8" opacity=".7"/>`;
  s += `</svg>\n`;
  return s;
}
function shade(hex) {
  const n = parseInt(hex.replace('#',''), 16);
  let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  r = Math.max(0, Math.round(r * .7)); g = Math.max(0, Math.round(g * .68)); b = Math.max(0, Math.round(b * .72));
  return '#' + [r, g, b].map(x => x.toString(16).padStart(2, '0')).join('');
}
const CAST = [
  { id: 'nidintu', name: '尼丁图', skin: '#d29c72', skinD: '#b57d57', hair: '#2b1a14', haircut: 'short', coat: '#a65e3c', coatD: '#6c3927', trim: '#e5b572', shirt: '#e2c498', lapel: false, collar: 'shawl', accent: '#d9ad68', ribbon: '#d9ad68' },
  { id: 'kulani', name: '库拉尼', skin: '#c38d64', skinD: '#a16b48', hair: '#8a7a68', hairD: '#5f5148', haircut: 'short', coat: '#6a3d2c', coatD: '#3c231f', trim: '#e3b05f', shirt: '#e7d2aa', collar: 'robe', hat: 'turban', hatColor: '#c89845', jewel: '#3e8885', beard: 'full', pendant: '#d3a14f' },
  { id: 'jeanne', name: '让娜', skin: '#edc5a4', skinD: '#d6a384', hair: '#6d432d', haircut: 'veil', veil: '#e7dcc6', coat: '#315c6c', coatD: '#1e3847', trim: '#d8b078', shirt: '#efe3c9', collar: 'band', lapel: false, pendant: '#d6aa6a' },
  { id: 'oresme', name: '尼古拉·奥雷姆', skin: '#e5b99a', skinD: '#c99877', hair: '#6a4934', hairD: '#3e2a21', haircut: 'tonsure', coat: '#1e4749', coatD: '#102a2e', trim: '#d2ad71', shirt: '#efe1c4', collar: 'band', pendant: '#e0b767' },
  { id: 'gerard', name: '赫拉德', skin: '#e7bb99', skinD: '#cd9875', hair: '#70462e', hairD: '#42291c', haircut: 'long', coat: '#b7803d', coatD: '#7b5028', trim: '#efd09a', shirt: '#f0e4cc', collar: 'cravat', hat: 'flatcap', hatColor: '#994f39' },
  { id: 'rene', name: '勒内·笛卡尔', skin: '#dcaa89', skinD: '#bf8b6e', hair: '#2e2220', hairD: '#171213', haircut: 'longdark', coat: '#1e2e37', coatD: '#0f1a21', trim: '#c9a97c', shirt: '#ebe1ce', collar: 'cravat', hat: 'widehat', hatColor: '#1c181b', beard: 'goatee' },
  { id: 'newton', name: '艾萨克·牛顿', skin: '#e9c6aa', skinD: '#cda88d', hair: '#9b8a7e', hairD: '#6e5e56', haircut: 'wig', coat: '#253b46', coatD: '#132530', trim: '#c7a673', shirt: '#eee4d0', collar: 'cravat' },
  { id: 'leibniz', name: '戈特弗里德·莱布尼茨', skin: '#e4bda1', skinD: '#c4977d', hair: '#46362f', hairD: '#231916', haircut: 'wig', coat: '#493348', coatD: '#2b1b2d', trim: '#d0a76b', shirt: '#eee1c9', collar: 'cravat', hat: 'laurel', hatColor: '#9a8b53' },
  { id: 'euler', name: '莱昂哈德·欧拉', skin: '#e4b99d', skinD: '#c59276', hair: '#74604d', hairD: '#44352c', haircut: 'short', coat: '#285a55', coatD: '#143a3a', trim: '#ddb473', shirt: '#efe1c4', collar: 'cravat', hat: 'cap', hatColor: '#283d44' },
  { id: 'lena', name: '莱娜', skin: '#e6b28e', skinD: '#cb916f', hair: '#3f2a22', hairD: '#211512', haircut: 'bun', coat: '#a67537', coatD: '#704b2c', trim: '#f0ce8a', shirt: '#eedfc3', collar: 'shawl', accent: '#2d666b', ribbon: '#e4bb62', brooch: '#e4bb62' },
  { id: 'fourier', name: '约瑟夫·傅里叶', skin: '#dfb397', skinD: '#c38f73', hair: '#4c3529', hairD: '#2a1d18', haircut: 'short', coat: '#80412c', coatD: '#4f281f', trim: '#dab272', shirt: '#efe2c8', collar: 'cravat', pendant: '#d5ae69' },
  { id: 'camille', name: '卡米耶', skin: '#ecc4a5', skinD: '#d3a182', hair: '#453027', hairD: '#241917', haircut: 'braid', coat: '#315b63', coatD: '#1d3b44', trim: '#e1bc82', shirt: '#ede2ca', collar: 'shawl', accent: '#c9974e', ribbon: '#d6af70', brooch: '#eac981' },
  { id: 'dirichlet', name: '彼得·狄利克雷', skin: '#e2b698', skinD: '#c99677', hair: '#3b2d29', hairD: '#201615', haircut: 'curly', coat: '#203744', coatD: '#11232e', trim: '#d3ba90', shirt: '#eee4d0', collar: 'cravat', glasses: true },
  { id: 'weierstrass', name: '卡尔·魏尔斯特拉斯', skin: '#e4ba9e', skinD: '#c9997b', hair: '#b4aba0', hairD: '#7c736b', haircut: 'silver', coat: '#1f3139', coatD: '#102027', trim: '#cdb58e', shirt: '#e9dfcd', collar: 'cravat', glasses: true, beard: 'full' },
  { id: 'anna', name: '安娜', skin: '#efc8a8', skinD: '#d7a486', hair: '#5a3b2a', hairD: '#312018', haircut: 'braid', coat: '#456956', coatD: '#274234', trim: '#e4c389', shirt: '#f0e4cc', collar: 'shawl', accent: '#d8b16e', ribbon: '#c69047', brooch: '#e7c67d' },
  { id: 'xiaoman', name: '小满', skin: '#e4b08d', skinD: '#c99270', hair: '#2f211e', hairD: '#17100f', haircut: 'bob', coat: '#b77e2f', coatD: '#7b5122', trim: '#f0d391', shirt: '#f1e7d1', collar: 'open', lanyard: '#285a62', lapel: false },
  { id: 'chen', name: '陈工', skin: '#d8a480', skinD: '#bd8868', hair: '#292524', hairD: '#141110', haircut: 'short', coat: '#284455', coatD: '#162d3b', trim: '#b9d0d1', shirt: '#dce5e4', collar: 'open', glasses: true, glassesColor: '#26363d', lanyard: '#d88e47', lapel: false },
  { id: 'gu', name: '顾老师', skin: '#e5b99c', skinD: '#c99b7e', hair: '#c5bcb2', hairD: '#8c8178', haircut: 'silver', coat: '#614964', coatD: '#3a2a42', trim: '#e1be83', shirt: '#eee3ce', collar: 'shawl', accent: '#2e6870', glasses: true, glassesColor: '#4a3a45', lapel: false, brooch: '#d8af70' },
];
for (const c of CAST) save(['art', 'characters', c.id + '.svg'], charSvg(c));

console.log(`generated ${BGS.length} backgrounds and ${CAST.length} character portraits`);
