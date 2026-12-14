import { outreachMediaLines } from "./outreach-media";
/** Private admin outreach only; proposals do not imply an existing integration. */
export const TRIVEC_PITCH = {
  to: "alexander.bergin@trivec.se",
  contactPage: "https://caspeco.freshdesk.com/sv-SE/support/solutions/articles/43000780391-integrera-med-trivec",
  subject: "Samarbete mellan Restaurangboken och Trivec?",
  body: `Hej Alexander,

Jag heter Nicholas och driver Restaurangboken (https://restaurangboken.se), som samlar elektronisk personalliggare, schemaläggning och digital egenkontroll för livsmedel.

Jag vill gärna undersöka ett samarbete med Trivec. En koppling mellan våra tjänster skulle kunna minska dubbelregistrering för restaurangerna och knyta ihop kassan med personalplanering och egenkontroll.

Några möjliga fördelar:
- Mindre administration genom synk av personal och, om ert system stödjer det, in- och utstämplingar.
- Bättre bemanningsunderlag genom att jämföra försäljning med schemalagda och arbetade timmar.
- Ett gemensamt erbjudande där kassasystemet kompletteras med Restaurangbokens personalliggare, schema och egenkontroll, med möjlighet att nå fler restauranger tillsammans.

Är ni intresserade av att utforska detta? Vad är i så fall nästa steg för ett kort samtal om partnerupplägg, tekniska möjligheter och eventuella integrationskostnader? Jag tar gärna del av relevant API-dokumentation och information om testmiljö.

${outreachMediaLines("restaurangboken").join("\n")}
Vänliga hälsningar
Nicholas
Restaurangboken
https://restaurangboken.se`,
};