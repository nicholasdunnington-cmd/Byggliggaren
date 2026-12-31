import subprocess
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import A4
from reportlab.lib.colors import HexColor, white
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.utils import ImageReader, simpleSplit

R = subprocess.check_output(["fc-match","-f","%{file}","DejaVu Sans"],text=True).strip()
B = subprocess.check_output(["fc-match","-f","%{file}","DejaVu Sans:bold"],text=True).strip()
I = subprocess.check_output(["fc-match","-f","%{file}","DejaVu Sans:oblique"],text=True).strip()
pdfmetrics.registerFont(TTFont("DV",R)); pdfmetrics.registerFont(TTFont("DVB",B)); pdfmetrics.registerFont(TTFont("DVI",I))

NAVY=HexColor("#0E2B57"); ORANGE=HexColor("#E07B39"); TEXT=HexColor("#1F2937"); MUTED=HexColor("#5B6573")
LINE=HexColor("#D9DEE5"); SOFT=HexColor("#F3F5F8"); GREEN=HexColor("#2F9E63"); RED=HexColor("#D9534F"); SOFTOR=HexColor("#FDF1E8")
IMG="/tmp/manual/old/img/"
LOGO=IMG+"i-000.png"
W,H=A4; M=42; CW=W-2*M
OUT="/tmp/manual/anvandarmanual.pdf"
c=canvas.Canvas(OUT,pagesize=A4)
c.setTitle("Byggliggaren – Användarmanual"); c.setAuthor("Byggliggaren")
c.setSubject("Elektronisk personalliggare för byggarbetsplatser – användarmanual, version 2.0")
TOTAL=11
state={"page":0,"y":0}

def text(x,y,s,font="DV",size=9.5,color=TEXT):
    c.setFont(font,size); c.setFillColor(color); c.drawString(x,y,s)

def para(s,x=None,width=None,size=9.5,font="DV",color=TEXT,lead=None,gap=6):
    x=M if x is None else x; width=CW if width is None else width; lead=lead or size*1.42
    for ln in simpleSplit(s,font,size,width):
        text(x,state["y"]-size,ln,font,size,color); state["y"]-=lead
    state["y"]-=gap

def header(section):
    state["page"]+=1; state["y"]=H-M
    c.drawImage(LOGO,M,H-62,width=86,height=86*411/1074,mask="auto")
    c.setFont("DV",7.5); c.setFillColor(MUTED); c.drawRightString(W-M,H-44,section)
    c.setStrokeColor(LINE); c.setLineWidth(0.7); c.line(M,H-72,W-M,H-72)
    c.setFillColor(NAVY); c.rect(0,0,W,30,fill=1,stroke=0)
    c.setFont("DV",7.5); c.setFillColor(white)
    c.drawString(M,12,"Byggliggaren  |  Användarmanual  |  byggliggaren.com  ·  info@byggliggaren.com")
    c.drawRightString(W-M,12,f"Sida {state['page']} av {TOTAL}")
    state["y"]=H-98

def kicker(s): text(M,state["y"],s.upper(),"DVB",7.5,ORANGE); state["y"]-=20
def h1(s): text(M,state["y"],s,"DVB",17,NAVY); state["y"]-=18
def h2(s,x=None): state["y"]-=4; text(M if x is None else x,state["y"]-11,s,"DVB",11.5,NAVY); state["y"]-=22
def lead(s,width=None): para(s,size=9.5,color=MUTED,width=width,gap=8)

def steps(items,x=None,width=None,gap=10):
    x=M if x is None else x; width=CW if width is None else width
    for i,(t,d) in enumerate(items,1):
        top=state["y"]
        c.setFillColor(NAVY); c.circle(x+8,top-8,8,fill=1,stroke=0)
        c.setFont("DVB",8.5); c.setFillColor(white); c.drawCentredString(x+8,top-11,str(i))
        text(x+24,top-11,t,"DVB",9.5,TEXT); state["y"]=top-17
        para(d,x=x+24,width=width-24,size=8.5,color=MUTED,gap=gap)

def callout(title,body,fill=SOFT,bar=ORANGE,italic=False):
    lines=simpleSplit(body,"DVI" if italic else "DV",8.5,CW-30)
    h=24+len(lines)*12.2+8; top=state["y"]
    c.setFillColor(fill); c.rect(M,top-h,CW,h,fill=1,stroke=0)
    c.setFillColor(bar); c.rect(M,top-h,3,h,fill=1,stroke=0)
    text(M+16,top-17,title,"DVB",9.5,NAVY); yy=top-31
    for ln in lines: text(M+16,yy,ln,"DVI" if italic else "DV",8.5,TEXT); yy-=12.2
    state["y"]=top-h-14

def checks(items,x=None,width=None):
    x=M if x is None else x; width=CW if width is None else width
    for t,d in items:
        top=state["y"]; text(x,top-10,"✓","DVB",10,ORANGE); text(x+16,top-10,t,"DVB",9.5,TEXT)
        state["y"]=top-16; para(d,x=x+16,width=width-16,size=8.5,color=MUTED,gap=7)

def image(path,x,top,width,caption=None,border=True):
    ir=ImageReader(path); iw,ih=ir.getSize(); h=width*ih/iw
    c.drawImage(ir,x,top-h,width=width,height=h,mask="auto")
    if border: c.setStrokeColor(LINE); c.setLineWidth(0.6); c.rect(x,top-h,width,h,fill=0,stroke=1)
    if caption: c.setFont("DV",7.5); c.setFillColor(MUTED); c.drawCentredString(x+width/2,top-h-12,caption)
    return top-h-(18 if caption else 6)

def rrect(x,y,w,h,r=6,fill=white,stroke=LINE,lw=0.8):
    c.setFillColor(fill); c.setStrokeColor(stroke); c.setLineWidth(lw); c.roundRect(x,y,w,h,r,fill=1,stroke=1)

# ---------- 1 cover ----------
state["page"]=1
c.drawImage(LOGO,M,H-80,width=110,height=110*411/1074,mask="auto")
rrect(W-M-92,H-68,92,18,9,fill=ORANGE,stroke=ORANGE); c.setFont("DVB",7); c.setFillColor(white); c.drawCentredString(W-M-46,H-62,"ANVÄNDARMANUAL")
y=H-150
for ln in ["Full kontroll på","byggarbetsplatsen"]: text(M,y,ln,"DVB",28,NAVY); y-=34
state["y"]=y-4
para("Kom igång med elektronisk personalliggare, QR-incheckning, skanning av ID-kort och pass och närvaro i realtid – direkt i mobilen.",width=CW-60,size=11,color=MUTED)
image(IMG+"i-001.png",M,H-330,CW,border=False)
c.setStrokeColor(LINE); c.line(M,170,W-M,170)
cols=[("Kom igång-guide","fyra tydliga steg"),("Skanna ID-kort","och pass med kameran"),("Kvalitetskontroll","se vad som saknas")]
for i,(a,b) in enumerate(cols):
    text(M+i*170,150,a,"DVB",10,NAVY); text(M+i*170,136,b,"DV",8.5,MUTED)
text(M,95,"Version 2.0  ·  November 2026  ·  byggliggaren.com","DV",8,MUTED)
c.setFillColor(ORANGE); c.rect(0,0,W,6,fill=1,stroke=0)
c.showPage()

# ---------- 2 om guiden ----------
header("Om guiden"); kicker("Innan du börjar"); h1("Om guiden")
lead("Den här guiden beskriver hur du använder Byggliggaren för att skapa och aktivera projekt, registrera företag och personer, skanna ID-kort och pass, checka in och ut med QR-kod, hålla uppgifterna kompletta, följa närvaron, exportera liggaren och visa den vid Skatteverkets kontroll.")
h2("Grunderna")
para("Byggliggaren fungerar i webbläsaren på dator, mobil och surfplatta – ingen app behöver installeras, men du kan hämta appen i App Store. Projektuppgifter som organisationsnummer, byggherre, huvudentreprenör och byggarbetsplatsens ID från Skatteverket samt personnummer på arbetarna ska finnas i liggaren. Saknade uppgifter stoppar aldrig in- eller utcheckning – i stället påminns arbetaren, och du som projektägare ser allt som saknas i Kvalitetskontrollen.",gap=8)
h2("Snabbstart")
steps([("Skapa kontot","Gå till byggliggaren.com och skapa ett konto med e-post eller Google."),
       ("Skapa projektet","Fyll i projektnamn, adress, start- och slutdatum. Kom igång-guiden visar sedan nästa steg."),
       ("Aktivera och skriv ut QR-skylten","Aktivera med kortbetalning – gärna i förväg – och sätt upp QR-skylten vid entrén."),
       ("Lägg till företag och personal","Lägg in dem i förväg, skanna ID-kort och pass, eller låt personalen registrera sig via QR-koden."),
       ("Checka in och följ upp","Arbetarna skannar QR-koden. Du följer närvaron och ser i Kvalitetskontrollen om något saknas.")],gap=5)
h2("Innehåll")
toc=[("1.","Skapa konto och projekt",3),("2.","Kom igång-guiden i projektadmin",4),("3.","Aktivera projektet och QR-skylten",5),
     ("4.","Lägg till företag och personer",6),("5.","Skanna ID-kort och pass",7),("6.","Checka in och ut",8),
     ("7.","Kvalitetskontroll och komplettering",9),("8.","Närvaro, avvikelser och export",10),("9.","Inspektion, inställningar och support",11)]
for n,t,p in toc:
    y=state["y"]-10; text(M,y,n,"DVB",9); text(M+20,y,t,"DV",9); c.setFont("DV",9); c.drawRightString(W-M,y,str(p)); state["y"]-=14.5
c.showPage()

# ---------- 3 konto och projekt ----------
header("1. Skapa konto och projekt"); kicker("Kom igång"); h1("1. Skapa konto och projekt")
lead("Allt börjar på byggliggaren.com. Du skapar kontot, lägger upp projektet och får direkt en projektsida där allt om personalliggaren samlas.")
h2("Skapa konto")
steps([("Gå till byggliggaren.com","Välj Skapa projekt och ange din e-postadress – du får en inloggningslänk. Du kan även fortsätta med Google."),
       ("Öppna länken i mejlet","Klicka på länken för att logga in. Kontrollera skräpposten om mejlet inte syns. Inga kortuppgifter krävs för att komma igång.")])
h2("Skapa projektet")
steps([("Ange grunduppgifterna","Projektnamn, adress och projektets start- och slutdatum."),
       ("Fyll i uppgifterna Skatteverket kräver","Organisationsnummer, byggherre, huvudentreprenör och byggarbetsplatsens ID från Skatteverket. Uppgifterna kan kompletteras senare under Projektuppgifter."),
       ("Spara","Projektet skapas som ej aktiverat. Översikten visar Kom igång-guiden med de steg som återstår.")])
callout("Viktiga uppgifter vid kontroll","Organisationsnummer, byggherre, huvudentreprenör, byggarbetsplatsens ID och arbetarnas personnummer är uppgifter som Skatteverket kontrollerar vid ett besök. Kvalitetskontrollen under Personer & företag visar tydligt om något saknas.")
callout("Inget ID från Skatteverket ännu?","Byggarbetsplatsen anmäls till Skatteverket innan arbetet startar. Du kan skapa projektet direkt och fylla i ID:t när du har fått det – Kvalitetskontrollen påminner dig så länge fältet är tomt.")
c.showPage()

# ---------- 4 kom igång-guiden ----------
header("2. Kom igång-guiden i projektadmin"); kicker("Nytt i projektadmin"); h1("2. Kom igång-guiden")
lead("När projektet är nytt visas en kompakt guide överst på Översikten. Den samlar de fyra stegen som behövs innan första incheckningen, så att du alltid vet vad som är nästa sak att göra.")
# mockup card
top=state["y"]; ch=200
rrect(M,top-ch,CW,ch,8)
text(M+16,top-24,"Kom igång med projektet","DVB",11,NAVY)
rrect(W-M-58,top-30,44,16,4,fill=SOFT,stroke=SOFT); c.setFont("DV",7.5); c.setFillColor(MUTED); c.drawCentredString(W-M-36,top-25,"✕  Dölj")
cards=[("1","Kontrollera projektuppgifterna","Adress, byggherre och byggarbetsplatsens ID.","Projektuppgifter",False),
       ("2","Aktivera projektet","Aktivera nu – incheckning och betald månad startar på startdatumet.","Aktivera & förbered",False),
       ("3","Sätt upp QR-skylten på bygget","Personalen skannar koden för att checka in och ut.","Skriv ut QR-skylt",False),
       ("4","Lägg till företag och personal","I förväg, eller låt personalen registrera sig via QR.","Företag och personal",False)]
cw=(CW-48)/2
for i,(n,t,d,btn,done) in enumerate(cards):
    x=M+16+(i%2)*(cw+16); y=top-50-(i//2)*72
    c.setFillColor(HexColor("#E3F4EA") if done else HexColor("#E6ECF5")); c.circle(x+9,y-9,9,fill=1,stroke=0)
    c.setFont("DVB",8.5); c.setFillColor(GREEN if done else NAVY); c.drawCentredString(x+9,y-12,n)
    text(x+26,y-12,t,"DVB",8.5,TEXT)
    yy=y-25
    for ln in simpleSplit(d,"DV",7.5,cw-28): text(x+26,yy,ln,"DV",7.5,MUTED); yy-=10
    bw=c.stringWidth(btn,"DV",7.5)+18; rrect(x+26,yy-14,bw,15,4,fill=ORANGE if i==1 else white,stroke=ORANGE if i==1 else LINE)
    c.setFont("DV",7.5); c.setFillColor(white if i==1 else TEXT); c.drawString(x+35,yy-9.5,btn)
c.setFont("DV",7.5); c.setFillColor(MUTED); c.drawCentredString(W/2,top-ch-12,"Kom igång-guiden på projektets översikt (illustration).")
state["y"]=top-ch-30
h2("De fyra stegen")
steps([("Kontrollera projektuppgifterna","Adress, byggherre och byggarbetsplatsens ID från Skatteverket. Start- och slutdatum väljs här under Projektuppgifter."),
       ("Aktivera projektet","Aktivera direkt eller i förväg. Läs mer om betalperiod och startdatum i avsnitt 3."),
       ("Sätt upp QR-skylten","Skriv ut A4-skylten och sätt upp den där personalen passerar."),
       ("Lägg till företag och personal","Lägg in i förväg – gärna med skanning av ID-kort och pass – eller låt personalen registrera sig själv via QR-koden.")],gap=5)
callout("Guiden försvinner av sig själv","Kom igång-guiden visas bara tills den första personen har checkat in. Vill du ta bort den tidigare trycker du Dölj – valet sparas för projektet. Medan guiden visas ligger aktiveringen som steg 2 i guiden; i övriga flikar visas en kort rad med knappen Aktivera tills projektet är aktiverat.")
c.showPage()

# ---------- 5 aktivera ----------
header("3. Aktivera projektet och QR-skylten"); kicker("Betalning och QR-kod"); h1("3. Aktivera projektet och QR-skylten")
lead("Projektet aktiveras med kortbetalning: 299 kr per månad exklusive moms (373,75 kr inklusive moms). Ingen bindningstid – du avslutar när du vill, och liggaren och historiken finns kvar.")
h2("Aktivera projektet")
steps([("Välj Aktivera projekt","I Kom igång-guiden eller på raden Projektet är inte aktiverat. Betalningen hanteras säkert av Stripe."),
       ("Startdatum i dag eller tidigare","Projektet blir aktivt direkt och QR-koden börjar fungera för in- och utcheckning."),
       ("Startdatum i framtiden","Välj Aktivera & förbered. Allt är klart i förväg, men incheckningen öppnar och den betalda månaden börjar räknas först på startdatumet – tiden fram till dess kostar inget extra. Nästa dragning sker 30 dagar efter startdatumet.")],gap=7)
callout("Abonnemang och avslut","Under Inställningar → Abonnemang ser du abonnemangets status och kan avsluta när projektet är klart. Liggaren, historiken och exporterna finns kvar efter avslut.")
h2("Skriv ut QR-skylten")
y0=state["y"]
steps([("Öppna QR-skylten","Välj Skriv ut QR-skylt i guiden eller under projektet."),
       ("Skriv ut i A4","Skylten är ett färdigt A4-blad med QR-kod och tydliga instruktioner på flera språk."),
       ("Sätt upp skylten","Vid entrén, i boden eller där personalen passerar. Skriv gärna ut flera.")],width=CW*0.5,gap=6)
yA=state["y"]; yB=image(IMG+"i-005.png",M+CW*0.54,y0,CW*0.46,"Projektets QR-kod och uppgifter i Byggliggaren.")
state["y"]=min(yA,yB)-4
callout("Samma QR-kod hela tiden","QR-koden ändras inte under projektets livstid. En utskriven skylt fungerar från första till sista dagen – skannar man den före aktivering eller före startdatumet visas ett meddelande om att incheckningen inte är öppen ännu.")
c.showPage()

# ---------- 6 företag och personer ----------
header("4. Lägg till företag och personer"); kicker("Personal"); h1("4. Lägg till företag och personer")
lead("Varje företag som arbetar på projektet läggs in med sina personer. Det gäller både huvudentreprenören och alla underentreprenörer – varje bolag får sin egen rad i liggaren.")
y0=state["y"]
steps([("Öppna Personer & företag","Under projektet väljer du fliken Personer & företag."),
       ("Lägg till företag","Ange företagets namn och organisationsnummer."),
       ("Lägg till personer","Ange namn och personnummer – eller tryck på skanningsikonen och läs av ID-kort eller pass med kameran (se avsnitt 5)."),
       ("Kontrollera uppgifterna","Namn och personnummer måste stämma. Felaktiga uppgifter kan leda till kontrollavgift vid Skatteverkets besök.")],width=CW*0.5,gap=6)
yA=state["y"]; yB=image(IMG+"i-007.png",M+CW*0.53,y0,CW*0.47,"Företag och personer i projektet (demoprojekt).")
state["y"]=min(yA,yB)-4
callout("Rätt arbetsgivare","Arbetsgivaren är det företag som betalar personens lön. För inhyrd personal ska bemanningsföretaget anges – inte det byggföretag som hyr in personen. En person som ska arbeta på flera projekt läggs in i vart och ett av projekten.")
callout("Personal utan svenskt personnummer","För utländsk personal utan svenskt personnummer anges födelsedatum eller annan identitetsuppgift. Uppgiften ingår i liggaren och visas vid kontroll.")
h2("Redigera och ta bort")
para("Öppna personen eller företaget i listan för att ändra uppgifter. Personer som slutat kan tas bort från listan – deras registreringar i liggaren påverkas inte och finns kvar i historiken. Längre ned på samma flik finns Kvalitetskontrollen (avsnitt 7).")
c.showPage()

# ---------- 7 skanning ----------
header("5. Skanna ID-kort och pass"); kicker("Nytt · Snabbare registrering"); h1("5. Skanna ID-kort och pass")
lead("Med mobilens kamera kan namn och personnummer eller födelsedatum läsas av direkt från legitimation, ID-kort, körkort och pass. Ingen kortläsare eller annan hårdvara behövs – det sparar tid och minskar stavfel på byggarbetsplatsen.")
# phone mock
px=M+CW-150; ptop=state["y"]; pw=140; ph=272
rrect(px,ptop-ph,pw,ph,16,fill=NAVY,stroke=NAVY); rrect(px+6,ptop-ph+6,pw-12,ph-12,11,fill=white,stroke=white)
text(px+16,ptop-26,"Skanna ID-handling","DVB",8,NAVY)
c.setFillColor(HexColor("#2B3A4E")); c.rect(px+14,ptop-150,pw-28,112,fill=1,stroke=0)
c.setStrokeColor(ORANGE); c.setLineWidth(2)
fx,fy,fw,fh=px+24,ptop-128,pw-48,70
for (ax,ay,dx,dy) in [(fx,fy+fh,1,-1),(fx+fw,fy+fh,-1,-1),(fx,fy,1,1),(fx+fw,fy,-1,1)]:
    c.line(ax,ay,ax+dx*12,ay); c.line(ax,ay,ax,ay+dy*12)
c.setFillColor(HexColor("#C9D3E0")); c.roundRect(fx+8,fy+10,fw-16,fh-20,4,fill=1,stroke=0)
c.setFont("DV",6.5); c.setFillColor(white); c.drawCentredString(px+pw/2,ptop-145,"Håll kortet inom ramen")
for i,(l,v) in enumerate([("Namn","Anna Andersson"),("Personnummer","19850412-••••")]):
    yy=ptop-168-i*34; text(px+16,yy,l,"DV",6.5,MUTED); rrect(px+14,yy-20,pw-28,15,3); text(px+19,yy-15,v,"DV",7,TEXT)
rrect(px+14,ptop-ph+18,pw-28,18,5,fill=ORANGE,stroke=ORANGE); c.setFont("DVB",7.5); c.setFillColor(white); c.drawCentredString(px+pw/2,ptop-ph+24,"Använd uppgifterna")
c.setFont("DV",7.5); c.setFillColor(MUTED); c.drawCentredString(px+pw/2,ptop-ph-12,"Kameraskanning (illustration).")
lw=CW-170
h2("Var funktionen finns")
checks([("Projektadmin","Under Personer & företag när du lägger till en ny person."),
        ("Arbetare vid incheckning","Via trepunktsmenyn på incheckningssidan."),
        ("Ny person via QR-koden","Den som skannar QR-skylten och inte finns inlagd får direkt upp skanningen. Namn och personnummer fylls i, och personen finns registrerad vid nästa besök.")],width=lw)
h2("Så skannar du")
steps([("Tryck på skanningsikonen","Kameran öppnas direkt som sökare. Tillåt kameraåtkomst om webbläsaren frågar."),
       ("Håll kortet inom ramen","Plant och i bra ljus. Bilden läses av automatiskt."),
       ("Kontrollera och spara","Uppgifterna fylls i fälten. Rätta vid behov innan du sparar. Fungerar inte kameran kan du i stället ta ett foto av handlingen.")],width=lw,gap=6)
state["y"]=min(state["y"],ptop-ph-26)
callout("Inmatningshjälp – inte en äkthetskontroll","Skanningen läser av text från handlingen för att fylla i fälten snabbare och utan stavfel. Den kontrollerar inte att legitimationen är äkta eller giltig. Kontrollera alltid att uppgifterna stämmer innan du sparar. Texten läses av i mobilen och bilden sparas inte.")
callout("Följer valt språk","Skanningsrutan visas på samma språk som arbetaren valt i incheckningsflödet – över 20 språk.",fill=SOFT,bar=NAVY)
c.showPage()

# ---------- 8 checka in ----------
header("6. Checka in och ut"); kicker("På arbetsplatsen"); h1("6. Checka in och ut")
y0=state["y"]
lead("Registreringen görs när personen börjar respektive slutar arbeta på byggarbetsplatsen. Arbetaren behöver inget konto och ingen app – bara sin egen mobil.",width=CW*0.6)
h2("Checka in")
steps([("Skanna QR-koden","Öppna kameran i mobilen och rikta den mot QR-koden på skylten. Sidan öppnas direkt i webbläasaren.".replace("webbläasaren","webbläsaren")),
       ("Välj ditt namn","Välj företag och namn i listan. Finns du inte inlagd kan du registrera dig direkt – gärna genom att skanna ID-kort eller pass. Sidan finns på över 20 språk."),
       ("Tryck Checka in","Incheckningen registreras direkt i liggaren med datum och klockslag. Nästa gång är ditt namn förvalt i samma mobil.")],width=CW*0.6,gap=6)
yA=state["y"]; yB=image(IMG+"i-009.png",M+CW*0.72,y0,CW*0.28,"Incheckningen i mobilen.")
state["y"]=min(yA,yB)-2
h2("Checka ut")
para("Skanna samma QR-kod och tryck Checka ut när du lämnar arbetsplatsen. Glömmer någon att checka ut kan administratören komplettera stämplingen i efterhand med angiven anledning, eller låta stämpelklockan checka ut automatiskt på valda tider.")
callout("In- och utcheckning utan täckning","Öppna incheckningssidan medan du har täckning. Om nätet försvinner sparas stämplingen i telefonen med tiden då du tryckte. Meddelandet visar att den väntar på att skickas – den syns inte i projektets liggare ännu. När täckningen är tillbaka skickas den automatiskt när sidan är öppen. Behåll den på samma enhet och rensa inte webbläsarens sparade uppgifter innan stämplingen har skickats.")
callout("Påminnelse om saknade uppgifter","Saknas något – till exempel efternamn eller personnummer – visas en tydlig påminnelse direkt efter godkänd incheckning. Arbetaren kan komplettera där och då, men blockeras aldrig från att checka in eller ut.")
callout("Arbetsmiljöplan (med dokumenttillägget)","Har projektadmin slagit på kravet öppnar arbetaren planen, kryssar i Jag har läst och tagit del av arbetsmiljöplanen och godkänner innan incheckningen. Det görs en gång per person och planversion.",bar=NAVY)
callout("Platsbegränsning","Om administratören aktiverat platsbegränsning måste du befinna dig inom det valda avståndet (500 m, 1 km eller 2 km) från arbetsplatsen för att kunna checka in eller ut. Tillåt platsdelning i webbläsaren när sidan frågar.")
c.showPage()

# ---------- 9 kvalitetskontroll ----------
header("7. Kvalitetskontroll och komplettering"); kicker("Nytt · Kompletta uppgifter"); h1("7. Kvalitetskontroll och komplettering")
lead("Kvalitetskontrollen visar samlat vilka uppgifter som saknas på projektet, företagen och personerna – så att du hinner rätta dem innan en kontroll. Du hittar den längre ned under fliken Personer & företag.")
# mock
top=state["y"]; ch=150; rrect(M,top-ch,CW,ch,8)
text(M+16,top-22,"Kvalitetskontroll","DVB",10.5,NAVY)
cw3=(CW-48)/3
blocks=[("Projektet",["Byggarbetsplatsens ID saknas"],None),("Företag",["Org.nr saknas · Exempel Bygg AB"],None),
        ("Personer",["Erik · Exempel Bygg AB","Efternamn · Personnummer"],"Byggliggaren har påmint arbetaren. Senaste påminnelse: 2026-11-05.")]
for i,(t,lines,it) in enumerate(blocks):
    x=M+16+i*(cw3+8); text(x,top-44,t,"DVB",8.5,TEXT); yy=top-58
    for ln in lines: text(x,yy,("• " if i<2 else "")+ln,"DVB" if (i==2 and ln.startswith("Erik")) else "DV",7.5,MUTED if not ln.startswith("Erik") else TEXT); yy-=11
    if it:
        for ln in simpleSplit(it,"DVI",7,cw3-4): text(x,yy,ln,"DVI",7,MUTED); yy-=9.5
rrect(M+16,top-ch+14,170,17,4); text(M+26,top-ch+20,"Komplettera personer och företag","DV",7.5,TEXT)
c.setFont("DV",7.5); c.setFillColor(MUTED); c.drawCentredString(W/2,top-ch-12,"Kvalitetskontrollen i projektadmin (illustration med exempeldata).")
state["y"]=top-ch-30
h2("Så fungerar det")
checks([("Tydlig överblick","Saknade kontrollfält listas per projekt, företag och person. Tryck på uppdateringsikonen för att läsa in på nytt."),
        ("Påminnelser syns i kursiv stil","När Byggliggaren har påmint en arbetare om att komplettera visas det under personen, med datum för senaste påminnelse."),
        ("Ingen blockering","Saknade uppgifter stoppar aldrig in- eller utcheckning. Arbetaren påminns i stället tydligt efter incheckningen.")])
h2("Arbetarens komplettering")
checks([("Tomma fält sparas direkt","Fyller arbetaren i en uppgift som saknades – till exempel efternamn – sparas den direkt och syns i projektets historik."),
        ("Ändring eller borttagning granskas","Vill arbetaren ändra eller ta bort en redan registrerad uppgift hamnar förslaget under Kompletteringar att granska. Projektadmin godkänner eller avvisar. Originalstämplingarna ändras inte."),
        ("Personnummer exponeras inte","Arbetaren ser aldrig ett redan lagrat personnummer, bara vilka fält som behöver kompletteras.")])
callout("Ditt ansvar som projektägare","Skatteverket kräver fullständigt namn och personnummer (eller födelsedatum/annan identitetsuppgift) för alla som är verksamma på byggarbetsplatsen. Som projektägare ansvarar du för att uppgifterna är korrekta. Kontrollen visar saknade uppgifter, inte en juridisk bedömning eller verifiering av identitet.",italic=True)
c.showPage()

# ---------- 10 närvaro ----------
header("8. Närvaro, avvikelser och export"); kicker("Uppföljning"); h1("8. Närvaro, avvikelser och export")
lead("Översikten visar en kort sammanfattning av vilka som är på plats. Under fliken På plats ser du hela närvarotavlan i realtid, fördelat per företag. Under Historik finns samtliga registreringar med datum, tid, person och företag.")
state["y"]=image(IMG+"i-011.png",M+40,state["y"],CW-80)-4
h2("Avvikande pass och rättelser")
para("Under Arbetade timmar markeras pass som behöver ses över: saknad in- eller utcheckning, upprepade stämplingar och pass över 16 timmar. Dubbla stämplingar räknas inte dubbelt i timmarna. Projektadmin kan komplettera en stämpling eller markera passet som granskat – alltid med angiven anledning.",gap=6)
callout("Originalen bevaras","Ursprungliga stämplingar ändras aldrig. Varje rättelse och granskning sparas i en spårbar logg med tid och vem som gjorde den – precis som Skatteverkets krav på liggaren förutsätter.",bar=NAVY)
h2("Exportera liggaren")
para("Liggaren kan exporteras som XML enligt Skatteverkets schema, CSV för kalkylark och PDF för utskrift och dokumentation. Exporterna innehåller registrerade uppgifter om företag och personer; tomma fält lämnas tomma. Historiken finns kvar även efter att projektet avslutats.")
callout("Tid som underlag","Tiden i liggaren kan användas som underlag för fakturering och lön. Med integration mot Fortnox eller Bokio hämtas underlaget direkt till ditt ekonomisystem. Respektive integrationspartner kan ta ut en egen avgift.")
c.showPage()

# ---------- 11 inspektion, inställningar ----------
header("9. Inspektion, inställningar och support"); kicker("Vid kontroll"); h1("9. Inspektion och Skatteverkets kontroll")
para("Vid kontroll öppnar du fliken Inspektion i projektet. Där visas liggaren i ett rent inspektionsläge som kan visas direkt för inspektören på plats. Du kan även skapa en tillfällig delningslänk skyddad av ett lösenord som du lämnar muntligen vid besöket, eller exportera liggaren i Skatteverkets XML-format.",color=MUTED,gap=8)
state["y"]=image(IMG+"i-013.png",M+60,state["y"],CW-120)-2
h2("Inställningar")
para("Sällan använda inställningar är samlade under fliken Inställningar, med egna underflikar:",size=9,gap=4)
checks([("Stämpelklocka","Automatisk utcheckning på valda tider och veckodagar om någon glömmer checka ut. Här finns även platsbegränsning (500 m, 1 km eller 2 km)."),
        ("Arbetsmiljö & Entreprenaddagbok","Valfritt tillägg (229 kr/mån exkl. moms) som samlar arbetsmiljöplan, F-skattebevis, försäkringar per företag och entreprenaddagbok. Slå på Kräv godkännande före incheckning och se vilka som godkänt planen och när."),
        ("Integrationer","Koppla Fortnox eller Bokio för tidsunderlag."),
        ("Behörigheter","Bjud in platschef och arbetsledare med egna inloggningar. Här styr du även projektets telefonbok."),
        ("Abonnemang","Status, betalningar och avslut av projektets abonnemang.")])
top=state["y"]-2; bh=58
c.setFillColor(NAVY); c.roundRect(M,top-bh,CW,bh,6,fill=1,stroke=0)
text(M+16,top-20,"Support","DVB",10.5,white)
yy=top-35
for ln in simpleSplit("Mejla info@byggliggaren.com så svarar vi som byggt tjänsten – på svenska, utan callcenter. Beskriv gärna projektets namn och vad du försökte göra.","DV",8.5,CW-32):
    text(M+16,yy,ln,"DV",8.5,white); yy-=12
c.showPage()
c.save()
print("pages",state["page"])
