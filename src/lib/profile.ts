import { z } from "zod";

/**
 * Candidate profile used to pre-fill applications.
 * Lives only in the browser (localStorage) and the extension, never sent to our server.
 */
export const ProfileSchema = z.object({
  version: z.literal(1),
  firstName: z.string().max(100),
  lastName: z.string().max(100),
  email: z.string().max(200),
  phone: z.string().max(50),
  city: z.string().max(100),
  country: z.string().max(100),
  linkedin: z.string().max(300),
  github: z.string().max(300),
  website: z.string().max(300),
  currentTitle: z.string().max(150),
  currentCompany: z.string().max(150),
  yearsOfExperience: z.string().max(10),
  desiredSalary: z.string().max(50),
  noticePeriod: z.string().max(100),
  workAuthorization: z.string().max(300),
  needsSponsorship: z.enum(["", "yes", "no"]),
  languages: z.string().max(300),
  skills: z.string().max(2000),
  summary: z.string().max(3000),
  education: z.string().max(3000),
  experience: z.string().max(10000),
  coverLetter: z.string().max(10000),
});
export type Profile = z.infer<typeof ProfileSchema>;

export const EMPTY_PROFILE: Profile = {
  version: 1, firstName: "", lastName: "", email: "", phone: "", city: "", country: "",
  linkedin: "", github: "", website: "", currentTitle: "", currentCompany: "",
  yearsOfExperience: "", desiredSalary: "", noticePeriod: "", workAuthorization: "",
  needsSponsorship: "", languages: "", skills: "", summary: "", education: "",
  experience: "", coverLetter: "",
};

export const PROFILE_STORAGE_KEY = "rj.profile.v1";
