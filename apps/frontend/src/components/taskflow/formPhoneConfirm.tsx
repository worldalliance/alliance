import { useAuth } from "../../lib/AuthContext";
import PhoneConfirm from "../phone/PhoneConfirm";

const confirmFormPhone = (phoneNumber: string) => (
  <PhoneConfirm
    phoneNumber={phoneNumber}
    unconfirmedNote="Confirm your number so we know it’s right."
  />
);

/** What a live flow's phone question offers beneath the number: null for a guest, and for staff acting as the member. */
export function useFormPhoneConfirm() {
  const { isAuthenticated, isImpersonation } = useAuth();
  return isAuthenticated && !isImpersonation ? confirmFormPhone : null;
}
