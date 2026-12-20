import { WAITLIST_PATH } from "@alliance/common/waitlist";
import { redirect } from "react-router";

export function loader({ request }: { request: Request }) {
  return redirect(`${WAITLIST_PATH}${new URL(request.url).search}`, 301);
}

export default function WaitlistFormerPathRedirect() {
  return null;
}
