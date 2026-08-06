import * as React from "react";
import { Heading, Section, Text } from "@react-email/components";

import { styles } from "./_brand";
import { BrandLayout } from "./_layout";
import type { TemplateEntry } from "./registry";

interface AdminNotificationProps {
  event?: "signup" | "project_created" | "project_activated";
  userEmail?: string;
  userName?: string;
  projectName?: string;
  projectAddress?: string;
  projectCity?: string;
  amountLabel?: string;
  createdAt?: string;
}

const ADMIN_EMAIL = "nicholas.dunnington@gmail.com";

const row: React.CSSProperties = {
  fontSize: "15px",
  color: "#0f172a",
  lineHeight: 1.6,
  margin: "0 0 6px",
};

function eventTitle(event?: string) {
  if (event === "signup") return "Ny registrering på Byggliggaren";
  if (event === "project_created") return "Nytt projekt skapat";
  if (event === "project_activated") return "Projekt aktiverat och betalt";
  return "Ny händelse på Byggliggaren";
}


const AdminNotification = ({
  event,
  userEmail,
  userName,
  projectName,
  projectAddress,
  projectCity,
  amountLabel,
  createdAt,
}: AdminNotificationProps) => {
  return (
    <BrandLayout preview={eventTitle(event)}>
      <Heading style={styles.h1}>{eventTitle(event)}</Heading>
      <Section style={{ margin: "0 0 24px" }}>
        {userName && <Text style={row}><strong>Namn:</strong> {userName}</Text>}
        {userEmail && <Text style={row}><strong>E-post:</strong> {userEmail}</Text>}
        {projectName && <Text style={row}><strong>Projekt:</strong> {projectName}</Text>}
        {projectAddress && <Text style={row}><strong>Adress:</strong> {projectAddress}</Text>}
        {projectCity && <Text style={row}><strong>Ort:</strong> {projectCity}</Text>}
        {amountLabel && <Text style={row}><strong>Belopp:</strong> {amountLabel}</Text>}
        {createdAt && <Text style={row}><strong>Tidpunkt:</strong> {createdAt}</Text>}
      </Section>

      <Text style={styles.smallNote}>
        Automatisk notifiering till administratör.
      </Text>
    </BrandLayout>
  );
};

export const template = {
  component: AdminNotification,
  subject: (data: Record<string, any>) => eventTitle(data?.event),
  displayName: "Admin notification (Nicholas)",
  to: ADMIN_EMAIL,
  previewData: {
    event: "project_created",
    userEmail: "roger@example.com",
    userName: "Roger Byggare",
    projectName: "Kv. Björken 12",
    projectAddress: "Storgatan 1",
    projectCity: "Falun",
    createdAt: new Date().toISOString(),
  },
} satisfies TemplateEntry;

export default AdminNotification;
