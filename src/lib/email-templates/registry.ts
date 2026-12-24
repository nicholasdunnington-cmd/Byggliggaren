import type { ComponentType } from 'react'
import { template as projectStartReminder } from './project-start-reminder'
import { template as projectStartDayReminder } from './project-start-day-reminder'
import { template as restaurantShiftPublished } from './restaurant-shift-published'
import { template as renewalReminderTemplate } from './renewal-reminder'
import { template as activationReminderTemplate } from './activation-reminder'
import { template as projectActivationReminderTemplate } from './project-activation-reminder'
import { template as adminNotificationTemplate } from './admin-notification'
import { template as outreachSatisfactionTemplate } from './outreach-satisfaction'
import { template as recommendationTemplate } from './recommendation'
import { template as nudgeNewRegistrantTemplate } from './nudge-new-registrant'
import { template as projectReceiptTemplate } from './project-receipt'
import { template as monthlyReceiptTemplate } from './monthly-receipt'
import { template as paymentFailedTemplate } from './payment-failed'
import { template as paymentFailedFinalTemplate } from './payment-failed-final'
import { template as documentShareTemplate } from './document-share'
import { template as fordonsserviceOutreachTemplate } from './fordonsservice-outreach'
import { template as bokioRevenueShareTemplate } from './bokio-revenue-share'
import { template as redovisningsbyraOutreachTemplate } from './redovisningsbyra-outreach'
import { template as bilverkstadOutreachTemplate } from './bilverkstad-outreach'
import { template as bilverkstadReminderTemplate } from './bilverkstad-reminder'
import { template as pizzaFreeStartTemplate } from './pizza-free-start'
import { template as pizzaPaymentReceiptTemplate } from './pizza-payment-receipt'
import { template as loggenFreeStartTemplate } from './loggen-free-start'
import { template as loggenPaymentReceiptTemplate } from './loggen-payment-receipt'
import { template as addonTrialEndingTemplate } from './addon-trial-ending'
import { template as errorAlertTemplate } from './error-alert'
import { template as safetyRoundReminderTemplate } from './safety-round-reminder'
import { template as controlAccessRequestTemplate } from './control-access-request'
import { template as restaurantAppReminderTemplate } from './restaurant-app-reminder'
import { template as ekJobApprovedTemplate } from './ek-job-approved'
import { template as ekCustomerQuoteTemplate } from './ek-customer-quote'
import { template as restaurantStaffWelcomeTemplate } from './restaurant-staff-welcome'



export interface TemplateEntry {
  component: ComponentType<any>
  subject: string | ((data: Record<string, any>) => string)
  displayName?: string
  previewData?: Record<string, any>
  /** Fixed recipient — overrides caller-provided recipientEmail when set. */
  to?: string
  /** Optional From header override, e.g. "Name <info@example.com>". */
  from?: string
}

/**
 * Template registry — maps template names to their React Email components.
 * Import and register new templates here after creating them in this directory.
 */
export const TEMPLATES: Record<string, TemplateEntry> = {
  'project-start-reminder': projectStartReminder,
  'project-start-day-reminder': projectStartDayReminder,
  'restaurant-shift-published': restaurantShiftPublished,
  'renewal-reminder': renewalReminderTemplate,
  'activation-reminder': activationReminderTemplate,
  'project-activation-reminder': projectActivationReminderTemplate,
  'admin-notification': adminNotificationTemplate,
  'error-alert': errorAlertTemplate,
  'safety-round-reminder': safetyRoundReminderTemplate,
  'control-access-request': controlAccessRequestTemplate,
  'outreach-satisfaction': outreachSatisfactionTemplate,
  'recommendation': recommendationTemplate,
  'nudge-new-registrant': nudgeNewRegistrantTemplate,
  'project-receipt': projectReceiptTemplate,
  'monthly-receipt': monthlyReceiptTemplate,
  'addon-trial-ending': addonTrialEndingTemplate,
  'document-share': documentShareTemplate,
  'payment-failed': paymentFailedTemplate,
  'payment-failed-final': paymentFailedFinalTemplate,
  'fordonsservice-outreach': fordonsserviceOutreachTemplate,
  'bokio-revenue-share': bokioRevenueShareTemplate,
  'redovisningsbyra-outreach': redovisningsbyraOutreachTemplate,
  'bilverkstad-outreach': bilverkstadOutreachTemplate,
  'bilverkstad-reminder': bilverkstadReminderTemplate,
  'pizza-free-start': pizzaFreeStartTemplate,
  'pizza-payment-receipt': pizzaPaymentReceiptTemplate,
  'loggen-free-start': loggenFreeStartTemplate,
  'loggen-payment-receipt': loggenPaymentReceiptTemplate,
  'restaurant-app-reminder': restaurantAppReminderTemplate,
  'restaurant-staff-welcome': restaurantStaffWelcomeTemplate,
  'ek-job-approved': ekJobApprovedTemplate,
  'ek-customer-quote': ekCustomerQuoteTemplate,
}
