export type FamilyMembers = {
  id: number;
  name: string;
  role: "adult" | "child";
  hasAccount: boolean;
  managedBy?: string[];
};

export const familyMembers: FamilyMembers[] = [
  {
    id: 1,
    name: "Tom",
    role: "adult",
    hasAccount: true,
  },
  {
    id: 2,
    name: "Mona",
    role: "adult",
    hasAccount: true,
  },
  {
    id: 3,
    name: "Tor",
    role: "adult",
    hasAccount: true,
  },
  {
    id: 4,
    name: "Jayne",
    role: "adult",
    hasAccount: true,
  },
  {
    id: 5,
    name: "Anne",
    role: "adult",
    hasAccount: true,
  },
  {
    id: 6,
    name: "Hallgeir",
    role: "adult",
    hasAccount: true,
  },
  {
    id: 7,
    name: "Charlie",
    role: "adult",
    hasAccount: true,
  },
  {
    id: 8,
    name: "Camilla",
    role: "adult",
    hasAccount: true,
  },
  {
    id: 9,
    name: "Lily",
    role: "child",
    hasAccount: true,
  },
  {
    id: 10,
    name: "Scarlet",
    role: "child",
    hasAccount: true,
  },
  {
    id: 11,
    name: "Heidi",
    role: "child",
    hasAccount: true,
  },
  {
    id: 12,
    name: "Oliver",
    role: "child",
    hasAccount: false,
    managedBy: ["Camilla", "Charlie"],
  },
  {
    id: 13,
    name: "Ragnar",
    role: "child",
    hasAccount: false,
    managedBy: ["Anne", "Hallgeir"],
  },
  {
    id: 14,
    name: "Elsa",
    role: "child",
    hasAccount: false,
    managedBy: ["Anne", "Hallgeir"],
  },
];
