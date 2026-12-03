import { Button, Heading, Text } from '@react-email/components';
import { BrandLayout } from './_layout';
import { styles } from './_brand';
import type { TemplateEntry } from './registry';

interface Props { projectName?: string; intervalLabel?: string; openDeviations?: number; lastRound?: string; ctaUrl?: string }
const fontFamily = 'Arial, sans-serif';
const text = { ...styles.text, fontFamily, fontWeight: 400 };
function SafetyRoundReminder({ projectName = 'Projektet', intervalLabel = 'Varje vecka', openDeviations = 0, lastRound, ctaUrl = 'https://byggliggaren.com/projekt' }: Props) {
  return <BrandLayout preview={`Dags för skyddsrond – ${projectName}`} hideHeader fontFamily={fontFamily} footerBold={false}>
    <Heading style={{ ...styles.h1, fontFamily, fontWeight: 400, letterSpacing: '0' }}>Dags för skyddsrond</Heading>
    <Text style={text}>Hej!</Text>
    <Text style={text}>Enligt projektets inställning ({intervalLabel.toLowerCase()}) är det dags för skyddsrond på {projectName}.{lastRound ? ` Senaste godkända rond: ${lastRound}.` : ''}</Text>
    {openDeviations > 0 && <Text style={text}>{openDeviations === 1 ? 'En avvikelse' : `${openDeviations} avvikelser`} från tidigare ronder är fortfarande öppna och följer med i nästa rond.</Text>}
    <Text style={text}>Öppna checklistan i mobilen, bocka av punkterna och godkänn protokollet när ni är klara. PDF-protokollet sparas i projektet.</Text>
    <Button href={ctaUrl} style={{ ...styles.button, fontFamily, fontWeight: 400 }}>Starta skyddsronden</Button>
    <Text style={{ ...text, fontSize: '12px', color: '#6b7280' }}>Du får det här mejlet eftersom du är administratör, BAS-U eller skyddsombud i projektet. Påminnelsen ändras under Arbetsmiljö &amp; Entreprenaddagbok → Skyddsrond → Inställningar.</Text>
    <Text style={text}>Vänliga hälsningar<br />Byggliggaren</Text>
  </BrandLayout>;
}
export const template = {
  component: SafetyRoundReminder,
  subject: ({ projectName }: Record<string, unknown>) => `Dags för skyddsrond – ${projectName || 'Byggliggaren'}`,
  displayName: 'Påminnelse om skyddsrond',
  from: 'Byggliggaren <info@byggliggaren.com>',
  previewData: { projectName: 'Exempelprojekt', intervalLabel: 'Varje vecka', openDeviations: 2, lastRound: '2026-11-30' },
} satisfies TemplateEntry;
