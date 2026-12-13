import type { FormKind, Question } from "@/lib/schemas";

export interface FormTemplate {
  slug: string;
  name: string;
  summary: string;
  kind: FormKind;
  title: string;
  description: string;
  questions: Question[];
}

export const FORM_TEMPLATES: FormTemplate[] = [
  {
    slug: "order",
    name: "Order",
    summary: "Collect item orders, quantities, pickup/delivery dates, and special notes.",
    kind: "form",
    title: "Order Form",
    description: "Place your order below and we will confirm availability shortly.",
    questions: [
      { id: "q_name", type: "short_text", label: "Name", required: true },
      { id: "q_phone", type: "phone", label: "Phone or WhatsApp number", required: true },
      { id: "q_item", type: "short_text", label: "Item", required: true },
      { id: "q_quantity", type: "number", label: "Quantity", required: true },
      { id: "q_date_needed", type: "date", label: "Date needed", required: true },
      { id: "q_notes", type: "long_text", label: "Notes or special requests", required: false },
    ],
  },
  {
    slug: "booking",
    name: "Booking",
    summary: "Take appointment requests with service selection, date, and preferred time slot.",
    kind: "form",
    title: "Booking Request",
    description: "Choose your preferred service, date, and time slot.",
    questions: [
      { id: "q_name", type: "short_text", label: "Name", required: true },
      { id: "q_phone", type: "phone", label: "Phone number", required: true },
      { id: "q_service", type: "short_text", label: "Service", required: true },
      { id: "q_preferred_date", type: "date", label: "Preferred date", required: true },
      {
        id: "q_time_slot",
        type: "single_choice",
        label: "Time slot",
        required: true,
        options: ["Morning (09:00-12:00)", "Afternoon (12:00-16:00)", "Evening (16:00-19:00)"],
      },
      { id: "q_notes", type: "long_text", label: "Notes", required: false },
    ],
  },
  {
    slug: "event-registration",
    name: "Event registration",
    summary: "Sign up attendees with headcount and dietary preferences.",
    kind: "form",
    title: "Event Registration",
    description: "Reserve your spot for our upcoming event.",
    questions: [
      { id: "q_name", type: "short_text", label: "Name", required: true },
      { id: "q_email", type: "email", label: "Email", required: true },
      { id: "q_attending", type: "number", label: "Number attending", required: true },
      {
        id: "q_dietary",
        type: "single_choice",
        label: "Dietary preference",
        required: false,
        options: ["None", "Halal", "Vegetarian", "Vegan", "Other"],
      },
    ],
  },
  {
    slug: "job-application",
    name: "Job application",
    summary: "Gather applicant details, role interest, experience, and portfolio link.",
    kind: "form",
    title: "Job Application",
    description: "Tell us about your background and the role you are applying for.",
    questions: [
      { id: "q_name", type: "short_text", label: "Full name", required: true },
      { id: "q_email", type: "email", label: "Email", required: true },
      { id: "q_role", type: "short_text", label: "Role", required: true },
      { id: "q_experience", type: "long_text", label: "Relevant experience", required: true },
      { id: "q_portfolio", type: "short_text", label: "Portfolio or LinkedIn link", required: false },
    ],
  },
  {
    slug: "complaint",
    name: "Complaint",
    summary: "Capture customer issues clearly with dates and desired resolutions.",
    kind: "form",
    title: "Customer Issue & Complaint",
    description: "We take every issue seriously. Please share what happened so we can resolve it.",
    questions: [
      { id: "q_name", type: "short_text", label: "Name", required: true },
      { id: "q_contact", type: "short_text", label: "Phone or email", required: true },
      { id: "q_what_happened", type: "long_text", label: "What happened?", required: true },
      { id: "q_date", type: "date", label: "Date of incident", required: true },
      { id: "q_solution", type: "long_text", label: "Desired solution", required: false },
    ],
  },
  {
    slug: "quote-request",
    name: "Quote request",
    summary: "Collect project details, budget range, and target deadlines.",
    kind: "form",
    title: "Quote Request",
    description: "Share what you need and we will send an estimate.",
    questions: [
      { id: "q_name", type: "short_text", label: "Name", required: true },
      { id: "q_contact", type: "short_text", label: "Phone or email", required: true },
      { id: "q_job", type: "long_text", label: "Job description", required: true },
      {
        id: "q_budget",
        type: "single_choice",
        label: "Budget range",
        required: true,
        options: ["Under $100", "$100-$500", "$500-$1,500", "Over $1,500"],
      },
      { id: "q_deadline", type: "date", label: "Deadline", required: false },
    ],
  },
  {
    slug: "restaurant-review",
    name: "Restaurant review",
    summary: "Collect dining ratings on food, service, and overall experience.",
    kind: "review",
    title: "How was your visit?",
    description: "Share your quick feedback with us.",
    questions: [
      { id: "q_rating", type: "rating", label: "Overall rating", required: true },
      { id: "q_food", type: "short_text", label: "How was the food?", required: false },
      { id: "q_service", type: "short_text", label: "How was the service?", required: false },
      { id: "q_comment", type: "long_text", label: "Additional comment", required: false },
    ],
  },
  {
    slug: "salon-service-review",
    name: "Salon or service review",
    summary: "Ask clients to rate their appointment and service experience.",
    kind: "review",
    title: "Rate Your Appointment",
    description: "Your feedback helps us improve our service.",
    questions: [
      { id: "q_rating", type: "rating", label: "Overall rating", required: true },
      { id: "q_service_used", type: "short_text", label: "Service used", required: true },
      { id: "q_comment", type: "long_text", label: "Your comment", required: false },
    ],
  },
  {
    slug: "freelancer-testimonial",
    name: "Freelancer testimonial",
    summary: "Gather project ratings, highlights, and areas for improvement.",
    kind: "review",
    title: "Project Feedback & Testimonial",
    description: "Thank you for working together. Please share how the project went.",
    questions: [
      { id: "q_rating", type: "rating", label: "Overall rating", required: true },
      { id: "q_project_type", type: "short_text", label: "Project type", required: true },
      { id: "q_well", type: "long_text", label: "What went well?", required: true },
      { id: "q_improve", type: "long_text", label: "What could improve?", required: false },
    ],
  },
];

export function getTemplateBySlug(slug: string): FormTemplate | undefined {
  return FORM_TEMPLATES.find((t) => t.slug === slug);
}
