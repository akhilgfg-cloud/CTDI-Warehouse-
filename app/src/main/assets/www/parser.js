/* CTDI Warehouse label parser: printed text only (no barcodes). */
window.RX = (function(){
'use strict';
const MON={JAN:1,FEB:2,MAR:3,APR:4,MAY:5,JUN:6,JUL:7,AUG:8,SEP:9,OCT:10,NOV:11,DEC:12};
const MONS='(JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)[A-Z]*\\.?';
const PROVS=['ON','QC','PQ','BC','AB','MB','SK','NS','NB','NL','PE','YT','NT','NU'];
const STATES='AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY'.split(' ');
const REGIONS=new Set(PROVS.concat(STATES));
const POSTAL=/\b[A-Z][0-9][A-Z] ?[0-9][A-Z][0-9]\b/;
const POSTALONLY=/^(?:[A-Z][0-9][A-Z] ?[0-9][A-Z][0-9]|\d{5}(?:-\d{4})?)$/;
const COUNTRY=/^(?:CANADA|USA|U\.?S\.?A\.?|UNITED STATES)$/;
const ZIP=new RegExp('\\b(?:'+STATES.join('|')+')[ ,]+\\d{5}(?:-\\d{4})?\\b');
const CITYPROV=new RegExp("^[A-Z][A-Z .'\\-]{2,}[ ,]+(?:"+PROVS.join('|')+")(?:[ ,]+CANADA)?$");
const PROVCOMMA=new RegExp(',\\s*(?=(?:'+PROVS.join('|')+')\\b)','g');
const PHONE=/(?:\+?1[ .\-]?)?(?:\(\d{3}\) ?|\b\d{3}[ .\-]?)\d{3}[ .\-]?\d{4}\b/;
const STREET=/^(?:(?:UNIT|SUITE|STE|APT|#)\s*\w+[ ,\-]+)?\d{1,6}[A-Z]?(?:-\d{1,5})?\s+\S|^(?:P\.?\s?O\.?\s*BOX|RR\s*\d)/;
const SUFFIX=/\b(?:ST|STREET|RD|ROAD|AVE?|AVENUE|BLVD|BOULEVARD|DR|DRIVE|PL|PLACE|CRES|CRESCENT|CRT|CT|COURT|WAY|LANE|LN|HWY|HIGHWAY|PKWY|PARKWAY|SUITE|STE|UNIT|TERR|TERRACE|CIR|CIRCLE|SQ|SQUARE|LINE|SIDEROAD|CONC|TRAIL|TRL|GATE|GROVE|PARK|ROW|SERVICE|E|W|N|S|NE|NW|SE|SW|BOX)\b/;
const CO=/\b(?:INC|LTD|LLC|LLP|CORP|CORPORATION|COMPANY|CO|COMMUNICATIONS|GROUP|SERVICES?|SOLUTIONS|TECHNOLOGIES|TECHNOLOGY|TECH|SYSTEMS|LIMITED|ENTERPRISES?|INDUSTRIES|SUPPLY|SUPPLIES|DISTRIBUTION|DISTRIBUTORS|LOGISTICS|WAREHOUSE|INTERNATIONAL|INTL|MANUFACTURING|MFG|HOLDINGS|PARTNERS|ASSOCIATES|LABS?|STORE|SHOP|MARKET|FOODS?|BANK|UNIVERSITY|COLLEGE|SCHOOL|HOSPITAL|CLINIC|CENTRE|CENTER|DEPT|DEPARTMENT|RECEIVING|SHIPPING|BASKET|ELECTRIC|ELECTRONICS|MEDICAL|DESIGN|STUDIO|MEDIA|NETWORKS?|WIRELESS|MOTORS|AUTO|PARTS|OFFICE|PRODUCTS|SALES|TRADING|IMPORTS?|EXPORTS?|FARMS?|BAKERY|PHARMA|PHARMACY|HARDWARE|PRINTING|ENGINEERING|CONSULTING|AGENCY|STORES|OUTFITTERS|CO-OP|COOP|WHOLESALE|RETAIL|PACKAGING|AMAZON)\b|&|\.COM|\.CA\b|\(/;
const PERSON=/^[A-Z][A-Z'.\-]*(?: [A-Z][A-Z'.\-]*){1,3}$/;
// "TO / A:" and "FROM / DE:" are the bilingual Canadian forms (accents are stripped in norm)
const BI='(?:\\s*[\\/|\\\\I1L!J]?\\s*(?:A|À|DE|DESTINATAIRE|EXPEDITEUR))?';
const TO_RE=new RegExp('^(?:SHIP\\s*T[O0]|DELIVER(?:Y)?\\s*T[O0]|CONSIGNEE|RECIPIENT|T[O0]|T(?=\\s*[\\/|]\\s*A\\b))'+BI+'(?:\\s*[:;.\\-]+\\s*|\\s+|$)');
const FROM_RE=new RegExp('^(?:SHIP\\s*FR[O0]M|SHIPPER|SENDER|RETURN\\s*(?:T[O0]|ADDRESS)|FR[O0]M|R[O0]M(?=\\s*\\/\\s*DE))'+BI+'(?:\\s*[:;.\\-]+\\s*|\\s+|$)');
const STOP=/^(?:PIECES?|PCS?|PCE|PKG|SHIPMENT|SHIP\s*DATE|SHIP\s*VIA|TRACKING|TRK|TRACK|WEIGHT|POIDS|WGT|WT|REF(?:ERENCE)?|DATE|SERVICE|ACC(?:OUN)?T|INVOICE|DIMS?|BILL|WAY\s*BILL|LOAD|CARRIER|ORDER|AWB|WAYBILL|PIN|ROUTE|DEPOT|GROUND|EXPRESS|PRIORITY|PACKING|CANPAR|UPS|FEDEX|FED EX|PUROLATOR|DHL|INTELCOM|CANADA POST|POSTES CANADA|EXPEDITED)\b/;
const PIECE_RE=/\b(?:PIECES?|PCE|PCS?|PKG|PACKAGE|BOX|PARCEL|COLIS|CTN|CARTON)\s*(?:NO\.?|#)?\s*[:.]?\s*(\d{1,3})\s*(?:OF\s*\/\s*DE|DE\s*\/\s*OF|OF|0F|DE|\/|-|OUT OF)\s*(\d{1,3})\b/;
const SIDE=/^(?:SHIP\s*DATE|DATE|WEIGHT|POIDS|WGT|WT|REF(?:ERENCE)?|SERVICE|ACC(?:OUN)?T|INVOICE|DIMS?|ROUTE|DEPOT|GROUND|EXPRESS|PRIORITY)\b/;
const PIECE2=/\b(\d{1,3})\s*(?:OF|0F)\s*(\d{1,3})\b/;
const COLHEAD=/\b(SHIP\s*FR[O0]M|SHIP\s*T[O0]|FR[O0]M|T[O0]|SHIPPER|CONSIGNEE|SOLD\s*TO|BILL\s*TO)\b\s*[:/]/;

const BLK=/^§BLK$/;
const norm=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toUpperCase().replace(/[|`~_={}\[\]<>«»“”"‘’]+/g,' ').replace(/[–—]/g,'-').replace(/\s+/g,' ').trim();
const hasEnd=s=>POSTAL.test(s)||ZIP.test(s)||CITYPROV.test(s);
function isIdLine(s){const c=s.replace(/[\s\-]/g,'');if(!/^\d+$/.test(c))return /^(?:1Z[0-9A-Z]{16}|TBA\d{9,13}|[A-Z]{2}\d{9}CA)$/.test(c);return c.length>=11||(c.length>=8&&!PHONE.test(s));}
function fmtPhone(s){const d=s.replace(/\D/g,'').replace(/^1(?=\d{10}$)/,'');return d.length===10?d.slice(0,3)+'-'+d.slice(3,6)+'-'+d.slice(6):s.trim();}

/* Two-column forms (packing slips: "Ship From:  Ship To:" side by side).
   When a line holds both headers, the following lines are split into a left and a right column
   until a labelled field line (Load Number, Way Bill, Carrier...) appears. */
function splitColumns(rawLines){
  const segs=l=>{const out=[];const re=/\S+(?: {1,2}\S+)*/g;let m;while(m=re.exec(l))out.push({t:m[0],x:m.index});return out;};
  const out=[];let i=0;
  while(i<rawLines.length){
    const raw=rawLines[i],U=norm(raw);
    const heads=[];const re=new RegExp(COLHEAD.source,'g');let m;
    while(m=re.exec(U))heads.push(m.index);
    if(heads.length>=2&&heads[0]<4){
      // column boundary = character position of the second header in the raw line
      const up=raw.normalize('NFD').replace(/[̀-ͯ]/g,'').toUpperCase();
      const second=(()=>{const r2=new RegExp(COLHEAD.source,'g');let k=0,mm;while(mm=r2.exec(up)){if(k===1)return mm.index;k++;}return heads[1];})();
      const left=[raw.slice(0,second)],right=[raw.slice(second)];
      let j=i+1;
      for(;j<rawLines.length;j++){
        const l=rawLines[j];const n=norm(l);
        if(!n)continue;
        if(STOP.test(n)&&!/^CANADA$/.test(n))break;
        const s=segs(l);
        if(s.length>=2){const L=s.filter(z=>z.x<second-3).map(z=>z.t).join(' '),R=s.filter(z=>z.x>=second-3).map(z=>z.t).join(' ');if(L)left.push(L);if(R)right.push(R);}
        else if(s.length===1){(s[0].x>=second*0.6?right:left).push(s[0].t);}
      }
      out.push(...left,...right);i=j;continue;
    }
    out.push(raw);i++;
  }
  return out;
}

function fixDigits(t){
  if(/^1Z/.test(t)||/^TBA/.test(t)||/^[A-Z]{2}\d{9}CA$/.test(t))return t;
  const head=(t.match(/^[A-Z]{1,8}(?=[0-9])/)||[''])[0];
  const body=t.slice(head.length);
  const d=(body.match(/\d/g)||[]).length;
  if(body.length&&d/body.length>=0.7)return head+body.replace(/[OQD]/g,'0').replace(/[IL]/g,'1').replace(/S/g,'5').replace(/B/g,'8').replace(/Z/g,'2').replace(/G/g,'6');
  return t;
}
function takeId(s){
  const toks=String(s||'').trim().split(/\s+/);const out=[];
  for(const tk of toks){const t=tk.replace(/[.,;:]+$/,'');if(!/^[A-Z0-9\-]+$/.test(t))break;if(!/\d/.test(t)&&!(out.length===0&&/^[A-Z0-9]{8,}$/.test(t)))break;out.push(t.replace(/-/g,''));if(out.join('').length>=34)break;}
  const id=fixDigits(out.join(''));
  return id.length>=6&&id.length<=34&&/\d{4}/.test(id)?id:'';
}
// Label priority: Way Bill / airbill first, then tracking-style labels, then PRO/BOL, Load Number last.
const ID_LABELS=['WAY ?BILL|WAYBILL|AIR ?BILL|AWB','TRACKING|TRACK|TRK|SHIPMENT|SHPT|PIN|CONSIGNMENT|BARCODE|PARCEL ID|PKG ID','PRO|BOL|BILL OF LADING','LOAD'];
function findTracking(L){
  for(const lab of ID_LABELS){
    const re=new RegExp('\\b(?:'+lab+')\\b\\s*(?:NO\\.?|NUMBER|NBR|ID|#)?\\s*[:#.]*\\s*(.*)$');
    for(const s of L){const m=s.match(re);if(m){const t=takeId(m[1]);if(t)return t;}}
    const reAlone=new RegExp('\\b(?:'+lab+')\\b\\s*(?:NO\\.?|NUMBER|#)?\\s*[:#.]*$');
    for(let i=0;i<L.length-1;i++)if(reAlone.test(L[i])){const t=takeId(L[i+1]);if(t)return t;}
  }
  for(const s of L){const c=s.replace(/[\s\-]/g,'');let m;
    if(m=c.match(/1Z[0-9A-Z]{16}/))return m[0];
    if(m=c.match(/TBA\d{9,13}/))return m[0];
    if(m=c.match(/[A-Z]{2}\d{9}CA/))return m[0];}
  for(const s of L){if(PHONE.test(s)&&!/\d{11,}/.test(s.replace(/\s/g,'')))continue;const m=s.match(/\b\d{10,22}\b/);if(m)return m[0];}
  for(const s of L){if(/^\d{3,6}(?: \d{2,6}){1,5}$/.test(s)){const c=s.replace(/\s/g,'');if(c.length>=11&&c.length<=22)return c;}}
  for(const s of L){const c=s.replace(/\s/g,'');if(/^\d{8,9}$/.test(c))return c;}
  return '';
}
const COURIER_K=[['Canpar',/C[A4]NP[A4]R/],['UPS',/\bUPS\b|UNITED PARCEL/],['FedEx',/FED ?EX|FEDERAL EXPRESS/],['Canada Post',/CANADA ?POST|POSTES ?CANADA|XPRESSPOST|EXPEDITED PARCEL/],['Purolator',/PUROLATOR|PUR[O0]LAT/],['DHL',/\bDHL\b/],['Intelcom',/INTELCOM|DRAGONFLY/],['Amazon',/AMAZON|\bAMZL\b|\bTBA ?\d/]];
const tcase=s=>s.toLowerCase().replace(/(^|[\s\-\/&])([a-z])/g,(m,a,b)=>a+b.toUpperCase());
function courierOf(U,trk){
  if(trk){if(/^1Z/.test(trk))return 'UPS';if(/^TBA/.test(trk))return 'Amazon';if(/^[A-Z]{2}\d{9}CA$/.test(trk))return 'Canada Post';}
  // a labelled "Carrier:" field wins over logos/keywords (packing slips, freight)
  const cm=U.match(/\bCARRIER(?: NAME)?\s*[:#.]\s*([A-Z][A-Z0-9&.'\-]*(?: [A-Z][A-Z0-9&.'\-]*){0,3})/);
  if(cm){const v=cm[1].replace(/\s+(?:SHIP|VIA|DATE|WAY|LOAD|PRO|REF|SERVICE|TRACKING)\b.*$/,'').trim();if(v&&v.length>=2){for(const [n,re] of COURIER_K)if(re.test(v))return n;return tcase(v);}}
  let best=null;
  for(const [n,re] of COURIER_K){const m=re.exec(U);if(m){const sc=m.index+(n==='Amazon'?1e6:0);if(!best||sc<best.s)best={n,s:sc};}}
  return best?best.n:'';
}
function iso(y,mo,d){y=+y;mo=+mo;d=+d;if(y<100)y+=2000;if(y<2000||y>2099||mo<1||mo>12||d<1||d>31)return '';return y+'-'+String(mo).padStart(2,'0')+'-'+String(d).padStart(2,'0');}
function dateIn(s){let m;
  if(m=s.match(new RegExp('\\b'+MONS+'\\s*(\\d{1,2})(?!\\d)(?:ST|ND|RD|TH)?(?:,\\s*|\\s+)(\\d{4}|\\d{2})\\b')))return iso(m[3],MON[m[1]],m[2]);
  if(m=s.match(new RegExp('\\b(\\d{1,2})\\s*-?\\s*'+MONS+'\\s*-?,?\\s*(\\d{4}|\\d{2})\\b')))return iso(m[3],MON[m[2]],m[1]);
  if(m=s.match(/\b(20\d{2})[\-\/.](\d{1,2})[\-\/.](\d{1,2})\b/))return iso(m[1],m[2],m[3]);
  if(m=s.match(/\b(\d{1,2})[\/.\-](\d{1,2})[\/.\-](20\d{2}|\d{2})\b/)){const a=+m[1],b=+m[2];return a>12?iso(m[3],b,a):iso(m[3],a,b);}
  return '';}
function findDate(L){const pri=L.filter(s=>/DATE|SHIPPED|PRINTED|SHIP DT/.test(s));for(const s of pri.concat(L)){const d=dateIn(s);if(d)return d;}return '';}
function findWeight(U){let m=U.match(/\b(\d{1,4}(?:[.,]\d{1,2})?)\s*(LBS?|KGS?)\b/);
  if(m)return {w:m[1].replace(',','.'),u:m[2].startsWith('L')?'LB':'KG'};
  m=U.match(/\b(?:WEIGHT|POIDS|WGT|WT)\s*[:.]?\s*(\d{1,4}(?:[.,]\d{1,2})?)\b/);
  return m?{w:m[1].replace(',','.'),u:''}:{w:'',u:''};}
function findPiece(U){let m=U.match(PIECE_RE)||U.match(PIECE2);
  if(m){const p=+m[1],o=+m[2];if(p>=1&&o>=1&&p<=o&&o<=999)return {p,o};}
  m=U.match(/\b(?:PIECES|PCS|NO\.? OF PIECES|TOTAL PIECES)\s*[:.]?\s*(\d{1,3})\b(?!\s*(?:OF|\/))/);   // count only: "Pieces: 2"
  if(m&&+m[1]>=1)return {p:+m[1]===1?1:null,o:+m[1]};
  return {p:null,o:null};}

function grabBlock(L,start,first){
  const out=[];let end=start-1,got=false;
  if(first){out.push(first);if(hasEnd(first))got=true;}
  for(let i=start;i<L.length&&out.length<8;i++){
    const s=L[i];
    if(BLK.test(s)){if(got&&out.length>=2)break;continue;}
    if(SIDE.test(s)&&!got)continue;
    if(TO_RE.test(s)||FROM_RE.test(s)||STOP.test(s)||isIdLine(s)||PIECE_RE.test(s))break;
    if(got){if(POSTALONLY.test(s)||PHONE.test(s)||COUNTRY.test(s)){out.push(s);end=i;continue;}break;}
    out.push(s);end=i;if(hasEnd(s))got=true;
  }
  return {lines:out,end};
}
function backBlock(L,pi){
  let st=pi;
  let crossed=0;
  for(let i=pi-1;i>=0&&pi-i<=6+crossed;i--){const s=L[i];
    if(BLK.test(s)){const got=L.slice(i+1,pi+1).filter(x=>!BLK.test(x));const si=got.findIndex(x=>STREET.test(x));if(si>0)break;crossed++;continue;}
    if(TO_RE.test(s)||FROM_RE.test(s)||STOP.test(s)||isIdLine(s)||hasEnd(s)||PIECE_RE.test(s)||dateIn(s))break;st=i;}
  let end=pi;
  while(end+1<L.length&&(POSTALONLY.test(L[end+1])||COUNTRY.test(L[end+1])||(PHONE.test(L[end+1])&&!isIdLine(L[end+1])))&&!STOP.test(L[end+1]))end++;
  return {lines:L.slice(st,end+1).filter(x=>!BLK.test(x)),start:st,end};
}
function parseBlock(lines){
  const r={person:'',company:'',address:'',phone:''};
  let L=[];
  for(let s of lines){
    s=s.trim().replace(/\s+(?:SHIP\s*DATE|DATE|WEIGHT|WGT|WT|REF(?:ERENCE)?|PIECES?|PCS|TRACKING|SHIPMENT|ACCT|ACCOUNT|INVOICE|PO\s*#)\b.*$/,'');
    s=s.replace(new RegExp('\\s*[:\\-]?\\s*'+MONS+'\\s*\\d{1,2},?\\s*\\d{2,4}.*$'),'').replace(/\s*[:\-]+$/,'').trim();
    if(!s)continue;
    const m=s.match(PHONE);
    if(m&&!STREET.test(s)&&!POSTALONLY.test(s)){if(!r.phone)r.phone=fmtPhone(m[0]);s=s.replace(m[0],' ').replace(/\b(?:TEL|PHONE|PH|T|P)\b[.:]*/g,' ').replace(/\s+/g,' ').trim();}
    else if(m&&STREET.test(s)&&/\b(?:TEL|PHONE|PH)\b/.test(s)){if(!r.phone)r.phone=fmtPhone(m[0]);s=s.replace(m[0],' ').trim();}
    if(/[A-Z0-9]{2}/.test(s))L.push(s);
  }
  let pi=L.findIndex(hasEnd);
  if(pi<0)pi=L.findIndex(s=>POSTALONLY.test(s));
  if(pi>=0)while(pi+1<L.length&&(POSTALONLY.test(L[pi+1])||COUNTRY.test(L[pi+1])))pi++;
  const firstEnd=pi>=0?L.findIndex(s=>hasEnd(s)||POSTALONLY.test(s)):-1;
  const lim=firstEnd>=0?firstEnd:L.length;
  let si=-1;for(let i=0;i<lim;i++){if(STREET.test(L[i])&&(SUFFIX.test(L[i])||!L.slice(i+1,lim).some(x=>STREET.test(x)))){si=i;break;}}
  let names,addr;
  if(pi>=0){if(si<0)si=firstEnd>=2?firstEnd-1:firstEnd;names=L.slice(0,si);addr=L.slice(si,pi+1);}
  else if(si>=0){names=L.slice(0,si);addr=L.slice(si);}
  else{names=L.slice(0,2);addr=L.slice(2);}
  r.address=addr.reduce((a,s)=>!a?s:a+(POSTALONLY.test(s)?' ':', ')+s,'').replace(/\s+,/g,',').replace(PROVCOMMA,' ').replace(/,\s*(?=[A-Z]\d[A-Z] ?\d[A-Z]\d\b)/g,' ');
  const segs=[];for(const n of names)for(const p of n.split(/\s*\/\s*/))if(p.trim())segs.push(p.trim());
  const COURIERISH=/URO?LAT|C[A4]NP[A4]R|FED ?EX|\bUPS\b|\bDHL\b|INTELCOM|GROUND|EXPRESS|PRIORITY|EXPEDITED|XPRESS|PACKING|\bSLIP\b|\bSHIP\b/;
  for(let s of segs){
    let force=false;
    if(COURIERISH.test(s)&&!CO.test(s))continue;
    s=s.replace(/^(?:ATTN|ATTENTION|C\/O)\b[:.\s]*/,()=>{force=true;return '';}).trim();
    if(!s||s===r.person||s===r.company)continue;
    // mail-stop / desk code in front of a name: "S006 DONALD TIRKEY" -> person "DONALD TIRKEY"
    const code=s.match(/^[A-Z]{0,3}\d{1,5}[A-Z]?\s+(.+)$/);
    if(code&&STREET.test(s)&&SUFFIX.test(s))code.length=0;
    if(code&&code[1]&&PERSON.test(code[1])&&!CO.test(code[1])){if(!r.person){r.person=code[1];continue;}}
    if(force&&!r.person){r.person=s;continue;}
    if(CO.test(s)||/\d/.test(s)){if(!r.company)r.company=s;else if(!r.person&&PERSON.test(s)&&!CO.test(s))r.person=s;else if(!r._c2){r.company+=' '+s;r._c2=1;}continue;}
    if(PERSON.test(s)&&!r.person){r.person=s;continue;}
    if(!r.company)r.company=s;else if(!r.person&&PERSON.test(s))r.person=s;else if(!r._c2){r.company+=' '+s;r._c2=1;}
  }
  return r;
}

function parse(text,conf){
  const raw=String(text||'');
  const rawLines=splitColumns(raw.split(/\r?\n/));
  const L=rawLines.flatMap(l=>l.split(/\s{3,}/)).map(norm).filter(s=>s&&/[A-Z0-9]/.test(s));
  const U=L.join('\n');
  const f={courier:'',tracking:'',piece:null,of:null,weight:'',weightUnit:'',labelDate:'',toPerson:'',toCompany:'',toAddress:'',toPhone:'',fromName:'',fromCompany:'',fromAddress:'',fromPhone:'',conf:Math.round(conf||0),raw:raw.slice(0,3000)};
  let ti=-1,fi=-1;
  L.forEach((s,i)=>{if(fi<0&&FROM_RE.test(s))fi=i;else if(ti<0&&TO_RE.test(s))ti=i;});
  let to=null,from=null,toR=null,frR=null;
  if(ti>=0){const g=grabBlock(L,ti+1,L[ti].replace(TO_RE,'').trim());if(g.lines.length){to=g.lines;toR=[ti,g.end];}}
  if(fi>=0){const g=grabBlock(L,fi+1,L[fi].replace(FROM_RE,'').trim());if(g.lines.length){from=g.lines;frR=[fi,g.end];}}
  if(!to||!from){
    const inR=(i,r)=>r&&i>=r[0]&&i<=r[1];
    const isEnd=s=>POSTAL.test(s)||ZIP.test(s)||CITYPROV.test(s);
    const free=[];L.forEach((s,i)=>{if(isEnd(s)&&!inR(i,toR)&&!inR(i,frR)&&!(i>0&&isEnd(L[i-1])&&free.includes(i-1)))free.push(i);});
    if(!to&&!from){if(free.length>=2){from=backBlock(L,free[0]).lines;to=backBlock(L,free[1]).lines;}else if(free.length===1){to=backBlock(L,free[0]).lines;}}
    else if(!from&&free.length){from=backBlock(L,free[0]).lines;}
    else if(!to&&free.length){to=backBlock(L,free[free.length-1]).lines;}
  }
  if(to){const b=parseBlock(to);f.toPerson=b.person;f.toCompany=b.company;f.toAddress=b.address;f.toPhone=b.phone;}
  if(from){const b=parseBlock(from);f.fromName=b.person;f.fromCompany=b.company;f.fromAddress=b.address;f.fromPhone=b.phone;}
  f.tracking=findTracking(L);
  f.courier=courierOf(U,f.tracking);
  const pc=findPiece(U);f.piece=pc.p;f.of=pc.o;
  const w=findWeight(U);f.weight=w.w;f.weightUnit=w.u;
  f.labelDate=findDate(L);
  return f;
}

/* Rebuild a page of text from the camera's lines (each with a box), keeping columns:
   lines on the same row are joined left to right, padded with spaces by their x position,
   so side-by-side blocks like "Ship From:   Ship To:" can be split into columns. */
/* Text block by block, in reading order (top to bottom, left before right when side by side),
   with a block marker between blocks so the sender and recipient blocks are never interleaved. */
function byBlocks(L){
  const m=new Map();L.forEach(x=>{if(!m.has(x.bk))m.set(x.bk,[]);m.get(x.bk).push(x);});
  const B=[...m.values()].map(ls=>{ls.sort((a,b)=>(a.tp+a.b)/2-(b.tp+b.b)/2||a.l-b.l);return {ls,l:Math.min(...ls.map(x=>x.l)),tp:Math.min(...ls.map(x=>x.tp)),b:Math.max(...ls.map(x=>x.b))};});
  B.forEach(b=>{b.r=Math.max(...b.ls.map(x=>x.r));});
  // a label header printed in its own box ("TO/A", "FROM/DE", "SHIP TO") belongs to the block right under it
  const isHead=b=>b.ls.length<=2&&b.ls.every(x=>{const u=norm(x.t);const m=u.match(TO_RE)||u.match(FROM_RE);return m&&!u.slice(m[0].length).replace(/[^A-Z0-9]/g,'');});
  for(const h of B.filter(isHead)){const hh=h.b-h.tp;let best=null,bd=1e9;
    for(const b of B){if(b===h||isHead(b))continue;const gap=b.tp-h.b;const ov=Math.min(h.r,b.r)-Math.max(h.l,b.l);
      if(gap>-0.5*hh&&gap<4*hh&&(ov>0||Math.abs(b.l-h.l)<3*hh)&&gap<bd){bd=gap;best=b;}}
    if(best){best.ls=h.ls.concat(best.ls);best.tp=Math.min(best.tp,h.tp);best.l=Math.min(best.l,h.l);h.ls=[];}}
  for(let i=B.length-1;i>=0;i--)if(!B[i].ls.length)B.splice(i,1);
  // text printed directly under a block, starting at the same left edge (e.g. a bigger "CITY, PROV / POSTAL" line), continues that block
  for(let again=true;again;){again=false;
    for(const a of B){if(!a.ls.length)continue;const lh=(a.b-a.tp)/Math.max(1,a.ls.length);
      for(const c of B){if(c===a||!c.ls.length)continue;const gap=c.tp-a.b;
        if(gap>-0.3*lh&&gap<1.3*lh&&Math.abs(c.l-a.l)<1.5*lh&&Math.min(a.r,c.r)-Math.max(a.l,c.l)>0){a.ls=a.ls.concat(c.ls);a.b=Math.max(a.b,c.b);a.r=Math.max(a.r,c.r);c.ls=[];again=true;}}}
    for(let i=B.length-1;i>=0;i--)if(!B[i].ls.length)B.splice(i,1);}
  B.sort((a,b)=>a.tp-b.tp);
  for(let k=0;k<B.length;k++)for(let i=0;i<B.length-1;i++){const a=B[i],b=B[i+1];const ov=Math.min(a.b,b.b)-Math.max(a.tp,b.tp);if(ov>0.4*Math.min(a.b-a.tp,b.b-b.tp)&&b.l<a.l){B[i]=b;B[i+1]=a;}}
  return B.map(b=>b.ls.map(x=>x.t).join('\n')).join('\n§BLK\n');
}
function layout(frame){
  let L=((frame&&frame.lines)||[]).filter(x=>x&&x.t&&String(x.t).trim());
  if(!L.length)return '';
  if(L[0].p&&L[0].p.length>=8){
    // four corners per line: straighten the whole label by its median text angle first
    const g=L.map(x=>{const p=x.p.map(Number);const len=Math.hypot(p[2]-p[0],p[3]-p[1]),h=Math.max(1,Math.hypot(p[6]-p[0],p[7]-p[1]));
      return {t:String(x.t).trim(),len:Math.max(1,len),h,a:Math.atan2(p[3]-p[1],p[2]-p[0]),cx:(p[0]+p[2]+p[4]+p[6])/4,cy:(p[1]+p[3]+p[5]+p[7])/4};});
    const ang=g.filter(q=>q.len>q.h*1.5).map(q=>q.a).sort((a,b)=>a-b);const th=ang.length?ang[ang.length>>1]:0;
    const c=Math.cos(-th),sn=Math.sin(-th);
    L=g.map((q,i)=>{const rx=q.cx*c-q.cy*sn,ry=q.cx*sn+q.cy*c;return {t:q.t,l:rx-q.len/2,r:rx+q.len/2,tp:ry-q.h/2,b:ry+q.h/2,bk:L[i].bk};});
    if(L.every(x=>x.bk!=null))return byBlocks(L);
  }else L=L.map(x=>({t:String(x.t).trim(),l:+x.l,tp:+x.tp,r:+x.r,b:+x.b}));
  L.forEach(x=>{x.h=Math.max(1,x.b-x.tp);x.cy=(x.tp+x.b)/2;});
  const cws=L.map(x=>(x.r-x.l)/Math.max(1,x.t.length)).sort((a,b)=>a-b);
  const cw=Math.max(2,cws[cws.length>>1]);
  const minL=Math.min.apply(null,L.map(x=>x.l));
  L.sort((a,b)=>a.cy-b.cy);
  const rows=[];
  for(const x of L){
    let row=null;
    for(const r of rows){if(Math.abs(r.cy-x.cy)<Math.min(r.h,x.h)*0.55){row=r;break;}}
    if(row){row.items.push(x);row.cy=(row.cy*row.n+x.cy)/(row.n+1);row.n++;row.h=Math.max(row.h,x.h);}
    else rows.push({cy:x.cy,h:x.h,n:1,items:[x]});
  }
  rows.sort((a,b)=>a.cy-b.cy);
  return rows.map(r=>{r.items.sort((a,b)=>a.l-b.l);let s='';
    for(const x of r.items){const col=Math.round((x.l-minL)/cw);const pad=s.length?Math.max(3,col-s.length):col;s+=' '.repeat(pad)+x.t;}
    return s;}).join('\n');
}
return {parse,norm,layout,REGIONS};
})();
if(typeof module!=='undefined')module.exports=window.RX;
