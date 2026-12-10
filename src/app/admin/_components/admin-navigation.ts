import {
  Archive,
  BarChart2,
  Activity,
  Building,
  Building2,
  Cookie,
  Clock,
  FileText,
  Home,
  Image,
  LayoutGrid,
  LayoutTemplate,
  Layers,
  ListChecks,
  Mail,
  Palette,
  Package,
  Scale,
  Settings,
  Share2,
  Tags,
  Users,
  Wrench,
  type LucideIcon,
} from "lucide-react";

export type AdminRole = "EDITOR" | "ADMIN" | "SUPER_ADMIN";

export interface NavLeaf {
  href: string;
  label: string;
  icon: LucideIcon;
  exact?: boolean;
  dashboardShortcut?: boolean;
  roles?: readonly AdminRole[];
}

export interface NavNode extends NavLeaf {
  children?: NavLeaf[];
}

export const MAIN_NAV: NavNode[] = [
  { href: "/admin", label: "Home", icon: Home, exact: true },
  {
    href: "/admin/analytics",
    label: "Analytics",
    icon: BarChart2,
    dashboardShortcut: true,
  },
  {
    href: "/admin/produtos",
    label: "Catálogo",
    icon: LayoutGrid,
    children: [
      {
        href: "/admin/produtos",
        label: "Produtos",
        icon: Package,
        dashboardShortcut: true,
      },
      {
        href: "/admin/categorias",
        label: "Categorias",
        icon: Tags,
        dashboardShortcut: true,
      },
      {
        href: "/admin/linhas",
        label: "Linhas",
        icon: Layers,
        dashboardShortcut: true,
      },
      {
        href: "/admin/templates",
        label: "Templates",
        icon: LayoutTemplate,
        dashboardShortcut: true,
      },
      {
        href: "/admin/atributos",
        label: "Atributos",
        icon: ListChecks,
        dashboardShortcut: true,
      },
      {
        href: "/admin/grupos-atributos",
        label: "Grupos de atributos",
        icon: Layers,
        dashboardShortcut: true,
      },
    ],
  },
  {
    href: "/admin/paginas",
    label: "Páginas",
    icon: FileText,
    exact: true,
    dashboardShortcut: true,
  },
  {
    href: "/admin/paginas-legais",
    label: "Páginas legais",
    icon: Scale,
    dashboardShortcut: true,
  },
  {
    href: "/admin/biblioteca",
    label: "Biblioteca",
    icon: Archive,
    dashboardShortcut: true,
  },
  {
    href: "/admin/banners",
    label: "Banners",
    icon: Image,
    dashboardShortcut: true,
  },
  {
    href: "/admin/parceiros",
    label: "Parceiros",
    icon: Building2,
    roles: ["ADMIN", "SUPER_ADMIN"],
    children: [
      {
        href: "/admin/parceiros/representantes",
        label: "Representantes",
        icon: Building2,
        dashboardShortcut: true,
      },
      {
        href: "/admin/parceiros/assistencias",
        label: "Assist. Técnicas",
        icon: Wrench,
        dashboardShortcut: true,
      },
    ],
  },
];

export const BOTTOM_NAV: NavNode[] = [
  {
    href: "/admin/historico",
    label: "Histórico",
    icon: Clock,
    roles: ["ADMIN", "SUPER_ADMIN"],
  },
  {
    href: "/admin/mensagens",
    label: "Central de contato",
    icon: Mail,
    children: [
      {
        href: "/admin/mensagens/contatos",
        label: "Contatos",
        icon: Mail,
        dashboardShortcut: true,
      },
      {
        href: "/admin/mensagens/departamentos",
        label: "Departamentos",
        icon: Building2,
      },
    ],
  },
  {
    href: "/admin/configuracoes",
    label: "Configurações",
    icon: Settings,
    children: [
      {
        href: "/admin/configuracoes/identidade-visual",
        label: "Identidade visual",
        icon: Palette,
        dashboardShortcut: true,
      },
      {
        href: "/admin/configuracoes/empresa",
        label: "Empresa",
        icon: Building,
        dashboardShortcut: true,
      },
      {
        href: "/admin/configuracoes/redes-sociais",
        label: "Redes sociais",
        icon: Share2,
        dashboardShortcut: true,
      },
      {
        href: "/admin/configuracoes/analytics",
        label: "Integrações de Analytics",
        icon: BarChart2,
        dashboardShortcut: true,
        roles: ["ADMIN", "SUPER_ADMIN"],
      },
      {
        href: "/admin/configuracoes/privacidade",
        label: "Privacidade e cookies",
        icon: Cookie,
        dashboardShortcut: true,
        roles: ["ADMIN", "SUPER_ADMIN"],
      },
      {
        href: "/admin/usuarios",
        label: "Usuários",
        icon: Users,
        dashboardShortcut: true,
        roles: ["SUPER_ADMIN"],
      },
      {
        href: "/admin/saude",
        label: "Saúde do sistema",
        icon: Activity,
        roles: ["ADMIN", "SUPER_ADMIN"],
      },
    ],
  },
];

function isAllowed(item: NavLeaf, role: AdminRole | undefined) {
  return !item.roles || (role !== undefined && item.roles.includes(role));
}

function authorizedNodes(nodes: NavNode[], role: AdminRole | undefined) {
  return nodes.flatMap((node) => {
    if (!isAllowed(node, role)) return [];
    if (!node.children) return [node];
    const children = node.children.filter((child) => isAllowed(child, role));
    return children.length > 0 ? [{ ...node, children }] : [];
  });
}

export function getAuthorizedNavigation(role: AdminRole | undefined) {
  return {
    main: authorizedNodes(MAIN_NAV, role),
    bottom: authorizedNodes(BOTTOM_NAV, role),
  };
}

function collectDashboardShortcuts(nodes: NavNode[]): NavLeaf[] {
  return nodes.flatMap((node) => {
    const children = node.children
      ? collectDashboardShortcuts(node.children)
      : [];
    return [...(node.dashboardShortcut ? [node] : []), ...children];
  });
}

/** Uses the same destinations and labels as the CMS navigation. */
export function getDashboardShortcuts(role?: AdminRole): NavLeaf[] {
  const navigation = getAuthorizedNavigation(role);
  return collectDashboardShortcuts([...navigation.main, ...navigation.bottom]);
}
