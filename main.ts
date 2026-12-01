import*as G from'node:fs';import{join}from'node:path';
const I=process.env.MAKEFUN_INPUT_DIR??'/input',O=process.env.MAKEFUN_OUTPUT_DIR??'/output';
const E=v=>({e:v}),tp=v=>typeof v,e=v=>v!==null&&tp(v)=='object',M=Math,DU=Date.UTC,U=s=>s.toUpperCase();
const DIV=E('#DIV/0!'),VAL=E('#VALUE!'),REF=E('#REF!'),NAME=E('#NAME?'),NA=E('#N/A'),NUM=E('#NUM!'),CIRC=E('#CIRC!'),TN='number',TS='string',TB='boolean';
function tn(v){if(e(v))throw v;if(tp(v)==TN)return v;if(tp(v)==TB)return v?1:0;if(v==null)return 0;const m=/^([+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?)(%)?$/i.exec(v.trim());if(!m)throw VAL;return+m[1]/(m[4]?100:1)}
function tt(v){if(e(v))throw v;if(tp(v)==TS)return v;if(v==null)return'';if(tp(v)==TB)return v?'TRUE':'FALSE';return v===0?'0':+v.toPrecision(15)+''}
function tb(v){if(e(v))throw v;if(tp(v)==TB)return v;if(tp(v)==TN)return v!==0;if(v==null)return false;const s=v.toLowerCase();if(s!='true'&&s!='false')throw VAL;return s=='true'}
const ty=v=>tp(v)==TN?0:tp(v)==TS?1:2,zl=v=>ty(v)==0?0:ty(v)==1?'':false,rn=(c,r)=>String.fromCharCode(65+c)+r;
function cp(a,b){if(a==null&&b==null)return 0;if(a==null)a=zl(b);if(b==null)b=zl(a);const d=ty(a)-ty(b);if(d)return d<0?-1:1;if(tp(a)==TN)return M.sign(a-b);if(tp(a)==TS){const x=a.toLowerCase(),y=b.toLowerCase();return (x>y)-(x<y)}return a-b}
let PR;
function pf(s){PR=[];const T=[...s.matchAll(/\s*(?:(\d+\.?\d*|\.\d+)|"((?:[^"]|"")*)"|(\$?[A-Za-z]\$?\d+)|([A-Za-z]+)|(<>|<=|>=|.))/g)];let i=0;const P=o=>o=='^'?5:'*/'.includes(o)?4:'+-'.includes(o)?3:o=='&'?2:'=<>'.includes(o[0])?1:0,op=()=>T[i]&&T[i][5];
function rf(t){const u=U(t.replace(/\$/g,''));PR.push(u);return['r',u,u.charCodeAt(0)-65,+u.slice(1)]}
function pp(){const m=T[i++];if(!m)return['x'];if(m[1])return+m[1];if(m[2]!=null)return m[2].replace(/""/g,'"');if(m[3]){const r=rf(m[3]);if(op()==':'){i++;const q=rf(T[i++][3]),a=M.min(r[2],q[2]),b=M.min(r[3],q[3]),c=M.max(r[2],q[2]),d=M.max(r[3],q[3]);for(let y=b;y<=d;y++)for(let x=a;x<=c;x++)PR.push(rn(x,y));return['g',a,b,c,d]}return r}if(m[4]){const u=U(m[4]);if(op()=='('){i++;const a=[];if(op()==')')i++;else do{a.push(pc(1))}while(op()==','?(i++,true):(i++,false));return['c',u,a]}return u=='TRUE'?true:u=='FALSE'?false:['x']}if(m[5]=='('){const x=pc(1);i++;return x}return['x']}
function pu(){const o=op();if(o=='-'||o=='+'){i++;return[o,pu()]}let x=pp();while(op()=='%'){i++;x=['%',x]}return x}
function pc(p){let x=pu();while(1){const o=op();if(!o||P(o)<p)break;i++;x=['o',o,x,pc(P(o)+1)]}return x}
return pc(1)}
let C={},F=[];
function gc(r){const c=C[r];if(!c)return null;if(!('a'in c))return c.v;if('m'in c)return c.m;if(c.y||c.s)return CIRC;c.s=1;let v;try{v=ev(c.a)}catch(x){v=e(x)?x:VAL}c.s=0;return c.m=v}
const ir=z=>tp(z)=='object'&&z!==null&&(z[0]=='r'||z[0]=='g');
function ri(z){if(z[0]=='r')return{w:1,h:1,vs:[gc(z[1])]};const vs=[],w=z[3]-z[1]+1,h=z[4]-z[2]+1;for(let r=z[2];r<=z[4];r++)for(let c=z[1];c<=z[3];c++)vs.push(gc(rn(c,r)));return{w,h,vs}}
function*vs(g){yield*ir(g)?ri(g).vs:[ev(g)]}
function en(g){return tn(ev(g))}function ei(g){return M.trunc(en(g))}
function lk(v,vs2,t,st=1){let q=-1;for(let i=0;i<vs2.length;i+=st){const c=vs2[i];if(c==null||e(c)||tp(c)!=tp(v))continue;const d=cp(c,v);if(t==0){if(d==0)return i/st}else if(t==1?d<=0:d>=0)q=i/st;else break}return q}
const BS=DU(1899,11,30);
function ev(z){if(tp(z)!='object')return z;switch(z[0]){case'x':throw NAME;case'r':{const v=gc(z[1]);if(e(v))throw v;return v}case'g':throw VAL;case'+':return ev(z[1]);case'-':case'%':{const n=tn(ev(z[1])),r=z[0]=='-'?-n:n/100;if(!isFinite(r))throw NUM;return r}case'o':{const o=z[1],l=ev(z[2]),r=ev(z[3]);if(o=='&')return tt(l)+tt(r);if('=<>'.includes(o[0])){const d=cp(l,r);return o=='='?!d:o=='<>'?!!d:o=='<'?d<0:o=='>'?d>0:o=='<='?d<=0:d>=0}const x=tn(l),y=tn(r),q=o=='+'?x+y:o=='-'?x-y:o=='*'?x*y:o=='/'?(y==0?DIV:x/y):x==0&&y==0?NUM:x==0&&y<0?DIV:M.pow(x,y);if(e(q))throw q;if(!isFinite(q))throw NUM;return q}case'c':return ec(z)}throw VAL}
function ec(z){const f=z[1],a=z[2],l=a.length;switch(f){
case'SUM':case'AVERAGE':case'MIN':case'MAX':case'COUNT':case'CONCAT':{if(!l)throw VAL;let s=0,c=0,mn=1/0,mx=-1/0,txt='';for(const g of a){const ref=ir(g);try{for(const v of vs(g)){if(e(v)){if(f=='COUNT')continue;throw v}if(f=='CONCAT'){txt+=tt(v);continue}if(f=='COUNT'){if(ref?tp(v)==TN:tp(v)==TN||tp(v)==TB||tp(v)==TS&&tn(v)!=null)c++;continue}const n=ref?v:tn(v);if(ref&&tp(v)!=TN)continue;c++;s+=n;if(n<mn)mn=n;if(n>mx)mx=n}}catch(x){if(f!='COUNT')throw x}}if(f=='CONCAT')return txt;if(f=='COUNT')return c;if(f=='MIN'||f=='MAX'){const r=c?f=='MIN'?mn:mx:0;if(!isFinite(r))throw NUM;return r}if(!isFinite(s))throw NUM;if(f=='SUM')return s;if(!c)throw DIV;return s/c}
case'IF':{if(l<2||l>3)throw VAL;return tb(ev(a[0]))?ev(a[1]):l==3?ev(a[2]):false}
case'VLOOKUP':case'MATCH':{if(f=='VLOOKUP'?l<3||l>4:l<2||l>3)throw VAL;const v=ev(a[0]);if(v==null)throw NA;if(!ir(a[1]))throw VAL;const q=ri(a[1]);if(f=='MATCH'){const tn2=l>2?ei(a[2]):1;if(q.w>1&&q.h>1)throw NA;const ix=lk(v,q.vs,M.sign(tn2));if(ix<0)throw NA;return ix+1}const col=ei(a[2]),ap=l>3?tb(ev(a[3])):true;if(col<1)throw VAL;if(col>q.w)throw REF;const ix=lk(v,q.vs,ap?1:0,q.w);if(ix<0)throw NA;const cell=q.vs[ix*q.w+col-1];if(e(cell))throw cell;return cell}
case'INDEX':{if(l<2||l>3)throw VAL;if(!ir(a[0]))throw VAL;const q=ri(a[0]),n=ei(a[1]),hz=q.h==1&&q.w>1,row=l==2&&hz?1:n,col=l==2?hz?n:1:ei(a[2]);if(row<1||col<1)throw VAL;if(row>q.h||col>q.w)throw REF;const cell=q.vs[(row-1)*q.w+col-1];if(e(cell))throw cell;return cell}
case'LEN':case'LEFT':case'RIGHT':{if(f=='LEN'?l!=1:l<1||l>2)throw VAL;const t=tt(ev(a[0]));if(f=='LEN')return t.length;const n=l>1?ei(a[1]):1;if(n<0)throw VAL;return f=='LEFT'?t.slice(0,n):n>=t.length?t:t.slice(t.length-n)}
case'DATE':{if(l!=3)throw VAL;const p=a.map(ei);if(p[0]<1900||p[0]>9999)throw NUM;const s=(DU(p[0],p[1]-1,p[2])-BS)/864e5;if(!(s>=61&&s<=2958465))throw NUM;return s}
case'YEAR':case'MONTH':case'DAY':{if(l!=1)throw VAL;const s=M.floor(en(a[0]));if(s<61||s>2958465)throw NUM;const d=new Date(BS+s*864e5);return f=='YEAR'?d.getUTCFullYear():f=='MONTH'?d.getUTCMonth()+1:d.getUTCDate()}
}throw NAME}
const fm=v=>v==null?'0':tp(v)==TN?v==0?'0':v+'':tp(v)==TS?JSON.stringify(v):tp(v)==TB?v?'TRUE':'FALSE':v.e;
const pcell=c=>c[0]=='='?{a:pf(c.slice(1)),r:PR}:{v:c[0]=="'"?c.slice(1):c=='TRUE'?true:c=='FALSE'?false:/^-?\d+(?:\.\d+)?$/.test(c)?+c:c};
function rc(a,b,s){return C[a].d.some(x=>x==b||!s.has(x)&&s.add(x)&&rc(x,b,s))}
for(const id of G.readdirSync(I)){const tx=G.readFileSync(join(I,id,'workbook.txt'),'utf8');C={},F=[];for(const ln of tx.split('\n')){const t=ln.indexOf('\t');if(t<0)continue;const r=ln.slice(0,t),c=pcell(ln.slice(t+1));C[r]=c;if('a'in c)F.push(r)}for(const r of F)C[r].d=C[r].r.filter(x=>C[x]&&'a'in C[x]);for(const r of F)if(rc(r,r,new Set()))C[r].y=1;G.mkdirSync(join(O,id),{recursive:true});G.writeFileSync(join(O,id,'values.txt'),F.map(r=>r+'\t'+fm(gc(r))+'\n').join(''))}
