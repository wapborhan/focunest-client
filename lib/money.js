/** All money is stored as integer poisha (1 BDT = 100). */
export const toMinor = (taka) => {
    if (!Number.isFinite(taka))
        throw new Error("Invalid amount");
    return Math.round(taka * 100);
};
export const fromMinor = (minor) => minor / 100;
export const formatBDT = (minor, locale = "en-BD") => {
  const num = new Intl.NumberFormat(locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Math.abs(minor) / 100);
  return `${minor < 0 ? "-" : ""}৳${num}`;
};
