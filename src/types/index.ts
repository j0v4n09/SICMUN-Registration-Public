export type UserRole = "admin" | "sponsor" | "delegate";

/** App-facing registration paths (school-pay removed). */
export type RegistrationPath = "independent" | "delegation";

/** DB registration_type values still in use. */
export type RegistrationType = "independent" | "delegation_individual_pay";

export type Conference = "junior" | "high_school";

export type RegistrationStatus =
  | "draft"
  | "pending_payment"
  | "active"
  | "cancelled";

export type PaymentStatus =
  | "pending"
  | "paid"
  | "refunded"
  | "cancelled"
  | "failed";

export type ExperienceLevel = "beginner" | "intermediate" | "advanced";

export type InviteTokenStatus = "active" | "used" | "expired" | "revoked";

export interface Profile {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  preferredName: string | null;
  phone: string | null;
  role: UserRole;
  avatarUrl: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface NavItem {
  title: string;
  href: string;
}

export const ROUTES = {
  home: "/",
  login: "/login",
  signup: "/signup",
  verifyEmail: "/verify-email",
  register: {
    hub: "/register",
    independent: "/register/independent",
    school: "/register/school",
    invite: "/register/invite",
    success: "/register/success",
    cancelled: "/register/cancelled",
  },
  dashboard: {
    delegate: "/dashboard/delegate",
    sponsor: "/dashboard/sponsor",
    admin: "/dashboard/admin",
  },
} as const;

export const PROTECTED_ROUTES = {
  admin: ["/dashboard/admin"],
  sponsor: ["/dashboard/sponsor"],
  delegate: ["/dashboard/delegate"],
  authenticated: [
    "/dashboard",
    "/register/independent",
    "/register/invite",
    "/register/school",
  ],
} as const;
