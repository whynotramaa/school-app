import { useEffect, useRef, useState } from "react";
import { Keyboard, Platform, ScrollView, TextInput, View } from "react-native";
import Animated, { FadeIn, FadeInDown, FadeOutDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Arrows, Scatter } from "~/features/auth/doodles";
import { authClient } from "~/lib/auth";
import { queryClient } from "~/lib/query";
import { Button, EASE_OUT, haptic, Press, Text, TextField, themed, useColors } from "~/ui";
import { font } from "~/ui/theme";

const RESEND_SECONDS = 30;

export default function Login() {
  const s = useStyles();
  const c = useColors();
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState<"email" | "code">("email");
  const [pending, setPending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState("");
  const [left, setLeft] = useState(0);
  const [sent, setSent] = useState(false);
  const [focused, setFocused] = useState(false);
  const [kb, setKb] = useState(0);
  const code = useRef<React.ComponentRef<typeof TextInput>>(null);
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const clean = email.trim().toLowerCase();

  useEffect(() => {
    const ios = Platform.OS === "ios";
    const show = Keyboard.addListener(ios ? "keyboardWillShow" : "keyboardDidShow", (e) => setKb(e.endCoordinates.height));
    const hide = Keyboard.addListener(ios ? "keyboardWillHide" : "keyboardDidHide", () => setKb(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  useEffect(() => {
    if (left <= 0) return;
    const t = setTimeout(() => setLeft((n) => n - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);

  useEffect(() => {
    if (!sent) return;
    const t = setTimeout(() => setSent(false), 4000);
    return () => clearTimeout(t);
  }, [sent]);

  async function request() {
    const { error: e } = await authClient.emailOtp.sendVerificationOtp({ email: clean, type: "sign-in" });
    if (e) {
      setError(e.message ?? "We couldn't send the code. Try again.");
      return false;
    }
    setLeft(RESEND_SECONDS);
    return true;
  }

  async function send() {
    setError("");
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError("Enter the email your school added you with.");
    setPending(true);
    const ok = await request();
    setPending(false);
    if (!ok) return;
    setStep("code");
    setTimeout(() => code.current?.focus(), 250);
  }

  async function resend() {
    if (left > 0 || pending) return;
    setError("");
    setPending(true);
    const ok = await request();
    setPending(false);
    if (ok) {
      setOtp("");
      setSent(true);
      code.current?.focus();
    }
  }

  async function verify(value: string) {
    setError("");
    setVerifying(true);
    const { error: e } = await authClient.signIn.emailOtp({ email: clean, otp: value });
    setVerifying(false);
    if (e) {
      haptic.error();
      setOtp("");
      setError(e.message ?? "That code didn't work. Check the latest email and try again.");
      return code.current?.focus();
    }
    haptic.success();
    await queryClient.invalidateQueries();
  }

  function change(v: string) {
    if (verifying) return;
    const digits = v.replace(/\D/g, "").slice(0, 6);
    setOtp(digits);
    if (digits.length === 6) verify(digits);
  }

  function reset() {
    setStep("email");
    setOtp("");
    setError("");
    setLeft(0);
    setSent(false);
  }

  const active = Math.min(otp.length, 5);
  const open = kb > 0;

  return (
    <View style={{ flex: 1, backgroundColor: c.bgCanvas }}>
      <ScrollView
        ref={scroll}
        onContentSizeChange={() => open && scroll.current?.scrollToEnd({ animated: false })}
        contentContainerStyle={[s.page, { paddingTop: insets.top + (open ? 24 : 48), paddingBottom: open ? kb + 24 : insets.bottom + 48 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {step === "email" ? (
          <Animated.View key="email" entering={FadeIn.duration(300)} style={s.stack}>
            <Text v="moment1" center accessibilityRole="header" style={s.headline}>Welcome to Campus</Text>
            <Scatter />
            <View style={s.lines}>
              <Text v="body1" color="textSecondary" center>Built for schools.</Text>
              <Text v="body1" color="textSecondary" center>Designed for people.</Text>
            </View>
            <View style={s.form}>
              <TextField value={email} onChangeText={setEmail} placeholder="you@school.edu.np" keyboardType="email-address" autoCapitalize="none" autoComplete="email" textContentType="emailAddress" returnKeyType="send" onSubmitEditing={send} error={error} accessibilityLabel="Email" />
              <Button label="Continue with email" size="lg" loading={pending} onPress={send} block />
            </View>
          </Animated.View>
        ) : (
          <Animated.View key="code" entering={FadeInDown.duration(320).easing(EASE_OUT)} style={[s.stack, open && { gap: 24 }]}>
            <Text v="moment1" center accessibilityRole="header" style={s.headline}>Check your email</Text>
            <Arrows width={open ? 100 : 200} height={open ? 55 : 110} />
            <View style={s.lines}>
              <Text v="body1" color="textSecondary" center>We sent a 6-digit code to</Text>
              <Text v="label1" center>{email.trim()}</Text>
            </View>
            <View style={s.form}>
              <View>
                <View style={s.boxes} pointerEvents="none">
                  {Array.from({ length: 6 }, (_, i) => (
                    <View key={i} style={[s.box, !!error && s.boxError, focused && i === active && s.boxActive, verifying && { opacity: 0.5 }]}>
                      <Text v="title1" center>{otp[i] ?? ""}</Text>
                    </View>
                  ))}
                </View>
                <TextInput
                  ref={code}
                  value={otp}
                  onChangeText={change}
                  onFocus={() => setFocused(true)}
                  onBlur={() => setFocused(false)}
                  keyboardType="number-pad"
                  textContentType="oneTimeCode"
                  autoComplete="one-time-code"
                  maxLength={6}
                  caretHidden
                  selectionColor="transparent"
                  accessibilityLabel="Six digit sign-in code"
                  style={[s.hidden, { fontFamily: font(500) }]}
                />
              </View>
              {error ? <Text v="body3" color="errorText" center accessibilityRole="alert">{error}</Text> : null}
              <View style={s.resend}>
                <Text v="body2" color="textSecondary">Didn't get it?</Text>
                {left > 0 ? (
                  <Text v="label1" color="textTertiary" num>Resend in {left}s</Text>
                ) : (
                  <Press onPress={resend} accessibilityLabel="Resend code" style={{ paddingVertical: 8 }}>
                    <Text v="label1">Resend code</Text>
                  </Press>
                )}
              </View>
              <Button label="Use another email" variant="secondary" onPress={reset} block />
            </View>
          </Animated.View>
        )}
      </ScrollView>
      {sent && (
        <Animated.View entering={FadeInDown.duration(220).easing(EASE_OUT)} exiting={FadeOutDown.duration(160)} style={[s.pill, { bottom: open ? kb + 16 : insets.bottom + 24 }]} accessibilityLiveRegion="polite">
          <View style={s.dot} />
          <Text v="body2" style={{ flex: 1 }}>A new code is on its way to {email.trim()}</Text>
        </Animated.View>
      )}
    </View>
  );
}

const useStyles = themed((c) => ({
  page: { paddingHorizontal: 20, flexGrow: 1, justifyContent: "center" },
  stack: { alignItems: "center", gap: 32 },
  headline: { lineHeight: 50 },
  lines: { gap: 8, alignItems: "center" },
  form: { gap: 20, alignSelf: "stretch" },
  boxes: { flexDirection: "row", justifyContent: "center", gap: 8 },
  box: { width: 44, height: 54, borderRadius: 14, backgroundColor: c.bg, borderWidth: 1, borderColor: c.borderModerate, alignItems: "center", justifyContent: "center" },
  boxActive: { borderWidth: 1.5, borderColor: c.inkFill },
  boxError: { borderColor: c.error },
  hidden: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, opacity: 0.011, color: "transparent" },
  resend: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  pill: { position: "absolute", left: 20, right: 20, flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 16, paddingHorizontal: 20, borderRadius: 20, backgroundColor: c.bg, borderWidth: 1, borderColor: c.bgSecondary, shadowColor: "#18181b", shadowOpacity: 0.08, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 2 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: c.success },
}));
