export const day=(d=new Date())=>d.toLocaleDateString('en-CA');
const shift=n=>{const d=new Date();d.setDate(d.getDate()+n);return day(d)};
export const uid=()=>Math.random().toString(36).slice(2,10);
export const LISTS=['tx','accounts','budgets','goals','subs'];
export const empty=()=>({tx:[],accounts:[{id:'cash',name:'Cash',opening:0}],budgets:[],goals:[],subs:[],categories:'Food,Shopping,Transportation,Entertainment,Healthcare,Education,Rent,Bills,Travel,Personal care,Salary,Other',currency:'INR',theme:'dark'});
export function demo(){
 const s=empty();s.accounts.push({id:'bank',name:'Bank',opening:25000});
 const add=(name,amount,type,category,ago)=>s.tx.push({id:uid(),name,amount,type,category,account:'bank',date:shift(-ago),notes:''});
 for(let m=0;m<4;m++){const o=m*30;add('Salary',45000,'income','Salary',o+2);add('Rent',12000,'expense','Rent',o+1);add('Groceries',3200+m*200,'expense','Food',o);add('Metro card',900,'expense','Transportation',o+4);add('Headphones',2500-m*300,'expense','Shopping',o+8);add('Movie night',700,'expense','Entertainment',o+12)}
 s.budgets=[{id:'b1',category:'Overall',limit:25000},{id:'b2',category:'Food',limit:5000}];
 s.goals=[{id:'g1',name:'New laptop',target:80000,saved:22000,date:shift(200)}];
 s.subs=[{id:'s1',name:'Music',amount:119,every:'Monthly',days:'',next:shift(6),status:'Active'}];
 return s}
export const valid=d=>d&&LISTS.every(k=>Array.isArray(d[k])&&d[k].every(x=>x&&typeof x.id==='string'))&&typeof d.categories==='string'&&['INR','USD','EUR','GBP'].includes(d.currency)&&d.tx.every(t=>Number.isFinite(t.amount)&&typeof t.date==='string'&&typeof t.name==='string');
export const balance=(s,a)=>s.tx.reduce((v,t)=>v+(t.account===a.id?(t.type==='income'?t.amount:-t.amount):0)+(t.type==='transfer'&&t.to===a.id?t.amount:0),a.opening);
export function range(p){
 const n=new Date(),y=n.getFullYear(),m=n.getMonth(),f=(a,b,c)=>day(new Date(a,b,c));
 if(p==='This week')return[f(y,m,n.getDate()-(n.getDay()+6)%7),day()];
 if(p==='Last month')return[f(y,m-1,1),f(y,m,0)];
 if(p==='Last 3 months')return[f(y,m-2,1),day()];
 if(p==='This year')return[f(y,0,1),day()];
 return[f(y,m,1),day()]}
export const sum=(list,type)=>list.filter(t=>t.type===type).reduce((a,t)=>a+t.amount,0);
