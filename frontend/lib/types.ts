export type AgeGroup = "adult" | "child" | "baby" | "staff";
export type InvitationKind = "day" | "cake";

export type ProgramItem = {
  time_label: string | null;
  title: string;
  description: string | null;
  for_cake_guests: boolean;
};

export type Site = {
  venue_name: string;
  venue_address: string | null;
  rsvp_deadline: string | null;
  contact: string | null;
  program_is_public: boolean;
  program: ProgramItem[];
};

export type InvitedGuest = {
  id: number;
  name: string;
  age_group: AgeGroup;
  attending: boolean | null;
  allergens: string[];
  allergy_notes: string | null;
};

export type InvitationPage = {
  label: string;
  kind: InvitationKind;
  responded: boolean;
  accepts_answers: boolean;
  guests: InvitedGuest[];
  site: Site;
};

export type Guest = InvitedGuest & {
  invitation_id: number;
  dining_table_id: number | null;
};

export type Invitation = {
  id: number;
  code: string;
  label: string;
  kind: InvitationKind;
  private_note: string | null;
  responded_at: string | null;
  guests: Guest[];
};

export type DiningTable = { id: number; name: string; seats: number };
