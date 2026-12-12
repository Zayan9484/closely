/**
 * Synthetic sample conversations.
 *
 * These transcripts are entirely fictional and were written for product
 * demonstration. All people, companies and figures are invented. They must
 * always be labelled as synthetic wherever they appear in the UI and must
 * never be presented as real customer activity.
 */

export type SampleConversation = {
  id: string;
  title: string;
  industry: string;
  scenario: string;
  seller: { name: string; company: string };
  prospect: { name: string; role: string; company: string };
  durationMinutes: number;
  transcript: string;
};

export const sampleConversations: SampleConversation[] = [
  {
    id: "cloud-migration-discovery",
    title: "Cloud migration discovery call",
    industry: "IT & cloud services",
    scenario:
      "A managed cloud provider runs a first discovery call with a regional logistics company whose on-prem servers are near end of life.",
    seller: { name: "Priya Raman", company: "Altitude Cloud Partners" },
    prospect: { name: "Marcus Hale", role: "Head of IT", company: "Kestrel Freight" },
    durationMinutes: 24,
    transcript: `Priya (Altitude Cloud): Thanks for making the time, Marcus. To start, what prompted you to reach out this month?
Marcus (Kestrel Freight): Honestly, our server room. The main host is five years old and our hardware support contract ends in September. If that box goes down, dispatch stops.
Priya (Altitude Cloud): That's a real risk. How often have you had outages so far this year?
Marcus (Kestrel Freight): Two. The last one took our routing system offline for about six hours on a Monday. My operations director still brings it up.
Priya (Altitude Cloud): What did those six hours cost, roughly?
Marcus (Kestrel Freight): We had to call drivers manually. I'd say we lost most of a day of dispatch efficiency. Nobody put a number on it, but it was painful.
Priya (Altitude Cloud): Understood. What does the current environment look like?
Marcus (Kestrel Freight): Around fourteen virtual machines. The routing app, a SQL Server database, file shares, and an old ERP we're stuck with for at least two more years.
Priya (Altitude Cloud): Is anyone else involved in the decision?
Marcus (Kestrel Freight): Our CFO, Dana Ortiz, signs off on anything over twenty thousand. She's going to ask about monthly cost versus just buying new hardware.
Priya (Altitude Cloud): That's a fair comparison. We usually build a three-year cost model that includes hardware refresh, power and support time.
Marcus (Kestrel Freight): That would help. I'll be honest, we also spoke to Stratus Networks last week. Their quote was lower, but they wanted a three-year commitment up front.
Priya (Altitude Cloud): Good to know. Was the commitment a concern for you?
Marcus (Kestrel Freight): A big one. If we're acquired or change the ERP, I don't want to be locked in.
Priya (Altitude Cloud): We can do annual terms. Separately, how are you handling backups today?
Marcus (Kestrel Freight): Nightly backups to a NAS in the same room. I know, I know.
Priya (Altitude Cloud): So if there were a fire or a ransomware event, backups and production would go together.
Marcus (Kestrel Freight): Yes. Our insurer asked about offsite backups in the renewal questionnaire. We said we were working on it.
Priya (Altitude Cloud): When is that renewal?
Marcus (Kestrel Freight): November.
Priya (Altitude Cloud): Okay. What would a successful outcome look like for you by the end of the year?
Marcus (Kestrel Freight): Routing and the database off that old host before September, and something I can show the insurer. If we can do that without my team working weekends, even better.
Priya (Altitude Cloud): That's clear. Next step on my side would be a technical assessment of the fourteen VMs. Could we get thirty minutes with whoever manages the ERP?
Marcus (Kestrel Freight): That's Leo on my team. I can get you time with him next week.
Priya (Altitude Cloud): Great. I'll send a summary today and propose two times for the assessment.
Marcus (Kestrel Freight): Sounds good. Include something I can forward to Dana if you can.`,
  },
  {
    id: "security-readiness-call",
    title: "SOC 2 readiness and penetration testing",
    industry: "Cybersecurity",
    scenario:
      "A security consultancy speaks with a fast-growing fintech startup that needs to pass security reviews from enterprise customers.",
    seller: { name: "Tom Becker", company: "Ironleaf Security" },
    prospect: { name: "Aisha Khan", role: "VP Engineering", company: "Ledgerline" },
    durationMinutes: 31,
    transcript: `Tom (Ironleaf): Aisha, thanks for joining. You mentioned in your email that security reviews are slowing deals down?
Aisha (Ledgerline): Yes. We lost about six weeks on our last enterprise deal because their security team sent a two-hundred-question questionnaire and asked for a SOC 2 report we don't have.
Tom (Ironleaf): Did the deal close in the end?
Aisha (Ledgerline): It did, but our CEO was not happy about the delay. We have two more enterprise prospects in the pipeline right now asking the same thing.
Tom (Ironleaf): Where are you today in terms of controls and documentation?
Aisha (Ledgerline): We have decent engineering practices — code review, SSO, MFA everywhere. But almost nothing is written down as policy. And we've never had a formal penetration test.
Tom (Ironleaf): That's very common at your stage. How big is the engineering team?
Aisha (Ledgerline): Twenty-two engineers, one of whom spends maybe twenty percent of her time on security.
Tom (Ironleaf): Are you considering a compliance automation platform as well?
Aisha (Ledgerline): We have a demo with Vantix next week. Someone told us those tools get you SOC 2 in a month.
Tom (Ironleaf): They can help a lot with evidence collection. The part they don't do is the actual security work, like the pen test and fixing what it finds.
Aisha (Ledgerline): That's fair. My worry with consultants is cost. Last time we got a quote for a pen test it was forty thousand dollars, which felt high for a startup.
Tom (Ironleaf): Scope drives most of that. A focused test on your customer-facing application and API is usually much smaller.
Aisha (Ledgerline): How much smaller?
Tom (Ironleaf): I'd rather scope it properly before I give you a number. How many applications are customer-facing?
Aisha (Ledgerline): One web app, one public API, and a mobile app that's mostly a wrapper.
Tom (Ironleaf): And the timeline? When do those two prospects need answers?
Aisha (Ledgerline): One of them, a bank, wants to start procurement in Q2. If we can show a pen test report and a SOC 2 Type 1 plan by then, I think we're in good shape.
Tom (Ironleaf): Who besides you would approve this?
Aisha (Ledgerline): Our CEO, Daniel. He's on board in principle. He just wants it done once, not redone in a year.
Tom (Ironleaf): Understood. We also offer a fractional security lead arrangement, a few days a month, for teams that don't have a dedicated person.
Aisha (Ledgerline): Interesting. That might actually solve the problem of my engineer being stretched thin. Can you send details on that too?
Tom (Ironleaf): I will. For next steps, could I get access to your architecture diagram so I can scope the pen test?
Aisha (Ledgerline): Yes, I'll share it after this call. Can you get us a proposal before our Vantix demo on Thursday?
Tom (Ironleaf): I'll aim for Wednesday.`,
  },
  {
    id: "agency-website-retainer",
    title: "Website redesign and SEO retainer",
    industry: "Marketing agency",
    scenario:
      "A digital agency follows up with an industrial manufacturer that wants to modernise its website and generate more inbound leads.",
    seller: { name: "Elena Marsh", company: "Brightloom Studio" },
    prospect: { name: "Gareth Doyle", role: "Marketing Manager", company: "Halvorsen Pumps" },
    durationMinutes: 19,
    transcript: `Elena (Brightloom): Gareth, good to speak again. Did you have a chance to look at the audit we sent?
Gareth (Halvorsen): I did. The site speed numbers were embarrassing. I showed the page that took nine seconds to load on mobile to our sales director.
Elena (Brightloom): How did she react?
Gareth (Halvorsen): She said it explains why our distributors keep sending customers PDFs instead of links. She wants it fixed this year.
Elena (Brightloom): That's encouraging. Last time you mentioned inbound leads were down. Is that still the main goal?
Gareth (Halvorsen): Yes. We used to get around forty quote requests a month through the site. Now it's closer to fifteen. Most of our new business comes through trade shows, which are expensive.
Elena (Brightloom): Do you know when the drop started?
Gareth (Halvorsen): Roughly when we moved hosting two years ago. Some product pages disappeared from Google and nobody noticed for months.
Elena (Brightloom): That matches what we saw in the audit — about two hundred product URLs return errors. Redirecting those properly could recover a lot of that traffic.
Gareth (Halvorsen): That would be a quick win. What I'm unsure about is the full redesign. Our budget for this year is around thirty-five thousand, and the proposal was forty-eight.
Elena (Brightloom): Understood. We could phase it: technical SEO fixes and the product catalogue first, then the full redesign next financial year.
Gareth (Halvorsen): That would be easier to get approved. Our finance team prefers smaller, separate purchase orders anyway.
Elena (Brightloom): Is there anyone else we should be talking to?
Gareth (Halvorsen): Our sales director, Ines, has to agree. She mostly cares whether the site makes it easier for distributors to find spec sheets.
Elena (Brightloom): We could add a distributor portal with downloadable spec sheets to phase one.
Gareth (Halvorsen): She would love that. Honestly, we've also had a pitch from Northgate Digital. They were cheaper but they had no manufacturing clients.
Elena (Brightloom): We've worked with two industrial equipment brands. I can share those case studies.
Gareth (Halvorsen): Please do. And can you split the proposal into two phases?
Elena (Brightloom): Yes. I'll send a revised proposal by Friday with phase one under your budget.
Gareth (Halvorsen): Perfect. If Ines signs off, we could start next month.`,
  },
];

export function getSampleConversation(id: string): SampleConversation | undefined {
  return sampleConversations.find((s) => s.id === id);
}
