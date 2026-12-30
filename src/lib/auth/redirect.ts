const returnPaths = /^\/(?:espaces|proposer-organisation|rattacher-demande|dash(?:\/(?:organisations|demandes))?|espace\/[A-Za-z][0-9]{7}(?:\/(?:membres(?:\/(?:me|categories))?|commissions|roles|parametres|cotisations\/(?:types|configurations|generation|moyens-de-paiement|apercu-versement|versements)))?|organisations(?:\/[A-Za-z][0-9]{7})?)?$/;

export function safeReturnPath(value: string | null | undefined): string {
  return value && returnPaths.test(value) && !/[\r\n]/.test(value) ? value : "/";
}

export function loginPath(returnPath: string): string {
  return "/login?redirect=" + encodeURIComponent(safeReturnPath(returnPath));
}
