"use client";

import type { I18nString } from "@/api/stetsom/model";
import { AdminFormField } from "@/app/admin/_components/crud/admin-form-field";
import { AdminReorderField } from "@/app/admin/_components/crud/admin-reorder-field";
import { AdminUrlField } from "@/app/admin/_components/crud/admin-url-field";
import { I18nInput } from "@/app/admin/_components/crud/i18n-input";
import { LibraryAssetPicker } from "@/app/admin/_components/crud/library-asset-picker";
import type { LibraryAssetRef } from "@/app/admin/_components/crud/library-asset-ref";
import {
  AdminInput as Input,
  AdminLabel,
} from "@/app/admin/_components/crud/admin-input";
import { Button } from "@/components/ui/button";
import { Plus, Trash2 } from "lucide-react";

/** Develop-stage editorial data; no Instagram sync or legacy migration is supported. */
export type SocialPostDraft = {
  id: string;
  media_url?: string;
  media_library_id?: string;
  permalink?: string;
  caption?: I18nString;
  date?: string;
};

interface SocialPostsFieldProps {
  label: string;
  posts: unknown[];
  onChange: (posts: SocialPostDraft[]) => void;
  serverErrors?: Record<string, string>;
  errorPathPrefix?: string;
  onClearServerError?: (path: string) => void;
  showValidationError?: boolean;
}

function newPostId() {
  return globalThis.crypto.randomUUID();
}

function captionValue(value: SocialPostDraft["caption"]): I18nString {
  return value && typeof value === "object" ? value : { pt: "" };
}

export function SocialPostsField({
  label,
  posts: rawPosts,
  onChange,
  serverErrors,
  errorPathPrefix = "posts",
  onClearServerError,
  showValidationError = false,
}: Readonly<SocialPostsFieldProps>) {
  const posts = rawPosts as SocialPostDraft[];

  function updatePost(id: string, update: Partial<SocialPostDraft>) {
    const index = posts.findIndex((post) => post.id === id);
    if ("permalink" in update) {
      onClearServerError?.(`${errorPathPrefix}.${index}.permalink`);
    }
    onChange(
      posts.map((post) => (post.id === id ? { ...post, ...update } : post)),
    );
  }

  function updateAsset(post: SocialPostDraft, asset: LibraryAssetRef | null) {
    const next: Partial<SocialPostDraft> = {};
    if (asset) {
      next.media_library_id = asset.library_id;
      next.media_url = asset.file_url;
    } else {
      next.media_library_id = undefined;
      next.media_url = undefined;
    }
    updatePost(post.id, next);
  }

  return (
    <div className="space-y-3">
      <AdminLabel>{label}</AdminLabel>
      {posts.map((post, index) => (
        <article
          key={post.id}
          className="space-y-4 rounded-md border border-border bg-card p-3"
          aria-label={`Publicação ${index + 1}`}
        >
          <div className="flex items-center gap-2">
            <span className="min-w-0 flex-1 truncate text-sm font-semibold">
              {captionValue(post.caption).pt || `Publicação ${index + 1}`}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`Remover publicação ${index + 1}`}
              onClick={() => {
                onClearServerError?.(errorPathPrefix);
                onChange(posts.filter((item) => item.id !== post.id));
              }}
            >
              <Trash2 className="size-4" />
            </Button>
          </div>

          <LibraryAssetPicker
            label="Imagem da publicação"
            type="IMAGE"
            hint="Imagem vertical 4:5, recomendada em 1080 × 1350 px para os cards do site."
            value={{
              library_id: post.media_library_id,
              file_url: post.media_url,
            }}
            onChange={(asset) => updateAsset(post, asset)}
          />

          <AdminUrlField
            label="Link da publicação"
            value={post.permalink ?? ""}
            placeholder="https://www.instagram.com/p/..."
            description="Link HTTPS da publicação."
            error={serverErrors?.[`${errorPathPrefix}.${index}.permalink`]}
            showValidationError={showValidationError}
            name={`${errorPathPrefix}.${index}.permalink`}
            fieldPath={`${errorPathPrefix}.${index}.permalink`}
            onChange={(permalink) =>
              updatePost(post.id, {
                permalink: permalink.trim() ? permalink : undefined,
              })
            }
          />

          <I18nInput
            label="Legenda"
            multiline
            value={captionValue(post.caption)}
            onChange={(caption) => updatePost(post.id, { caption })}
          />

          <AdminFormField
            label="Data da publicação"
            htmlFor={`social-post-date-${post.id}`}
          >
            <Input
              id={`social-post-date-${post.id}`}
              type="date"
              value={post.date ?? ""}
              onChange={(event) =>
                updatePost(post.id, { date: event.target.value })
              }
            />
          </AdminFormField>

          <AdminReorderField
            label="Posição"
            description="A ordem das publicações define a sequência dos cards no site."
            items={posts}
            currentItemId={post.id}
            getId={(item) => item.id}
            onChange={(next) => {
              onClearServerError?.(errorPathPrefix);
              onChange(next);
            }}
            renderItem={(item, meta) => (
              <div className="flex items-center gap-2 rounded-md border border-border bg-card p-2">
                <span className="text-sm">
                  {meta.position}.{" "}
                  {captionValue(item.caption).pt || "Publicação sem legenda"}
                </span>
              </div>
            )}
          />
        </article>
      ))}

      <button
        type="button"
        className="flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
        onClick={() => {
          onClearServerError?.(errorPathPrefix);
          onChange([...posts, { id: newPostId() }]);
        }}
      >
        <Plus className="size-4" />
        Adicionar publicação
      </button>
    </div>
  );
}
