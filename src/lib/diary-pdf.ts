import type { DiaryEntry } from './diary';
import { DIARY_AGREEMENT_TEXT } from './diary-support';
import { diaryWeatherReport } from './diary-weather';
import { diarySafetyRoundLine, type DiarySafetyRound } from './safety-round';
import logoUrl from '@/assets/logo.jpeg';
/** Browser-only PDF; no personal names or identity numbers in the attendance summary. */
export async function createDiaryPdf(entry:DiaryEntry,project:{name:string;address:string|null},safetyRounds:DiarySafetyRound[]=[]):Promise<Uint8Array> {
  const {PDFDocument,StandardFonts}=await import('pdf-lib');
  const doc=await PDFDocument.create();const font=await doc.embedFont(StandardFonts.Helvetica);const bold=await doc.embedFont(StandardFonts.HelveticaBold);
  let page=doc.addPage([595.28,841.89]);let y=792;
  const clean=(s:string)=>[...s].map(c=>{try{font.encodeText(c);return c;}catch{return '?';}}).join('');
  function newPage(){page=doc.addPage([595.28,841.89]);y=790;}
  function line(text:string,size=11,strong=false){if(y<55)newPage();page.drawText(clean(text),{x:42,y,size,font:strong?bold:font});y-=size+7;}
  function paragraph(text:string){for(const block of text.split('\n')){let row='';for(const word of block.split(/\s+/)){for(const chunk of word.match(/.{1,65}/g)??['']){const candidate=row?`${row} ${chunk}`:chunk;if(font.widthOfTextAtSize(clean(candidate),11)>505){line(row);row=chunk;}else row=candidate;}}line(row||' ');}}
  const logoResponse=await fetch(logoUrl);
  if(!logoResponse.ok)throw new Error('Loggan kunde inte hämtas till rapporten');
  const logo=await doc.embedJpg(await logoResponse.arrayBuffer());
  const logoWidth=145;const logoHeight=logoWidth*logo.height/logo.width;
  page.drawImage(logo,{x:42,y:y-logoHeight,width:logoWidth,height:logoHeight});y-=logoHeight+18;
  line('ENTREPRENADDAGBOK',10,true);line(project.name,18,true);paragraph(project.address??'');line(entry.entry_date,12,true);line(`Sparad ${new Date(entry.updated_at).toLocaleString('sv-SE',{timeZone:'Europe/Stockholm'})}`,9);
  paragraph(`Väder: ${diaryWeatherReport(entry.weather)||'Ej angivet'}`);
  line('Närvaro per företag · sparad sammanställning',12,true);
  for(const r of entry.attendance.rows) paragraph(`${r.company}: ${r.people} personer, ${r.hours.toLocaleString('sv-SE')} avslutade timmar`);
  if(!entry.attendance.rows.length)line('Ingen registrerad närvaro');
  if(entry.attendance.unresolved || entry.attendance.open)paragraph(`${entry.attendance.unresolved} olösta avvikelser, ${entry.attendance.open??0} öppna pass. Ej avslutade eller olösta pass ingår inte i timmarna.`);
  if(safetyRounds.length){y-=8;line('Skyddsrond',12,true);for(const r of safetyRounds)paragraph(diarySafetyRoundLine(r));}
  y-=8;line('Utförda arbeten och händelser',12,true);paragraph(entry.work||'Ej angivet');
  for(const [title,text] of [['Hinder och stillestånd',entry.obstacles],['Tillbud och arbetsmiljö',entry.incidents],['Beställarinstruktioner / ÄTA',entry.instructions],['Materialleveranser',entry.deliveries]]){if(text){y-=8;line(title??'',12,true);paragraph(text);}}
  y-=8;paragraph(DIARY_AGREEMENT_TEXT);
  for(let i=0;i<entry.photos.length;i++){const photo=entry.photos[i];if(!photo)continue;const response=await fetch(photo.url);if(!response.ok)throw new Error('En bild kunde inte hämtas till PDF');const image=await doc.embedJpg(await response.arrayBuffer());const scale=Math.min(505/image.width,260/image.height);const height=image.height*scale;if(y-height<55)newPage();line(`Bild ${i+1}`,10,true);page.drawImage(image,{x:42,y:y-height,width:image.width*scale,height});y-=height+20;}
  for(const [i,p]of doc.getPages().entries())p.drawText(`Byggliggaren · ${entry.entry_date} · ${i+1}/${doc.getPageCount()}`,{x:42,y:25,size:8,font});
  return doc.save();
}
