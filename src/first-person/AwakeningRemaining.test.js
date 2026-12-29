'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
// Exercise the actual presentation branch; viewport and native controls still require browser QA.
const source=fs.readFileSync(path.join(__dirname,'Play.js'),'utf8');
const start=source.indexOf("      case 'speech':");
const end=source.indexOf("      case 'crown':",start);
assert.ok(start>=0&&end>start);
const renderSpeech=new Function('arg','g','kin','coarse','pic','keepsake','simple','attr',
  'let title,eyebrow,t,readingControl=""; switch("speech"){'+source.slice(start,end)+'} return readingControl+t;');
require('../campaign/CampaignTable');
require('../campaign/ExitRules');
for(let n=2;n<=10;n++)require('../campaign/L'+n);
require('../crafting/CraftingEngine');
global.Chambers=require('./Chambers');
const book=require('../campaign/maps/campaign-levels.json');
const {Game}=require('./Adventure');
const brothers=[
  ['pordoom','Pordum',1],['fendur','Fendur',2],
  ['orbo','Orbo',3],['talpor','Talpor',4]
];
function orders(items){
  if(!items.length)return [[]];
  return items.flatMap((item,i)=>orders(items.filter((_,j)=>j!==i)).map(tail=>[item,...tail]));
}
for(const order of orders(brothers))test('Awakening names only remaining brothers: '+order.map(b=>b[1]).join(', '),()=>{
  let g=new Game(book,null,()=>.7);
  for(let step=0;step<order.length;step++){
    const [act,name,origin]=order[step],xp=g.s.xp;
    g.use({act,origin});
    assert.equal(g.allies,step+1);
    assert.equal(g.fx.speech.name,name);
    assert.equal(g.fx.speech.art,act);
    assert.equal(g.s.xp,xp+250);
    const waiting=brothers.filter(b=>order.slice(step+1).includes(b)).map(b=>b[1]);
    const power=global.Chambers.kin[origin].power+' is now available in combat.';
    const expected=waiting.length?power+' Still to awaken: '+waiting.join(', ')+'.':
      power+' All four spirits stand with you. '+g.objective()[1]+'.';
    assert.equal(g.fx.speech.tail,expected);
    const guidance=expected.slice(power.length+1);
    assert.equal(g.fx.speech.guidance,guidance);
    for(const coarse of [false,true]){
      const markup=renderSpeech(g.fx.speech,g,global.Chambers.kin,coarse,
        ()=>'',()=>'<div class="vow"></div>',()=>'<button>Continue</button>',String);
      assert.ok(markup.includes('<p class="kin-guidance">'+guidance+'</p>'));
      assert.ok(markup.includes('<blockquote>'+g.fx.speech.text+'</blockquote>'));
      assert.equal(markup.split(guidance).length,2,'Show guidance once');
    }
    g=new Game(book,JSON.parse(JSON.stringify(g.s)),()=>.7);
    assert.equal(g.allies,step+1);
    g.use({act,origin});
    assert.equal(g.s.xp,xp+250,'No repeat recruitment award after reload');
    assert.equal(g.fx.speech,undefined,'No repeat awakening speech');
  }
});

test('Compact Pordum choices retain a visible guidance row through the existing landscape band',()=>{
  // CSS contract only: independent real-layout QA must still check the buttons on first paint.
  const css=fs.readFileSync(path.join(__dirname,'screen.css'),'utf8');
  const compact=css.match(/@media\(max-height:580px\) and \(orientation:landscape\)\{(\n  \.speech \.inner:has\(\.vow\) p\.kin-guidance[\s\S]*?)\n\}/);
  assert.ok(compact,'Apply compact layout from 360px through 580px');
  const guidance=compact[1].match(/\.speech \.inner:has\(\.vow\) p\.kin-guidance\{([^}]+)\}/);
  assert.ok(guidance,'Only compact choice speech gets the reduced guidance spacing');
  assert.match(guidance[1],/margin:0(?:;|$)/);
  assert.match(guidance[1],/font-size:12px(?:;|$)/);
  assert.match(guidance[1],/line-height:1\.1(?:;|$)/);
  assert.doesNotMatch(guidance[1],/display:none|visibility:hidden/);
  assert.match(compact[1],/\.speech \.vow\{[^}]*min-height:36px/);
});


test('Roomier compact landscape restores dialogue reading sizes without changing short layout',()=>{
  const css=fs.readFileSync(path.join(__dirname,'screen.css'),'utf8');
  const compact=css.match(/@media\(max-height:580px\) and \(orientation:landscape\)\{(\n  \.speech \.inner:has\(\.vow\) p\.kin-guidance[\s\S]*?)\n\}/);
  const roomy=css.match(/@media\(min-width:480px\) and \(min-height:360px\) and \(max-height:580px\) and \(orientation:landscape\)\{([\s\S]*?)\n\}/);
  assert.ok(compact&&roomy,'Keep tight layout and restore type only in roomier landscape');
  assert.ok(roomy.index>compact.index,'Restore type after compact declarations');
  assert.match(roomy[1],/\.speech:has\(\.vow\) \.sheet blockquote\{font-size:16px;line-height:1\.37\}/);
  assert.match(roomy[1],/\.speech \.inner:has\(\.vow\) p\.kin-guidance\{font-size:13px;line-height:1\.2\}/);
  assert.match(roomy[1],/\.speech:has\(\.vow\) h3 \+ p\.sub\{font-size:13px\}/);
  assert.match(roomy[1],/\.speech:has\(\.vow\) \.inner h1\{font-size:23px\}/);
  assert.doesNotMatch(roomy[1],/min-height:|display:none|visibility:hidden|padding/);
});


test('Narrow roomy landscape reduces choice leading without shrinking restored text',()=>{
  const css=fs.readFileSync(path.join(__dirname,'screen.css'),'utf8');
  const roomy=css.match(/@media\(min-width:480px\) and \(min-height:360px\) and \(max-height:580px\) and \(orientation:landscape\)\{([\s\S]*?)\n\}/);
  const narrow=css.match(/@media\(min-width:480px\) and \(max-width:639px\) and \(min-height:360px\) and \(max-height:580px\) and \(orientation:landscape\)\{([\s\S]*?)\n\}/);
  assert.ok(roomy&&narrow,'Limit enlarged-text spacing changes to narrow roomy landscape');
  assert.ok(narrow.index>roomy.index,'Override leading after restoring type');
  assert.match(narrow[1],/\.speech:has\(\.vow\) \.sheet\{margin-block:2px\}/);
  assert.match(narrow[1],/\.speech:has\(\.vow\) \.sheet blockquote\{line-height:1\.15\}/);
  assert.match(narrow[1],/\.speech \.vow,\.speech \.vow b,\.speech \.vow span\{line-height:1\.18\}/);
  assert.doesNotMatch(narrow[1],/font-size:|min-height:|display:none|visibility:hidden|overflow:|padding/);
});


test('Choice speech retains scroll and native zoom across adjacent landscape heights',()=>{
  const css=fs.readFileSync(path.join(__dirname,'screen.css'),'utf8');
  const dialog=css.match(/dialog\.speech:has\(\.vow\)\{([^}]+)\}/);
  assert.ok(dialog,'Scope native touch and overflow to choice speech');
  assert.match(dialog[1],/overflow-y:auto(?:;|$)/);
  assert.match(dialog[1],/touch-action:auto(?:;|$)/);
  const choices=css.match(/@media\(max-height:580px\) and \(orientation:landscape\)\{(\n  \.speech \.inner:has\(\.vow\) p\.kin-guidance[\s\S]*?)\n\}/);
  assert.ok(choices,'Keep compact choice layout at 391 and 411px');
  assert.match(choices[1],/\.speech:has\(\.vow\) \.sheet\{margin-block:2px\}/);
  assert.match(choices[1],/\.speech:has\(\.vow\) h3 \+ p\.sub\{/);
  assert.doesNotMatch(css,/@media\(max-height:390px\) and \(orientation:landscape\)\{\n  \.speech \.inner:has\(\.vow\) p\.kin-guidance/);
});


test('Roomier landscape choice speech retains reading sizes, warnings and scroll fallback',()=>{
  const css=fs.readFileSync(path.join(__dirname,'screen.css'),'utf8');
  const band=css.match(/@media\(min-height:581px\) and \(max-height:820px\) and \(orientation:landscape\)\{([\s\S]*?)\n\}/);
  assert.ok(band,'Do not revert immediately to a narrow modal at 581px');
  assert.match(band[1],/dialog\.speech:has\(\.vow\)\{width:min\(720px,95vw\);max-height:95dvh\}/);
  assert.match(band[1],/\.speech:has\(\.vow\) \.sheet\{margin-block:2px\}/);
  assert.match(band[1],/\.speech:has\(\.vow\) \.sheet blockquote\{font-size:16px\}/);
  assert.match(band[1],/\.speech:has\(\.vow\) h3 \+ p\.sub\{display:block[^}]*font-size:13px/);
  assert.match(band[1],/\.speech \.vow\{[^}]*min-height:36px/);
  assert.match(band[1],/\.speech:has\(\.vow\) \.choice\{[^}]*min-height:36px/);
  assert.match(css,/dialog\.speech:has\(\.vow\)\{overflow-y:auto;touch-action:auto\}/);
  assert.doesNotMatch(css,/#game:has\([^}]+\)\s*\{[^}]*touch-action:[^}]*pinch-zoom/,'Do not enable unsafe gameplay-ancestor pinch trial');
});

test('Pordum choice provides native larger-text control without altering viewport',()=>{
  const arg={brother:1,name:'Pordum',art:'pordoom',text:'Awake',guidance:'Still to awaken: Fendur.'};
  const kin={1:{job:'Brother',power:'Guard',info:'Info'},2:{job:'Brother',power:'Strike',info:'Info'}};
  const render=(brother,canChooseRing)=>renderSpeech({...arg,brother},{allies:1,canChooseRing},kin,true,()=>'',()=>'<div class="vow"></div>',()=>'<button>Continue</button>',String);
  const markup=render(1,true);
  assert.match(markup,/<label class="speech-reading-size"><input type="checkbox"> Larger text<\/label>/);
  assert.match(markup,/<p class="kin-guidance">Still to awaken: Fendur\.<\/p>/);
  assert.doesNotMatch(render(1,false),/speech-reading-size/);
  assert.doesNotMatch(render(2,true),/speech-reading-size/);
  const css=fs.readFileSync(path.join(__dirname,'screen.css'),'utf8');
  assert.match(css,/\.speech-reading-size\{[^}]*min-height:36px/);
  assert.match(css,/\.speech:has\(\.speech-reading-size input:checked\) \.sheet blockquote\{font-size:max\(22px,1\.5vw\)/);
  assert.match(css,/\.speech:has\(\.speech-reading-size input:checked\) \.choice\{font-size:18px/);
  assert.doesNotMatch(css,/#game:has\([^}]+\)\s*\{[^}]*touch-action:[^}]*pinch-zoom/);
});

test('Choice heading holds reading and dismiss controls above the dialogue and respects safe insets',()=>{
  const css=fs.readFileSync(path.join(__dirname,'screen.css'),'utf8');
  assert.match(source,/readingControl\?'<div class="speech-heading">'\+heading\+readingControl\+dismiss/);
  assert.doesNotMatch(source,/speech-guidance-controls/);
  assert.match(source,/if\(readingControl\)\{\s*modal\.querySelector\('\.speech-reading-size input'\)\?\.focus\(\{preventScroll:true\}\);\s*return;/);
  assert.match(css,/\.speech-heading\{display:grid;grid-template-columns:minmax\(0,1fr\) auto 36px/);
  assert.match(css,/\.speech \.inner \.speech-heading h1\{padding:0;margin:0/);
  assert.match(css,/\.speech \.speech-heading \.dismiss\{position:static;width:36px;height:36px/);
  const safe=css.match(/dialog\.speech:has\(\.speech-reading-size\)\{([^}]+)\}/);
  assert.ok(safe);
  assert.match(safe[1],/inset:env\(safe-area-inset-top\) env\(safe-area-inset-right\) env\(safe-area-inset-bottom\) env\(safe-area-inset-left\)/);
  assert.match(safe[1],/max-width:calc\(100vw - env\(safe-area-inset-left\) - env\(safe-area-inset-right\) - 12px\)/);
  assert.match(safe[1],/max-height:min\(89dvh,calc\(100dvh - env\(safe-area-inset-top\) - env\(safe-area-inset-bottom\) - 8px\)\)/);
});


test('Short landscape default shares the ring row without changing enlarged reading or target sizes',()=>{
  const css=fs.readFileSync(path.join(__dirname,'screen.css'),'utf8');
  const short=css.match(/@media\(min-width:440px\) and \(max-height:280px\) and \(orientation:landscape\)\{([\s\S]*?)\n\}/);
  assert.ok(short);
  const rules=short[1];
  assert.match(rules,/\.speech:has\(\.speech-reading-size input:not\(:checked\)\) \.inner\{\s*display:grid;grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
  assert.match(rules,/\.inner>:is\(\.speech-heading,\.sheet,\.kin-guidance,\.choice\)\{grid-column:1\/-1\}/);
  assert.match(rules,/\.inner h3\{float:none;width:auto;line-height:1\.15\}/);
  assert.match(rules,/h3 \+ p\.sub\{margin:0\}/);
  assert.match(rules,/\.vow\{[^}]*min-height:36px[^}]*align-self:stretch/);
  assert.match(rules,/\.vow \+ \.choice\{margin-top:0;min-height:36px\}/);
  assert.match(rules,/\.vow span\{min-width:0;overflow-wrap:anywhere\}/);
  assert.doesNotMatch(rules,/display:none|visibility:hidden|font-size:|overflow:hidden/);
  assert.match(css,/\.speech-reading-size:focus-within\{outline:2px solid var\(--ice\);outline-offset:-2px\}/);
});
