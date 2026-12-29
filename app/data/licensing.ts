/** See the Oldsmar site record, not the separate supportive lodging address.
 * Review the DCF listing and dates on renewal before changing the status. */
export const dcfDirectory = "https://sudprovidersearch.myflfamilies.com/";
export const dcfLicense = "LIC-01059715";

// The public listing identifies the residence by provider, county and telephone.
export const farrDirectory = "https://farr-portal.org/certified-homes?q=Swiss";

export type LicenseStatus = "in-progress" | "active";

export interface LicenseItem {
  authority: string;
  scope: string;
  status: LicenseStatus;
  statusLabel: string;
  dcfRecord: boolean;
  note: string;
}

export const licensing = {
  eyebrow: "Florida licensing",
  heading: "Licensing and scope of care",
  intro:
    "Swiss Behavioral Health LLC is licensed by the Florida Department of Children and Families to provide substance use treatment in Oldsmar. We also address co-occurring mental health concerns as part of substance use treatment.",
  items: [
    {
      authority: "Florida Department of Children and Families (DCF)",
      scope: "Day or Night Treatment, Intensive Outpatient Treatment and Outpatient Treatment",
      status: "active",
      dcfRecord: true,
      statusLabel: "Active · Probationary license",
      note: "The current license term runs from December 4, 2026 through March 3, 2027. Search for Swiss Behavioral Health LLC in Oldsmar to verify this record.",
    },
  ] satisfies LicenseItem[],
  residence: {
    authority: "Florida Association of Recovery Residences (FARR)",
    certification: "FARR Level IV certification",
    description: "Swiss Behavioral Health’s supportive lodging in Safety Harbor is a Level IV certified recovery residence. Clinical treatment takes place separately at our Oldsmar facility.",
  },
  facility: {
    heading: "Facility",
    body: "Clinical care takes place at our Oldsmar facility. Our 14-bed supportive lodging is in Safety Harbor, at a separate location for eligible participants.",
    address: "209 State St E, Oldsmar, FL 34677",
  },
} as const;
