import { CalendarCheck, Gauge, HandCoins, Layers, Settings, ShieldCheck, Users } from "lucide-react";
import { contributionConfigurationsRead, contributionTypesRead, memberCategoriesRead, paymentMethodsRead, organizationRead, organizationSettingsRead, rolesAssign, rolesManage } from "@/lib/auth/workspaces";
import { organisationRoutes } from "@/config/routes";

export function getOrganizationMenu(organizationCode: string) {
  return [
    { key: "dashboard", label: "Profil de l’organisation", href: organisationRoutes.dashboard(organizationCode),
      icon: Gauge, permissions: [organizationRead] },
    { key: "profile", label: "Mon profil", href: organisationRoutes.members(organizationCode) + "/me",
      icon: Users, permissions: [organizationRead], section: "Membres" },
    { key: "members", label: "Liste des membres", href: organisationRoutes.members(organizationCode),
      icon: Users, permissions: ["members.read", "members.write", "members.lifecycle"], section: "Membres" },
    { key: "member-categories", label: "Catégories des membres", href: organisationRoutes.memberCategories(organizationCode),
      icon: Layers, permissions: [memberCategoriesRead], section: "Membres" },

    { key: "commissions", label: "Commissions", href: organisationRoutes.commissions(organizationCode),
      icon: Layers, permissions: ["commissions.read"] },
    { key: "contribution-types", label: "Types de cotisations", href: organisationRoutes.contributionTypes(organizationCode),
      icon: HandCoins, permissions: [contributionTypesRead], section: "Cotisations" },
    { key: "payment-methods", label: "Moyens de paiement", href: organisationRoutes.paymentMethods(organizationCode),
      icon: HandCoins, permissions: [paymentMethodsRead], section: "Cotisations" },
    { key: "contribution-configurations", label: "Configurations des cotisations", href: organisationRoutes.contributionConfigurations(organizationCode),
      icon: HandCoins, permissions: [contributionConfigurationsRead], section: "Cotisations" },
    { key: "contribution-generation", label: "Génération des cotisations", href: organisationRoutes.contributionGeneration(organizationCode),
      icon: CalendarCheck, permissions: [contributionConfigurationsRead], section: "Cotisations" },
    {
      key: "recipe-payment-preview", label: process.env.NEXT_PUBLIC_IKBS_UNIFIED_RECIPE === "1" ? "Aperçu de versement fictif" : "Versements",
      href: organisationRoutes.dashboard(organizationCode) + "/cotisations/apercu-versement",
      icon: HandCoins, permissions: ["contributions.payments.preview"], section: "Cotisations",
    },
    { key: "roles", label: "Rôles et habilitations", href: organisationRoutes.roles(organizationCode),
      icon: ShieldCheck, permissions: [rolesManage, rolesAssign], section: "Administration" },
    { key: "settings", label: "Paramètres", href: organisationRoutes.settings(organizationCode),
      icon: Settings, permissions: [organizationSettingsRead], section: "Administration" },
  ];
}
