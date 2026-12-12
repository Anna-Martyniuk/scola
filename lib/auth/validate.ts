export function validatePasswords(password: string, confirm: string): string | null {
  if (password.length < 10) return "Use at least 10 characters.";
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) return "Include at least one letter and one number.";
  if (password !== confirm) return "Passwords do not match.";
  return null;
}
