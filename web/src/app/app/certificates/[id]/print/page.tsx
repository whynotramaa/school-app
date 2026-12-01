import { PageBody, PageHeader } from "@/components/kit/page";
import { QrCode } from "@/components/qr-code";
import { formatAd, formatBs } from "@campus/core/bs";
import { certificateParagraphs, KINDS } from "@campus/core/certificates";
import { RECORDS } from "@campus/core/roles";
import { requireSchool } from "@/server/context";
import { loadCertificate } from "../../data";
import { PRINT_CSS } from "../../print-css";
import { PrintButton } from "../../print-button";

const cell = "border border-neutral-500 px-2 py-1.5";

export default async function CertificatePrintPage({ params }: PageProps<"/app/certificates/[id]/print">) {
  const { id } = await params;
  const ctx = await requireSchool(RECORDS);
  const cert = await loadCertificate(ctx, id);
  const { body: b, school, subjects, link, issued } = cert;
  const kind = KINDS[cert.kind];
  const paragraphs = certificateParagraphs(cert.kind, b);

  return (
    <>
      <style>{`@page { size: A4; margin: 0 }${PRINT_CSS}`}</style>
      <div className="rc-hide">
        <PageHeader title={cert.serial} subtitle={kind.label} back={{ href: "/app/certificates", label: "Register" }} actions={<PrintButton label="Print" />} />
      </div>
      <PageBody>
        <article className="rc-sheet relative mx-auto flex min-h-[297mm] w-full max-w-[210mm] flex-col bg-white p-[18mm] text-[15px] leading-7 text-black shadow-[var(--shadow-card)]">
          {cert.revoked && <div className="pointer-events-none absolute inset-0 grid place-items-center text-8xl font-bold tracking-widest text-red-600/20 -rotate-30">REVOKED</div>}
          <header className="flex items-center gap-5 border-b-2 border-black pb-4">
            {school.logoUrl ? <img src={school.logoUrl} alt="" className="size-20 object-contain" /> : <div className="size-20" />}
            <div className="flex-1 text-center">
              <h1 className="font-serif text-3xl font-semibold">{school.name}</h1>
              <p className="text-sm">{school.address}</p>
              <p className="text-xs">{school.contact}</p>
            </div>
            <div className="size-20" />
          </header>

          <div className="mt-6 flex justify-between text-sm">
            <span>No. <strong>{cert.serial}</strong></span>
            <span>Date: <strong>{formatBs(issued)} BS</strong> ({formatAd(issued)})</span>
          </div>

          <h2 className="mt-8 text-center font-serif text-2xl font-semibold uppercase tracking-widest underline underline-offset-8">{kind.title}</h2>

          <div className="mt-10 flex-1 text-justify">
            {cert.kind !== "marksheet" && paragraphs.map((p, i) => <p key={i} className={i ? "mt-4" : undefined}>{p}</p>)}
            {cert.kind === "marksheet" && (
              <>
                <dl className="grid grid-cols-2 gap-x-8 gap-y-1 text-sm">
                  <div className="flex gap-2"><dt className="w-32 font-semibold">Name</dt><dd>{b.studentName}</dd></div>
                  <div className="flex gap-2"><dt className="w-32 font-semibold">Class</dt><dd>{b.grade}</dd></div>
                  <div className="flex gap-2"><dt className="w-32 font-semibold">Admission no.</dt><dd>{b.admissionNo}</dd></div>
                  <div className="flex gap-2"><dt className="w-32 font-semibold">Exam</dt><dd>{b.examName}</dd></div>
                  {b.dobBs && <div className="flex gap-2"><dt className="w-32 font-semibold">Date of birth</dt><dd>{b.dobBs} BS</dd></div>}
                </dl>
                <table className="mt-6 w-full border-collapse text-sm leading-6">
                  <thead>
                    <tr className="bg-neutral-100">
                      <th className={`${cell} text-left`}>Subject</th>
                      <th className={`${cell} text-right`}>Theory</th>
                      <th className={`${cell} text-right`}>Practical</th>
                      <th className={`${cell} text-right`}>Total</th>
                      <th className={`${cell} text-right`}>Full</th>
                      <th className={`${cell} text-center`}>Grade</th>
                      <th className={`${cell} text-right`}>GPA</th>
                    </tr>
                  </thead>
                  <tbody>
                    {subjects.map((s) => (
                      <tr key={s.name}>
                        <td className={cell}>{s.name}</td>
                        <td className={`${cell} text-right`}>{s.theory}</td>
                        <td className={`${cell} text-right`}>{s.practical}</td>
                        <td className={`${cell} text-right`}>{s.total}</td>
                        <td className={`${cell} text-right`}>{s.full}</td>
                        <td className={`${cell} text-center`}>{s.letter}</td>
                        <td className={`${cell} text-right`}>{s.gpa}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="mt-4 text-sm">{paragraphs[0]}</p>
              </>
            )}
          </div>

          <footer className="mt-12 flex items-end justify-between gap-6">
            <div className="flex items-end gap-3">
              <QrCode value={link} label="Verification QR code" className="size-28" />
              <p className="max-w-44 break-all text-[10px] leading-4">Verify at<br />{link}</p>
            </div>
            <div className="w-56 text-center">
              {school.signatureUrl && <img src={school.signatureUrl} alt="" className="mx-auto mb-1 h-16 object-contain" />}
              <div className="border-t border-black pt-1 text-sm">Principal</div>
            </div>
          </footer>
        </article>
      </PageBody>
    </>
  );
}
