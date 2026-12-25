import os, json, urllib.request, urllib.parse
KEY=os.environ.get("ODDS_API_KEY","")
LIGLER=[("Isvicre","soccer_switzerland_superleague"),("MLS","soccer_usa_mls"),("Norvec","soccer_norway_eliteserien"),("Bundesliga","soccer_germany_bundesliga"),("Eredivisie","soccer_netherlands_eredivisie"),("Danimarka","soccer_denmark_superliga"),("2. Bundesliga","soccer_germany_bundesliga2")]
def al(url):
    with urllib.request.urlopen(url,timeout=30) as r:
        return json.loads(r.read().decode()),r.headers
for ad,key in LIGLER:
    try:
        ev,_=al(f"https://api.the-odds-api.com/v4/sports/{key}/events?apiKey={KEY}")
        if not ev: print(ad,": yaklasan mac yok"); continue
        e=ev[0]; print("\n===",ad,"===",e.get("home_team"),"-",e.get("away_team"),e.get("commence_time"))
        q=urllib.parse.urlencode({"apiKey":KEY,"regions":"eu","markets":"btts_h1,btts_h2","oddsFormat":"decimal"})
        d,h=al(f"https://api.the-odds-api.com/v4/sports/{key}/events/{e['id']}/odds?{q}")
        print("kalan kredi:",h.get("x-requests-remaining"))
        bulundu=0
        for b in d.get("bookmakers",[]):
            for m in b.get("markets",[]):
                bulundu+=1
                print(b.get("title"),m.get("key"),[(o.get("name"),o.get("price")) for o in m.get("outcomes",[])])
        if not bulundu: print("IY KG / 2Y KG orani YOK")
    except Exception as ex:
        print(ad,"HATA",ex)
