"use client";

import { useState } from "react";
import { Banner, Button, Icon, Select, TextField } from "@/campus";
import { BsDateField } from "@/components/kit/fields";
import { useAction } from "@/components/kit/use-action";
import { submitApplication } from "./actions";

type Cycle = { id: string; name: string; intake: "main" | "plus_two"; closes: string };
type Option = { value: string; label: string };

const bi = (en: string, ne: string) => `${en} · ${ne}`;

export function ApplyForm({ slug, cycles, grades, streams }: { slug: string; cycles: Cycle[]; grades: (Option & { plusTwo: boolean })[]; streams: Option[] }) {
  const [cycleId, setCycleId] = useState(cycles[0]?.id ?? "");
  const [number, setNumber] = useState<number | null>(null);
  const { onSubmit, pending, errors } = useAction(submitApplication, { onSuccess: (data) => setNumber(data.number) });
  const cycle = cycles.find((c) => c.id === cycleId);
  const plusTwo = cycle?.intake === "plus_two";
  const gradeOptions = grades.filter((g) => g.plusTwo === plusTwo);

  if (cycles.length === 0) {
    return (
      <div className="cp-card p-6 sm:p-8">
        <h2 className="title2">Applications are closed</h2>
        <p className="body2 mt-2 text-ink-2">
          No admission cycle is open right now. Please check back later or contact the school office. <span lang="ne" className="text-ink-3">अहिले कुनै भर्ना खुला छैन।</span>
        </p>
      </div>
    );
  }

  if (number !== null) {
    return (
      <div className="cp-card flex flex-col items-start gap-6 p-6 sm:p-8">
        <Icon name="check-circle" size={32} className="text-brand-text" />
        <div>
          <h2 className="title2">Application received <span lang="ne" className="text-ink-3">· आवेदन प्राप्त भयो</span></h2>
          <p className="body2 mt-2 text-ink-2">Keep this number. The school office will contact you about the next step.</p>
        </div>
        <p className="moment1 cp-num">{number}</p>
        <Button variant="secondary" onClick={() => setNumber(null)}>Apply for another child</Button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="cp-card flex flex-col gap-6 p-6 sm:p-8">
      <input type="hidden" name="slug" value={slug} />
      <Select
        name="cycleId"
        label={bi("Apply for", "आवेदन गर्ने")}
        value={cycleId}
        onChange={(e) => setCycleId(e.target.value)}
        options={cycles.map((c) => ({ value: c.id, label: `${c.name} (closes ${c.closes})` }))}
        error={errors.cycleId}
      />
      <TextField name="studentName" label={bi("Student's full name", "विद्यार्थीको पूरा नाम")} placeholder="Aarav Sharma" error={errors.studentName} required />
      <div className="grid gap-6 sm:grid-cols-2 sm:gap-5">
        <BsDateField name="dob" label={bi("Date of birth", "जन्म मिति")} error={errors.dob} />
        <Select name="gender" label={bi("Gender", "लिङ्ग")} placeholder="Choose" options={[{ value: "female", label: "Female" }, { value: "male", label: "Male" }, { value: "other", label: "Other" }]} />
      </div>
      <div className="grid gap-6 sm:grid-cols-2 sm:gap-5">
        {gradeOptions.length > 0 && <Select key={`g${cycleId}`} name="gradeId" label={bi("Grade", "कक्षा")} placeholder="Choose" options={gradeOptions} error={errors.gradeId} required={!plusTwo} />}
        {plusTwo && <Select name="streamId" label={bi("Stream", "संकाय")} placeholder="Choose" options={streams} error={errors.streamId} required />}
      </div>
      <TextField name="guardianName" label={bi("Guardian's name", "अभिभावकको नाम")} placeholder="Ramesh Sharma" error={errors.guardianName} required />
      <div className="grid gap-6 sm:grid-cols-2 sm:gap-5">
        <TextField name="guardianPhone" type="tel" icon="phone" label={bi("Mobile", "मोबाइल नम्बर")} placeholder="98XXXXXXXX" error={errors.guardianPhone} required />
        <TextField name="guardianEmail" type="email" icon="mail" label={bi("Email", "इमेल")} placeholder="parent@example.com" hint="We email updates here." error={errors.guardianEmail} />
      </div>
      <TextField name="previousSchool" label={bi("Previous school", "अघिल्लो विद्यालय")} placeholder="Little Angels' School" />
      <TextField name="address" icon="pin" label={bi("Address", "ठेगाना")} placeholder="Ward 4, Jawalakhel, Lalitpur" />
      <Banner tone="info" title="Application fee">
        Online payment by QR opens once the school connects its merchant account. Until then the office will tell you how to pay.
      </Banner>
      <div>
        <Button type="submit" size="lg" loading={pending}>Submit application · आवेदन बुझाउनुहोस्</Button>
      </div>
    </form>
  );
}
