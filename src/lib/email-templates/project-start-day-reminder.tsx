import { Button, Heading, Text } from '@react-email/components';
import { BrandLayout } from './_layout';
import { styles } from './_brand';
import type { TemplateEntry } from './registry';

interface Props { firstName?: string; projectName?: string; startDate?: string; ctaUrl?: string }
const fontFamily = 'Arial, sans-serif';
const text = { ...styles.text, fontFamily, fontWeight: 400 };
function ProjectStartDayReminder({ firstName, projectName = 'Ditt projekt', startDate, ctaUrl = 'https://byggliggaren.com/projekt' }: Props) {
  return <BrandLayout preview={`${projectName} startar i dag – aktivera så att personalen kan checka in`} hideHeader fontFamily={fontFamily} footerBold={false}>
    <Heading style={{ ...styles.h1, fontFamily, fontWeight: 400, letterSpacing: '0' }}>I dag startar {projectName}</Heading>
    <Text style={text}>{firstName ? `Hej ${firstName}!` : 'Hej!'}</Text>
    <Text style={text}>Projektet {projectName} har startdatum i dag{startDate ? `, ${startDate}` : ''}, men är ännu inte aktiverat. Personalen kan inte checka in via QR-skylten förrän projektet är aktiverat.</Text>
    <Text style={text}>Aktivera projektet med några klick, så är incheckningen öppen när personalen kommer till arbetsplatsen.</Text>
    <Button href={ctaUrl} style={{ ...styles.button, fontFamily, fontWeight: 400 }}>Aktivera projektet</Button>
    <Text style={text}>Behöver du hjälp? Svara på det här mejlet så hjälper vi dig.</Text>
    <Text style={text}>Vänliga hälsningar<br />Nicholas<br />Byggliggaren</Text>
  </BrandLayout>;
}
export const template = {
  component: ProjectStartDayReminder,
  subject: ({ projectName }: Record<string, unknown>) => `I dag startar ${projectName || 'ditt projekt'} – aktivera personalliggaren`,
  displayName: 'Projektstart i dag (oaktiverat projekt)',
  from: 'Byggliggaren <info@byggliggaren.com>',
  previewData: { firstName: 'Anna', projectName: 'Exempelprojekt', startDate: '9 november 2026' },
} satisfies TemplateEntry;
