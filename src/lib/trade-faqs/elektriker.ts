// Shared by the route head (FAQ JSON-LD) and page body; kept outside the route file
// so route code-splitting never has to share it between chunks.
export const FAQ = [
  {
    q: "Behöver jag personalliggare vid elinstallation i villa?",
    a: "Om byggherren är en privatperson som bygger om sin egen bostad krävs normalt ingen personalliggare. Men är fastigheten en näringsfastighet, eller ingår elinstallationen i ett större byggprojekt där den totala byggkostnaden överstiger fyra prisbasbelopp (236 800 kr år 2026), gäller kravet – och då ska även du som elektriker finnas i liggaren.",
  },
  {
    q: "Gäller kravet vid service- och jourarbete?",
    a: "Rena service- och felsökningsuppdrag som inte är del av en byggverksamhet på en byggarbetsplats omfattas normalt inte. Men om du gör jourinsatser inne på ett pågående byggprojekt med personalliggare ska du checka in precis som alla andra som vistas på arbetsplatsen, även om besöket bara tar en halvtimme.",
  },
  {
    q: "Måste jag ha ID06-kort för att checka in?",
    a: "Nej. Skatteverket kräver att liggaren är elektronisk och innehåller namn, personnummer och arbetsgivare – inte att den bygger på ID06-kort. I Byggliggaren checkar du in genom att skanna QR-koden med mobilen, helt utan kort eller kortläsare.",
  },
  {
    q: "Jag är underentreprenör på flera byggen samtidigt – hur fungerar det?",
    a: "Varje byggarbetsplats har sin egen liggare och sin egen QR-kod. Du kan vara incheckad på flera projekt under en och samma vecka och byta genom att skanna respektive projekts QR-kod. Har du egna anställda ser du deras tider per projekt.",
  },
  {
    q: "Vem ansvarar för liggaren – byggherren eller elfirman?",
    a: "Byggherren ansvarar för att det finns en personalliggare på byggarbetsplatsen. Varje arbetsgivare, inklusive elfirman, ansvarar för att de egna anställda registreras korrekt. Saknas registrering kan Skatteverket ta ut kontrollavgift.",
  },
];
