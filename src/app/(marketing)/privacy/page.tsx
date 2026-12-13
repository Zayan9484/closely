import type { Metadata } from "next";
import Link from "next/link";

import { LegalPage, type LegalSection } from "@/components/marketing/legal-page";

export const metadata: Metadata = { title: "Privacy policy" };

const sections: LegalSection[] = [
  {
    heading: "What we collect",
    body: (
      <ul>
        <li>
          <strong>Account:</strong> your email address, an optional name and your password (stored only as a hash by our
          authentication provider).
        </li>
        <li>
          <strong>Conversations you submit:</strong> the transcript (pasted, read from a transcript file you upload, or transcribed
          from an audio recording you upload), the uploaded file&apos;s name, and the optional conversation name, prospect company
          and deal context you enter.
        </li>
        <li>
          <strong>Audio recordings, briefly:</strong> a recording you upload is stored only until it has been transcribed, then
          deleted (see &ldquo;Keeping and deleting your data&rdquo;). Transcript files are read in your browser; only the text is
          sent to us.
        </li>
        <li>
          <strong>Retell AI calls, if you connect Retell:</strong> a read-only Retell API key you paste in, and the calls you import
          with it: transcript, agent name, start time, length, direction, phone numbers and call status. Importing doesn&apos;t
          analyze anything; you choose which calls to analyze.
        </li>
        <li>
          <strong>Analysis results:</strong> the report generated from each transcript.
        </li>
        <li>
          <strong>Usage and billing records:</strong> how many analyses you used each month, your plan, and your subscription status
          and renewal dates as reported by Paddle. We never receive or store your card number.
        </li>
        <li>
          <strong>Technical logs:</strong> short server log lines (for example an error code or a request id) to keep the service
          running. They don&apos;t contain transcripts, analysis results or payment details.
        </li>
      </ul>
    ),
  },
  {
    heading: "How we use it",
    body: (
      <>
        <p>
          To run your account, analyze the conversations you submit, show you your reports and history, enforce plan limits, and
          take payment through Paddle. We don&apos;t sell your data, share it for advertising, or use your transcripts to train AI
          models.
        </p>
      </>
    ),
  },
  {
    heading: "Who processes your data",
    body: (
      <ul>
        <li>
          <strong>Supabase</strong> stores your account, transcripts, reports and usage records in a database, and uploaded
          recordings in private file storage, both hosted in the Tokyo region, and sends account emails such as sign-up
          confirmation and password reset.
        </li>
        <li>
          <strong>Anthropic (Claude)</strong> processes the transcript and deal context you submit, through its API, to produce the
          analysis (and, for recordings, to label which speaker is the seller and which the customer), and processes your questions
          when you use &ldquo;Ask about this call&rdquo;. Questions and answers in that chat aren&apos;t stored by Closely.
        </li>
        <li>
          <strong>AssemblyAI</strong> transcribes audio recordings you upload, through its EU API (servers in the European Union).
          It fetches the recording from our storage with a link that expires after two hours. Audio processed on its EU servers
          isn&apos;t used to train its models. We delete the transcript at AssemblyAI as soon as we have saved it, and AssemblyAI
          deletes the audio it fetched within 48 hours at most.
        </li>
        <li>
          <strong>Retell AI</strong>, if you connect it, is where your call transcripts come from. Our server reads your call history
          from Retell&apos;s API with the key you gave us. We send Retell nothing but that key.
        </li>
        <li>
          <strong>Paddle</strong> is our merchant of record: it runs checkout, takes payment, handles taxes and invoices, and runs
          the customer portal. Paddle processes your payment details under its own privacy notice.
        </li>
        <li>
          <strong>Vercel</strong> hosts the application.
        </li>
      </ul>
    ),
  },
  {
    heading: "Cookies and local storage",
    body: (
      <p>
        We use only what the app needs: sign-in session cookies, your light or dark theme choice, and the ticks on your &ldquo;Next
        up&rdquo; checklist (kept in your browser only). No analytics or advertising cookies.
      </p>
    ),
  },
  {
    heading: "Keeping and deleting your data",
    body: (
      <>
        <p>
          Your data is kept while your account exists. You can delete any analysis at any time from your history; its transcript
          and report are deleted with it. A small usage record (the month it counted against) remains so plan limits stay correct.
        </p>
        <p>
          Uploaded recordings are kept in private storage that only our server can read, and only until transcription finishes
          or fails, usually a few minutes; then they are deleted. A recording that was uploaded but never submitted for analysis is
          deleted within a day. We keep the transcript, not the audio.
        </p>
        <p>
          A Retell API key is stored encrypted (AES-256-GCM, with a key that exists only on our server), is never shown again,
          and is deleted when you disconnect Retell. When you disconnect, you choose whether the imported calls are kept or deleted;
          reports you already created stay until you delete them.
        </p>
        <p>
          To delete your whole account, contact us (see below) and we&apos;ll delete your account and the data linked to it.
          Paddle keeps its own billing records as the law requires.
        </p>
      </>
    ),
  },
  {
    heading: "Security",
    body: (
      <p>
        Each account can only read its own data (enforced in the database), connections are encrypted, and secret keys stay on the
        server. No system is perfectly secure, so please don&apos;t submit information you aren&apos;t allowed to share.
      </p>
    ),
  },
  {
    heading: "Your choices and contact",
    body: (
      <p>
        You can ask for a copy of your data, a correction, or deletion. A contact email address will be published on this page
        before launch. For payment questions, Paddle&apos;s buyer support can help (see the link in your receipt). See also our{" "}
        <Link href="/terms" className="text-brand-text underline-offset-4 hover:underline">
          terms
        </Link>
        .
      </p>
    ),
  },
];

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy policy"
      intro={
        <p>
          Closely analyzes the sales conversations you submit. This page explains what we store, who processes it and the choices
          you have.
        </p>
      }
      sections={sections}
    />
  );
}
