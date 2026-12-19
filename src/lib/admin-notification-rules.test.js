import { test, expect } from "bun:test";
import { ADMIN_NOTIFICATION_EMAIL, adminNotificationSubject, shouldNotifyFirstPayment, paidActivationKey } from "./admin-notification-rules";
test("Nicholas är fast mottagare", () => expect(ADMIN_NOTIFICATION_EMAIL).toBe("nicholas.dunnington@gmail.com"));
for (const [brand, name] of [["byggliggaren", "Byggliggaren"], ["pizza", "Pizzaregistret"], ["personalloggen", "Restaurangboken"]]) {
  test(`${name} står i ämnesraden vid betalning`, () => expect(adminNotificationSubject("project_activated", brand)).toBe(`${name} – Projekt aktiverat och betalt`));
}
test("första betalningen ger notis", () => expect(shouldNotifyFirstPayment(106125, 0)).toBe(true));
test("gratisstart räknas inte som betalning", () => expect(shouldNotifyFirstPayment(0, 0)).toBe(false));
test("förnyelse ger inte ny aktiveringsnotis", () => expect(shouldNotifyFirstPayment(106125, 1)).toBe(false));
test("gratisstart har ett separat ämne", () => expect(adminNotificationSubject("project_free_started", "pizza")).toBe("Pizzaregistret – Verksamhet aktiverad – gratismånad"));
test("båda betalhändelserna använder samma nyckel", () => expect(paidActivationKey("live", "sub_123")).toBe("admin-paid-activation-live-sub_123"));
test("Entreprenadkoll står i ämnesraden vid betalning", () => expect(adminNotificationSubject("subscription_paid", "entreprenadkoll")).toBe("Entreprenadkoll – Abonnemang tecknat och betalt"));
test("Entreprenadkolls provperiod kallas inte betalning", () => expect(adminNotificationSubject("subscription_started", "entreprenadkoll")).toBe("Entreprenadkoll – Abonnemang tecknat – provperioden pågår"));
test("Entreprenadkolls registrering namnger sajten", () => expect(adminNotificationSubject("signup", "entreprenadkoll")).toBe("Entreprenadkoll – Ny registrering"));
