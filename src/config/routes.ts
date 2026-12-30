export const routes = {
  home: "/",
  services: "/services",
  organisations: "/organisations",
  login: "/login",
  register: "/register",
  forgotPassword: "/forgot-password",
} as const;

export const organisationRoutes = {
  public: (
    organizationCode: string,
  ) =>
    `/organisations/${organizationCode}`,

  dashboard: (
    organizationCode: string,
  ) =>
    `/espace/${organizationCode}`,

  members: (
    organizationCode: string,
  ) =>
    `/espace/${organizationCode}/membres`,

  memberCategories: (organizationCode: string) => `/espace/${organizationCode}/membres/categories`,

  contributions: (
    organizationCode: string,
  ) =>
    `/espace/${organizationCode}/cotisations`,

  contributionGeneration: (code: string) => `/espace/${code}/cotisations/generation`,
  contributionConfigurations: (code: string) => `/espace/${code}/cotisations/configurations`,
  payments: (code: string) => `/espace/${code}/cotisations/versements`,
  paymentMethods: (organizationCode: string) => `/espace/${organizationCode}/cotisations/moyens-de-paiement`,
  contributionTypes: (organizationCode: string) => `/espace/${organizationCode}/cotisations/types`,
  events: (
    organizationCode: string,
  ) =>
    `/espace/${organizationCode}/evenements`,

  commissions: (
    organizationCode: string,
  ) =>
    `/espace/${organizationCode}/commissions`,

  roles: (
    organizationCode: string,
  ) =>
    `/espace/${organizationCode}/roles`,

  settings: (
    organizationCode: string,
  ) =>
    `/espace/${organizationCode}/parametres`,
} as const;