import type { Certification, Experience, Project, QAArtifact, Skill, SkillGroup } from "../types";

/** Blank documents for the CMS "new" forms. Plain module (client + server). */

export const shortId = () => Math.random().toString(36).slice(2, 10);

export const emptyProject = (): Project => ({
  id: "",
  slug: "",
  title: "",
  category: "qa",
  status: "draft",
  featured: false,
  order: 0,
  confidential: false,
  summary: "",
  role: "",
  startDate: "",
  technologies: [],
  highlights: [],
  cover: { url: "", alt: "" },
  gallery: [],
  links: [],
  context: "",
  scope: [],
  approach: "",
  outcome: "",
  learnings: "",
  qaArtifacts: [],
});

export const emptyArtifact = (): QAArtifact => ({
  id: shortId(),
  type: "scenario",
  title: "",
  description: "",
  steps: [],
  sanitized: false,
  order: 0,
});

export const emptySkill = (): Skill => ({
  id: shortId(),
  name: "",
  usage: "",
  appliedContext: "",
  value: "",
  experienceLabel: "",
  visible: false,
  order: 0,
});

export const emptySkillGroup = (): SkillGroup => ({ id: "", title: "", description: "", skills: [], order: 0 });

export const emptyExperience = (): Experience => ({
  id: "",
  organization: "",
  role: "",
  type: "work",
  startDate: "",
  description: "",
  highlights: [],
  order: 0,
});

export const emptyCertification = (): Certification => ({
  id: "",
  title: "",
  issuer: "",
  issuedDate: "",
  order: 0,
});
