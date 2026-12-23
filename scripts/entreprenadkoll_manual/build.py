"""Build the public PDF from the same content as the web handbook."""
import json
from pathlib import Path
import os
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Image, Table, KeepTogether
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.lib.colors import HexColor
from reportlab.lib.enums import TA_LEFT
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
ROOT = Path(__file__).resolve().parents[2]
data = json.loads((ROOT / 'src/lib/ek-manual.json').read_text())
for name,file in [('Manual','DejaVuSans.ttf'),('ManualBold','DejaVuSans-Bold.ttf')]:
    pdfmetrics.registerFont(TTFont(name, '/usr/share/fonts/truetype/dejavu/'+file))
styles = getSampleStyleSheet()
for style in styles.byName.values(): style.fontName='Manual'
styles['Title'].fontName='ManualBold'
styles['Title'].alignment=TA_LEFT
styles['Heading2'].fontName='ManualBold'
styles['BodyText'].fontSize=10
styles['BodyText'].leading=15
styles['BodyText'].spaceAfter=9
from reportlab.lib.styles import ParagraphStyle
styles.add(ParagraphStyle('Caption',parent=styles['BodyText'],fontSize=8,leading=11,textColor=HexColor('#555555'),spaceBefore=4))
# Skärmbilder ur appen med påhittade exempeljobb (samma som på webbsidan).
SHOTS=Path(os.environ.get('EK_MANUAL_SHOTS','/mnt/documents/.lovable/ek-film-inputs'))
W=140
out=Path('/tmp/entreprenadkoll-handbok.pdf')
doc=SimpleDocTemplate(str(out), title='Användarhandbok | Entreprenadkoll',author='Valverick AB',topMargin=45,bottomMargin=45)
story=[Paragraph('Entreprenadkoll',styles['Title']),Paragraph('Användarhandbok',styles['Heading2']),Paragraph('Uppdaterad '+data['updated'],styles['BodyText']),Spacer(1,15)]
for section in data['sections']:
    story.append(Paragraph(section['title'],styles['Heading2']))
    story.extend(Paragraph(text,styles['BodyText']) for text in section['paragraphs'])
    shots=[i for i in section.get('images',[]) if (SHOTS/(i['key']+'.png')).exists()]
    if shots:
        cells=[[Image(str(SHOTS/(i['key']+'.png')),width=W,height=W*1704/786),Paragraph(i['caption'],styles['Caption'])] for i in shots]
        story.append(KeepTogether(Table([cells],colWidths=[W+18]*len(cells),style=[('VALIGN',(0,0),(-1,-1),'TOP'),('LEFTPADDING',(0,0),(-1,-1),0),('BOTTOMPADDING',(0,0),(-1,-1),10)],hAlign='LEFT')))
def footer(canvas,doc):
    canvas.setFillColor(HexColor('#ffc400')); canvas.rect(0,0,doc.pagesize[0],8,fill=1,stroke=0)
    canvas.setFillColor(HexColor('#333333'));canvas.setFont('Manual',8)
    canvas.drawString(42,25,'Entreprenadkoll · Valverick AB · entreprenadkoll.se')
    canvas.drawRightString(doc.pagesize[0]-42,25,str(doc.page))
doc.build(story,onFirstPage=footer,onLaterPages=footer)
print(out)
