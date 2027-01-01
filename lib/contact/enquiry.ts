// Keep the existing advertised upload formats and 5 MB frontend limit.
// The EmailJS account/template may impose a lower limit; browser checks are not
// server-side content inspection or proof of attachment delivery.
export const CONTACT_ATTACHMENT_MAX_BYTES = 5 * 1024 * 1024;
export const CONTACT_ATTACHMENT_ACCEPT = ".pdf,.doc,.docx,.txt,.jpg,.jpeg,.png";

const ATTACHMENT_MIME_TYPES: Record<string, readonly string[]> = {
  pdf: ["application/pdf"],
  doc: ["application/msword", "application/vnd.ms-word", "application/x-ole-storage"],
  docx: ["application/vnd.openxmlformats-officedocument.wordprocessingml.document", "application/zip"],
  txt: ["text/plain"],
  jpg: ["image/jpeg", "image/pjpeg"],
  jpeg: ["image/jpeg", "image/pjpeg"],
  png: ["image/png"],
};

type Attachment = { name: string; size: number; type: string };

export function validateContactAttachment(file?: Attachment | null): string | null {
  if (!file) return null;
  if (!Number.isFinite(file.size) || file.size <= 0) {
    return "The selected file is empty. Please choose another file.";
  }
  if (file.size > CONTACT_ATTACHMENT_MAX_BYTES) {
    return "The selected file exceeds the 5 MB limit.";
  }
  const extension = file.name.includes(".") ? file.name.split(".").pop()!.toLowerCase() : "";
  if (!Object.prototype.hasOwnProperty.call(ATTACHMENT_MIME_TYPES, extension)) {
    return "Choose a PDF, DOC, DOCX, TXT, JPG or PNG file.";
  }
  // Some browsers do not supply a specific MIME type. In that case, fall back
  // to the allowed extension; known mismatches are rejected.
  const mime = file.type.trim().toLowerCase().split(";")[0];
  if (mime && mime !== "application/octet-stream" && !ATTACHMENT_MIME_TYPES[extension].includes(mime)) {
    return "The selected file type does not match its extension.";
  }
  return null;
}

type ContactFields = {
  user_name: string;
  user_email: string;
  user_phone: string;
  subject: string;
  user_role: string;
  message: string;
};

export function validateContactFields(values: ContactFields): string | null {
  if (!values.user_name.trim()) return "Please enter your full name.";
  if (!values.user_email.trim()) return "Please enter your email address.";
  if (!values.subject.trim()) return "Please enter a subject.";
  if (values.subject.length > 100) return "Please keep your subject within 100 characters.";
  if (!values.user_role.trim()) return "Please select your role.";
  if (!values.message.trim()) return "Please enter a message.";
  if (values.message.length > 1000) return "Please keep your message within 1000 characters.";
  const phone = values.user_phone.trim();
  if (phone && (!/^[0-9\s+()\-]+$/.test(phone) || !/[0-9]/.test(phone))) {
    return "Please enter a valid phone number, or leave it blank.";
  }
  return null;
}

type EmailJsConfig = {
  SERVICE_ID?: string;
  TEMPLATE_ID?: string;
  PUBLIC_KEY?: string;
};
type SendForm<T> = (service: string, template: string, form: T, options: { publicKey: string }) => Promise<{ status: number }>;

export class ContactEmailUnavailableError extends Error {
  constructor() {
    super("Online enquiries are currently unavailable. Please contact us directly.");
    this.name = "ContactEmailUnavailableError";
  }
}

/** Use the existing configured EmailJS form transport with no automatic retry. */
export async function sendConfiguredContactForm<T>(config: EmailJsConfig, form: T, send: SendForm<T>) {
  const service = config.SERVICE_ID?.trim();
  const template = config.TEMPLATE_ID?.trim();
  const publicKey = config.PUBLIC_KEY?.trim();
  if (!service || !template || !publicKey) throw new ContactEmailUnavailableError();

  const response = await send(service, template, form, { publicKey });
  if (response.status !== 200) throw new Error("EmailJS did not confirm the request.");
}

// A synchronous guard, independent of React's asynchronous rendering.
export function createContactSubmissionLock() {
  let busy = false;
  return {
    acquire() {
      if (busy) return false;
      busy = true;
      return true;
    },
    release() {
      busy = false;
    },
  };
}
