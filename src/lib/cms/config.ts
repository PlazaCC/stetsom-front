import {
  Archive,
  Activity,
  BarChart2,
  Building2,
  Clock,
  FileText,
  Home,
  Image as ImageIcon,
  LayoutTemplate,
  Layers,
  ListChecks,
  Mail,
  Package,
  Palette,
  Cookie,
  Share2,
  Scale,
  Settings,
  Tags,
  Users,
  Wrench,
  type LucideIcon,
} from "lucide-react";

/**
 * A single tab inside a route's tab bar. Shape is compatible with
 * `AdminTabItem` consumed by `AdminTabs`.
 */
export type RouteTab = {
  href: string;
  label: string;
  icon?: LucideIcon;
  /** Match exactly instead of prefix (default: false). */
  exact?: boolean;
};

/**
 * Per-route static data. Drives the shell header: page title, breadcrumb and
 * tab bar. Kept section-agnostic so the same shape can later describe public
 * and dashboard areas, not only the admin/CMS.
 */
export type AppRouteStaticData = {
  /** Page title shown in the header (and default breadcrumb label). */
  label: string;
  /** Optional helper copy shown with the title in the shared shell header. */
  description?: string;
  /** Icon rendered beside the title. */
  icon?: LucideIcon;
  /** Tab bar for this area. Descendants that omit it inherit the nearest ancestor's. */
  tabs?: RouteTab[];
  /** Breadcrumb label for this segment when it should differ from `label`. */
  breadcrumbLabel?: string;
  /** Omit this segment from the derived breadcrumb. */
  hideInBreadcrumb?: boolean;
  /** Shell chrome toggles. Default is to show both. */
  showNavbar?: boolean;
  showSidebar?: boolean;
  /** Owning section. Reserved for future public/dashboard routes. */
  section?: "public" | "dashboard" | "admin";
};

/**
 * Route keys use Next.js dynamic-segment markers (`[id]`) so they mirror the
 * folder structure under `src/app/admin/`. Matching against a live pathname is
 * handled by `resolve-route.ts`.
 */

export const config: Record<string, AppRouteStaticData> = {
  "/admin": { label: "Dashboard", icon: Home, section: "admin" },
  "/admin/analytics": {
    label: "Analytics",
    description: "Interações medidas no site público no período selecionado.",
    icon: BarChart2,
    section: "admin",
  },
  "/admin/saude": {
    label: "Saúde do sistema",
    icon: Activity,
    section: "admin",
  },

  // Catálogo — produtos, categorias, templates e atributos como rotas irmãs.
  "/admin/produtos": { label: "Produtos", icon: Package, section: "admin" },
  "/admin/produtos/novo": {
    label: "Cadastrar produto",
    icon: Package,
    section: "admin",
  },
  "/admin/produtos/[id]": {
    label: "Editar produto",
    icon: Package,
    section: "admin",
  },
  "/admin/categorias": { label: "Categorias", icon: Tags, section: "admin" },
  "/admin/categorias/novo": {
    label: "Cadastrar categoria",
    icon: Tags,
    section: "admin",
  },
  "/admin/categorias/[id]": {
    label: "Editar categoria",
    icon: Tags,
    section: "admin",
  },
  "/admin/linhas": { label: "Linhas", icon: Layers, section: "admin" },
  "/admin/linhas/novo": {
    label: "Cadastrar linha",
    icon: Layers,
    section: "admin",
  },
  "/admin/linhas/[id]": {
    label: "Editar linha",
    icon: Layers,
    section: "admin",
  },
  "/admin/categorias/[id]/templates/novo": {
    label: "Novo template",
    icon: LayoutTemplate,
    section: "admin",
  },
  "/admin/categorias/[id]/templates/[templateId]": {
    label: "Editar template",
    icon: LayoutTemplate,
    section: "admin",
  },
  "/admin/templates": {
    label: "Templates",
    icon: LayoutTemplate,
    section: "admin",
  },
  "/admin/atributos": {
    label: "Atributos",
    icon: ListChecks,
    section: "admin",
  },
  "/admin/grupos-atributos": {
    label: "Grupos de atributos",
    icon: Layers,
    section: "admin",
  },

  // Páginas (CMS sections)
  "/admin/paginas": { label: "Páginas", icon: FileText, section: "admin" },
  "/admin/paginas/[pageId]": {
    label: "Editar página",
    icon: FileText,
    section: "admin",
  },

  "/admin/biblioteca": {
    label: "Biblioteca",
    icon: Archive,
    section: "admin",
  },
  "/admin/biblioteca/fotos": {
    label: "Biblioteca",
    icon: Archive,
    section: "admin",
    hideInBreadcrumb: true,
  },
  "/admin/biblioteca/videos": {
    label: "Biblioteca",
    icon: Archive,
    section: "admin",
    hideInBreadcrumb: true,
  },
  "/admin/biblioteca/manuais": {
    label: "Biblioteca",
    icon: Archive,
    section: "admin",
    hideInBreadcrumb: true,
  },
  "/admin/biblioteca/catalogos": {
    label: "Biblioteca",
    icon: Archive,
    section: "admin",
    hideInBreadcrumb: true,
  },
  "/admin/biblioteca/certificados": {
    label: "Biblioteca",
    icon: Archive,
    section: "admin",
    hideInBreadcrumb: true,
  },
  "/admin/biblioteca/packs": {
    label: "Biblioteca",
    icon: Archive,
    section: "admin",
    hideInBreadcrumb: true,
  },
  "/admin/biblioteca/outros": {
    label: "Biblioteca",
    icon: Archive,
    section: "admin",
    hideInBreadcrumb: true,
  },
  "/admin/biblioteca/sem-categoria": {
    label: "Biblioteca",
    icon: Archive,
    section: "admin",
    hideInBreadcrumb: true,
  },
  "/admin/biblioteca/icones": {
    label: "Biblioteca",
    icon: Archive,
    section: "admin",
    hideInBreadcrumb: true,
  },
  "/admin/biblioteca/3d": {
    label: "Biblioteca",
    icon: Archive,
    section: "admin",
    hideInBreadcrumb: true,
  },
  "/admin/biblioteca/cds-e-fotos": {
    label: "Biblioteca",
    icon: Archive,
    section: "admin",
    hideInBreadcrumb: true,
  },
  "/admin/biblioteca/wallpapers-e-banners": {
    label: "Biblioteca",
    icon: Archive,
    section: "admin",
    hideInBreadcrumb: true,
  },
  "/admin/biblioteca/logos": {
    label: "Biblioteca",
    icon: Archive,
    section: "admin",
    hideInBreadcrumb: true,
  },
  "/admin/banners": { label: "Banners", icon: ImageIcon, section: "admin" },
  "/admin/banners/novo": {
    label: "Cadastrar banner",
    icon: ImageIcon,
    section: "admin",
  },
  "/admin/banners/[id]": {
    label: "Editar banner",
    icon: ImageIcon,
    section: "admin",
  },
  "/admin/parceiros": {
    label: "Parceiros",
    icon: Building2,
    section: "admin",
    tabs: [
      {
        href: "/admin/parceiros/representantes",
        label: "Representantes",
        icon: Building2,
        exact: true,
      },
      {
        href: "/admin/parceiros/assistencias",
        label: "Assist. Técnicas",
        icon: Wrench,
        exact: true,
      },
    ],
  },
  "/admin/parceiros/representantes": {
    label: "Parceiros",
    icon: Building2,
    section: "admin",
    hideInBreadcrumb: true,
  },
  "/admin/parceiros/assistencias": {
    label: "Parceiros",
    icon: Building2,
    section: "admin",
    hideInBreadcrumb: true,
  },
  "/admin/usuarios": { label: "Usuários", icon: Users, section: "admin" },
  "/admin/historico": { label: "Histórico", icon: Clock, section: "admin" },
  "/admin/mensagens": {
    label: "Central de contato",
    icon: Mail,
    section: "admin",
    tabs: [
      {
        href: "/admin/mensagens/contatos",
        label: "Contatos",
        icon: Mail,
        exact: true,
      },
      {
        href: "/admin/mensagens/departamentos",
        label: "Departamentos",
        icon: Building2,
        exact: true,
      },
    ],
  },
  "/admin/mensagens/contatos": {
    label: "Central de contato",
    icon: Mail,
    section: "admin",
    hideInBreadcrumb: true,
  },
  "/admin/mensagens/departamentos": {
    label: "Central de contato",
    icon: Mail,
    section: "admin",
    hideInBreadcrumb: true,
  },
  "/admin/configuracoes": {
    label: "Configurações",
    icon: Settings,
    section: "admin",
  },
  "/admin/configuracoes/identidade-visual": {
    label: "Identidade Visual",
    description: "Cabeçalho e rodapé em fundos claros ou escuros.",
    icon: Palette,
    section: "admin",
  },
  "/admin/configuracoes/empresa": {
    label: "Empresa",
    description: "Dados públicos para identificar e contatar a Stetsom.",
    icon: Building2,
    section: "admin",
  },
  "/admin/configuracoes/redes-sociais": {
    label: "Redes Sociais",
    description: "Links oficiais exibidos no site.",
    icon: Share2,
    section: "admin",
  },
  "/admin/paginas-legais": {
    label: "Páginas Legais",
    icon: Scale,
    section: "admin",
  },
  "/admin/paginas-legais/novo": {
    label: "Cadastrar página legal",
    icon: Scale,
    section: "admin",
  },
  "/admin/paginas-legais/[id]": {
    label: "Editar página legal",
    icon: Scale,
    section: "admin",
  },
  "/admin/configuracoes/analytics": {
    label: "Integrações de Analytics",
    description: "Eventos externos só são enviados após o consentimento.",
    icon: BarChart2,
    section: "admin",
  },
  "/admin/configuracoes/privacidade": {
    label: "Privacidade e cookies",
    description: "Aviso de cookies, finalidade e textos exibidos no site.",
    icon: Cookie,
    section: "admin",
  },
  "/admin/styleguide": {
    label: "Design System",
    hideInBreadcrumb: false,
    section: "admin",
  },

  // Login renders outside the shell — no chrome.
  "/admin/login": {
    label: "Login",
    showNavbar: false,
    showSidebar: false,
    hideInBreadcrumb: true,
    section: "admin",
  },
};
