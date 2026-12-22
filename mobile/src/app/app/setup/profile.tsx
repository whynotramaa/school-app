import { useState } from "react";
import { View } from "react-native";
import { Image } from "expo-image";
import { photo } from "~/lib/image";
import { ColorField } from "~/features/setup/color-field";
import { pickImage } from "~/lib/files";
import { useAct, useLoad } from "~/lib/query";
import { asFile, type Upload } from "~/lib/rpc";
import { Banner, Button, Card, Page, Press, Section, Text, TextField, useForm } from "~/ui";

type Data = NonNullable<ReturnType<typeof useLoad<"setup.profile">>["data"]>;

export default function Profile() {
  const q = useLoad("setup.profile");
  return <Page q={q} title="School profile">{(d) => <Form d={d} />}</Page>;
}

function Form({ d }: { d: Data }) {
  const p = d.profile;
  const f = useForm({ name: d.name, tagline: p.tagline ?? "", establishedBs: p.establishedBs ? String(p.establishedBs) : "", panNo: p.panNo ?? "", address: p.address ?? "", phone: p.phone ?? "", email: p.email ?? "", website: p.website ?? "", brandColor: p.brandColor });
  const [logo, setLogo] = useState<Upload | null>(null);
  const [signature, setSignature] = useState<Upload | null>(null);
  const save = useAct("setup.saveProfile", { success: "School profile saved", onSuccess: () => { setLogo(null); setSignature(null); } });
  const e = save.errors;
  const ro = !d.canEdit;
  const pick = async (set: (u: Upload) => void) => {
    const [file] = await pickImage();
    if (file) set(file);
  };
  const logoUri = logo?.uri ?? d.logoUrl;
  const signatureUri = signature?.uri ?? d.signatureUrl;
  return (
    <>
      {ro && <Banner tone="info">Only the owner or principal can change the school profile.</Banner>}
      <Section title="Identity" description="How your school appears in the app, on receipts and on report cards.">
        <Card>
          <Press onPress={() => pick(setLogo)} disabled={ro} accessibilityLabel="Change school logo" style={{ alignSelf: "center" }}>
            <View style={{ width: 88, height: 88, borderRadius: 20, overflow: "hidden", alignItems: "center", justifyContent: "center" }}>
              {logoUri ? <Image source={photo(logoUri)} contentFit="contain" style={{ width: 88, height: 88 }} /> : <Text v="headline2" color="textTertiary">{d.name[0]}</Text>}
            </View>
          </Press>
          <TextField label="School name" placeholder="Sunrise Secondary School" {...f.text("name")} error={e.name} editable={!ro} required />
          <TextField label="Motto or tagline" placeholder="Learning for life" {...f.text("tagline")} error={e.tagline} editable={!ro} />
          <View style={{ flexDirection: "row", gap: 12 }}>
            <View style={{ flex: 1 }}><TextField label="Established (BS)" placeholder="2045" keyboardType="number-pad" {...f.text("establishedBs")} error={e.establishedBs} editable={!ro} /></View>
            <View style={{ flex: 1 }}><TextField label="PAN number" placeholder="301234567" keyboardType="number-pad" {...f.text("panNo")} error={e.panNo} editable={!ro} /></View>
          </View>
        </Card>
      </Section>
      <Section title="Contact" description="Printed on receipts and shown to guardians who need to reach the office.">
        <Card>
          <TextField label="Address" icon="pin" placeholder="Ward 4, Jawalakhel, Lalitpur" {...f.text("address")} error={e.address} editable={!ro} />
          <TextField label="Phone" icon="phone" placeholder="01-5550123" keyboardType="phone-pad" {...f.text("phone")} error={e.phone} editable={!ro} />
          <TextField label="Email" icon="mail" placeholder="office@school.edu.np" keyboardType="email-address" autoCapitalize="none" {...f.text("email")} error={e.email} editable={!ro} />
          <TextField label="Website" icon="link" placeholder="https://school.edu.np" keyboardType="url" autoCapitalize="none" {...f.text("website")} error={e.website} editable={!ro} />
        </Card>
      </Section>
      <Section title="Brand and signature" description="Accents for the app and the signature printed on report cards and certificates.">
        <Card>
          <ColorField label="Brand colour" value={f.values.brandColor} onChange={(v) => f.set("brandColor", v)} error={e.brandColor} editable={!ro} />
          <Text v="label2" color="textSecondary">Principal's signature</Text>
          {signatureUri && <Image source={photo(signatureUri)} contentFit="contain" accessibilityLabel="Current signature" style={{ height: 56, borderRadius: 8, backgroundColor: "#fff" }} />}
          {!ro && <Button label={signatureUri ? "Replace signature" : "Upload signature"} variant="secondary" icon="upload" onPress={() => pick(setSignature)} />}
          <Text v="body3" color="textTertiary">A clear PNG on a white background.</Text>
        </Card>
      </Section>
      {!ro && <Button label="Save profile" size="lg" loading={save.pending} onPress={() => save.run({ ...f.values, logo: logo ? asFile(logo) : undefined, signature: signature ? asFile(signature) : undefined })} block />}
    </>
  );
}
