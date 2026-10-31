import { Button, Heading, Text } from '@react-email/components';
import { BrandLayout } from './_layout';
import { styles } from './_brand';
import type { TemplateEntry } from './registry';

interface Props { firstName?: string; projectName?: string; startDate?: string; ctaUrl?: string }
const fontFamily = 'Arial, sans-serif';
const text = { ...styles.text, fontFamily, fontWeight: 400 };
function ProjectStartReminder({ firstName, projectName = 'Ditt projekt', startDate, ctaUrl = 'https://byggliggaren.com/projekt' }: Props) {
  return <BrandLayout preview={`${projectName} startar imorgon – förbered personalliggaren`} hideHeader fontFamily={fontFamily} footerBold={false}>
    <Heading style={{ ...styles.h1, fontFamily, fontWeight: 400, letterSpacing: '0' }}>Inför projektstart imorgon</Heading>
    <Text style={text}>{firstName ? `Hej ${firstName}!` : 'Hej!'}</Text>
    <Text style={text}>Projektet {projectName} har startdatum imorgon{startDate ? `, ${startDate}` : ''}, men är ännu inte aktiverat.</Text>
    <Text style={text}>Logga in och aktivera projektet så att personalen kan checka in och ut. Du kan redan idag göra inställningarna och skriva ut QR-skylten inför starten.</Text>
    <Text style={text}>Du kan betala och förbereda projektet nu. Den betalda perioden börjar räknas från projektets startdatum – förberedelsetiden före start kostar inget extra.</Text>
    <Button href={ctaUrl} style={{ ...styles.button, fontFamily, fontWeight: 400 }}>Logga in och aktivera projektet</Button>
    <Text style={text}>Behöver du hjälp? Svara på det här mejlet så hjälper vi dig.</Text>
    <Text style={text}>Vänliga hälsningar<br />Nicholas<br />Byggliggaren</Text>
  </BrandLayout>;
}
export const template = {
  component: ProjectStartReminder,
  subject: ({ projectName }: Record<string, unknown>) => `Inför projektstart imorgon – ${projectName || 'Byggliggaren'}`,
  displayName: 'Projektstart imorgon (oaktiverat projekt)',
  from: 'Byggliggaren <info@byggliggaren.com>',
  previewData: { firstName: 'Anna', projectName: 'Exempelprojekt', startDate: '2 november 2026' },
} satisfies TemplateEntry;