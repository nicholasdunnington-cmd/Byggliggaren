import { Button, Heading, Text } from '@react-email/components';
import { BrandLayout } from './_layout';
import { styles } from './_brand';
import type { TemplateEntry } from './registry';

interface Props { projectName?: string; projectAddress?: string; requestedAt?: string; requesterNote?: string; approveUrl?: string; hours?: number }
const fontFamily = 'Arial, sans-serif';
const text = { ...styles.text, fontFamily, fontWeight: 400 };
function ControlAccessRequest({ projectName = 'Projektet', projectAddress, requestedAt = '', requesterNote, approveUrl = 'https://byggliggaren.com/projekt', hours = 2 }: Props) {
  return <BrandLayout preview={`Kontrollbesök – lås upp personalliggaren för ${projectName}`} hideHeader fontFamily={fontFamily} footerBold={false}>
    <Heading style={{ ...styles.h1, fontFamily, fontWeight: 400, letterSpacing: '0' }}>Kontrollbesök på {projectName}</Heading>
    <Text style={text}>Hej!</Text>
    <Text style={text}>Någon på arbetsplatsen{projectAddress ? ` (${projectAddress})` : ''} har skannat projektets QR-skylt och begär att få se personalliggaren vid ett kontrollbesök{requestedAt ? `, ${requestedAt}` : ''}.</Text>
    {requesterNote ? <Text style={text}>Uppgiven handläggare: {requesterNote}</Text> : null}
    <Text style={text}>Öppna länken och välj om listan ska låsas upp. Den visas då i {hours} timmar på den mobil som begärde åtkomst och stängs sedan av sig själv.</Text>
    <Button href={approveUrl} style={{ ...styles.button, fontFamily, fontWeight: 400 }}>Granska begäran</Button>
    <Text style={{ ...text, fontSize: '12px', color: '#6b7280' }}>Lås bara upp om du vet att Skatteverket är på plats – ring gärna arbetsplatsen först. Listan innehåller namn och personnummer. Om du inte gör något förblir den låst. Vidarebefordra inte det här mejlet.</Text>
    <Text style={text}>Vänliga hälsningar<br />Byggliggaren</Text>
  </BrandLayout>;
}
export const template = {
  component: ControlAccessRequest,
  subject: ({ projectName }: Record<string, unknown>) => `Kontrollbesök – lås upp personalliggaren för ${projectName || 'projektet'}`,
  displayName: 'Kontrollbesök: begäran om upplåsning',
  from: 'Byggliggaren <info@byggliggaren.com>',
  previewData: { projectName: 'Exempelprojekt', projectAddress: 'Storgatan 4, Uppsala', requestedAt: '6 december kl. 10:15', requesterNote: 'Anna Berg, Skatteverket', approveUrl: 'https://byggliggaren.com/k/exempel', hours: 2 },
} satisfies TemplateEntry;
