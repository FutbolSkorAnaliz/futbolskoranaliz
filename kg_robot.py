import os, json, urllib.request, urllib.parse
from datetime import datetime, timezone, timedelta
KEY=os.environ.get("ODDS_API_KEY","")
LIGLER=[("Isvicre","soccer_switzerland_superleague"),("MLS","soccer_usa_mls"),("Norvec","soccer_norway_eliteserien"),("Bundesliga","soccer_germany_bundesliga"),("Eredivisie","soccer_netherlands_eredivisie"),("Danimarka","soccer_denmark_superliga"),("2. Bundesliga","soccer_germany_bundesliga2")]
SIMDI=datetime.now(timezone.utc)
def al(url):
    with urllib.request.urlopen(url,timeout=30) as r:
        return json.loads(r.read().decode()),r.headers
def tarih(s):
    try: return datetime.fromisoformat(s.replace("Z","+00:00"))
    except: return None
eski={}
try:
    for m in json.load(open("kg.json",encoding="utf-8")): eski[m.get("id")]=m
except: pass
sonuc=[]; cekilen=0; kalan=None
for lig,key in LIGLER:
    try: evler,_=al(f"https://api.the-odds-api.com/v4/sports/{key}/events?apiKey={KEY}")
    except Exception as e: print(lig,"mac listesi hata",e); continue
    for e in evler:
        t=tarih(e.get("commence_time",""))
        if not t or t<SIMDI-timedelta(hours=3) or t>SIMDI+timedelta(days=4): continue
        kayit=eski.get(e["id"])
        if kayit:
            ft=tarih(kayit.get("cekildi",""))
            if kayit.get("iy") and ft and SIMDI-ft<timedelta(hours=48):
                sonuc.append(kayit); continue
            if not kayit.get("iy") and ft and SIMDI-ft<timedelta(hours=20) and t>SIMDI+timedelta(hours=48):
                sonuc.append(kayit); continue
        if cekilen>=12:
            if kayit: sonuc.append(kayit)
            continue
        q=urllib.parse.urlencode({"apiKey":KEY,"regions":"eu","markets":"btts_h1,btts_h2","oddsFormat":"decimal"})
        try:
            d,h=al(f"https://api.the-odds-api.com/v4/sports/{key}/events/{e['id']}/odds?{q}")
            kalan=h.get("x-requests-remaining"); cekilen+=1
        except Exception as ex:
            print(lig,e.get("home_team"),"oran hata",ex); continue
        oran={}
        for b in d.get("bookmakers",[]):
            for m in b.get("markets",[]):
                o={x.get("name"):x.get("price") for x in m.get("outcomes",[])}
                if o.get("Yes") and o.get("No"):
                    py=1/o["Yes"]; pn=1/o["No"]; yuzde=round(100*py/(py+pn),1)
                    k="iy" if m["key"]=="btts_h1" else "iki"
                    if k not in oran: oran[k]={"evet":o["Yes"],"hayir":o["No"],"yuzde":yuzde,"buro":b.get("title")}
        yeni={"id":e["id"],"lig":lig,"ev":e.get("home_team"),"dep":e.get("away_team"),"tarih":e.get("commence_time"),"iy":oran.get("iy"),"iki":oran.get("iki"),"cekildi":SIMDI.strftime("%Y-%m-%dT%H:%M:%SZ")}
        if yeni["iy"] and yeni["iki"]: yeni["evetevet"]=round(yeni["iy"]["yuzde"]*yeni["iki"]["yuzde"]/100,1)
        sonuc.append(yeni)
        print(lig,yeni["ev"],"-",yeni["dep"],"IY",yeni["iy"],"2Y",yeni["iki"])
sonuc.sort(key=lambda x:x.get("tarih",""))
json.dump(sonuc,open("kg.json","w",encoding="utf-8"),ensure_ascii=False,indent=1)
print("toplam mac",len(sonuc),"bu sefer cekilen",cekilen,"kalan kredi",kalan)
