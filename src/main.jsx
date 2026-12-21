import React,{useEffect,useState}from'react';import{createRoot}from'react-dom/client';
import{LayoutDashboard,ArrowLeftRight,PieChart as PI,Wallet,Target,Repeat,Settings,Plus,Pencil,Trash2}from'lucide-react';
import{ResponsiveContainer,BarChart,Bar,XAxis,YAxis,Tooltip,PieChart,Pie,Cell}from'recharts';
import{day,uid,empty,demo,valid,balance,range,sum,LISTS}from'./data';import'./style.css';

const NAV=[['Dashboard',LayoutDashboard],['Transactions',ArrowLeftRight],['Budgets',PI],['Accounts',Wallet],['Goals',Target],['Subscriptions',Repeat],['Settings',Settings]];
const COLORS=['#d5f26b','#b9ead3','#f08a7e','#8fb8f0','#d3a6e8','#f2c66d','#9a9aa0'];
const load=k=>{try{const d=JSON.parse(localStorage.getItem(k));return valid(d)?d:null}catch{return null}};
const download=(name,text)=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text]));a.download=name;a.click();URL.revokeObjectURL(a.href)};

function Modal({form,close}){
 const[v,set]=useState(form.value),[err,setErr]=useState('');
 useEffect(()=>{const k=e=>e.key==='Escape'&&close();addEventListener('keydown',k);return()=>removeEventListener('keydown',k)},[]);
 const fields=form.fields(v);
 const submit=e=>{e.preventDefault();const out={...v};
  for(const[k,,type,opts]of fields){if(type==='number')out[k]=Number(out[k]);if(Array.isArray(opts)&&!opts.some(o=>o[0]===out[k]))out[k]=opts[0]?.[0]}
  const bad=form.check?.(out);if(bad)return setErr(bad);form.save(out);close()};
 return<div className="shade" onMouseDown={close}><form className="modal" onSubmit={submit} onMouseDown={e=>e.stopPropagation()}><h2>{form.title}</h2>
  {fields.map(([k,label,type,opts],i)=><label key={k}>{label}{type==='select'?<select value={v[k]??''} onChange={e=>set({...v,[k]:e.target.value})}>{opts.map(([o,t])=><option key={o} value={o}>{t}</option>)}</select>
   :<input autoFocus={!i} type={type} step="0.01" min={type==='number'&&k!=='opening'?0:undefined} required={!['notes','days'].includes(k)} value={v[k]??''} onChange={e=>set({...v,[k]:e.target.value})}/>}</label>)}
  {err&&<p className="bad" role="alert">{err}</p>}<div className="row"><button type="button" onClick={close}>Cancel</button><button className="primary">Save</button></div></form></div>}

function App(){
 const[isDemo,setDemo]=useState(()=>localStorage.getItem('bt-mode')==='demo');
 const key=isDemo?'bt-demo':'bt-real';
 const[store,setStore]=useState(()=>({key,data:load(key)||(isDemo?demo():empty())}));
 const s=store.data,put=data=>setStore({key,data});
 const[page,setPage]=useState('Dashboard'),[period,setPeriod]=useState('This month'),[form,setForm]=useState(null),[toast,setToast]=useState('');
 const[q,setQ]=useState({text:'',cat:'',acc:'',date:'',sort:'date'});
 useEffect(()=>{try{localStorage.setItem(store.key,JSON.stringify(store.data))}catch{setToast('Could not save: browser storage is full or blocked')}},[store]);
 useEffect(()=>{document.documentElement.dataset.theme=s.theme},[s.theme]);
 useEffect(()=>{if(!toast)return;const t=setTimeout(()=>setToast(''),2500);return()=>clearTimeout(t)},[toast]);
 const toggle=()=>{const next=!isDemo,k=next?'bt-demo':'bt-real';localStorage.setItem('bt-mode',next?'demo':'real');setDemo(next);setStore({key:k,data:load(k)||(next?demo():empty())})};
 const money=n=>new Intl.NumberFormat('en-IN',{style:'currency',currency:s.currency,maximumFractionDigits:2}).format(n);
 const date=d=>new Date(d+'T00:00').toLocaleDateString('en-IN',{dateStyle:'medium'});
 const cats=s.categories.split(',').map(c=>c.trim()).filter(Boolean).map(c=>[c,c]),accs=s.accounts.map(a=>[a.id,a.name]);
 const save=list=>item=>{put({...s,[list]:s[list].some(x=>x.id===item.id)?s[list].map(x=>x.id===item.id?item:x):[...s[list],item]});setToast('Saved')};
 const remove=(list,id)=>{if(list==='accounts'&&s.tx.some(t=>t.account===id||t.to===id))return setToast('Delete or move this account’s transactions first');if(list==='accounts'&&s.accounts.length===1)return setToast('Keep at least one account');if(confirm('Delete this item?'))put({...s,[list]:s[list].filter(x=>x.id!==id)})};

 const SCHEMA={
  tx:['transaction',{type:'expense',date:day()},v=>[['type','Type','select',[['expense','Expense'],['income','Income'],['transfer','Transfer']]],['name','Name','text'],['amount','Amount','number'],...(v.type==='transfer'?[['account','From','select',accs],['to','To','select',accs]]:[['category','Category','select',cats],['account','Account','select',accs]]),['date','Date','date'],['notes','Notes','text']],v=>v.amount<=0?'Enter an amount above zero':v.type==='transfer'&&v.account===v.to?'Pick two different accounts (add one under Accounts)':''],
  accounts:['account',{opening:0},()=>[['name','Name','text'],['opening','Opening balance','number']]],
  budgets:['budget',{},()=>[['category','Category','select',[['Overall','Overall'],...cats]],['limit','Monthly limit','number']],v=>s.budgets.some(b=>b.category===v.category&&b.id!==v.id)?'That category already has a budget':''],
  goals:['goal',{saved:0},()=>[['name','Name','text'],['target','Target amount','number'],['saved','Saved so far','number'],['date','Target date','date']],v=>v.target<=0?'Target must be above zero':''],
  subs:['subscription',{every:'Monthly',status:'Active',next:day()},v=>[['name','Name','text'],['amount','Amount','number'],['every','Repeats','select',['Weekly','Monthly','Yearly','Custom'].map(x=>[x,x])],...(v.every==='Custom'?[['days','Every how many days','number']]:[]),['next','Next payment','date'],['status','Status','select',[['Active','Active'],['Paused','Paused']]]],v=>v.every==='Custom'&&v.days<1?'Enter 1 or more days':'']};
 const open=(list,item)=>{const[n,d,fields,check]=SCHEMA[list];setForm({title:(item?'Edit ':'Add ')+n,value:item||{id:uid(),...d},fields,check,save:save(list)})};
 const Actions=({list,item})=><span className="actions"><button aria-label="Edit" onClick={()=>open(list,item)}><Pencil size={15}/></button><button aria-label="Delete" onClick={()=>remove(list,item.id)}><Trash2 size={15}/></button></span>;
 const Bar_=({value,max})=><div className="track"><i className={value>max?'over':''} style={{width:Math.min(100,max?value/max*100:0)+'%'}}/></div>;
 const Empty=({children})=><p className="muted">{children}</p>;

 const[from,to]=range(period),inP=s.tx.filter(t=>t.date>=from&&t.date<=to);
 const income=sum(inP,'income'),spent=sum(inP,'expense');
 const [ms,me]=range('This month'),month=s.tx.filter(t=>t.date>=ms&&t.date<=me&&t.type==='expense');
 const used=b=>month.filter(t=>b.category==='Overall'||t.category===b.category).reduce((a,t)=>a+t.amount,0);
 const overall=s.budgets.find(b=>b.category==='Overall'),limit=overall?overall.limit:s.budgets.reduce((a,b)=>a+b.limit,0);
 const spentBudget=overall?used(overall):s.budgets.reduce((a,b)=>a+used(b),0);
 const pie=cats.map(([c])=>({name:c,value:sum(inP.filter(t=>t.category===c),'expense')})).filter(x=>x.value).sort((a,b)=>b.value-a.value);
 const groups={};[...inP].sort((a,b)=>a.date.localeCompare(b.date)).forEach(t=>{if(t.type==='transfer')return;const k=['This week','This month','Last month'].includes(period)?t.date.slice(5):t.date.slice(0,7);groups[k]??={k,income:0,expense:0};groups[k][t.type]+=t.amount});
 const days=Math.round((new Date(to)-new Date(from))/864e5)+1;

 const rows=list=>list.map(t=><div className="item" key={t.id}><b className="icon">{(t.category||'⇄')[0]}</b><div><strong>{t.name}</strong><small>{t.type==='transfer'?'Transfer':t.category}, {s.accounts.find(a=>a.id===t.account)?.name}, {date(t.date)}{t.notes&&`. ${t.notes}`}</small></div><em className={t.type}>{t.type==='income'?'+':t.type==='expense'?'−':''}{money(t.amount)}</em><Actions list="tx" item={t}/></div>);
 const newest=[...s.tx].sort((a,b)=>b.date.localeCompare(a.date));
 const filtered=newest.filter(t=>(t.name+t.notes).toLowerCase().includes(q.text.toLowerCase())&&(!q.cat||t.category===q.cat)&&(!q.acc||t.account===q.acc||t.to===q.acc)&&(!q.date||t.date===q.date)).sort((a,b)=>q.sort==='amount'?b.amount-a.amount:q.sort==='oldest'?a.date.localeCompare(b.date):0);
 const pick=(k,label,opts)=><select aria-label={label} value={q[k]} onChange={e=>setQ({...q,[k]:e.target.value})}>{opts.map(([o,t])=><option key={o} value={o}>{t}</option>)}</select>;

 const importFile=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{const d=JSON.parse(await f.text());if(!valid(d))throw 0;if(confirm('Replace current data with this backup?')){put(d);setToast('Backup restored')}}catch{setToast('That file is not a valid backup')}};
 const csv=()=>download('transactions.csv',['date,name,type,category,account,to,amount,notes',...s.tx.map(t=>[t.date,t.name,t.type,t.category,s.accounts.find(a=>a.id===t.account)?.name,s.accounts.find(a=>a.id===t.to)?.name,t.amount,t.notes].map(x=>{let v=String(x??'');if(/^[=+\-@]/.test(v))v="'"+v;return'"'+v.replaceAll('"','""')+'"'}).join(','))].join('\n'));
 const list={Budgets:'budgets',Accounts:'accounts',Goals:'goals',Subscriptions:'subs',Transactions:'tx',Dashboard:'tx'}[page];
 const factor={Weekly:52/12,Monthly:1,Yearly:1/12};

 return<div className="app"><nav>{<h1>Budget</h1>}{NAV.map(([n,I])=><button key={n} aria-current={page===n} onClick={()=>setPage(n)}><I size={19}/><span>{n}</span></button>)}</nav>
 <main key={page}>
  <header><h2>{page}</h2>{list&&<button className="primary" onClick={()=>open(list)}><Plus size={16}/>Add {SCHEMA[list][0]}</button>}</header>
  {isDemo&&<div className="banner">You’re viewing sample data. Your own records are untouched.<button onClick={toggle}>Exit demo</button></div>}
  {page==='Dashboard'&&<>
   <section className="hero"><small>Available balance</small><strong>{money(s.accounts.reduce((a,x)=>a+balance(s,x),0))}</strong><select aria-label="Period" value={period} onChange={e=>setPeriod(e.target.value)}>{['This week','This month','Last month','Last 3 months','This year'].map(p=><option key={p}>{p}</option>)}</select></section>
   <div className="stats">{[['Income',money(income)],['Expenses',money(spent)],['Net savings',money(income-spent)],['Savings rate',income?((income-spent)/income*100).toFixed(1)+'%':'No income'],['Daily average spend',money(spent/days)],['Budget left this month',limit?money(limit-spentBudget):'No budget'],['Saved in goals',money(s.goals.reduce((a,g)=>a+g.saved,0))]].map(([l,v])=><div key={l}><small>{l}</small><b>{v}</b></div>)}</div>
   {limit>0&&<div className="card"><h3>Budget used this month: {Math.round(spentBudget/limit*100)}%</h3><Bar_ value={spentBudget} max={limit}/></div>}
   <div className="two"><div className="card"><h3>Income and expenses</h3>{Object.keys(groups).length?<ResponsiveContainer height={240}><BarChart data={Object.values(groups)}><XAxis dataKey="k" stroke="#a3a3a8" fontSize={12}/><YAxis stroke="#a3a3a8" fontSize={12} width={50}/><Tooltip formatter={money} contentStyle={{background:'#222225',border:0,borderRadius:12}} cursor={false}/><Bar dataKey="income" fill="#b9ead3" radius={6}/><Bar dataKey="expense" fill="#f08a7e" radius={6}/></BarChart></ResponsiveContainer>:<Empty>Add a transaction to see this chart.</Empty>}</div>
   <div className="card"><h3>Where it went</h3>{pie.length?<><ResponsiveContainer height={180}><PieChart><Pie data={pie} dataKey="value" innerRadius={55} outerRadius={80} stroke="none">{pie.map((x,i)=><Cell key={x.name} fill={COLORS[i%7]}/>)}</Pie><Tooltip formatter={money}/></PieChart></ResponsiveContainer>{pie.map((x,i)=><p className="legend" key={x.name}><span style={{color:COLORS[i%7]}}>●</span>{x.name}<b>{money(x.value)}</b></p>)}</>:<Empty>No spending in this period.</Empty>}</div></div>
   <div className="card"><h3>Recent transactions</h3>{s.tx.length?rows(newest.slice(0,5)):<><Empty>Nothing yet. Add your first transaction, or explore with sample data.</Empty>{!isDemo&&<button onClick={toggle}>Try demo</button>}</>}</div></>}
  {page==='Transactions'&&<><div className="filters"><input placeholder="Search" value={q.text} onChange={e=>setQ({...q,text:e.target.value})}/>{pick('cat','Category',[['','All categories'],...cats])}{pick('acc','Account',[['','All accounts'],...accs])}<input type="date" aria-label="Date" value={q.date} onChange={e=>setQ({...q,date:e.target.value})}/>{pick('sort','Sort',[['date','Newest'],['oldest','Oldest'],['amount','Largest']])}</div><div className="card">{filtered.length?rows(filtered):<Empty>No matching transactions.</Empty>}</div></>}
  {['Budgets','Accounts','Goals','Subscriptions'].includes(page)&&<>
   {page==='Subscriptions'&&<p className="muted">About {money(s.subs.filter(x=>x.status==='Active').reduce((a,x)=>a+x.amount*(factor[x.every]??30.44/x.days),0))} a month. This only tracks payments; nothing is charged.</p>}
   <div className="grid">{[...s[list]].sort((a,b)=>(a.next||'').localeCompare(b.next||'')).map(x=><div className="card" key={x.id}><div className="row"><h3>{x.name||x.category}</h3><Actions list={list} item={x}/></div>
    {list==='budgets'&&<><b>{money(used(x))} of {money(x.limit)}</b><Bar_ value={used(x)} max={x.limit}/><small className={used(x)>x.limit?'bad':''}>{used(x)>x.limit?`Over by ${money(used(x)-x.limit)}`:`${money(x.limit-used(x))} left`} ({x.limit?Math.round(used(x)/x.limit*100):0}%)</small></>}
    {list==='accounts'&&<><b>{money(balance(s,x))}</b><button onClick={()=>{setQ({...q,text:'',cat:'',date:'',acc:x.id});setPage('Transactions')}}>View transactions</button></>}
    {list==='goals'&&<><b>{money(x.saved)} of {money(x.target)}</b><Bar_ value={x.saved} max={x.target}/><small>By {date(x.date)}</small><button onClick={()=>setForm({title:'Add contribution',value:{add:''},fields:()=>[['add','Amount','number']],save:v=>save('goals')({...x,saved:x.saved+v.add})})}>Add contribution</button></>}
    {list==='subs'&&<><b>{money(x.amount)}</b><small>{x.every==='Custom'?`Every ${x.days} days`:x.every}, next {date(x.next)}, {x.status.toLowerCase()}</small></>}</div>)}</div>
   {!s[list].length&&<Empty>Nothing here yet. Use the Add button above.</Empty>}</>}
  {page==='Settings'&&<div className="card settings">
   <label>Currency<select value={s.currency} onChange={e=>put({...s,currency:e.target.value})}>{['INR','USD','EUR','GBP'].map(c=><option key={c}>{c}</option>)}</select></label>
   <label>Appearance<select value={s.theme} onChange={e=>put({...s,theme:e.target.value})}><option value="dark">Dark</option><option value="light">Light</option></select></label>
   <label>Categories (comma separated)<input value={s.categories} onChange={e=>put({...s,categories:e.target.value})}/></label>
   <button onClick={()=>download('budget-backup.json',JSON.stringify(s))}>Export backup</button><button onClick={csv}>Export CSV</button>
   <label>Restore backup<input type="file" accept=".json" onChange={importFile}/></label>
   <button onClick={toggle}>{isDemo?'Exit demo':'Try demo'}</button>{isDemo&&<button onClick={()=>put(demo())}>Reset demo data</button>}
   <button className="bad" onClick={()=>confirm('Permanently delete all data shown here?')&&put(empty())}>Clear all data</button></div>}
 </main>
 {form&&<Modal form={form} close={()=>setForm(null)}/>}{toast&&<div className="toast" role="status">{toast}</div>}</div>}
createRoot(document.getElementById('root')).render(<App/>);
