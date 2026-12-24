/** See the Oldsmar site record, not the separate supportive lodging address.
 * Review the DCF listing and dates on renewal before changing the status. */
export const dcfDirectory = "https://sudprovidersearch.myflfamilies.com/";
export const dcfLicense = "LIC-01059715";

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
    {
      authority: "Florida Agency for Health Care Administration (AHCA)",
      scope: "AHCA license application",
      status: "in-progress",
      dcfRecord: false,
      statusLabel: "In progress",
      note: "Our AHCA application is in progress. We do not offer standalone mental health treatment.",
    },
  ] satisfies LicenseItem[],
  facility: {
    heading: "Facility",
    body: "Clinical care takes place at our Oldsmar facility. Our 14-bed supportive lodging is in Safety Harbor, at a separate location for eligible participants.",
    address: "209 State St E, Oldsmar, FL 34677",
  },
} as const;