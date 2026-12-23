"""Build the public PDF from the same content as the web handbook."""
import json
from pathlib import Path
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer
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
out=Path('/tmp/entreprenadkoll-handbok.pdf')
doc=SimpleDocTemplate(str(out), title='Användarhandbok | Entreprenadkoll',author='Valverick AB',topMargin=45,bottomMargin=45)
story=[Paragraph('Entreprenadkoll',styles['Title']),Paragraph('Användarhandbok',styles['Heading2']),Paragraph('Uppdaterad '+data['updated'],styles['BodyText']),Spacer(1,15)]
for section in data['sections']:
    story.append(Paragraph(section['title'],styles['Heading2']))
    story.extend(Paragraph(text,styles['BodyText']) for text in section['paragraphs'])
def footer(canvas,doc):
    canvas.setFillColor(HexColor('#ffc400')); canvas.rect(0,0,doc.pagesize[0],8,fill=1,stroke=0)
    canvas.setFillColor(HexColor('#333333'));canvas.setFont('Manual',8)
    canvas.drawString(42,25,'Entreprenadkoll · Valverick AB · entreprenadkoll.se')
    canvas.drawRightString(doc.pagesize[0]-42,25,str(doc.page))
doc.build(story,onFirstPage=footer,onLaterPages=footer)
print(out)
