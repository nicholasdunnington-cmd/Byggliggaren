import * as React from "react";
import { Heading, Section, Text } from "@react-email/components";

import { styles } from "./_brand";
import { BrandLayout } from "./_layout";
import { RestaurantLayout, rs } from "./_restaurant";
import { EkMailLayout, es } from "./_entreprenadkoll";
import type { TemplateEntry } from "./registry";
import { ADMIN_NOTIFICATION_EMAIL, adminNotificationSubject, type AdminEvent, type NotificationBrand } from "../admin-notification-rules";

interface AdminNotificationProps {
  event?: AdminEvent;
  siteBrand?: NotificationBrand;
  userEmail?: string;
  userName?: string;
  projectName?: string;
  projectAddress?: string;
  projectCity?: string;
  amountLabel?: string;
  createdAt?: string;
}


const row: React.CSSProperties = {
  fontSize: "15px",
  color: "#0f172a",
  lineHeight: 1.6,
  margin: "0 0 6px",
};



const AdminNotification = ({
  event,
  siteBrand,
  userEmail,
  userName,
  projectName,
  projectAddress,
  projectCity,
  amountLabel,
  createdAt,
}: AdminNotificationProps) => {
  const subject = adminNotificationSubject(event, siteBrand);
  const details = (
    <>
      <Section style={{ margin: "0 0 24px" }}>
        {userName && <Text style={row}>Namn: {userName}</Text>}
        {userEmail && <Text style={row}>E-post: {userEmail}</Text>}
        {projectName && <Text style={row}>Projekt: {projectName}</Text>}
        {projectAddress && <Text style={row}>Adress: {projectAddress}</Text>}
        {projectCity && <Text style={row}>Ort: {projectCity}</Text>}
        {amountLabel && <Text style={row}>Belopp: {amountLabel}</Text>}
        {createdAt && <Text style={row}>Tidpunkt: {createdAt}</Text>}
      </Section>
      <Text style={styles.smallNote}>Automatisk notifiering till administratör.</Text>
    </>
  );
  // Each notice wears the look of the site where it happened, so the inbox shows at a glance which one it concerns.
  if (siteBrand === "entreprenadkoll") {
    return <EkMailLayout preview={subject}><Heading style={es.h1}>{subject}</Heading>{details}</EkMailLayout>;
  }
  if (siteBrand === "personalloggen") {
    return <RestaurantLayout preview={subject}><Heading style={rs.h1}>{subject}</Heading>{details}</RestaurantLayout>;
  }
  return (
    <BrandLayout preview={subject} hideHeader fontFamily="Arial, sans-serif" footerBold={false}>
      <Heading style={{ ...styles.h1, fontFamily: "Arial, sans-serif", fontWeight: 400 }}>{subject}</Heading>
      {details}
    </BrandLayout>
  );
};

export const template = {
  component: AdminNotification,
  subject: (data: Record<string, any>) => adminNotificationSubject(data?.event, data?.siteBrand),
  displayName: "Admin notification (Nicholas)",
  to: ADMIN_NOTIFICATION_EMAIL,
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
