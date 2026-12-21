"use client";

import React, { useState, useRef } from "react";
import type { IntakeBrief, Industry, TeamSize } from "@/lib/intakeBrief";
import { DatabaseConnector } from "./DatabaseConnector";
import { CloudFileConnector } from "./CloudFileConnector";
import { DataPrivacyDisclaimer } from "./DataPrivacyDisclaimer";

// ─── Types ─────────────────────────────────────────────────────────────────────

export type { Industry } from "@/lib/intakeBrief";

type Source = { name: string; size: string; content: string; kind: "file" | "db" | "cloud" };

// Compose the original process-note format only at submission. Editing notes
// or removing a source must not leave stale data in the submitted brief.
function sourceBlock({ name, size, kind, content }: Source) {
  if (kind === "db") return `--- DB QUERY: ${name} (${size}) ---\n${content}\n--- END DB QUERY ---`;
  const label = kind === "cloud" ? `${name} (${size})` : name;
  return `--- FILE: ${label} ---\n${content}\n--- END: ${name} ---`;
}

type WizardState = {
  industry: Industry | null;
  subIndustry: string | null;
  size: TeamSize | null;
  problemType: string | null;
  specificAnswers: Record<string, string>;
  context: string;
  uploadedFiles: Source[];
  // Editable seed text shown in the confirmation step. Null = use composed defaults.
  briefOverrides: Partial<IntakeBrief>;
};

// ─── Industry config ────────────────────────────────────────────────────────────

const INDUSTRIES: Array<{ id: Industry; label: string; desc: string }> = [
  { id: "government", label: "Government",  desc: "Public sector, agencies, municipalities" },
  { id: "business",   label: "Business",    desc: "B2B, B2C, startups, enterprises" },
  { id: "education",  label: "Education",   desc: "Schools, universities, EdTech" },
  { id: "healthcare", label: "Healthcare",  desc: "Providers, payers, health tech" },
  { id: "other",      label: "Other",       desc: "Non-profit, research, and more" },
];

const BUSINESS_SUBTYPES: Array<{ id: string; label: string; desc: string }> = [
  { id: "tech-saas",     label: "Technology / SaaS",            desc: "Software, platforms, digital products" },
  { id: "retail",        label: "Retail & E-commerce",           desc: "Product sales, storefronts, marketplaces" },
  { id: "legal",         label: "Professional Services",         desc: "Law firms, consulting, accounting" },
  { id: "manufacturing", label: "Manufacturing & Supply Chain",  desc: "Production, logistics, distribution" },
  { id: "real-estate",   label: "Real Estate & Property",        desc: "Brokerages, property management" },
  { id: "financial",     label: "Financial Services",            desc: "Lending, insurance, fintech" },
  { id: "general-biz",   label: "General Business",              desc: "B2B, B2C, or doesn't fit above" },
];

const OTHER_SUBTYPES: Array<{ id: string; label: string; desc: string }> = [
  { id: "nonprofit",     label: "Non-profit / NGO",              desc: "Mission-driven orgs, charities" },
  { id: "research",      label: "Research / Academia",           desc: "Labs, think tanks, universities" },
  { id: "general",       label: "General / Other",               desc: "Something not listed above" },
];

const SIZES: Array<{ id: TeamSize; label: string; desc: string }> = [
  { id: "solo",    label: "Just me",      desc: "Freelancer or solo operator" },
  { id: "small",   label: "Small team",   desc: "2 – 20 people" },
  { id: "midsize", label: "Mid-size",     desc: "21 – 200 people" },
  { id: "large",   label: "Enterprise",   desc: "200+ people" },
];

// ─── Problem config ─────────────────────────────────────────────────────────────

/**
 * `mapsTo` declares which IntakeBrief field this question's answer
 * routes into. If null, the answer only lands in processNote
 * (legacy behavior). Brief fields supported here are limited to
 * the structured ones the wizard knows how to fill.
 */
type QuestionMapsTo =
  | "volumePerMonth"
  | "currentTooling"
  | "slaText"
  | "priorAttempts"
  | "suspectedStage"
  | null;

type Question = {
  id: string;
  question: string;
  type: "cards" | "text";
  options?: string[];
  placeholder?: string;
  mapsTo?: QuestionMapsTo;
};

type ProblemConfig = {
  id: string;
  label: string;
  desc: string;
  workflowName: string;
  painPoint: string;
  successMetric: string;
  slaConstraint: string;
  stages: string[];
  qualifiedDef: string;
  suspectedStage: string;
  frustration: string;
  questions: Question[];
  /** Which benchmark library category to route to. Falls back to keyword matching if absent. */
  benchmarkCategoryId?: string;
};

// ── Business problems ──────────────────────────────────────────────────────────
const BUSINESS_PROBLEMS: ProblemConfig[] = [
  {
    id: "sales", label: "Sales & Lead Conversion", desc: "Leads not converting, slow follow-up",
    workflowName: "Lead Conversion Pipeline",
    painPoint: "Inbound leads are not converting to booked meetings and follow-up is inconsistent.",
    successMetric: "Increase lead-to-meeting conversion rate and reduce median first response time below SLA",
    slaConstraint: "First follow-up must occur within 4 hours of lead submission",
    stages: ["New Lead", "Contacted", "Qualified", "Meeting Booked", "Closed / Lost"],
    qualifiedDef: "A lead with verified contact information, minimum company size, and expressed interest",
    suspectedStage: "Initial outreach and first follow-up",
    frustration: "Leads go cold before reps follow up with no visibility into which are being ignored",
    questions: [
      { id: "breakdown", question: "Where does the process most often break down?", type: "cards",
        options: ["Initial outreach", "Lead qualification", "Follow-up sequences", "Closing the deal"] },
      { id: "tracking", question: "How does your team currently track leads?", type: "cards",
        options: ["CRM (Salesforce, HubSpot, etc.)", "Spreadsheet", "Email only", "No consistent system"] },
      { id: "response", question: "How long does it typically take to respond to a new lead?", type: "cards",
        options: ["Under 1 hour", "1 – 4 hours", "4 – 24 hours", "Over 24 hours"] },
    ],
  },
  {
    id: "onboarding-customer", label: "Customer Onboarding", desc: "Customers slow to activate, high drop-off",
    workflowName: "Customer Onboarding",
    painPoint: "Customers are taking too long to reach first value and many drop off before completing onboarding.",
    successMetric: "Reduce time-to-first-value and increase onboarding completion rate above 80%",
    slaConstraint: "Customers should complete core onboarding within 14 days of signing",
    stages: ["Account Created", "Kickoff", "Setup", "Training", "First Value", "Fully Active"],
    qualifiedDef: "A customer who has signed a contract and has a confirmed point of contact",
    suspectedStage: "Setup and initial training",
    frustration: "Customers get stuck on setup or go silent after the kickoff call",
    questions: [
      { id: "stuckPoint", question: "Where do customers most often get stuck or drop off?", type: "cards",
        options: ["Account setup / access", "Initial training", "Reaching first value", "Ongoing adoption"] },
      { id: "duration", question: "How long does full onboarding currently take?", type: "cards",
        options: ["Under 1 week", "1 – 4 weeks", "1 – 3 months", "Over 3 months"] },
      { id: "bottleneck", question: "What is the biggest internal bottleneck?", type: "cards",
        options: ["Too many manual handoffs", "Unclear ownership", "No standardized process", "Customer disengagement"] },
    ],
  },
  {
    id: "support", label: "Support & Ticket Resolution", desc: "Slow resolution, SLA misses, repeat issues",
    workflowName: "Support Ticket Resolution",
    painPoint: "Support tickets are taking too long to resolve, SLAs are being missed, and the same issues keep recurring.",
    successMetric: "Hit SLA targets on 90%+ of tickets and reduce repeat contact rate",
    slaConstraint: "P1 issues within 4 hours; P2 within 24 hours",
    stages: ["Submitted", "Triaged", "Assigned", "In Progress", "Escalated", "Resolved", "Closed"],
    qualifiedDef: "A ticket with a confirmed customer ID, issue description, and severity level",
    suspectedStage: "Triage and assignment",
    frustration: "Tickets sit unassigned, agents are unevenly loaded, and customers escalate before work starts",
    questions: [
      { id: "complaint", question: "What is the most common complaint?", type: "cards",
        options: ["Response time is too slow", "Issues keep recurring", "Handoffs between agents are broken", "No visibility into status"] },
      { id: "routing", question: "How are tickets currently routed to agents?", type: "cards",
        options: ["Auto-assignment by rules", "Manual triage by a lead", "First-come-first-served", "Ad hoc / no clear system"] },
      { id: "sla", question: "How often are SLA targets missed?", type: "cards",
        options: ["Rarely (under 10%)", "Sometimes (10 – 30%)", "Frequently (30 – 60%)", "Almost always (over 60%)"] },
    ],
  },
  {
    id: "approvals", label: "Contracts & Approvals", desc: "Deals stalling, slow review cycles",
    workflowName: "Contract Approval Workflow",
    painPoint: "Contracts and approvals are getting stuck in review, slowing deal closures and creating friction.",
    successMetric: "Reduce average contract cycle time and eliminate stalls in the approval chain",
    slaConstraint: "Contracts must be fully executed within 14 days of initial submission",
    stages: ["Draft", "Internal Review", "Legal Review", "Finance Sign-off", "Executive Approval", "Sent to Counterpart", "Executed"],
    qualifiedDef: "A contract with confirmed counterpart details, scope, and commercial terms",
    suspectedStage: "Legal review and executive approval",
    frustration: "Contracts sit in someone's inbox for days with no action and no visibility",
    questions: [
      { id: "stallPoint", question: "Where do approvals most often stall?", type: "cards",
        options: ["Legal review", "Finance sign-off", "Executive approval", "Waiting on the other party"] },
      { id: "stakeholders", question: "How many stakeholders are typically in an approval chain?", type: "cards",
        options: ["2 – 3", "4 – 6", "7 or more", "Varies unpredictably"] },
      { id: "closeTime", question: "What is the average time to close a contract?", type: "cards",
        options: ["Under 1 week", "2 – 4 weeks", "1 – 3 months", "Over 3 months"] },
    ],
  },
  {
    id: "onboarding-employee", label: "HR & Employee Onboarding", desc: "New hires slow to ramp, early attrition",
    workflowName: "Employee Onboarding",
    painPoint: "New employees are taking too long to become productive and early satisfaction scores are low.",
    successMetric: "Reduce time-to-productivity and improve new hire satisfaction at 30/60/90 days",
    slaConstraint: "New hires should complete all onboarding steps within their first 30 days",
    stages: ["Offer Accepted", "Pre-boarding", "Day 1", "First Week", "30-Day Review", "90-Day Review", "Fully Ramped"],
    qualifiedDef: "An employee who has signed an offer letter and has a confirmed start date",
    suspectedStage: "First week and initial training",
    frustration: "New hires are overwhelmed, unclear on expectations, and left without support",
    questions: [
      { id: "complaint", question: "What is the most common new hire complaint?", type: "cards",
        options: ["Information overload", "Unclear expectations or goals", "Tech setup delays", "Lack of manager support"] },
      { id: "rampTime", question: "How long until a new hire is fully productive?", type: "cards",
        options: ["Under 2 weeks", "2 – 4 weeks", "1 – 3 months", "Over 3 months"] },
      { id: "ownership", question: "Who owns the onboarding process?", type: "cards",
        options: ["HR only", "HR + hiring manager jointly", "Dedicated onboarding team", "No clear owner"] },
    ],
  },
  {
    id: "operations", label: "Operations & Fulfillment", desc: "Work getting stuck, missed deadlines",
    workflowName: "Operations Workflow",
    painPoint: "Work items are getting stuck in the pipeline, deadlines are being missed, and throughput is inconsistent.",
    successMetric: "Increase on-time delivery rate and reduce average cycle time per work item",
    slaConstraint: "Work items must progress through each stage within defined time limits",
    stages: ["Intake", "Scoped", "Assigned", "In Progress", "QA / Review", "Delivered", "Closed"],
    qualifiedDef: "A request with a confirmed requester, clear scope, and defined deadline",
    suspectedStage: "Assignment and in-progress execution",
    frustration: "Work piles up with no clear priority and the same bottlenecks keep appearing",
    questions: [
      { id: "stuckStage", question: "Where does work most often get stuck?", type: "cards",
        options: ["Intake and scoping", "Assignment or scheduling", "Execution / in-progress", "QA, review, or approval"] },
      { id: "prioritization", question: "How is work currently prioritized?", type: "cards",
        options: ["SLA-based rules", "First in, first out", "Manager judgment", "Customer pressure / loudest voice"] },
      { id: "onTime", question: "What percentage of work items are delivered on time?", type: "cards",
        options: ["Over 80%", "60 – 80%", "40 – 60%", "Under 40%"] },
    ],
  },
  {
    id: "compliance", label: "Compliance & Reporting", desc: "Missed deadlines, rework, audit risk",
    workflowName: "Compliance Reporting Process",
    painPoint: "Compliance reports are late, contain errors, and require significant rework before submission.",
    successMetric: "Achieve 100% on-time submission with zero material errors",
    slaConstraint: "All compliance reports must be submitted by their regulatory deadlines with no extensions",
    stages: ["Data Collection", "Validation", "Internal Review", "Approval", "Submission", "Confirmation"],
    qualifiedDef: "A report with complete data from all required sources and confirmed regulatory scope",
    suspectedStage: "Data collection and validation",
    frustration: "Data arrives late, errors are caught too late, and there is always a last-minute scramble",
    questions: [
      { id: "reworkCause", question: "What triggers the most rework or errors?", type: "cards",
        options: ["Incomplete or late data", "Inconsistent documentation", "Approval chain delays", "Deadline miscommunication"] },
      { id: "missedDeadlines", question: "How often are deadlines missed or at risk?", type: "cards",
        options: ["Rarely", "Sometimes", "Frequently", "Almost every cycle"] },
      { id: "impact", question: "Who is most impacted when this breaks down?", type: "cards",
        options: ["Leadership / board", "Regulators / auditors", "Customers or clients", "Internal operations"] },
    ],
  },
  {
    id: "other", label: "Something else", desc: "Describe your own workflow",
    workflowName: "Custom Workflow", painPoint: "", successMetric: "", slaConstraint: "",
    stages: ["Start", "In Progress", "Review", "Complete"],
    qualifiedDef: "A qualified work item as defined by the business", suspectedStage: "", frustration: "",
    questions: [
      { id: "workflowDesc", question: "Describe your workflow in one sentence.", type: "text",
        placeholder: "e.g. We process insurance claims from submission through payout..." },
      { id: "successLooks", question: "What does success look like to you?", type: "text",
        placeholder: "e.g. Claims resolved in under 10 days with 95% accuracy..." },
      { id: "bottleneck", question: "Where do you think the biggest bottleneck is?", type: "text",
        placeholder: "e.g. Claims sit in manual review for 3 – 5 days before anyone acts..." },
    ],
  },
];

// ── Government problems ────────────────────────────────────────────────────────
const GOVERNMENT_PROBLEMS: ProblemConfig[] = [
  {
    id: "procurement", label: "Procurement & Contracting", desc: "Bids stalling, slow vendor approval",
    workflowName: "Public Procurement Process",
    painPoint: "Procurement cycles are too long, vendor approvals are backlogged, and the process lacks transparency.",
    successMetric: "Reduce average procurement cycle time and improve vendor response compliance",
    slaConstraint: "Standard procurements must be awarded within 90 days of solicitation",
    stages: ["Requirement Defined", "Solicitation Published", "Bids Received", "Evaluation", "Award", "Contract Signed"],
    qualifiedDef: "A procurement request with a defined requirement, budget approval, and authorized requester",
    suspectedStage: "Bid evaluation and award decision",
    frustration: "Evaluations stall because stakeholders are unresponsive and there is no clear owner at each stage",
    questions: [
      { id: "breakdown", question: "Where does procurement most often get stuck?", type: "cards",
        options: ["Vendor qualification", "Bid evaluation", "Contract negotiation", "Approval and sign-off"] },
      { id: "tracking", question: "How are procurement requests currently managed?", type: "cards",
        options: ["Centralized procurement system", "Spreadsheets and email", "Paper-based process", "No standardized system"] },
      { id: "cycleTime", question: "What is your average procurement cycle time?", type: "cards",
        options: ["Under 30 days", "30 – 90 days", "90 – 180 days", "Over 180 days"] },
    ],
  },
  {
    id: "permitting", label: "Permitting & Licensing", desc: "Applications backlogged, slow approvals",
    workflowName: "Permitting & Licensing Process",
    painPoint: "Permit and license applications are backlogged, review times are unpredictable, and applicants lack visibility.",
    successMetric: "Reduce average application processing time and clear the backlog",
    slaConstraint: "Standard applications should be processed within 30 business days of submission",
    stages: ["Application Submitted", "Completeness Check", "Technical Review", "Decision", "Issued / Denied", "Closed"],
    qualifiedDef: "A complete application with all required documents, fees paid, and a confirmed applicant",
    suspectedStage: "Technical review and decision",
    frustration: "Applications sit in review queues for weeks with no updates to applicants and no clear next action",
    questions: [
      { id: "stall", question: "Where do applications most often stall?", type: "cards",
        options: ["Initial completeness check", "Technical review", "Approval / sign-off", "Notifying the applicant"] },
      { id: "tracking", question: "How are applications currently tracked?", type: "cards",
        options: ["Case management system", "Spreadsheet", "Paper files", "No consistent system"] },
      { id: "cycleTime", question: "What is the average processing time per application?", type: "cards",
        options: ["Under 2 weeks", "2 – 6 weeks", "6 – 12 weeks", "Over 3 months"] },
    ],
  },
  {
    id: "constituent-services", label: "Constituent Services", desc: "Slow case resolution, frustrated residents",
    workflowName: "Constituent Services Workflow",
    painPoint: "Constituent requests and cases are not being resolved in a timely manner and residents lack status visibility.",
    successMetric: "Reduce average case resolution time and increase constituent satisfaction scores",
    slaConstraint: "All constituent inquiries must receive an initial response within 2 business days",
    stages: ["Request Received", "Triaged", "Assigned", "In Progress", "Pending Info", "Resolved", "Closed"],
    qualifiedDef: "A constituent request with a confirmed contact, case type, and assigned jurisdiction",
    suspectedStage: "Triage and assignment",
    frustration: "Cases fall through the cracks, the same resident has to call multiple times, and staff don't know who owns what",
    questions: [
      { id: "requestType", question: "What type of constituent request takes the most time?", type: "cards",
        options: ["Benefits / assistance inquiries", "Complaint resolution", "Service requests (infrastructure, permits)", "Information requests"] },
      { id: "assignment", question: "How are cases currently assigned?", type: "cards",
        options: ["Auto-assignment by case type", "Manual routing by a coordinator", "First-come-first-served", "No clear assignment process"] },
      { id: "responseTime", question: "What is your current average response time?", type: "cards",
        options: ["Same day", "Within 3 business days", "Within 1 week", "Over 1 week"] },
    ],
  },
  {
    ...BUSINESS_PROBLEMS.find((p) => p.id === "compliance")!,
    label: "Compliance & Regulatory Reporting", desc: "Missed filings, audit risk, rework",
  },
  {
    ...BUSINESS_PROBLEMS.find((p) => p.id === "operations")!,
    label: "Internal Operations", desc: "Work getting stuck, service delivery delays",
  },
  { ...BUSINESS_PROBLEMS.find((p) => p.id === "other")! },
];

// ── Education problems ─────────────────────────────────────────────────────────
const EDUCATION_PROBLEMS: ProblemConfig[] = [
  {
    id: "enrollment", label: "Student Enrollment & Admissions", desc: "Applications backlogged, enrollment dropping",
    workflowName: "Student Enrollment Process",
    painPoint: "Prospective students are dropping off during the admissions funnel and enrollment targets are being missed.",
    successMetric: "Increase enrollment yield rate and reduce time from application to enrollment confirmation",
    slaConstraint: "Admissions decisions must be communicated within 4 weeks of complete application",
    stages: ["Inquiry", "Application Started", "Application Complete", "Under Review", "Decision Sent", "Enrolled / Declined"],
    qualifiedDef: "An applicant who has submitted a complete application with all required documents",
    suspectedStage: "Document collection and admissions review",
    frustration: "Applications go incomplete with no follow-up and prospective students choose competitors due to slow communication",
    questions: [
      { id: "dropOff", question: "Where in the funnel do you lose the most prospective students?", type: "cards",
        options: ["Application submission (never finish)", "Document collection", "Admissions review", "Enrollment confirmation"] },
      { id: "tracking", question: "How are applications currently processed?", type: "cards",
        options: ["Dedicated enrollment platform (Slate, etc.)", "Spreadsheet / email", "Paper forms", "Multiple disconnected systems"] },
      { id: "friction", question: "What is the biggest friction point for applicants?", type: "cards",
        options: ["Complex application requirements", "Slow response from admissions", "Document submission confusion", "Unclear next steps"] },
    ],
  },
  {
    id: "student-support", label: "Student Support & Advising", desc: "Students falling through the cracks",
    workflowName: "Student Support Process",
    painPoint: "Students in need are not being identified early enough and support services are not reaching them in time.",
    successMetric: "Reduce early alert response time and improve at-risk student retention rate",
    slaConstraint: "At-risk students should be contacted by an advisor within 2 business days of flagging",
    stages: ["Student Flagged / Self-Refers", "Intake", "Assigned to Advisor", "Support Plan Created", "Follow-up", "Case Closed"],
    qualifiedDef: "A student who has been flagged by an early alert system, instructor, or self-referred for support",
    suspectedStage: "Referral intake and advisor assignment",
    frustration: "Advisors are overloaded, flags sit unactioned, and students disengage before help arrives",
    questions: [
      { id: "gap", question: "Where do students most often fall through the cracks?", type: "cards",
        options: ["Early academic struggles not flagged", "Financial aid issues escalating", "Mental health / personal concerns", "Career or course planning gaps"] },
      { id: "tracking", question: "How are student support cases currently tracked?", type: "cards",
        options: ["Student information system (Banner, etc.)", "Advisor spreadsheets", "Email only", "No consistent tracking"] },
      { id: "barrier", question: "What is the biggest barrier to students getting help?", type: "cards",
        options: ["Long wait times for appointments", "Unclear who to contact", "Limited advisor availability", "Students don't know support exists"] },
    ],
  },
  {
    id: "faculty-onboarding", label: "Faculty & Staff Onboarding", desc: "New hires slow to ramp, administrative delays",
    workflowName: "Faculty & Staff Onboarding",
    painPoint: "New faculty and staff are delayed in getting access to systems and support, slowing their ability to contribute.",
    successMetric: "Reduce time-to-operational for new faculty and improve first-semester satisfaction scores",
    slaConstraint: "New hires should have all system access and required training completed before their first day of instruction",
    stages: ["Offer Accepted", "Paperwork / Compliance", "IT Access Provisioned", "Orientation", "Department Integration", "Fully Active"],
    qualifiedDef: "A new hire who has completed HR paperwork and has a confirmed start date",
    suspectedStage: "IT provisioning and orientation",
    frustration: "New faculty show up on day one without system access, unclear on expectations, and unsupported",
    questions: [
      { id: "complaint", question: "What is the most common new hire complaint?", type: "cards",
        options: ["IT and system access delays", "Unclear expectations and policies", "Administrative paperwork burden", "Lack of departmental support"] },
      { id: "rampTime", question: "How long until new faculty are fully operational?", type: "cards",
        options: ["Before start date", "First week", "First month", "Over a semester"] },
      { id: "ownership", question: "Who owns the onboarding process?", type: "cards",
        options: ["HR only", "Department + HR jointly", "Department chair alone", "No clear owner"] },
    ],
  },
  {
    id: "accreditation", label: "Accreditation & Compliance", desc: "Reporting overwhelming, audit risk",
    workflowName: "Accreditation & Compliance Reporting",
    painPoint: "Accreditation and compliance reporting is consuming excessive staff time, producing errors, and creating audit risk.",
    successMetric: "Submit all required reports on time with zero material findings from accreditors",
    slaConstraint: "All accreditation documentation must be submitted 30 days before review deadlines",
    stages: ["Data Request Sent", "Data Collection", "Validation", "Internal Review", "Approval", "Submitted", "Confirmed"],
    qualifiedDef: "A report with complete data from all required departments and validated against the standard",
    suspectedStage: "Data collection across departments",
    frustration: "Departments submit data late or in the wrong format, requiring multiple rounds of correction under deadline pressure",
    questions: [
      { id: "bottleneck", question: "What causes the most delays in your reporting process?", type: "cards",
        options: ["Departments submitting data late", "Inconsistent data formats", "Internal review and approval delays", "Unclear ownership of sections"] },
      { id: "frequency", question: "How often do you miss or nearly miss a reporting deadline?", type: "cards",
        options: ["Never", "Occasionally", "Most cycles", "Every cycle"] },
      { id: "coordination", question: "How many departments or units contribute data to your reports?", type: "cards",
        options: ["1 – 3", "4 – 8", "9 – 15", "Over 15"] },
    ],
  },
  {
    ...BUSINESS_PROBLEMS.find((p) => p.id === "operations")!,
    label: "Administrative Operations", desc: "Requests stalling, processes unclear",
  },
  { ...BUSINESS_PROBLEMS.find((p) => p.id === "other")! },
];

// ── Healthcare problems ────────────────────────────────────────────────────────
const HEALTHCARE_PROBLEMS: ProblemConfig[] = [
  {
    id: "patient-intake", label: "Patient Intake & Access", desc: "Long waits, scheduling friction",
    workflowName: "Patient Intake & Scheduling",
    painPoint: "New patients face long wait times and scheduling friction, reducing access to care and damaging patient satisfaction.",
    successMetric: "Reduce new patient wait time and increase scheduling completion rate",
    slaConstraint: "New patient appointments should be scheduled within 14 days of initial contact",
    stages: ["Patient Contacts Practice", "Insurance Verified", "Intake Forms Sent", "Forms Completed", "Appointment Scheduled", "Visit Completed"],
    qualifiedDef: "A patient with verified insurance, completed intake forms, and a confirmed care need",
    suspectedStage: "Insurance verification and intake form completion",
    frustration: "Patients call multiple times, intake forms are returned incomplete, and the scheduling team is constantly chasing information",
    questions: [
      { id: "breakdown", question: "Where does intake most often break down?", type: "cards",
        options: ["Scheduling availability", "Insurance verification delays", "Intake paperwork completion", "Day-of check-in issues"] },
      { id: "complaint", question: "What is the most common patient complaint?", type: "cards",
        options: ["Wait times are too long", "Difficulty getting an appointment", "Too much paperwork", "Communication gaps"] },
      { id: "waitTime", question: "What is your average wait time for a new patient appointment?", type: "cards",
        options: ["Same week", "1 – 2 weeks", "2 – 4 weeks", "Over 4 weeks"] },
    ],
  },
  {
    id: "prior-auth", label: "Prior Authorization", desc: "Delays, denials, administrative burden",
    workflowName: "Prior Authorization Process",
    painPoint: "Prior authorization requests are creating delays in patient care and consuming excessive staff time on submissions and appeals.",
    successMetric: "Reduce prior auth turnaround time and decrease denial rate",
    slaConstraint: "Urgent prior auth requests must be submitted within 24 hours of clinical determination",
    stages: ["Clinical Determination", "Auth Request Submitted", "Payer Review", "Decision Received", "Appeals (if denied)", "Care Authorized"],
    qualifiedDef: "A prior auth request with completed clinical documentation and confirmed patient eligibility",
    suspectedStage: "Payer review and initial decision",
    frustration: "Denials arrive with no clear reason, appeals take weeks, and staff spend hours on the phone with payers",
    questions: [
      { id: "authType", question: "Which types of auth requests are most frequently delayed?", type: "cards",
        options: ["Specialty medications", "Imaging / diagnostics", "Procedures and surgery", "Specialist referrals"] },
      { id: "turnaround", question: "What is your average prior auth turnaround time?", type: "cards",
        options: ["Under 2 days", "2 – 5 days", "1 – 2 weeks", "Over 2 weeks"] },
      { id: "denialCause", question: "What causes the most denials or delays?", type: "cards",
        options: ["Missing clinical documentation", "Incorrect coding", "Payer-specific criteria gaps", "Staff capacity constraints"] },
    ],
  },
  {
    id: "claims", label: "Claims & Billing", desc: "High denial rate, slow AR resolution",
    workflowName: "Claims & Revenue Cycle",
    painPoint: "Claim denials are high, AR is aging, and rework is consuming billing staff capacity.",
    successMetric: "Increase first-pass claim acceptance rate above 95% and reduce AR over 90 days",
    slaConstraint: "Claims must be submitted within 48 hours of service and denials worked within 5 business days",
    stages: ["Service Rendered", "Coded", "Claim Submitted", "Payer Adjudication", "Payment Posted / Denial", "Appeals", "Closed"],
    qualifiedDef: "A claim with a confirmed service date, accurate coding, and verified patient insurance",
    suspectedStage: "Coding and initial claim submission",
    frustration: "The same denial reasons keep appearing, rework cycles are long, and aging AR is building up with no clear owner",
    questions: [
      { id: "denialReason", question: "What is your most common reason for claim denial?", type: "cards",
        options: ["Missing or incomplete documentation", "Coding errors (wrong code / modifier)", "Eligibility or authorization issues", "Timely filing violations"] },
      { id: "firstPass", question: "What is your current first-pass claim acceptance rate?", type: "cards",
        options: ["Over 95%", "90 – 95%", "80 – 90%", "Under 80%"] },
      { id: "arResolution", question: "How long does AR resolution typically take?", type: "cards",
        options: ["Under 30 days", "30 – 60 days", "60 – 90 days", "Over 90 days"] },
    ],
  },
  {
    id: "staff-onboarding", label: "Staff Onboarding & Credentialing", desc: "New hires delayed, credentialing backlog",
    workflowName: "Clinical Staff Onboarding & Credentialing",
    painPoint: "New clinical staff are delayed in starting due to credentialing bottlenecks and incomplete onboarding processes.",
    successMetric: "Reduce time from hire to fully credentialed and reduce onboarding-related delays",
    slaConstraint: "Credentialing should be completed within 60 days of hire for new clinical staff",
    stages: ["Offer Accepted", "Credentialing Started", "Background / Verification", "Privileges Granted", "Orientation", "Fully Active"],
    qualifiedDef: "A new hire with a signed offer letter and all required credentialing documents submitted",
    suspectedStage: "Credentialing verification and privileges",
    frustration: "Credentialing takes months longer than expected, new staff can't see patients, and revenue is being lost",
    questions: [
      { id: "delay", question: "What causes the most delays in onboarding new clinical staff?", type: "cards",
        options: ["Credentialing verification", "Background check delays", "IT system access provisioning", "Training and orientation scheduling"] },
      { id: "credentialTime", question: "How long does credentialing currently take on average?", type: "cards",
        options: ["Under 30 days", "30 – 60 days", "60 – 90 days", "Over 90 days"] },
      { id: "ownership", question: "Who owns the credentialing process?", type: "cards",
        options: ["Dedicated credentialing team", "HR only", "Department head", "Shared / no clear owner"] },
    ],
  },
  {
    id: "healthcare-compliance", label: "Compliance & Documentation", desc: "HIPAA, audit risk, documentation gaps",
    workflowName: "Healthcare Compliance & Documentation",
    painPoint: "Compliance documentation is incomplete, audit preparation is reactive, and documentation gaps are creating risk.",
    successMetric: "Achieve zero documentation deficiencies in audits and reduce compliance rework rate",
    slaConstraint: "All required compliance documentation must be updated within 48 hours of a triggering event",
    stages: ["Policy Update / Trigger", "Documentation Updated", "Review", "Sign-off", "Training Completed", "Confirmed Compliant"],
    qualifiedDef: "A compliance item with a confirmed regulatory requirement, assigned owner, and due date",
    suspectedStage: "Documentation update and staff training",
    frustration: "Documentation is updated reactively after incidents, staff training lags policy changes, and audits reveal gaps",
    questions: [
      { id: "riskArea", question: "What is your highest compliance risk area?", type: "cards",
        options: ["HIPAA / privacy documentation", "Clinical documentation completeness", "Staff training and policy acknowledgment", "Third-party vendor compliance"] },
      { id: "auditPrep", question: "How do you typically prepare for audits?", type: "cards",
        options: ["Ongoing continuous compliance program", "Quarterly compliance reviews", "Reactive / audit-driven only", "No formal process"] },
      { id: "docGaps", question: "How often are documentation gaps discovered?", type: "cards",
        options: ["Rarely, caught proactively", "During scheduled reviews", "During audits only", "After incidents"] },
    ],
  },
  { ...BUSINESS_PROBLEMS.find((p) => p.id === "other")! },
];

// ── Problem map by industry ────────────────────────────────────────────────────
const PROBLEMS_BY_INDUSTRY: Record<Industry, ProblemConfig[]> = {
  government: GOVERNMENT_PROBLEMS,
  business:   BUSINESS_PROBLEMS,
  education:  EDUCATION_PROBLEMS,
  healthcare: HEALTHCARE_PROBLEMS,
  other:      BUSINESS_PROBLEMS,
};

// ── Problem id → benchmark category id ────────────────────────────────────────
// Centralized so we don't have to thread benchmarkCategoryId through every
// problem config. Anything unmapped falls back to keyword matching.
const PROBLEM_BENCHMARK_MAP: Record<string, string> = {
  // Business
  sales: "sales-lead-conversion",
  "onboarding-customer": "customer-onboarding",
  support: "support-ticket-resolution",
  approvals: "contracts-approvals",
  "onboarding-employee": "employee-onboarding",
  operations: "operations-fulfillment",
  compliance: "compliance-reporting",
  // Government
  procurement: "contracts-approvals",
  permitting: "permitting",
  // Education
  enrollment: "student-enrollment",
  accreditation: "compliance-reporting",
  // Healthcare
  "patient-intake": "patient-intake",
  "prior-auth": "claims-billing",
  claims: "claims-billing",
  "staff-onboarding": "employee-onboarding",
  "healthcare-compliance": "compliance-reporting",
};

// ── Heuristic question-id → IntakeBrief field mapping ─────────────────────────
// Today's question ids aren't standardized across problems (e.g. "tracking" vs
// "routing" both describe tooling). Rather than rewrite every ProblemConfig we
// route based on common id patterns. Explicit `mapsTo` on a Question always wins.
function inferMapsTo(questionId: string): QuestionMapsTo {
  const id = questionId.toLowerCase();
  if (
    id === "tracking" ||
    id === "routing" ||
    id === "ownership" ||
    id === "tooling"
  ) {
    return "currentTooling";
  }
  if (
    id === "response" ||
    id === "sla" ||
    id === "turnaround" ||
    id === "closetime" ||
    id === "cycletime" ||
    id === "credentialtime" ||
    id === "ramptime" ||
    id === "duration" ||
    id === "waittime" ||
    id === "arresolution"
  ) {
    return "slaText";
  }
  if (
    id === "ontime" ||
    id === "firstpass" ||
    id === "frequency" ||
    id === "missedDeadlines" ||
    id === "applications" ||
    id === "volume"
  ) {
    return "volumePerMonth";
  }
  return null;
}

// ─── Brief builder ─────────────────────────────────────────────────────────────

export function buildBriefFromWizard(
  industry: Industry,
  subIndustry: string | null,
  size: TeamSize,
  problemType: string,
  specificAnswers: Record<string, string>,
  context: string,
  overrides: Partial<IntakeBrief> = {}
): { brief: IntakeBrief; processNote: string } {
  const allProblems = [...BUSINESS_PROBLEMS, ...GOVERNMENT_PROBLEMS, ...EDUCATION_PROBLEMS, ...HEALTHCARE_PROBLEMS];
  const config = allProblems.find((p) => p.id === problemType) ?? BUSINESS_PROBLEMS.find((p) => p.id === "other")!;
  const industryLabel = INDUSTRIES.find((i) => i.id === industry)?.label ?? industry;
  const allSubtypes = [...BUSINESS_SUBTYPES, ...OTHER_SUBTYPES];
  const subLabel = subIndustry ? allSubtypes.find((s) => s.id === subIndustry)?.label : null;
  const sizeLabel = SIZES.find((s) => s.id === size)?.label ?? size;
  const isOther = problemType === "other";

  const q = config.questions;
  const ans0 = specificAnswers[q[0]?.id] ?? "";
  const ans1 = specificAnswers[q[1]?.id] ?? "";
  const ans2 = specificAnswers[q[2]?.id] ?? "";

  // Route answers to brief fields based on `mapsTo` (explicit) or id heuristic.
  const fieldFromAnswers: Partial<Record<QuestionMapsTo & string, string>> = {};
  for (const question of q) {
    const target = question.mapsTo ?? inferMapsTo(question.id);
    if (!target) continue;
    const ans = specificAnswers[question.id];
    if (!ans) continue;
    if (!fieldFromAnswers[target]) fieldFromAnswers[target] = ans;
  }

  const benchmarkCategoryId =
    config.benchmarkCategoryId ?? PROBLEM_BENCHMARK_MAP[config.id] ?? null;

  const baseBrief: IntakeBrief = {
    businessName: subLabel ? `${subLabel} · ${sizeLabel}` : `${industryLabel} · ${sizeLabel}`,
    workflowName: isOther && ans0 ? ans0 : config.workflowName,
    industry,
    subIndustry: subIndustry,
    teamSize: size,
    painPoint: isOther ? `${ans0}. Goal: ${ans1}` : config.painPoint,
    biggestFrustration: isOther ? ans2 : (ans2 || ans1 || config.frustration),
    successMetric: isOther ? (ans1 || config.successMetric) : config.successMetric,
    slaText: fieldFromAnswers.slaText
      ? `${config.slaConstraint} (Reported: ${fieldFromAnswers.slaText})`
      : config.slaConstraint,
    slaThresholdHours: null,
    currentStages: config.stages,
    qualifiedLeadDefinition: config.qualifiedDef,
    suspectedStage: isOther ? ans2 : (ans0 || config.suspectedStage),
    volumePerMonth: fieldFromAnswers.volumePerMonth ?? "",
    valuePerItem: "",
    currentTooling: fieldFromAnswers.currentTooling ?? "",
    priorAttempts: fieldFromAnswers.priorAttempts ?? "",
    benchmarkCategoryId,
  };

  const brief: IntakeBrief = { ...baseBrief, ...overrides };

  const answerLines = q
    .filter((question) => specificAnswers[question.id])
    .map((question) => `- ${question.question}\n  → ${specificAnswers[question.id]}`);

  const processNote = [
    "INTAKE WIZARD CONTEXT",
    `Industry: ${subLabel ? `${industryLabel} (${subLabel})` : industryLabel}`,
    `Team size: ${sizeLabel}`,
    `Workflow: ${config.workflowName}`,
    "",
    "ASSESSMENT ANSWERS:",
    ...answerLines,
    ...(context.trim() ? ["", "ADDITIONAL CONTEXT:", context.trim()] : []),
  ].join("\n");

  return { brief, processNote };
}

// ─── Main component ────────────────────────────────────────────────────────────

type Props = {
  onComplete: (result: { brief: IntakeBrief; processNote: string }) => void;
  onBack: () => void;
};

export function OnboardingWizard({ onComplete, onBack }: Props) {
  const [step, setStep] = useState(1);
  const [showSubIndustry, setShowSubIndustry] = useState(false);
  const [answers, setAnswers] = useState<WizardState>({
    industry: null,
    subIndustry: null,
    size: null,
    problemType: null,
    specificAnswers: {},
    context: "",
    uploadedFiles: [],
    briefOverrides: {},
  });
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [previewFile, setPreviewFile] = useState<Source | null>(null);

  const [fileError, setFileError] = useState("");
  const [reading, setReading] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const problemList = answers.industry ? PROBLEMS_BY_INDUSTRY[answers.industry] : BUSINESS_PROBLEMS;
  const config = answers.problemType
    ? [...BUSINESS_PROBLEMS, ...GOVERNMENT_PROBLEMS, ...EDUCATION_PROBLEMS, ...HEALTHCARE_PROBLEMS]
        .find((p) => p.id === answers.problemType) ?? null
    : null;

  const allSpecificAnswered =
    config !== null &&
    config.questions.every((q) => !!answers.specificAnswers[q.id]?.trim());

  function selectIndustry(id: Industry) {
    setAnswers((a) => a.industry === id ? a : {
      ...a, industry: id, subIndustry: null, problemType: null, specificAnswers: {}, briefOverrides: {},
    });
    if (id === "other" || id === "business") {
      setShowSubIndustry(true);
    } else {
      setShowSubIndustry(false);
      setStep(2);
    }
  }

  function selectSubIndustry(id: string) {
    setAnswers((a) => ({ ...a, subIndustry: id }));
    setShowSubIndustry(false);
    setStep(2);
  }

  function formatFileSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    setFileError("");
    setReading(true);
    try {
      for (const file of files) {
        const content = await file.text();
        addSource({ name: file.name, size: formatFileSize(file.size), content, kind: "file" });
      }
    } catch {
      setFileError("A file could not be read. Check the files listed below and try again.");
    } finally {
      setReading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  function addSource(source: Source) {
    setAnswers((a) => ({ ...a, uploadedFiles: [...a.uploadedFiles, source] }));
  }

  function handleStart() {
    if (!answers.industry || !answers.size || !answers.problemType) return;
    onComplete(
      buildBriefFromWizard(
        answers.industry,
        answers.subIndustry,
        answers.size,
        answers.problemType,
        answers.specificAnswers,
        [answers.context.trim(), ...answers.uploadedFiles.map(sourceBlock)].filter(Boolean).join("\n\n"),
        answers.briefOverrides
      )
    );
  }

  // Seed brief that drives the confirmation step's editable defaults.
  // Recomputed whenever the user's wizard answers change.
  const seedBrief: IntakeBrief | null =
    answers.industry && answers.size && answers.problemType
      ? buildBriefFromWizard(
          answers.industry,
          answers.subIndustry,
          answers.size,
          answers.problemType,
          answers.specificAnswers,
          answers.context,
          // Important: pass {} (not the user's overrides) so the seed reflects
          // what the wizard composed from their assessment answers.
          {}
        ).brief
      : null;

  // Helper to update a single brief override field.
  function setOverride<K extends keyof IntakeBrief>(field: K, value: IntakeBrief[K]) {
    setAnswers((a) => ({
      ...a,
      briefOverrides: { ...a.briefOverrides, [field]: value },
    }));
  }

  // What the user sees in the confirmation step: their override if present,
  // else the seed (composed from canned + assessment answers).
  function effective<K extends keyof IntakeBrief>(field: K): IntakeBrief[K] | "" {
    if (!seedBrief) return "" as IntakeBrief[K];
    const override = answers.briefOverrides[field];
    return override !== undefined ? (override as IntakeBrief[K]) : seedBrief[field];
  }

  const labels = ["Industry", "Team", "Process", "Details", "Review", "Data"];
  const prompts = [
    showSubIndustry
      ? ["Which field are you in?", "Select the closest match for your work."]
      : ["What kind of organization do you work in?", "Choose a sector to tailor the questions to your work."],
    ["How big is your team?", "Count the people who work on this process."],
    ["Which process needs attention?", "Choose a workflow or describe your own."],
    ["How does the process work today?", config?.label === "Something else" ? "Describe the workflow you want to improve." : config?.label],
    ["Review your brief", "We drafted this from your answers. Adjust the details and targets to match your team."],
    ["Add supporting data", "Files and notes are optional. You can also run the analysis using just your brief."],
  ];
  const [title, description] = prompts[step - 1];

  React.useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [step, showSubIndustry]);

  function handleBack() {
    if (showSubIndustry) setShowSubIndustry(false);
    else if (step === 1) onBack();
    else setStep(step - 1);
  }

  return (
    <div className="intake-wizard">
      <div className="intake-meta">
        <button type="button" onClick={handleBack} className="intake-back">
          <Icon name="back" />{showSubIndustry ? "All industries" : step === 1 ? "Back to home" : "Back"}
        </button>
        <span>Step {step} of {labels.length}</span>
      </div>
      <section className="intake-sheet" aria-labelledby="intake-title">
        <nav aria-label="Assessment progress" className="intake-track">
          {labels.map((label, index) => {
            const number = index + 1;
            const done = number < step;
            return (
              <React.Fragment key={label}>
                {index > 0 && <span aria-hidden="true" className={number <= step ? "is-filled" : ""} />}
                <button
                  type="button"
                  aria-label={`Step ${number}, ${label}${done ? ", completed" : ""}`}
                  aria-current={number === step ? "step" : undefined}
                  disabled={!done}
                  onClick={() => setStep(number)}
                >
                  <span>{done ? <Icon name="check" /> : number}</span>
                  <strong>{label}</strong>
                </button>
              </React.Fragment>
            );
          })}
        </nav>
        <div className="intake-body">
          <div className="intake-heading">
            <h1 id="intake-title" ref={heading} tabIndex={-1}>{title}</h1>
            <p>{description}</p>
          </div>

          {step === 1 && !showSubIndustry && (
            <div className="intake-sectors">
              {INDUSTRIES.map((industry) => (
                <OptionCard key={industry.id} {...industry} icon={industry.id}
                  selected={answers.industry === industry.id} onClick={() => selectIndustry(industry.id)} />
              ))}
            </div>
          )}
          {step === 1 && showSubIndustry && (
            <div className="intake-grid">
              {(answers.industry === "business" ? BUSINESS_SUBTYPES : OTHER_SUBTYPES).map((sub) => (
                <OptionCard key={sub.id} {...sub} selected={answers.subIndustry === sub.id}
                  onClick={() => selectSubIndustry(sub.id)} />
              ))}
            </div>
          )}
          {step === 2 && (
            <div className="intake-grid">
              {SIZES.map((size) => (
                <OptionCard key={size.id} {...size} selected={answers.size === size.id}
                  onClick={() => {
                    setAnswers((a) => ({ ...a, size: size.id }));
                    setStep(3);
                  }} />
              ))}
            </div>
          )}
          {step === 3 && (
            <div className="intake-grid">
              {problemList.map((problem) => (
                <OptionCard key={problem.id} label={problem.label} desc={problem.desc}
                  selected={answers.problemType === problem.id}
                  onClick={() => {
                    setAnswers((a) => a.problemType === problem.id ? a : {
                      ...a, problemType: problem.id, specificAnswers: {}, briefOverrides: {},
                    });
                    setStep(4);
                  }} />
              ))}
            </div>
          )}
          {step === 4 && config && (
            <div className="intake-questions">
              {config.questions.map((q) => {
                const answer = answers.specificAnswers[q.id] ?? "";
                const update = (value: string) => setAnswers((a) => ({
                  ...a, specificAnswers: { ...a.specificAnswers, [q.id]: value },
                }));
                return (
                  <fieldset key={q.id}>
                    <legend>{q.question}</legend>
                    {q.type === "cards" && q.options ? (
                      <div className="intake-grid">
                        {q.options.map((option) => (
                          <label key={option} className="intake-answer">
                            <input type="radio" name={q.id} checked={answer === option} onChange={() => update(option)} />
                            {option}
                          </label>
                        ))}
                      </div>
                    ) : (
                      <textarea aria-label={q.question} value={answer} rows={2} placeholder={q.placeholder}
                        onChange={(e) => update(e.target.value)} className="intake-input" />
                    )}
                  </fieldset>
                );
              })}
            </div>
          )}

          {step === 5 && seedBrief && (
            <div className="intake-grid intake-brief">
              <BriefField
                label="Workflow name"
                value={String(effective("workflowName"))}
                onChange={(v) => setOverride("workflowName", v)}
              />
              <BriefField
                label="Pain point"
                hint="What should happen and what goes wrong?"
                multiline
                value={String(effective("painPoint"))}
                onChange={(v) => setOverride("painPoint", v)}
              />
              <BriefField
                label="Biggest day-to-day frustration"
                hint="Which part frustrates your team most?"
                multiline
                value={String(effective("biggestFrustration"))}
                onChange={(v) => setOverride("biggestFrustration", v)}
              />
              <BriefField
                label="Success metric"
                hint="How will you measure improvement?"
                multiline
                value={String(effective("successMetric"))}
                onChange={(v) => setOverride("successMetric", v)}
              />
              <BriefField
                label="Service level (SLA)"
                hint="What deadline or quality target must you meet?"
                multiline
                value={String(effective("slaText"))}
                onChange={(v) => setOverride("slaText", v)}
              />
              <BriefField
                label="Volume per month"
                hint="How many items do you handle?"
                placeholder="120 leads or 600 tickets"
                value={String(effective("volumePerMonth"))}
                onChange={(v) => setOverride("volumePerMonth", v)}
              />
              <BriefField
                label="Value per item (optional)"
                hint="Estimated revenue for each item."
                placeholder="$8,000 per deal"
                value={String(effective("valuePerItem"))}
                onChange={(v) => setOverride("valuePerItem", v)}
              />
              <BriefField
                label="Current tooling"
                hint="Which tools do you use today?"
                value={String(effective("currentTooling"))}
                onChange={(v) => setOverride("currentTooling", v)}
              />
              <BriefField
                label="Previous attempts (optional)"
                hint="What changes have you already tried?"
                multiline
                value={String(effective("priorAttempts"))}
                onChange={(v) => setOverride("priorAttempts", v)}
              />
            </div>
          )}

          {step === 6 && (
            <div className="intake-data">
              <DataPrivacyDisclaimer />
              <label className="intake-upload">
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  disabled={reading}
                  accept=".txt,.md,.csv,.json,.tsv,.log,text/plain,text/markdown,text/csv,application/json"
                  onChange={handleFileUpload}
                  id="wizard-file-upload"
                />
                <Icon name="upload" />
                <span>
                  <strong>{reading ? "Reading files…" : "Drop files here or browse"}</strong>
                  <small>CSV, JSON, TXT, MD, TSV and LOG files</small>
                </span>
              </label>
              {fileError && <p role="alert" className="text-rust-ink">{fileError}</p>}
              <div className="intake-connections">
                <DatabaseConnector
                  disabled={false}
                  onData={(name, content, rows) => addSource({ name, content, size: `${rows} rows`, kind: "db" })}
                />
                <CloudFileConnector
                  disabled={false}
                  onData={(name, content, rows) => addSource({ name, content, size: `${rows} rows`, kind: "cloud" })}
                />
              </div>
              {answers.uploadedFiles.length > 0 && (
                <ul className="intake-files" aria-label="Data sources">
                  {answers.uploadedFiles.map((file, index) => (
                    <li key={index}>
                      <button type="button" onClick={() => setPreviewFile(file)} aria-label={`Preview ${file.name}`}>
                        <Icon name="file" />
                        <span>{file.name}</span>
                        <small>{file.size}</small>
                      </button>
                      <button type="button" aria-label={`Remove ${file.name}`}
                        onClick={() => setAnswers((a) => ({
                          ...a, uploadedFiles: a.uploadedFiles.filter((_, i) => i !== index),
                        }))}>
                        <Icon name="close" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <label className="intake-field">
                <strong>Process notes</strong>
                <textarea className="intake-input" value={answers.context} rows={4}
                  placeholder="Add workflow steps, recent metrics or examples of where work gets stuck."
                  onChange={(e) => {
                    const context = e.target.value;
                    setAnswers((a) => ({ ...a, context }));
                  }} />
              </label>
            </div>
          )}

          {step >= 4 && (
            <div className="intake-actions">
              <button type="button" className="intake-back" onClick={handleBack}>
                <Icon name="back" /> Back
              </button>
              <button type="button" className="intake-next"
                onClick={() => step === 6 ? handleStart() : setStep(step + 1)}
                disabled={(step === 4 && !allSpecificAnswered) || (step === 6 && reading)}>
                {step === 6 ? "Review inputs" : "Continue"} <Icon name="forward" />
              </button>
            </div>
          )}
        </div>
      </section>

      {previewFile && <FilePreview file={previewFile} onClose={() => setPreviewFile(null)} />}
    </div>
  );
}

const paths = {
  back: "M20 12H4m7 7-7-7 7-7",
  forward: "M4 12h16m-7-7 7 7-7 7",
  check: "m5 12 4 4L19 6",
  chevron: "m9 6 6 6-6 6",
  government: "m2 9 10-6 10 6H2Zm2 9h16M2 21h20M5 12v3m5-3v3m4-3v3m5-3v3",
  business: "M4 21V4h11v17m0-12h5v12H3M8 8h3M8 12h3m-3 4h3",
  education: "m2 9 10-5 10 5-10 5L2 9Zm4 3v5q6 5 12 0v-5m4-3v7",
  healthcare: "M9 3h6v6h6v6h-6v6H9v-6H3V9h6Z",
  other: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM17 14v6m-3-3h6",
  upload: "M12 16V3m-5 5 5-5 5 5M4 14v6h16v-6",
  file: "M6 3h8l5 5v13H6zM14 3v6h5M9 13h6m-6 4h4",
  close: "M6 6l12 12m0-12L6 18",
};

function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d={paths[name]} />
    </svg>
  );
}

function OptionCard({ icon, label, desc, selected, onClick }: {
  icon?: Industry; label: string; desc: string; selected: boolean; onClick: () => void;
}) {
  return (
    <button type="button" onClick={onClick} className="intake-choice" aria-pressed={selected}>
      {icon && <span className="intake-symbol"><Icon name={icon} /></span>}
      <span><strong>{label}</strong><small>{desc}</small></span>
      <Icon name={selected ? "check" : "chevron"} />
    </button>
  );
}

function BriefField({ label, hint, value, onChange, multiline, placeholder }: {
  label: string;
  hint?: string;
  value: string;
  onChange: (v: string) => void;
  multiline?: boolean;
  placeholder?: string;
}) {
  return (
    <label className="intake-field">
      <strong>{label}</strong>
      {hint && <small>{hint}</small>}
      {multiline ? (
        <textarea className="intake-input" value={value} placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)} rows={3} />
      ) : (
        <input className="intake-input" type="text" value={value} placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)} />
      )}
    </label>
  );
}

function FilePreview({ file, onClose }: { file: Source; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  React.useEffect(() => { dialog.current?.showModal(); }, []);
  return (
    <dialog className="intake-preview" ref={dialog} onClose={onClose} aria-labelledby="intake-file-name"
      onClick={(e) => { if (e.target === e.currentTarget) dialog.current?.close(); }}>
      <div>
        <header>
          <span>
            <strong id="intake-file-name">{file.name}</strong>
            <small>{file.kind === "db" ? "Database query" : file.kind === "cloud" ? "Cloud file" : "Uploaded file"} · {file.size}</small>
          </span>
          <button type="button" aria-label="Close preview" onClick={() => dialog.current?.close()}><Icon name="close" /></button>
        </header>
        <pre>{file.content || "(empty)"}</pre>
      </div>
    </dialog>
  );
}
