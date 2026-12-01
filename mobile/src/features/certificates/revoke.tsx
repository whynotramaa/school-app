import { FormSheet, TextField, useForm } from "~/ui";

export function RevokeSheet({ id, serial, onClose }: { id: string; serial: string; onClose: () => void }) {
  const f = useForm({ reason: "" });
  return (
    <FormSheet open onClose={onClose} danger title={`Revoke ${serial}`} description="The certificate stays in the register. Anyone who scans its QR code sees it is revoked." submitLabel="Revoke" success="Certificate revoked" action="certificates.revokeCertificate" input={() => ({ id, ...f.values })}>
      {(errors) => <TextField label="Reason" {...f.text("reason")} multiline error={errors.reason} required />}
    </FormSheet>
  );
}
