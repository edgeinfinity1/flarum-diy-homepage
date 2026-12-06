import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const root=new URL('../js/src/common/',import.meta.url);
const source=name=>readFileSync(new URL(name,root),'utf8');
const load=async name=>import('data:text/javascript;base64,'+Buffer.from(source(name)).toString('base64'));
const {interpolateText}=await load('textVariables.js');

const {actionClass,statsFontStyle}=await load('widgetOptions.js');
const app={session:{user:null},forum:{attribute:key=>({title:'Forum',description:'Description'})[key]},translator:{trans:key=>key},diyHomepage:{get:()=>null}};
const utils=new Function('app','extractText','interpolateText','window',source('utils.js').replace(/^import .*;\n/gm,'').replaceAll('export ','')+'\nreturn {validConfig,displayText,statsAnimationMode};')(app,x=>String(x),interpolateText,{location:{origin:'https://example.test',href:'https://example.test/'}});
test('variables are single pass, literal-safe, own-property only and preserve unknown names',()=>{
  assert.equal(interpolateText('Hi {username} / {displayName}',{username:'Alice',displayName:'艾丽丝'}),'Hi Alice / 艾丽丝');
  assert.equal(interpolateText('{{username}} {unknown} {constructor}',{username:'Alice'}),'{username} {unknown} {constructor}');
  assert.equal(interpolateText('{username}',{username:'<img onerror=x>{forumTitle}'}),'<img onerror=x>{forumTitle}');
  assert.equal(interpolateText('no variables',{}),'no variables');
});
test('variables resolve current actor on each render',()=>{
  assert.equal(utils.displayText('{forumTitle}'), 'Forum');
  assert.equal(utils.displayText('{username}'),'edgeinfinity-diy-homepage.forum.guest');
  app.session.user={username:()=> 'Alice',displayName:()=> 'A & B'};
  assert.equal(utils.displayText('{username}/{displayName}'),'Alice/A & B');
  app.session.user=null;
});
test('explicit button tones survive ordering; auto keeps old classes',()=>{
  assert.equal(actionClass({style:'primary'}),'Button Button--primary');
  assert.equal(actionClass({style:'secondary'},'Button Button--primary'),'Button DiyHome-secondaryAction');
  assert.equal(actionClass({},'Button Button--primary'),'Button Button--primary');
  assert.equal(actionClass({style:'auto'}),'DiyHome-action');
});
test('fonts inherit by default and remain independently configurable',()=>{
  assert.deepEqual(statsFontStyle({},'number'),{});
  assert.deepEqual(statsFontStyle({statsNumberFontSize:38,statsNumberFontWeight:'normal',statsNumberFontFamily:'Georgia, serif'},'number'),{fontSize:'38px',fontFamily:'Georgia, serif',fontWeight:'normal'});
  assert.deepEqual(statsFontStyle({statsNumberFontSize:38},'label'),{});
  assert.deepEqual(statsFontStyle({statsLabelFontFamily:'serif; color:red'},'label'),{});
});
test('new JSON fields validate on the client',()=>{
  const config=patch=>JSON.stringify({version:1,widgets:[{id:'sample',type:'stats',region:'main',...patch}]});
  for(const patch of [{noBottomPadding:true,noBottomMargin:false},{settings:{dividerStyle:'line',height:0}},{settings:{statsLabelFontFamily:'Georgia, serif',statsNumberFontWeight:'normal',statsNumberFontSize:50}},{settings:{actions:[{action:'all',style:'secondary'}]}}])assert.doesNotThrow(()=>utils.validConfig(config(patch)));
  for(const patch of [{noBottomPadding:'true'},{settings:{height:false}},{settings:{height:301}},{settings:{dividerStyle:'bad'}},{settings:{statsNumberFontSize:false}},{settings:{statsLabelFontFamily:'serif; color:red'}},{settings:{statsLabelFontWeight:'invalid'}},{settings:{actions:[{style:'invalid'}]}}])assert.throws(()=>utils.validConfig(config(patch)));
});

test('quoted defaults apply only to known empty values and retain zero, false and whitespace',()=>{
  for (const value of [undefined,null,'']) assert.equal(interpolateText('{username, "Guest"}',{username:value}), 'Guest');
  assert.equal(interpolateText('{username, "Guest"}',{username:'Alice'}), 'Alice');
  assert.equal(interpolateText('{username, ""}',{username:null},{username:'Visitor'}), '');
  for (const value of [0,false,' ']) assert.equal(interpolateText('{forumTitle, "Default"}',{forumTitle:value}), String(value));
  assert.equal(interpolateText('{ username , "游客" }',{username:null}), '游客');
  assert.equal(interpolateText('{typo, "Guest"} {constructor, "Guest"}',{}), '{typo, "Guest"} {constructor, "Guest"}');
  assert.equal(interpolateText('{username, "Guest"}',Object.create({username:null})), '{username, "Guest"}');
});
test('defaults use JSON strings with commas, braces, quotes, backslashes and Unicode',()=>{
  for(const fallback of ['Guest, friend','Hello {username}','"Guest"','C:\\Users','你好 👋','Line 1\nLine 2','<img src=x onerror=alert(1)>','']) {
    const token='{username, '+JSON.stringify(fallback)+'}';
    assert.equal(interpolateText(token,{username:null}),fallback);
    assert.equal(interpolateText('{'+token+'}',{username:'Alice'}),token);
  }
  assert.equal(interpolateText('{username, "\\u6e38\\u5ba2"}',{username:null}),'游客');
  assert.equal(interpolateText('{username}',{username:'{forumTitle, "Other"}'}),'{forumTitle, "Other"}');
});
test('malformed or nested defaults remain visible and following valid tokens work',()=>{
  const invalid=['{username, Guest}',"{username, 'Guest'}",'{username, 0}','{username, null}','{username, "a", "b"}','{username, "bad\\q"}','{username, "line\nbreak"}','{username, {forumTitle}}','{username, "Guest"','{{username, Guest}}'];
  for(const token of invalid) assert.equal(interpolateText(token,{username:null,forumTitle:'Forum'}),token);
  assert.equal(interpolateText('{username, Guest} / {username, "Guest"}',{username:null}),'{username, Guest} / Guest');
  const long='{'+'x'.repeat(12000);assert.equal(interpolateText(long,{username:null}),long);
});
test('explicit defaults override guest labels while legacy identity fallbacks remain intact',()=>{
  app.session.user=null;
  assert.equal(utils.displayText('{username, "Guest"}/{displayName, "朋友"}'),'Guest/朋友');
  assert.equal(utils.displayText('{username, ""}'),'');
  assert.equal(utils.displayText('{username}'),'edgeinfinity-diy-homepage.forum.guest');
  app.session.user={username:()=> 'Alice',displayName:()=> ''};
  assert.equal(utils.displayText('{username, "Guest"}/{displayName, "朋友"}'),'Alice/朋友');
  assert.equal(utils.displayText('{displayName}'),'Alice');
  app.session.user={username:()=> 'Alice',displayName:()=> 'A & B'};
  assert.equal(utils.displayText('{username, "Guest"}/{displayName, "朋友"}'),'Alice/A & B');
  const attribute=app.forum.attribute;
  try { app.forum.attribute=()=>''; assert.equal(utils.displayText('{forumTitle, "Community"}/{forumDescription, ""}'),'Community/'); }
  finally {app.forum.attribute=attribute;app.session.user=null;}
});

const {withFofHeading}=await load('fofHeading.js');
test('FoF override is isolated per imported component and preserves provider behavior',()=>{
  class Provider {
    constructor(attrs){this.attrs=attrs;}
    header(){return ['provider title','provider subtitle'];}
    content(){return this.attrs.state;}
    view(){return this.attrs.state.loading?null:{header:this.header(),content:this.content()};}
  }
  const original=Provider.prototype.header, render=w=>w.showTitle===false?null:{title:w.title,subtitle:w.subtitle,link:w.linkUrl};
  const Adapted=withFofHeading(Provider,render);
  assert.equal(withFofHeading(Provider,render),Adapted);
  const state={body:'body'};
  const first=new Adapted({state,diyHomepageWidget:{overrideHeading:true,title:'First',subtitle:'Sub',linkUrl:'/all'}});
  const second=new Adapted({state,diyHomepageWidget:{overrideHeading:true,title:'Second'}});
  assert.equal(first.view().header.title,'First');assert.equal(second.view().header.title,'Second');
  assert.equal(first.content(),state);assert.equal(Provider.prototype.header,original);
  assert.deepEqual(new Provider({state}).header(),['provider title','provider subtitle']);
  first.attrs.diyHomepageWidget.overrideHeading=false;assert.deepEqual(first.header(),['provider title','provider subtitle']);
  first.attrs.diyHomepageWidget.overrideHeading=true;first.attrs.diyHomepageWidget.showTitle=false;assert.equal(first.header(),null);
  state.loading=true;assert.equal(first.view(),null);
  assert.equal(withFofHeading({view(){}},render),null);
  assert.equal(withFofHeading(class {view(){}},render),null);
});
test('FoF override validates and survives JSON round trips',()=>{
  const config=value=>JSON.stringify({version:1,widgets:[{id:'fof',type:'fof',region:'main',overrideHeading:value,title:'Saved',settings:{widgetId:'provider:widget'}}]});
  for(const value of [true,false]) {const parsed=utils.validConfig(config(value));assert.equal(parsed.widgets[0].overrideHeading,value);assert.equal(parsed.widgets[0].title,'Saved');}
  for(const value of ['true',1,{},[]])assert.throws(()=>utils.validConfig(config(value)));
});


test('rendered widget heading style is independent of FoF override and honors page defaults',()=>{
  const originalAttribute=app.forum.attribute,originalGet=app.diyHomepage.get;
  let config={version:1,appearance:{emphasizedTitles:false},widgets:[]};
  app.forum.attribute=key=>key==='diyHomepage.config'?JSON.stringify(config):originalAttribute(key);
  const presentation=new Function('app','parseConfig',source('presentation.js').replace(/^import .*;\n/gm,'').replaceAll('export ','')+'\nreturn {emphasizedTitle,radiusStyle};')(app,JSON.parse);
  const Card=new Function('app','Component','Background','WidgetHeading','emphasizedTitle','radiusStyle','widgetTitle','visible','m',
    source('../forum/components/WidgetCard.js').replace(/^import .*;\n/gm,'').replace('export default class WidgetCard','class WidgetCard')+'\nreturn WidgetCard;')(
      app,class {},{}, {},presentation.emphasizedTitle,presentation.radiusStyle,w=>w.title||w.id,()=>true,(tag,attrs,children)=>({tag,attrs,children}));
  app.diyHomepage.get=()=>({component:{}});
  try {
    for(const type of ['fof','stats'])for(const pageDefault of [false,true])for(const overrideHeading of [undefined,false,true])for(const titleStyle of [undefined,'inherit','fof','emphasized']){
      config.appearance.emphasizedTitles=pageDefault;
      const widget={id:'sample',type,overrideHeading,titleStyle},card=new Card();card.attrs={widget};
      const rendered=card.view(),expected=titleStyle==='emphasized'||(titleStyle!=='fof'&&pageDefault);
      assert.equal(rendered.attrs.className.includes('DiyHome-widget--emphasized'),expected,JSON.stringify({type,pageDefault,overrideHeading,titleStyle}));
      assert.equal(rendered.attrs.className.includes('DiyHome-widget--fofTitles'),!expected);
      if(type==='fof')assert.equal(rendered.children[0],false,'style alone must not create a replacement heading');
    }
  }finally{app.forum.attribute=originalAttribute;app.diyHomepage.get=originalGet;}
});

test('FoF style and saved override content survive configuration round trips independently',()=>{
  for(const overrideHeading of [false,true])for(const titleStyle of ['inherit','fof','emphasized']){
    const widget={id:'sample',type:'fof',region:'main',overrideHeading,titleStyle,title:'Saved title',subtitle:'Saved subtitle',linkUrl:'/all',settings:{widgetId:'provider:widget'}};
    const parsed=utils.validConfig(JSON.stringify({version:1,widgets:[widget]}));
    assert.deepEqual(parsed.widgets[0],widget);
  }
});


test('HTML configuration preserves source and validates Unicode length without constraining third parties',()=>{
  const config=settings=>JSON.stringify({version:1,widgets:[{id:'html',type:'html',region:'main',settings}]});
  for(const html of ['', '  <p>中文 👋 &amp; {username}</p>\n', '<style>.sample { color: red }</style><div class="sample">Hi</div>', '</textarea><script>example()</script>', 'a'.repeat(50000), 'a'.repeat(49999)+'👋']) {
    assert.equal(utils.validConfig(config({html})).widgets[0].settings.html,html);
  }
  assert.deepEqual(utils.validConfig(config({})).widgets[0].settings,{});
  for(const html of [null,false,1,[],{},'a'.repeat(50001),'a'.repeat(50000)+'👋']) assert.throws(()=>utils.validConfig(config({html})),/invalid_html/);
  assert.doesNotThrow(()=>utils.validConfig(config({html:{custom:true}}).replace('"type":"html"','"type":"acme:html"')));
});

test('HTML is registered with empty source and a code editor in both registries',()=>{
  const register=new Function('text',source('definitions.js').replace(/^import .*;\n/gm,'').replace('export default ','')+'\nreturn registerBuiltins;')(x=>x);
  const definitions=new Map();register({register:(type,definition)=>definitions.set(type,definition)});
  const html=definitions.get('html');
  assert.deepEqual(html.defaults,{html:''});assert.equal(html.fields[0].type,'code');
  assert.equal(html.fields[0].key,'html');assert.equal(html.fields[0].help(),'admin.field_help.html');
  assert.equal(html.label(),'lib.widgets.html.name');assert.equal(html.title(),'lib.widgets.html.title');
});

test('HTML component passes only administrator source to trust and retains literal variables',()=>{
  const calls=[],m=(tag,children)=>({tag,children});m.trust=value=>(calls.push(value),{trusted:value});
  const Html=new Function('Component','m',source('../forum/components/HtmlWidget.js').replace(/^import .*;\n/gm,'').replace('export default ','')+'\nreturn HtmlWidget;')(class {},m);
  const component=new Html();
  for(const html of ['<p>{username} &amp; 中文</p>\n','',null,{},undefined]) {
    component.attrs={settings:{html}};
    const node=component.view();
    assert.equal(node.tag,'div.DiyHome-html');assert.equal(node.children.trusted,typeof html==='string'?html:'');
  }
  assert.equal(calls.length,5);
});

test('HTML editor binds source as a textarea value and commits edits without rendering markup',()=>{
  const m=(tag,attrs,children)=>({tag,attrs,children});
  const Page=new Function('ExtensionPage','m','t',source('../admin/components/HomeSettingsPage.js').replace(/^import .*;\n/gm,'').replace('export default ','')+'\nreturn HomeSettingsPage;')(class {},m,x=>x);
  const editor=new Page();editor.field=(label,input,help)=>({label,input,help});
  const widget={type:'html',settings:{html:'</textarea><img onerror="example()" src="x">'}};
  let commit;editor.update=(...args)=>{commit=args;};
  const view=editor.settingField(widget,{key:'html',type:'code',label:'HTML',help:()=> 'Trusted source only'});
  assert.equal(view.input.tag,'textarea.FormControl.DiyHomeEditor-code');
  assert.equal(view.input.attrs.value,widget.settings.html);assert.equal(view.input.attrs.spellcheck,false);assert.equal(view.input.attrs.dir,'ltr');
  assert.equal(view.input.children,undefined);assert.equal(view.help,'Trusted source only');
  view.input.attrs.oninput({target:{value:'<p>Updated</p>'}});
  assert.deepEqual(commit,[widget,'html','<p>Updated</p>',true]);
});

test('real-time switches include legacy widgets and reject non-boolean imports', () => {
  const register = new Function('text', source('definitions.js').replace(/^import .*;\n/gm, '').replace('export default ', '') + '\nreturn registerBuiltins;')(x => x);
  const definitions = new Map();
  register({ register: (type, def) => definitions.set(type, def) });
  for (const type of ['discussions', 'stats']) {
    const definition = definitions.get(type);
    assert.equal(definition.defaults.realtime, true);
    assert.equal(definition.fields.find(field => field.key === 'realtime').default, true);
    const config = settings => JSON.stringify({ version: 1, widgets: [{ id: 'one', region: 'main', type, settings }] });
    for (const settings of [{}, { realtime: true }, { realtime: false }]) assert.deepEqual(utils.validConfig(config(settings)).widgets[0].settings, settings);
    for (const value of [null, 1, 'false']) assert.throws(() => utils.validConfig(config({ realtime: value })));
  }
});

test('membership probes use the rendered collection, including pins, unknown gambits and API pagination', async () => {
  const requests = [], stored = [];
  const mock = {
    search: { gambits: { apply: (type, input) => ({ q: input.q.replace('tag:News', '').trim(), tag: ['News'] }) } },
    store: {
      getBy: (type, key, value) => value === 'News' ? { id: () => '4' } : undefined,
      pushPayload: doc => stored.push(doc),
      getById: (type, id) => ({ id: () => id }),
    },
    forum: { attribute: key => key === 'apiUrl' ? '/api' : null },
    request: async ({ params }) => {
      requests.push(params);
      let rows;
      if (params.filter?.id) rows = ['3', '2'];
      else rows = params.page.offset === 0 ? ['2', '8'] : ['9', '10'];
      return { data: rows.map(id => ({ id, type: 'discussions' })), links: { next: params.page.offset === 0 } };
    },
  };
  const { discussionCollection, mayEnterCollection } = new Function('app', 'flarum', 'ids', 'limit',
    source('../forum/discussionCollection.js').replace(/^import .*;\n/gm, '').replaceAll('export ', '') + '\nreturn {discussionCollection, mayEnterCollection};'
  )(mock, { extensions: { 'flarum-tags': true } }, value => value ? value.split(',') : [], value => value || 5);
  const settings = { ids: '2,7,3', query: 'tag:News body fragment', sort: '-commentCount', limit: 4 };
  const tags = id => ({ relationships: { tags: { data: [{ type: 'tags', id }] } } });
  assert.equal(mayEnterCollection(settings, [], '2', tags('6')), true);
  assert.equal(mayEnterCollection(settings, [], '8', tags('6')), false);
  assert.equal(mayEnterCollection(settings, [], '8', tags('4')), true);
  assert.equal(mayEnterCollection(settings, [], '8', {}), true);
  assert.deepEqual(await discussionCollection(settings, true), ['2', '3', '8', '9']);
  assert.deepEqual(requests[1].filter, { q: 'body fragment', tag: ['News'] });
  assert.equal(requests[2].page.offset, 2);
  assert.ok(requests.every(p => p.include === '' && p.fields.discussions === 'slug' && p.sort === settings.sort && p.page.total === 0));
  assert.equal(stored.length, 0);
  assert.deepEqual((await discussionCollection(settings)).map(row => row.id()), ['2', '3', '8', '9']);
  assert.equal(stored.length, 3);
  assert.deepEqual(await discussionCollection(settings, false, () => false), []);
  assert.equal(stored.length, 3, 'a stale refresh must not modify store models');
  requests.length = 0;
  assert.deepEqual(await discussionCollection({ ...settings, limit: 1 }, true), ['2']);
  assert.equal(requests.length, 1, 'a filled pin selection skips the search');
});

test('matching updates batch by discussion, survive a failed refresh, and retain arrivals during a request', async () => {
  const timers = new Map();
  let interval = 0, receive, answer, checkResult = [];
  const forum = { forum: { attribute: () => interval }, data: { 'flarum-realtime.release-discussion-updates': true } };
  const listen = cb => { receive = cb; return () => { receive = null; }; };
  const Discussions = new Function('Component', 'DiscussionListItem', 'app', 'm', 'listenToWidgetActivity', 'mayEnterCollection', 'discussionCollection', 'setInterval', 'clearInterval', 'window',
    source('../forum/components/DataWidgets.js').replace(/^import .*;\n/gm, '').replaceAll('export ', '') + '\nreturn DiscussionsWidget;'
  )(class { oninit(v) { this.attrs = v.attrs; } onremove() {} }, class {}, forum, { redraw() {} }, listen,
    () => true, async () => checkResult, cb => { const id = Symbol(); timers.set(id, cb); return id; }, id => timers.delete(id), {});
  const widget = new Discussions();
  widget.fetch = async () => [{ id: () => '1' }];
  widget.oninit({ attrs: { widget: { id: 'a', type: 'discussions' }, settings: {} } });
  await new Promise(resolve => setImmediate(resolve));
  receive('posted', '1'); receive('posted', '1');
  assert.deepEqual([...widget.pending], ['1']);
  assert.equal(timers.size, 0);
  receive('posted', '2');
  clearTimeout(widget.checkTimer);
  await widget.checkCandidates();
  assert.deepEqual([...widget.pending], ['1']);
  checkResult = ['2'];
  receive('posted', '2');
  clearTimeout(widget.checkTimer);
  await widget.checkCandidates();
  assert.deepEqual([...widget.pending], ['1', '2']);
  interval = 5;
  widget.fetch = () => new Promise((resolve, reject) => { answer = { resolve, reject }; });
  const failed = widget.release();
  receive('posted', '1');
  answer.reject(Error('offline'));
  await failed;
  assert.equal(widget.retry, true);
  assert.equal(widget.records.length, 1);
  assert.equal(timers.size, 0);
  const retry = widget.release();
  receive('posted', '1');
  answer.resolve([{ id: () => '1' }]);
  await retry;
  assert.deepEqual([...widget.pending], ['1']);
  assert.equal(timers.size, 1);
  receive('removed', '1');
  assert.equal(widget.records.length, 0);
  assert.equal(widget.pending.size, 0);
  answer.resolve([]);
  widget.onremove({});
  assert.equal(receive, null);
  assert.equal(timers.size, 0);
});

test('stats read immediately, serialize activity during a read, and stop at unmount', async () => {
  const reads = [];
  const forum = { data: { 'flarum-realtime.release-discussion-updates': true }, forum: { attribute: () => '/api' },
    request: opts => new Promise((resolve, reject) => reads.push({ opts, resolve, reject })) };
  let receive;
  const listen = callback => { receive = callback; return () => { receive = null; }; };
  const Stats = new Function('Component', 'DiscussionListItem', 'app', 'm', 'listenToWidgetActivity', 'window',
    source('../forum/components/DataWidgets.js').replace(/^import .*;\n/gm, '').replaceAll('export ', '') + '\nreturn StatsWidget;'
  )(class { oninit(v) { this.attrs = v.attrs; } onremove() {} }, class {}, forum, { redraw() {} }, listen, {});
  const stats = new Stats();
  const settle = () => new Promise(resolve => setImmediate(resolve));
  stats.oninit({ attrs: { widget: { id: 'summary', type: 'stats' }, settings: { stats: [{ id: 'posts', metric: 'posts' }] } } });
  assert.equal(reads.length, 1, 'asynchronous initial read');
  receive('posted', '1');
  receive('posted', '2');
  assert.equal(reads.length, 1);
  reads[0].resolve({ items: [10] });
  await settle();
  assert.equal(reads.length, 2);
  assert.deepEqual(stats.records, [10]);
  reads[1].resolve({ items: [13] });
  await settle();
  assert.deepEqual(stats.records, [13]);
  receive('posted', '3');
  assert.equal(reads.length, 3, 'read starts on receipt');
  reads[2].reject(new Error('offline'));
  await settle();
  assert.deepEqual(stats.records, [13]);
  assert.equal(stats.error, false);
  receive('reconnected');
  receive('posted', '4');
  stats.onremove({});
  reads[3].resolve({ items: [14] });
  await settle();
  assert.deepEqual(stats.records, [13]);
  assert.equal(reads.length, 4, 'detached widget ignores the response and queued refresh');
  assert.equal(receive, null);
  assert.ok(reads.every(r => r.opts.background && r.opts.params.widget === 'summary'));
});

test('counter keeps locale formatting and decimal place keys when grouped numbers gain or lose digits', () => {
  const columns = new Function('Component', source('../forum/components/CountUp.js')
    .replace(/^import .*;\n/gm, '').replace('export default ', '') + '\nreturn columns;')(class {});
  for (const locale of ['en-US', 'hi-IN', 'ar-EG']) {
    const format = new Intl.NumberFormat(locale);
    const digits = Array.from({ length: 10 }, (_, n) => format.format(n));
    for (const value of [0, 10, 1001, 99999, 101001]) {
      const result = columns(format.format(value), digits);
      assert.equal(result.map(c => c.character).join(''), format.format(value));
      assert.equal(new Set(result.map(c => c.key)).size, result.length);
      const places = result.filter(c => c.digit >= 0).reverse();
      assert.deepEqual(places.map(c => c.key), places.map((_, i) => i));
    }
  }
});

test('statistics animation modes and legacy booleans survive configuration import', () => {
  const encode = animateNumbers => JSON.stringify({ version: 1, widgets: [
    { type: 'stats', id: 'pulse', region: 'sidebar', settings: { animateNumbers } }
  ] });
  for (const [saved, expected] of [[undefined, 'traditional'], [true, 'traditional'], [false, 'none'],
    ['none', 'none'], ['traditional', 'traditional'], ['mechanical', 'mechanical']]) {
    const layout = utils.validConfig(encode(saved));
    assert.equal(utils.statsAnimationMode(layout.widgets[0].settings.animateNumbers), expected);
    assert.deepEqual(layout, JSON.parse(encode(saved)));
  }
  for (const value of [null, 0, 'clock', 'false', [], {}]) assert.throws(() => utils.validConfig(encode(value)));
});

test('traditional count uses CommunityPulse timing once and accepts live counts during the first animation', () => {
  const frames = new Map(), motion = { matches: false }, output = {};
  let next = 0;
  const Counter = new Function('Component', 'window', 'performance', 'requestAnimationFrame', 'cancelAnimationFrame',
    source('../forum/components/CountUp.js').replace(/^import .*;\n/gm, '').replace('export default ', '') + '\nreturn TraditionalCount;')(
    class { oncreate() {} onupdate() {} onremove() {} }, { matchMedia: () => motion }, { now: () => 0 },
    cb => { frames.set(++next, cb); return next; }, id => frames.delete(id));
  const mount = value => {
    const counter = new Counter();
    counter.attrs = { value, format: String }; counter.element = { lastElementChild: output }; counter.oncreate({});
    return counter;
  };
  const step = ms => {
    const [[key, callback]] = frames;
    frames.delete(key); callback(ms);
  };
  const counter = mount(1000);
  assert.equal(output.textContent, '0');
  step(600); assert.equal(output.textContent, '875');
  step(1200); assert.equal(output.textContent, '1000'); assert.equal(frames.size, 0);
  counter.attrs.value = 987; counter.onupdate({});
  assert.equal(output.textContent, '987'); assert.equal(frames.size, 0);
  const interrupted = mount(900);
  step(300); interrupted.attrs.value = 0; interrupted.onupdate({});
  assert.equal(output.textContent, '0'); assert.equal(frames.size, 0);
  mount(0); assert.equal(frames.size, 0);
  const removed = mount(800); removed.onremove({}); assert.equal(frames.size, 0);
  motion.matches = true; mount(400); assert.equal(output.textContent, '400'); assert.equal(frames.size, 0);
});

test('online metrics share a visible-tab timer and only join the authorized FoF channel', () => {
  function run({ member = true, canJoin = true, fof = true, realtime = true, shared = false, cancelled = false } = {}) {
    let now = 0, pending, visible, ready, fetches = 0, sibling = 0, joins = 0, leaves = 0;
    const provider = { wanted: shared };
    const document = { hidden: false, addEventListener(event, callback) { visible = callback; }, removeEventListener() { visible = null; } };
    const registry = { onLoad(ns, id, callback) { callback({ onUserChannelReady(fn) { ready = fn; } }); }, checkModule() { return provider; } };
    const extensions = {};
    if (fof) extensions['fof-online-users-widget'] = {};
    if (realtime) extensions['flarum-realtime'] = {};
    function socket(existing) {
      const events = new Map();
      const channel = { subscribed: true, subscriptionCancelled: cancelled, bind(k, f) { events.set(k, f); }, unbind(k, f) { if (events.get(k) === f) events.delete(k); } };
      return { channel: () => existing || channel.subscriptionCancelled ? channel : null, subscribe() { joins++; existing = true; channel.subscriptionCancelled = false; return channel; },
        unsubscribe() { leaves++; existing = false; }, emit: k => events.get(k)?.() };
    }
    const app = { session: { user: member ? {} : null }, forum: { attribute: () => canJoin }, websocket: socket(shared) };
    const listen = new Function('app','flarum','document','Date','Math','setTimeout','clearTimeout',
      source('../forum/onlineActivity.js').replace(/^import .*;\n/gm,'').replaceAll('export ','') + '\nreturn listenToOnlineActivity;'
    )(app, { reg: registry, extensions }, document, { now: () => now }, { random: () => 0, max: Math.max },
      (fn, delay) => (pending = { fn, at: now + delay }), () => { pending = null; });
    const advance = time => { while (pending && pending.at <= time) { const { fn, at } = pending; pending = null; now = at; fn(); } now = time; };
    const first = listen(() => fetches++), second = listen(() => sibling++);
    const authorized = member && canJoin && fof && realtime;
    assert.equal(joins, Number(authorized && !shared));
    assert.equal(fetches, 0);
    app.websocket.emit('pusher:member_removed');
    app.websocket.emit('pusher:member_added');
    advance(1000);
    app.websocket.emit('pusher:member_added');
    advance(2000);
    assert.equal(fetches, Number(authorized));
    assert.equal(sibling, fetches);
    first();
    const before = sibling;
    document.hidden = true; visible();
    advance(68000);
    assert.equal(sibling, before);
    document.hidden = false; visible(); advance(68000);
    assert.equal(sibling, before + 1, 'one catch-up after a hidden tab');
    if (authorized) {
      ready(); // The same Pusher instance must not gain duplicate handlers.
      const old = app.websocket;
      app.websocket = socket(shared);
      ready();
      old.emit('pusher:member_added');
      advance(70000);
      assert.equal(sibling, before + 2, 'new subscribed channel catches up');
      app.websocket.emit('pusher:subscription_succeeded');
      advance(72000);
      assert.equal(sibling, before + 3, 'native resubscription also catches up');
      provider.wanted = true; // An FoF widget now shares the second connection.
    }
    second();
    assert.equal(visible, null);
    assert.equal(pending, null);
    assert.equal(leaves, Number(authorized && !shared), 'release only the exclusively owned first channel');
    const end = sibling;
    app.websocket.emit('pusher:member_added'); advance(140000);
    assert.equal(sibling, end);
  }
  for (const options of [{}, { shared: true }, { cancelled: true }, { member: false }, { canJoin: false }, { fof: false }, { realtime: false }]) run(options);
});

test('online-only reads preserve other metrics, serialize against full snapshots and stop on permission loss', async () => {
  const reads = [];
  let online, activity, detachCount = 0;
  const forum = { data: { 'flarum-realtime.release-discussion-updates': true }, forum: { attribute: () => true },
    request: opts => new Promise(resolve => reads.push({ opts, resolve })) };
  const metrics = [{ id: 'five', metric: 'online' }, { id: 'posts', metric: 'posts' }, { id: 'ten', metric: 'online' }];
  const row = (id, count) => ({ id, count });
  const settle = () => new Promise(resolve => setImmediate(resolve));
  const Stats = new Function('Component','DiscussionListItem','app','m','listenToWidgetActivity','listenToOnlineActivity','window','document',
    source('../forum/components/DataWidgets.js').replace(/^import .*;\n/gm,'').replaceAll('export ','') + '\nreturn StatsWidget;'
  )(class { oninit(v) { this.attrs = v.attrs; } onremove() {} }, class {}, forum, { redraw() {} },
    fn => { activity = fn; return () => { activity = null; }; },
    fn => { online = fn; return () => { online = null; detachCount++; }; }, {}, { hidden: false });
  const stats = new Stats();
  stats.oninit({ attrs: { widget: { id: 't', type: 'stats' }, settings: { stats: metrics } } });
  assert.equal(reads.length, 1);
  online(); activity(); online();
  reads[0].resolve({ items: [row('posts', 30), row('ten', 1)] });
  await settle();
  assert.equal(reads.length, 2);
  assert.equal(reads[1].opts.params.only, undefined, 'full read wins over queued online-only reads');
  online();
  reads[1].resolve({ items: [row('posts', 33), row('ten', 3)] });
  await settle();
  assert.equal(reads[2].opts.params.only, 'online');
  reads[2].resolve({ items: [row('five', 2), row('ten', 4)] });
  await settle();
  assert.deepEqual(stats.records, [row('five', 2), row('posts', 33), row('ten', 4)]);
  online(); online();
  reads[3].resolve({ items: [] });
  await settle();
  assert.deepEqual(stats.records, [row('posts', 33)]);
  assert.equal(online, null);
  assert.equal(detachCount, 1);
  assert.equal(reads.length, 4);
  activity();
  assert.equal(reads.length, 5, 'discussion activity still works');
  stats.onremove({});
  reads[4].resolve({ items: [row('posts', 44)] });
  await settle();
  assert.deepEqual(stats.records, [row('posts', 33)]);
});
