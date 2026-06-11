// Port de PhoneNumber.e164 de l'app iOS : normalise une saisie libre en E.164
// numérique. "06 12 34 56 78", "+33 6 12 34 56 78", "0033612345678"
// donnent tous "33612345678". Retourne null si la saisie n'est pas plausible.
export const e164 = (raw: string): string | null => {
  let s = raw.replace(/[^0-9+]/g, "");
  if (s.startsWith("00")) s = "+" + s.slice(2);

  if (s.startsWith("+")) {
    s = s.slice(1);
  } else if (s.startsWith("0") && s.length === 10) {
    // Numéro national français.
    s = "33" + s.slice(1);
  }

  s = s.replace(/[^0-9]/g, "");
  if (s.length < 8 || s.length > 15 || s.startsWith("0")) return null;
  return s;
};
