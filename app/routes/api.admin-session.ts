import { data } from "react-router";
import { getAdminIdentity } from "../lib/auth.server";
import { privateHeaders } from "../lib/security.server";

/** A lightweight session check for protecting in-progress chat replies. */
export async function loader({ request }: { request: Request }) {
  const identity = await getAdminIdentity(request);
  return identity
    ? data({ active: true, userId: identity.id }, { headers: privateHeaders })
    : data({ active: false }, { status: 401, headers: privateHeaders });
}
