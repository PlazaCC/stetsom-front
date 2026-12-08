"use client";

import { usePathname, useRouter } from "@/i18n/navigation";
import { shouldIncludeDiscontinued } from "@/lib/catalog/discontinued";
import { useSearchParams } from "next/navigation";
import { useParams } from "next/navigation";
import { useCallback, useState } from "react";
import { recordSiteEvent } from "@/lib/analytics";

export function useCatalogFilters() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const params = useParams<{ category?: string; line?: string }>();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const pathCategory = params.category ? String(params.category) : undefined;
  const pathLine = params.line ? String(params.line) : undefined;
  const activeCategory = pathCategory || "todos";
  const activeLine = pathLine || "todas";
  const search = searchParams.get("q") || "";
  const sort = searchParams.get("sort") || "relevance";
  const page = Math.max(1, Number(searchParams.get("page")) || 1);
  const showDiscontinued = shouldIncludeDiscontinued(
    search,
    searchParams.get("discontinued"),
  );
  const showExport = searchParams.get("export") === "1";
  // "all" mostra todos os produtos de uma categoria (pulando a etapa de linhas).
  const showAll = pathname === "/produtos/[category]/produtos";

  const replaceTaxonomyPath = useCallback(
    (category?: string, line?: string, all = false, clearSearch = false) => {
      const p = new URLSearchParams(searchParams.toString());
      p.delete("page");
      if (clearSearch) {
        p.delete("q");
        p.delete("discontinued");
      }
      const path = !category
        ? { pathname: "/produtos" as const }
        : line
          ? {
              pathname: "/produtos/[category]/[line]" as const,
              params: { category, line },
            }
          : all
            ? {
                pathname: "/produtos/[category]/produtos" as const,
                params: { category },
              }
            : {
                pathname: "/produtos/[category]" as const,
                params: { category },
              };
      router.replace(
        { ...path, query: Object.fromEntries(p.entries()) },
        { scroll: false },
      );
    },
    [router, searchParams],
  );

  const pushParams = useCallback(
    (updater: (p: URLSearchParams) => void) => {
      const p = new URLSearchParams(searchParams.toString());
      updater(p);
      const currentHref = pathLine
        ? {
            pathname: "/produtos/[category]/[line]" as const,
            params: { category: pathCategory ?? "", line: pathLine },
          }
        : pathCategory
          ? showAll
            ? {
                pathname: "/produtos/[category]/produtos" as const,
                params: { category: pathCategory },
              }
            : {
                pathname: "/produtos/[category]" as const,
                params: { category: pathCategory },
              }
          : { pathname: "/produtos" as const };
      router.replace(
        { ...currentHref, query: Object.fromEntries(p.entries()) },
        { scroll: false },
      );
    },
    [searchParams, router, pathCategory, pathLine, showAll],
  );

  const setActiveCategory = useCallback(
    (slug: string) => {
      recordSiteEvent("catalog_filter", {
        filter: "category",
        filterAction: slug === "todos" ? "remove" : "apply",
        ...(slug === "todos" ? {} : { filterValue: slug }),
      });
      replaceTaxonomyPath(
        slug === "todos" ? undefined : slug,
        undefined,
        false,
        true,
      );
    },
    [replaceTaxonomyPath],
  );

  const setActiveLine = useCallback(
    (slug: string) => {
      recordSiteEvent("catalog_filter", {
        filter: "line",
        filterAction: slug === "todas" ? "remove" : "apply",
        ...(slug === "todas" ? {} : { filterValue: slug }),
      });
      replaceTaxonomyPath(
        activeCategory === "todos" ? undefined : activeCategory,
        slug === "todas" ? undefined : slug,
      );
    },
    [activeCategory, replaceTaxonomyPath],
  );

  const setShowAll = useCallback(
    (value: boolean) => {
      replaceTaxonomyPath(
        activeCategory === "todos" ? undefined : activeCategory,
        undefined,
        value,
      );
    },
    [activeCategory, replaceTaxonomyPath],
  );

  const setCategoryAll = useCallback(
    (category: string) => {
      recordSiteEvent("catalog_filter", {
        filter: "category",
        filterAction: category === "todos" ? "remove" : "apply",
        ...(category === "todos" ? {} : { filterValue: category }),
      });
      replaceTaxonomyPath(
        category === "todos" ? undefined : category,
        undefined,
        true,
        true,
      );
    },
    [replaceTaxonomyPath],
  );

  const setSort = useCallback(
    (value: string) => {
      recordSiteEvent("catalog_filter", {
        filter: "sort",
        filterAction: value === "relevance" ? "remove" : "apply",
        ...(value === "relevance" ? {} : { filterValue: value }),
      });
      pushParams((p) => {
        if (value === "relevance") p.delete("sort");
        else p.set("sort", value);
        p.delete("page"); // reset pagination when the order changes
      });
    },
    [pushParams],
  );

  const setSearch = useCallback(
    (q: string) => {
      pushParams((p) => {
        if (q.trim()) {
          p.set("q", q);
        } else {
          p.delete("q");
          if (p.get("discontinued") === "0") p.delete("discontinued");
        }
        p.delete("page"); // reset pagination when the query changes
      });
    },
    [pushParams],
  );

  const setPage = useCallback(
    (n: number) => {
      pushParams((p) => {
        if (n <= 1) p.delete("page");
        else p.set("page", String(n));
      });
    },
    [pushParams],
  );

  const setShowDiscontinued = useCallback(
    (value: boolean) => {
      recordSiteEvent("catalog_filter", {
        filter: "discontinued",
        filterAction: value ? "apply" : "remove",
        filterValue: value,
      });
      pushParams((p) => {
        if (value) p.set("discontinued", "1");
        else if (p.get("q")?.trim()) p.set("discontinued", "0");
        else p.delete("discontinued");
        p.delete("page"); // reset pagination when the filter changes
      });
    },
    [pushParams],
  );

  const setShowExport = useCallback(
    (value: boolean) => {
      pushParams((p) => {
        if (value) p.set("export", "1");
        else p.delete("export");
        p.delete("page"); // reset pagination when the filter changes
      });
    },
    [pushParams],
  );

  const clearFilters = useCallback(() => {
    if (activeCategory !== "todos") {
      recordSiteEvent("catalog_filter", {
        filter: "category",
        filterAction: "remove",
      });
    }
    if (activeLine !== "todas") {
      recordSiteEvent("catalog_filter", {
        filter: "line",
        filterAction: "remove",
      });
    }
    if (sort !== "relevance") {
      recordSiteEvent("catalog_filter", {
        filter: "sort",
        filterAction: "remove",
      });
    }
    if (showDiscontinued) {
      recordSiteEvent("catalog_filter", {
        filter: "discontinued",
        filterAction: "remove",
      });
    }
    if (search.trim()) {
      recordSiteEvent("catalog_filter", {
        filter: "query",
        filterAction: "remove",
      });
    }
    router.replace(
      search.trim()
        ? { pathname: "/produtos", query: { q: search } }
        : { pathname: "/produtos" },
      { scroll: false },
    );
  }, [activeCategory, activeLine, router, search, showDiscontinued, sort]);

  return {
    activeCategory,
    activeLine,
    search,
    sort,
    page,
    sidebarOpen,
    showDiscontinued,
    showExport,
    showAll,
    setActiveCategory,
    setActiveLine,
    setShowAll,
    setCategoryAll,
    setSearch,
    setSort,
    setPage,
    setSidebarOpen,
    setShowDiscontinued,
    setShowExport,
    clearFilters,
  };
}
