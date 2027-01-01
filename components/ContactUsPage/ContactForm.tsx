"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useRef } from "react";
import { MdEmail } from "react-icons/md";
import { FaWhatsapp } from "react-icons/fa";
import { FaPhone } from "react-icons/fa6";
import { IoLocation } from "react-icons/io5";
import { Loader2, CheckCircle, AlertCircle } from "lucide-react";
import emailjs from "@emailjs/browser";
import { EMAILJS_CONFIG } from "@/lib/emailjs-config";
import { CONTACT_MARKETING_TEXT, contactConsentFields } from "@/lib/privacy/contactConsent";
import {
  CONTACT_ATTACHMENT_ACCEPT,
  ContactEmailUnavailableError,
  createContactSubmissionLock,
  sendConfiguredContactForm,
  validateContactAttachment,
  validateContactFields,
} from "@/lib/contact/enquiry";

import { safeConsole } from "@/lib/console";
export default function ContactForm() {
  const [privacyAcknowledged, setPrivacyAcknowledged] = useState(false);
  const [marketingOptIn, setMarketingOptIn] = useState(false);
  const [loading, setLoading] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<
    "idle" | "success" | "error"
  >("idle");
  const [submitMessage, setSubmitMessage] = useState("");
  const [attachmentError, setAttachmentError] = useState<string | null>(null);
  const [hasAttachment, setHasAttachment] = useState(false);
  const submissionLock = useRef(createContactSubmissionLock());

  const formRef = useRef<HTMLFormElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const checkAttachment = (input: HTMLInputElement) => {
    const file = input.files?.[0];
    const error = validateContactAttachment(file);
    setHasAttachment(Boolean(file));
    setAttachmentError(error);
    input.setCustomValidity(error || "");
    return !error;
  };

  const removeAttachment = () => {
    const input = fileRef.current;
    if (input) {
      input.value = "";
      checkAttachment(input);
      input.focus();
    }
  };

  const showError = (message: string) => {
    setSubmitStatus("error");
    setSubmitMessage(message);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!privacyAcknowledged) {
      setSubmitStatus("error");
      setSubmitMessage("Please confirm that you have read the Privacy Policy before submitting.");
      return;
    }

    const form = formRef.current;
    if (!form) {
      showError("Contact form is unavailable. Please contact us directly.");
      return;
    }
    if (fileRef.current && !checkAttachment(fileRef.current)) {
      fileRef.current.reportValidity();
      return;
    }
    if (!form.reportValidity()) return;

    // Read named form controls without changing the actual form EmailJS sends.
    const value = (name: string) => {
      const input = form.elements.namedItem(name);
      return input instanceof HTMLInputElement ||
        input instanceof HTMLTextAreaElement ||
        input instanceof HTMLSelectElement ? input.value : "";
    };
    const validationError = validateContactFields({
      user_name: value("user_name"),
      user_email: value("user_email"),
      user_phone: value("user_phone"),
      subject: value("subject"),
      user_role: value("user_role"),
      message: value("message"),
    });
    if (validationError) {
      showError(validationError);
      return;
    }

    if (!submissionLock.current.acquire()) return;
    setLoading(true);
    setSubmitStatus("idle");
    setSubmitMessage("");

    try {
      // EmailJS serializes the actual form, not a separate FormData instance.
      // Write explicit values (including false) before submission.
      for (const [name, value] of Object.entries(
        contactConsentFields(privacyAcknowledged, marketingOptIn, new Date())
      )) {
        const input = form.elements.namedItem(name);
        if (!(input instanceof HTMLInputElement)) {
          throw new Error("Missing contact consent field: " + name);
        }
        input.value = value;
      }

      await sendConfiguredContactForm(
        EMAILJS_CONFIG,
        form,
        (serviceId, templateId, form, options) =>
          emailjs.sendForm(serviceId, templateId, form, options)
      );

      // A successful provider response confirms the request, not inbox delivery.
      setSubmitStatus("success");
      setSubmitMessage("Your enquiry has been submitted. We'll get back to you soon.");
      form.reset();
      if (fileRef.current) checkAttachment(fileRef.current);
      setPrivacyAcknowledged(false);
      setMarketingOptIn(false);
    } catch (error) {
      // Do not log enquiry contents, attachment names or provider response data.
      safeConsole.error("Contact enquiry submission failed.");
      showError(error instanceof ContactEmailUnavailableError
        ? error.message
        : "Failed to send message. Please try again or contact us directly.");
    } finally {
      submissionLock.current.release();
      setLoading(false);
    }
  };

  return (
    <section id="contact-form" className="bg-white">
      <div className="md:max-w-6xl mx-auto md:px-16 px-4 py-12 bg-white">
        <h2 className="text-3xl md:text-5xl font-extrabold uppercase text-outline text-white text-center pb-12">
          Contact Form
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
          {/* Alternative Contact Info */}
          <div className="space-y-6 text-left">
            <div
              className="w-full max-w-[400px] h-[350px] bg-white rounded-[8px] flex items-center justify-center"
              aria-hidden="true"
            >
              {/* Fixed image container with proper alignment */}
              <Image
                src="/assets/customer-support.png" // Replace with your image path
                alt="Alternative contact visual"
                width={400}
                height={450}
                className="max-w-full h-auto object-contain"
              />
            </div>

            <div className="px-2">
              <h3 className="text-xl font-semibold text-gray-900">
                Alternative Contact Info
              </h3>
              <p className="text-sm text-gray-600">
                You can also reach us directly:
              </p>

              <ul className="mt-6 space-y-3 md:space-y-4 text-[14px]">
                <li className="flex items-center gap-4 sm:gap-6">
                  <IoLocation
                    size={28}
                    className="text-[#011F72] flex-shrink-0"
                  />
                  <span className="text-[1rem] text-black font-medium hover:text-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all duration-300 ease-in-out">
                    3 Cavendish Court, S Parade <br />
                    DN11 2DJ, Doncaster
                  </span>
                </li>
                <li className="flex items-center gap-4 sm:gap-6">
                  <MdEmail size={28} className="text-[#011F72] flex-shrink-0" />
                  <Link
                    href="mailto:info@techedusolution.com"
                    className="text-[1rem] text-black font-medium hover:text-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all duration-300 ease-in-out"
                  >
                    info@techedusolution.com
                  </Link>
                </li>
                <li className="flex items-center gap-4 sm:gap-6">
                  <FaPhone size={28} className="text-gray-700 flex-shrink-0" />
                  <Link
                    href="tel:+447848829768"
                    className="text-[1rem] text-black font-medium hover:text-gray-900 hover:font-bold transition-all duration-300 ease-in-out focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    +44 7848 829768
                  </Link>
                </li>
                <li className="flex items-center gap-4 sm:gap-6">
                  <FaWhatsapp
                    size={28}
                    className="text-green-600 flex-shrink-0"
                  />
                  <Link
                    href="https://wa.me/447848829768"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[1rem] text-black font-medium hover:text-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all duration-300 ease-in-out"
                  >
                    +44 7848 829768
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          {/* Contact Form */}
          <form
            ref={formRef}
            onSubmit={handleSubmit}
            method="post"
            encType="multipart/form-data"
            aria-busy={loading}
            className="space-y-6"
            aria-label="Contact form"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="name"
                  className="block text-sm font-medium text-gray-700"
                >
                  Full Name *
                </label>
                <input
                  type="text"
                  id="name"
                  name="user_name"
                  required
                  placeholder="Enter your full name"
                  className="mt-1 block w-full rounded-[8px] bg-gray-200 border border-gray-300 p-2 shadow-sm focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              <div>
                <label
                  htmlFor="email"
                  className="block text-sm font-medium text-gray-700"
                >
                  Email *
                </label>
                <input
                  type="email"
                  id="email"
                  name="user_email"
                  required
                  placeholder="your.email@example.com"
                  className="mt-1 block w-full rounded-[8px] bg-gray-200 border border-gray-300 p-2 shadow-sm focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              <div>
                <label
                  htmlFor="phone"
                  className="block text-sm font-medium text-gray-700"
                >
                  Phone Number
                </label>
                <input
                  type="tel"
                  id="phone"
                  name="user_phone"
                  placeholder="+44 78 4882 9768"
                  title="Use digits, spaces, +, parentheses or hyphens."
                  className="mt-1 block w-full rounded-[8px] bg-gray-200 border border-gray-300 p-2 shadow-sm focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              <div>
                <label
                  htmlFor="subject"
                  className="block text-sm font-medium text-gray-700"
                >
                  Subject *
                </label>
                <input
                  type="text"
                  id="subject"
                  name="subject"
                  required
                  placeholder="What is this regarding?"
                  maxLength={100}
                  className="mt-1 block w-full rounded-[8px] bg-gray-200 border border-gray-300 p-2 shadow-sm focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="role"
                className="block text-sm font-medium text-gray-700"
              >
                I'm Reaching Out As... *
              </label>
              <select
                id="role"
                name="user_role"
                required
                className="mt-1 block w-full rounded-[8px] bg-gray-200 border border-gray-300 p-2 shadow-sm focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="">Select your role</option>
                <option value="student">Student</option>
                <option value="individual">Individual Tech Professional</option>
                <option value="team">Team Tech Professional</option>
                <option value="institution">Institution</option>
                <option value="recruiter">Recruiter</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="message"
                className="block text-sm font-medium text-gray-700"
              >
                Message *
              </label>
              <textarea
                id="message"
                name="message"
                rows={5}
                required
                placeholder="Please describe your inquiry in detail..."
                maxLength={1000}
                className="mt-1 block w-full rounded-[8px] bg-gray-200 border border-gray-300 p-2 shadow-sm focus:ring-blue-500 focus:border-blue-500"
              ></textarea>
              <p className="mt-1 text-sm text-gray-500">
                Maximum 1000 characters
              </p>
            </div>

            <div>
              <label
                htmlFor="file"
                className="block text-sm font-medium text-gray-700"
              >
                Attach File (Optional)
              </label>
              <input
                type="file"
                id="file"
                ref={fileRef}
                name="user_file"
                accept={CONTACT_ATTACHMENT_ACCEPT}
                onChange={(event) => checkAttachment(event.currentTarget)}
                aria-invalid={Boolean(attachmentError)}
                aria-describedby={attachmentError ? "attachment-help attachment-error" : "attachment-help"}
                className="mt-1 block w-full text-sm text-gray-700 bg-gray-200 file:border file:border-gray-300 file:rounded file:px-4 file:py-2 file:bg-gray-50 hover:file:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <p id="attachment-help" className="mt-1 text-sm text-gray-500">
                Accepted formats: PDF, DOC, DOCX, TXT, JPG, PNG (Max 5MB)
              </p>
              {attachmentError && (
                <p id="attachment-error" role="alert" className="mt-1 text-sm text-red-700">
                  {attachmentError}
                </p>
              )}
              {hasAttachment && (
                <button type="button" onClick={removeAttachment} disabled={loading}
                  className="mt-2 text-sm font-medium text-blue-700 underline disabled:opacity-50">
                  Remove attachment
                </button>
              )}
            </div>

            <input type="hidden" name="privacy_acknowledged" />
            <input type="hidden" name="privacy_acknowledgement_text" />
            <input type="hidden" name="privacy_notice_url" />
            <input type="hidden" name="marketing_opt_in" />
            <input type="hidden" name="marketing_consent_text" />
            <input type="hidden" name="submit_date" />

            <div className="flex items-start gap-2">
              <input
                id="agree"
                name="agree"
                type="checkbox"
                checked={privacyAcknowledged}
                onChange={(e) => setPrivacyAcknowledged(e.target.checked)}
                className="h-4 w-4 text-[#011F72] focus:ring-blue-500 border-gray-300 rounded"
                required
              />
              <label htmlFor="agree" className="text-sm text-gray-700">
                I have read the{" "}
                <Link href="/privacy-policy" target="_blank" rel="noopener noreferrer" className="underline text-[#011F72]">
                  Privacy Policy<span className="sr-only"> (opens in a new tab)</span>
                </Link>{" "}*
              </label>
            </div>

            <div className="flex items-start gap-2">
              <input
                id="marketing-opt-in"
                type="checkbox"
                checked={marketingOptIn}
                onChange={(e) => setMarketingOptIn(e.target.checked)}
                className="h-4 w-4 mt-0.5 text-[#011F72] focus:ring-blue-500 border-gray-300 rounded"
                aria-describedby="marketing-opt-in-description"
              />
              <div>
                <label htmlFor="marketing-opt-in" className="text-sm text-gray-700">
                  {CONTACT_MARKETING_TEXT} (Optional)
                </label>
                <p id="marketing-opt-in-description" className="text-xs text-gray-600 mt-1">
                  You can submit your enquiry without opting in.
                </p>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || !privacyAcknowledged}
              className={`w-full px-6 py-4 text-white font-semibold rounded-[8px] transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                loading || !privacyAcknowledged
                  ? "bg-gray-400 cursor-not-allowed"
                  : "bg-[#0D1140] hover:bg-blue-700 hover:shadow-lg transform hover:-translate-y-0.5"
              }`}
            >
              {loading ? (
                <div className="flex items-center justify-center gap-2">
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Sending Message...
                </div>
              ) : (
                "Send Message →"
              )}
            </button>
            {/* Submit Status Messages */}
            {submitStatus === "success" && (
              <div role="status" className="p-4 bg-green-50 border border-green-200 rounded-[10px] flex items-center gap-3">
                <CheckCircle className="w-5 h-5 text-green-600" />
                <p className="text-green-800 font-medium">{submitMessage}</p>
              </div>
            )}

            {submitStatus === "error" && (
              <div role="alert" className="p-4 bg-red-50 border border-red-200 rounded-[10px] flex items-center gap-3">
                <AlertCircle className="w-5 h-5 text-red-600" />
                <div className="text-red-800 font-medium">
                  <p>{submitMessage}</p>
                  <Link href="mailto:info@techedusolution.com" className="text-sm underline">
                    Email info@techedusolution.com
                  </Link>
                </div>
              </div>
            )}
          </form>
        </div>
      </div>
    </section>
  );
}
