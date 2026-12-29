// FutbolSkorAnaliz yedek bulut (Vercel) - ana bulut dolarsa devreye girer
const LIGLER=[['tur.1','Süper Lig'],['eng.1','Premier League'],['esp.1','La Liga'],['ita.1','Serie A'],['ger.1','Bundesliga'],['fra.1','Ligue 1'],['uefa.champions','UEFA Şampiyonlar Ligi'],['uefa.europa','UEFA Avrupa Ligi'],['uefa.europa.conf','UEFA Konferans Ligi'],['eng.2','Championship'],['eng.3','League One'],['eng.4','League Two'],['eng.5','National League'],['sco.1','İskoçya Premiership'],['sco.2','İskoçya Championship'],['sco.3','İskoçya League One'],['sco.4','İskoçya League Two'],['esp.2','La Liga 2'],['ita.2','Serie B'],['ger.2','2. Bundesliga'],['bel.1','Belçika Pro League'],['ned.1','Eredivisie'],['fra.2','Ligue 2'],['por.1','Portekiz Primeira Liga'],['gre.1','Yunanistan Süper Lig'],['arg.1','Arjantin Primera'],['aut.1','Avusturya Bundesliga'],['bra.1','Brezilya Serie A'],['chn.1','Çin Süper Lig'],['den.1','Danimarka Süper Lig'],['fin.1','Finlandiya Veikkausliiga'],['irl.1','İrlanda Premier'],['jpn.1','Japonya J1'],['mex.1','Meksika Liga MX'],['nor.1','Norveç Eliteserien'],['pol.1','Polonya Ekstraklasa'],['rou.1','Romanya Liga 1'],['rus.1','Rusya Premier Lig'],['swe.1','İsveç Allsvenskan'],['sui.1','İsviçre Süper Lig'],['usa.1','ABD MLS'],['aus.1','Avustralya A-League'],['qat.1','Katar Yıldızlar Ligi'],['ksa.1','Suudi Arabistan Pro Lig'],['kor.1','Güney Kore K League 1'],['cro.1','Hırvatistan HNL'],['cze.1','Çekya 1. Lig'],['ukr.1','Ukrayna Premier Lig'],['wal.1','Galler Premier Lig']];
const IZINLI=['site.api.espn.com','sports.core.api.espn.com','api.clubelo.com','football-data.co.uk','www.football-data.co.uk','a.espncdn.com'];
function parcaLigler(p){if(p===null||p===undefined||p==='')return LIGLER;var n=parseInt(p);if(isNaN(n)||n<0||n>5)return LIGLER;var boy=Math.ceil(LIGLER.length/6);return LIGLER.slice(n*boy,(n+1)*boy);}
async function getir(url,ms){var c=new AbortController();var t=setTimeout(function(){c.abort();},ms||9000);try{return await fetch(url,{signal:c.signal,headers:{'User-Agent':'Mozilla/5.0','Accept':'application/json,text/plain,*/*'}});}finally{clearTimeout(t);}}
async function jsonGetir(url){var r=await getir(url);if(!r.ok)throw new Error(r.status);return r.json();}
function logoSec(x){try{return (x&&x.logos&&x.logos[0]&&x.logos[0].href)||'';}catch(e){return '';}}
module.exports=async function(req,res){
 res.setHeader('Access-Control-Allow-Origin','*');
 res.setHeader('Access-Control-Allow-Methods','GET,OPTIONS');
 if(req.method==='OPTIONS'){res.status(204).end();return;}
 var q=req.query||{};
 try{
  if(q.u){
   var hedef=new URL(q.u);
   if(IZINLI.indexOf(hedef.hostname)<0){res.status(403).json({hata:'izinli degil'});return;}
   var r=await getir(hedef.toString());
   var tip=r.headers.get('content-type')||'application/json';
   var sure=/standings/.test(hedef.pathname)?3600:(/summary/.test(hedef.pathname)?15:20);
   res.setHeader('Content-Type',tip);
   res.setHeader('Cache-Control','public, s-maxage='+sure+', stale-while-revalidate=60');
   var buf=Buffer.from(await r.arrayBuffer());
   res.status(r.status).send(buf);return;
  }
  if(q.tahta){
   var tarih=String(q.tahta).replace(/[^0-9]/g,'').slice(0,8);
   var liste=parcaLigler(q.parca);
   var parcalar=await Promise.all(liste.map(async function(L){
    try{var v=await jsonGetir('https://site.api.espn.com/apis/site/v2/sports/soccer/'+L[0]+'/scoreboard?dates='+tarih+'&limit=1000');
     return (v.events||[]).map(function(ev){return {kod:L[0],lig:L[1],ev:ev};});}catch(e){return [];}
   }));
   var bugun=new Date(Date.now()+3*3600000).toISOString().slice(0,10).replace(/-/g,'');
   res.setHeader('Cache-Control',tarih<bugun?'public, s-maxage=86400, stale-while-revalidate=3600':'public, s-maxage=30, stale-while-revalidate=60');
   res.status(200).json([].concat.apply([],parcalar));return;
  }
  if(q.puan!==undefined||q.ligler!==undefined){
   var p=q.puan!==undefined?q.puan:q.ligler;
   var ligListe=parcaLigler(p);
   var sonuclar=await Promise.all(ligListe.map(async function(L){
    try{var v=await jsonGetir('https://site.api.espn.com/apis/v2/sports/soccer/'+L[0]+'/standings');
     var takimlar=[],armalar=[],cocuklar=v.children||[v];
     cocuklar.forEach(function(c){var grup=cocuklar.length>1?(c.name||''):'';((c.standings&&c.standings.entries)||[]).forEach(function(g,i){
      var ist={};(g.stats||[]).forEach(function(s){ist[s.name]=s.value;});
      var lg=logoSec(g.team);
      takimlar.push({sira:parseInt(ist.rank||i+1),grup:grup,takim:g.team.displayName,logo:lg,o:parseInt(ist.gamesPlayed||0),g:parseInt(ist.wins||0),b:parseInt(ist.ties||0),m:parseInt(ist.losses||0),a:parseInt(ist.pointsFor||0),y:parseInt(ist.pointsAgainst||0),av:parseInt(ist.pointDifferential||0),p:parseInt(ist.points||0)});
      armalar.push({kod:String(g.team.id||''),ad:g.team.displayName,logo:lg});
     });});
     if(q.ligler!==undefined)return armalar;
     return takimlar.length?{lig:L[1],kod:L[0],logo:logoSec((v.leagues||[])[0]),takimlar:takimlar}:null;
    }catch(e){return q.ligler!==undefined?[]:null;}
   }));
   res.setHeader('Cache-Control','public, s-maxage=3600, stale-while-revalidate=600');
   res.status(200).json(q.ligler!==undefined?[].concat.apply([],sonuclar):sonuclar.filter(Boolean));return;
  }
  if(q.armalar!==undefined){
   var aTarih=String(q.tarih||'').replace(/[^0-9]/g,'').slice(0,8);
   var kodlar=String(q.kodlar||'').split(',').map(function(k){return k.replace(/[^a-z0-9.]/gi,'');}).filter(Boolean).slice(0,12);
   var harita={};
   await Promise.all(kodlar.map(async function(kod){
    try{var v=await jsonGetir('https://site.api.espn.com/apis/site/v2/sports/soccer/'+kod+'/scoreboard?dates='+aTarih+'&limit=1000');
     (v.events||[]).forEach(function(ev){(((ev.competitions||[])[0]||{}).competitors||[]).forEach(function(c){var tm=c.team||{};var lg=tm.logo||logoSec(tm);if(tm.displayName&&lg)harita[tm.displayName]=lg;});});
    }catch(e){}
   }));
   res.setHeader('Cache-Control','public, s-maxage=3600, stale-while-revalidate=600');
   res.status(200).json(harita);return;
  }
  if(q.elo!==undefined){
   var gun=new Date().toISOString().slice(0,10);
   var er=await getir('http://api.clubelo.com/'+gun);
   res.setHeader('Content-Type','text/csv');
   res.setHeader('Cache-Control','public, s-maxage=3600, stale-while-revalidate=600');
   res.status(er.status).send(await er.text());return;
  }
  res.status(200).json({durum:'yedek bulut calisiyor'});
 }catch(e){res.status(502).json({hata:String(e&&e.message||e)});}
};
