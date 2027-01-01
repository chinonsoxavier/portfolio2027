"use client";

import { useState, type FormEvent } from "react";
import { SITE } from "@/content/site";

export function ContactForm() {
  const [status, setStatus] = useState<string | null>(null);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus(
      `Form delivery is not configured. ${SITE.formEndpoint} — no message was sent.`
    );
  }

  return (
    <form onSubmit={handleSubmit} className="mt-8 grid gap-4 sm:grid-cols-2">
      <div className="grid gap-1.5">
        <label htmlFor="contact-name" className="text-xs font-medium text-[#A78BFA]">
          Name
        </label>
        <input
          id="contact-name"
          name="name"
          type="text"
          required
          autoComplete="name"
          className="min-h-11 rounded-lg border border-[#29263B] bg-[#11111D] px-3 text-sm text-[#F5F3FF] placeholder:text-[#9895A8]"
          placeholder="[INSERT NAME FIELD COPY]"
        />
      </div>
      <div className="grid gap-1.5">
        <label htmlFor="contact-email" className="text-xs font-medium text-[#A78BFA]">
          Email
        </label>
        <input
          id="contact-email"
          name="email"
          type="email"
          required
          autoComplete="email"
          className="min-h-11 rounded-lg border border-[#29263B] bg-[#11111D] px-3 text-sm text-[#F5F3FF] placeholder:text-[#9895A8]"
          placeholder="[INSERT EMAIL FIELD COPY]"
        />
      </div>
      <div className="grid gap-1.5 sm:col-span-2">
        <label htmlFor="contact-message" className="text-xs font-medium text-[#A78BFA]">
          Message
        </label>
        <textarea
          id="contact-message"
          name="message"
          required
          rows={4}
          className="rounded-lg border border-[#29263B] bg-[#11111D] p-3 text-sm text-[#F5F3FF] placeholder:text-[#9895A8]"
          placeholder="[INSERT MESSAGE FIELD COPY]"
        />
      </div>
      <div className="sr-only" aria-hidden="true">
        <label htmlFor="contact-honeypot">Leave this field empty</label>
        <input id="contact-honeypot" name="company" type="text" tabIndex={-1} />
      </div>
      <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
        <button
          type="submit"
          className="min-h-11 rounded-lg bg-[#8B5CF6] px-6 text-sm font-semibold text-[#080810] transition hover:bg-[#A78BFA]"
        >
          Send message
        </button>
        <p className="font-mono text-xs text-[#9895A8]">{SITE.formEndpoint}</p>
      </div>
      {status ? (
        <p
          role="status"
          className="rounded-lg border border-[#8B5CF6]/40 bg-[#11111D] p-3 text-xs text-[#A78BFA] sm:col-span-2"
        >
          {status}
        </p>
      ) : null}
    </form>
  );
}
