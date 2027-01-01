// Client-provided metadata for the existing contact form email.
export const CONTACT_MARKETING_TEXT =
  "I would like to receive marketing emails from TechEdu Solution Ltd.";
export const CONTACT_PRIVACY_TEXT = "I have read the Privacy Policy";

export function contactConsentFields(
  privacyAcknowledged: boolean,
  marketingOptIn: boolean,
  submittedAt: Date
) {
  if (!privacyAcknowledged) {
    throw new Error("Privacy acknowledgement is required");
  }

  return {
    privacy_acknowledged: "true",
    privacy_acknowledgement_text: CONTACT_PRIVACY_TEXT,
    privacy_notice_url: "/privacy-policy",
    marketing_opt_in: marketingOptIn ? "true" : "false",
    marketing_consent_text: CONTACT_MARKETING_TEXT,
    submit_date: submittedAt.toISOString(),
  };
}
