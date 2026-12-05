/**
 * The 18 DBC tools and their credit costs — mirrors the Muse prototype.
 * Spend/refund logic lives server-side (see supabase/schema.sql RPC notes);
 * actual AI generation is wired to provider APIs in a later phase.
 */
export interface DbcTool {
  /** Stable slug — used as the toolId for spend/refund server actions. */
  id: string;
  pillar: string;
  name: string;
  credits: number;
  description: string;
}

export const PILLARS = [
  "Videos",
  "Images",
  "Avatars",
  "Contacts",
  "Marketing",
  "Automation",
  "Websites",
] as const;

export const TOOLS: DbcTool[] = [
  { id: "viral-short", pillar: "Videos", name: "Viral Short", credits: 9, description: "A scroll-stopping short-form video from your idea." },
  { id: "explainer-video", pillar: "Videos", name: "Explainer Video", credits: 14, description: "A clear explainer that sells your offer." },
  { id: "course-lesson-video", pillar: "Videos", name: "Course Lesson Video", credits: 18, description: "A polished lesson video for your course." },
  { id: "ai-image", pillar: "Images", name: "AI Image", credits: 2, description: "On-brand images in DBC style — no uncanny stock look." },
  { id: "product-photo-polish", pillar: "Images", name: "Product Photo Polish", credits: 3, description: "Clean, professional product shots from your photos." },
  { id: "cover-thumbnail-pack", pillar: "Images", name: "Cover + Thumbnail Pack", credits: 8, description: "Covers and thumbnails that get the click." },
  { id: "talking-avatar", pillar: "Avatars", name: "Talking Avatar", credits: 15, description: "Your avatar presents your script on camera." },
  { id: "avatar-voiceover", pillar: "Avatars", name: "Avatar Voiceover", credits: 8, description: "Natural voiceover in your avatar's voice." },
  { id: "lead-capture-page", pillar: "Contacts", name: "Lead Capture Page", credits: 10, description: "A page that turns visitors into contacts." },
  { id: "contact-clean-tag", pillar: "Contacts", name: "Contact Clean & Tag", credits: 4, description: "Deduped, tagged, ready-to-email contact lists." },
  { id: "ad-creative-set", pillar: "Marketing", name: "Ad Creative Set", credits: 9, description: "A set of ad creatives ready to test." },
  { id: "30-day-content-calendar", pillar: "Marketing", name: "30-Day Content Calendar", credits: 12, description: "A month of content, planned for your offer." },
  { id: "email-launch-sequence", pillar: "Marketing", name: "Email Launch Sequence", credits: 10, description: "The emails that launch your product." },
  { id: "follow-up-automation", pillar: "Automation", name: "Follow-up Automation", credits: 10, description: "Automatic follow-ups so no lead goes cold." },
  { id: "delivery-workflow", pillar: "Automation", name: "Delivery Workflow", credits: 7, description: "Automatic delivery when a customer buys." },
  { id: "landing-page-build", pillar: "Websites", name: "Landing Page Build", credits: 20, description: "A complete landing page, built for you." },
  { id: "sales-page-copy", pillar: "Websites", name: "Sales Page + Copy", credits: 25, description: "A sales page with copy that converts." },
  { id: "website-copy-audit", pillar: "Websites", name: "Website Copy Audit", credits: 5, description: "A clear audit of what's costing you sales." },
];

export const STEPS = [
  { n: 1, name: "Idea", summary: "Pick a profitable idea you can launch fast." },
  { n: 2, name: "Offer", summary: "Shape it into an offer people want to buy." },
  { n: 3, name: "Product", summary: "Build the digital product itself." },
  { n: 4, name: "Brand", summary: "Name, look and voice that look pro from day one." },
  { n: 5, name: "Funnel", summary: "The pages and emails that turn visitors into buyers." },
  { n: 6, name: "Pricing", summary: "Price it for profit, with tiers that make sense." },
  { n: 7, name: "Launch", summary: "Launch week plan — including finding your first 10 customers." },
] as const;
