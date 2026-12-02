# Automatiska uppföljningar i Schemalagda utskick

## Det du får
- En samlad sida med **Första mejl**, **Uppföljningar** och **Leadsök**. Telefonnummer och länkar till ursprungslistorna behålls så att intresserade leads är enkla att ringa.
- Uppföljningar skapas automatiskt sju dagar efter första mejlet och innehåller det färdiga uppföljningsmejlet med ursprungsmejlet längst ner.
- En separat kvot på högst **150 uppföljningar per dag**, kl. 07–16 på vardagar. Förstamejlen behåller sin egen kvot på högst 400 per dag.
- Planerade uppföljningar syns i utskickslistan redan innan de skickas. Skickade mejl blir kvar i listan med mottagare, tid, status och klickbar mejltext.
- Den gamla menyn och adressen för Leadsök & uppföljning leder till den samlade sidan. Restauranglistorna ligger kvar på vänt.

## Tekniskt
- Utöka den befintliga administratörsskyddade utskickskön med mejltyp och separata räknare för förstamejl och uppföljningar.
- Planera uppföljningar för både schemalagda och manuellt skickade förstamejl. Skapa inte dubbletter vid upprepade körningar.
- Kontrollera direkt före sändning att leadet fortfarande får mejlas: inget nej tack, ingen spärr, inte borttaget/registrerat, ingen redan skickad uppföljning och ingen enskild firma utan samtycke.
- Markera uppföljningen som skickad först när e-postkontot har tagit emot mejlet. Avbrutna eller misslyckade förstamejl får ingen uppföljning.
- Lägg till regeltester för sju dagar, 150-kvoten, dubblettskydd och spärrar. Verifiera därefter det inloggade flödet utan att skicka mejl till riktiga leads.
