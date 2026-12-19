"use client";

import * as React from "react";
import {
  AlertCircle,
  CheckCircle2,
  FileArchive,
  ImageIcon,
  Loader2,
  RotateCcw,
  UploadCloud,
  X,
} from "lucide-react";

import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { moderationReason } from "@/lib/moderation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ApiError, apiRequest } from "@/lib/dashboard-api";
import {
  ASSET_EXTENSIONS,
  IMAGE_EXTENSIONS,
  MAX_PREVIEW_IMAGES,
  MAX_PRODUCT_FILES,
  formatBytes,
  uploadSellerFile,
  validateUploadFile,
  type UploadedAsset,
} from "@/lib/seller-uploads";
import { cn } from "@/lib/utils";

type RecordItem = Record<string, unknown>;

export interface CategoryOption {
  slug: string;
  name: string;
}

/* Backend limits (validators/productValidators.js). */
const TITLE_MIN = 3;
const TITLE_MAX = 140;
const DESCRIPTION_MIN = 20;
const DESCRIPTION_MAX = 10000;
const PRICE_MAX = 100000;
const MAX_TAGS = 20;
const TAG_MAX = 40;

type UploadStatus = "pending" | "uploading" | "done" | "error";

interface PendingUpload {
  file: File;
  status: UploadStatus;
  progress: number;
  error?: string;
}

type ImageItem =
  | { id: string; kind: "existing"; url: string }
  | ({ id: string; kind: "new"; url?: string } & PendingUpload);

type FileItem =
  | { id: string; kind: "existing"; asset: UploadedAsset }
  | ({ id: string; kind: "new"; asset?: UploadedAsset } & PendingUpload);

type FieldErrors = Partial<
  Record<"title" | "category" | "price" | "salePrice" | "shortDescription" | "description" | "tags" | "thumbnail" | "files", string>
>;

const SHORT_DESCRIPTION_MAX = 200;

let idCounter = 0;
const nextId = () => `u${Date.now().toString(36)}${(idCounter += 1)}`;

function str(value: unknown): string {
  return typeof value === "string" ? value : value == null ? "" : String(value);
}

function existingFiles(product: RecordItem | null): FileItem[] {
  const files = Array.isArray(product?.files) ? (product!.files as RecordItem[]) : [];
  return files
    .filter((f) => str(f.storageKey))
    .map((f) => ({
      id: nextId(),
      kind: "existing" as const,
      asset: {
        fileName: str(f.fileName) || str(f.storageKey).split("/").pop() || "file",
        storageKey: str(f.storageKey),
        sizeBytes: Number(f.sizeBytes ?? 0),
        mimeType: str(f.mimeType) || "application/octet-stream",
      },
    }));
}

function existingGallery(product: RecordItem | null): ImageItem[] {
  const urls = Array.isArray(product?.galleryUrls) ? (product!.galleryUrls as unknown[]) : [];
  return urls.map(str).filter(Boolean).map((url) => ({ id: nextId(), kind: "existing" as const, url }));
}

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

function errorText(err: unknown, fallback: string): string {
  return err instanceof Error && err.message ? err.message : fallback;
}

/* ---------------------------------------------------------------- UI bits */

function ProgressBar({ value, status }: { value: number; status: UploadStatus }) {
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted" aria-hidden>
      <div
        className={cn(
          "h-full rounded-full transition-[width] duration-200",
          status === "error" ? "bg-destructive" : status === "done" ? "bg-mint" : "bg-primary"
        )}
        style={{ width: `${status === "done" ? 100 : value}%` }}
      />
    </div>
  );
}

function UploadRow({
  icon: Icon,
  name,
  meta,
  upload,
  disabled,
  onRemove,
}: {
  icon: typeof FileArchive;
  name: string;
  meta?: string;
  upload?: PendingUpload;
  disabled: boolean;
  onRemove: () => void;
}) {
  const status = upload?.status;
  return (
    <li className="rounded-xl border border-border/70 bg-background px-3 py-2">
      <div className="flex items-center gap-2.5">
        <Icon className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-medium">{name}</p>
          <p className="text-[11px] text-muted-foreground">
            {status === "uploading"
              ? `Uploading… ${upload!.progress}%`
              : status === "done"
                ? "Uploaded"
                : status === "error"
                  ? "Upload failed"
                  : upload
                    ? `Ready to upload${meta ? ` · ${meta}` : ""}`
                    : (meta ?? "Saved")}
          </p>
        </div>
        {status === "uploading" ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" aria-label="Uploading" />
        ) : status === "done" || !upload ? (
          <CheckCircle2 className="h-3.5 w-3.5 text-mint" aria-hidden />
        ) : null}
        <button
          type="button"
          onClick={onRemove}
          disabled={disabled}
          aria-label={`Remove ${name}`}
          className="rounded-md p-1 text-muted-foreground transition-colors hover:text-destructive disabled:pointer-events-none disabled:opacity-40"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
      {upload && upload.status !== "pending" && (
        <div className="mt-1.5">
          <ProgressBar value={upload.progress} status={upload.status} />
        </div>
      )}
      {upload?.error && <p className="mt-1 text-[11px] text-destructive">{upload.error}</p>}
    </li>
  );
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="text-[11px] text-destructive">
      {message}
    </p>
  );
}

const fileInputClass =
  "block w-full cursor-pointer rounded-xl border border-dashed border-input bg-background px-3 py-2 text-xs text-muted-foreground file:mr-3 file:rounded-lg file:border-0 file:bg-primary/10 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-primary hover:border-primary/40 disabled:cursor-not-allowed disabled:opacity-50";

/* ----------------------------------------------------------------- form */

export function SellerProductForm({
  product,
  categories,
  categoriesError = null,
  onCancel,
  onSaved,
  onBusyChange,
}: {
  product: RecordItem | null;
  categories: CategoryOption[];
  /** Shown instead of "Loading categories…" when the list failed or is empty. */
  categoriesError?: string | null;
  onCancel: () => void;
  /** Called after a successful save with the product returned by the API. */
  onSaved: (saved: RecordItem) => void;
  onBusyChange?: (busy: boolean) => void;
}) {
  const isEdit = Boolean(product);
  const productId = str(product?._id ?? product?.id);
  const initialStatus = str(product?.status).toLowerCase();

  const [title, setTitle] = React.useState(str(product?.title));
  const [category, setCategory] = React.useState(
    str(product?.category) || categories[0]?.slug || ""
  );
  const [price, setPrice] = React.useState(product ? String(product.price ?? 0) : "49");
  const [description, setDescription] = React.useState(str(product?.description));
  const [salePrice, setSalePrice] = React.useState(
    product && product.salePrice != null && product.salePrice !== "" ? String(product.salePrice) : ""
  );
  const [shortDescription, setShortDescription] = React.useState(str(product?.shortDescription));
  const [tags, setTags] = React.useState(
    Array.isArray(product?.tags) ? (product!.tags as unknown[]).map(str).join(", ") : ""
  );

  const [thumbnail, setThumbnail] = React.useState<ImageItem | null>(
    str(product?.thumbnailUrl) ? { id: nextId(), kind: "existing", url: str(product?.thumbnailUrl) } : null
  );
  const [thumbnailUrlInput, setThumbnailUrlInput] = React.useState("");
  const [previews, setPreviews] = React.useState<ImageItem[]>(() => existingGallery(product));
  const [files, setFiles] = React.useState<FileItem[]>(() => existingFiles(product));

  const [fieldErrors, setFieldErrors] = React.useState<FieldErrors>({});
  const [formError, setFormError] = React.useState<string | null>(null);
  const [phase, setPhase] = React.useState<"idle" | "uploading" | "saving">("idle");
  const [saved, setSaved] = React.useState<RecordItem | null>(null);

  const busy = phase !== "idle";
  React.useEffect(() => onBusyChange?.(busy), [busy, onBusyChange]);

  // Keep the category valid once live categories arrive.
  React.useEffect(() => {
    if (!category && categories[0]) setCategory(categories[0].slug);
  }, [categories, category]);

  const descriptionLength = description.trim().length;

  /** Clears a field's error as soon as the seller edits that field. */
  const clearError = (key: keyof FieldErrors) =>
    setFieldErrors((errors) => (errors[key] ? { ...errors, [key]: undefined } : errors));

  /* ------------------------------------------------------- pickers */

  const pickThumbnail = (list: FileList | null) => {
    const file = list?.[0];
    if (!file) return;
    const error = validateUploadFile(file, "thumbnail");
    setFieldErrors((e) => ({ ...e, thumbnail: error ?? undefined }));
    if (error) return;
    setThumbnail({ id: nextId(), kind: "new", file, status: "pending", progress: 0 });
    setThumbnailUrlInput("");
  };

  const pickPreviews = (list: FileList | null) => {
    if (!list?.length) return;
    const room = MAX_PREVIEW_IMAGES - previews.length;
    const accepted: ImageItem[] = [];
    const problems: string[] = [];
    Array.from(list).forEach((file) => {
      const error = validateUploadFile(file, "preview");
      if (error) problems.push(error);
      else if (accepted.length < room)
        accepted.push({ id: nextId(), kind: "new", file, status: "pending", progress: 0 });
      else problems.push(`Only ${MAX_PREVIEW_IMAGES} preview images are allowed.`);
    });
    setPreviews((prev) => [...prev, ...accepted]);
    setFormError(problems.length ? [...new Set(problems)].join(" ") : null);
  };

  const pickFiles = (list: FileList | null) => {
    if (!list?.length) return;
    const room = MAX_PRODUCT_FILES - files.length;
    const accepted: FileItem[] = [];
    const problems: string[] = [];
    Array.from(list).forEach((file) => {
      const error = validateUploadFile(file, "file");
      if (error) problems.push(error);
      else if (accepted.length < room)
        accepted.push({ id: nextId(), kind: "new", file, status: "pending", progress: 0 });
      else problems.push(`Only ${MAX_PRODUCT_FILES} files are allowed per product.`);
    });
    setFiles((prev) => [...prev, ...accepted]);
    if (accepted.length) setFieldErrors((e) => ({ ...e, files: undefined }));
    setFormError(problems.length ? [...new Set(problems)].join(" ") : null);
  };

  /* ---------------------------------------------------- validation */

  const validate = (): { ok: boolean; numericPrice: number; tagList: string[] } => {
    const errors: FieldErrors = {};
    const t = title.trim();
    if (t.length < TITLE_MIN) errors.title = `Title must be at least ${TITLE_MIN} characters.`;
    else if (t.length > TITLE_MAX) errors.title = `Title must be at most ${TITLE_MAX} characters.`;

    if (!category) errors.category = "Choose a category.";

    const numericPrice = Number(price);
    if (price.trim() === "" || !Number.isFinite(numericPrice) || numericPrice < 0) {
      errors.price = "Enter a valid price (0 or more).";
    } else if (numericPrice > PRICE_MAX) {
      errors.price = `Price cannot exceed $${PRICE_MAX.toLocaleString()}.`;
    }

    if (salePrice.trim() !== "") {
      const numericSale = Number(salePrice);
      if (!Number.isFinite(numericSale) || numericSale < 0) {
        errors.salePrice = "Enter a valid discount price, or leave it empty.";
      } else if (!errors.price && numericSale >= numericPrice) {
        errors.salePrice = "Discount price must be lower than the regular price.";
      }
    }

    if (shortDescription.trim().length > SHORT_DESCRIPTION_MAX) {
      errors.shortDescription = `Short description must be at most ${SHORT_DESCRIPTION_MAX} characters.`;
    }

    if (descriptionLength < DESCRIPTION_MIN) {
      errors.description = `Description must be at least ${DESCRIPTION_MIN} characters (${descriptionLength}/${DESCRIPTION_MIN}).`;
    } else if (descriptionLength > DESCRIPTION_MAX) {
      errors.description = `Description must be at most ${DESCRIPTION_MAX.toLocaleString()} characters.`;
    }

    const tagList = [...new Set(tags.split(",").map((x) => x.trim().toLowerCase()).filter(Boolean))];
    if (tagList.length > MAX_TAGS) errors.tags = `Use at most ${MAX_TAGS} tags.`;
    else if (tagList.some((x) => x.length > TAG_MAX)) errors.tags = `Each tag must be ${TAG_MAX} characters or fewer.`;

    if (!thumbnail && thumbnailUrlInput.trim() && !isHttpUrl(thumbnailUrlInput.trim())) {
      errors.thumbnail = "Thumbnail URL must start with https:// or http://.";
    }

    const needsFiles = !isEdit || initialStatus !== "draft";
    if (needsFiles && files.length === 0) {
      errors.files = "Add at least one downloadable file — buyers receive these after purchase.";
    }

    setFieldErrors(errors);
    return { ok: Object.keys(errors).length === 0, numericPrice, tagList };
  };

  /* -------------------------------------------------------- upload */

  /** Uploads every pending/failed item; already-uploaded items are skipped on retry. */
  const uploadAll = async (): Promise<{
    thumbnailUrl: string;
    galleryUrls: string[];
    fileAssets: UploadedAsset[];
  }> => {
    let thumbnailUrl = thumbnail?.kind === "existing" ? thumbnail.url : thumbnail?.url ?? "";
    if (thumbnail?.kind === "new" && !thumbnail.url) {
      const item = thumbnail;
      setThumbnail({ ...item, status: "uploading", progress: 0, error: undefined });
      try {
        const uploaded = await uploadSellerFile(item.file, "thumbnail", (p) =>
          setThumbnail((cur) => (cur && cur.id === item.id ? { ...item, status: "uploading", progress: p } : cur))
        );
        thumbnailUrl = uploaded.url;
        setThumbnail({ ...item, status: "done", progress: 100, url: uploaded.url });
      } catch (err) {
        const message = errorText(err, "Thumbnail upload failed.");
        setThumbnail({ ...item, status: "error", error: message });
        throw new Error(message);
      }
    }
    if (!thumbnail) thumbnailUrl = thumbnailUrlInput.trim();

    const galleryUrls: string[] = [];
    for (const item of previews) {
      if (item.kind === "existing") {
        galleryUrls.push(item.url);
        continue;
      }
      if (item.url) {
        galleryUrls.push(item.url);
        continue;
      }
      const update = (patch: Partial<PendingUpload> & { url?: string }) =>
        setPreviews((list) => list.map((x) => (x.id === item.id ? ({ ...x, ...patch } as ImageItem) : x)));
      update({ status: "uploading", progress: 0, error: undefined });
      try {
        const uploaded = await uploadSellerFile(item.file, "preview", (p) => update({ progress: p }));
        update({ status: "done", progress: 100, url: uploaded.url });
        galleryUrls.push(uploaded.url);
      } catch (err) {
        const message = errorText(err, "Preview upload failed.");
        update({ status: "error", error: message });
        throw new Error(message);
      }
    }

    const fileAssets: UploadedAsset[] = [];
    for (const item of files) {
      if (item.kind === "existing") {
        fileAssets.push(item.asset);
        continue;
      }
      if (item.asset) {
        fileAssets.push(item.asset);
        continue;
      }
      const update = (patch: Partial<PendingUpload> & { asset?: UploadedAsset }) =>
        setFiles((list) => list.map((x) => (x.id === item.id ? ({ ...x, ...patch } as FileItem) : x)));
      update({ status: "uploading", progress: 0, error: undefined });
      try {
        const asset = await uploadSellerFile(item.file, "file", (p) => update({ progress: p }));
        update({ status: "done", progress: 100, asset });
        fileAssets.push(asset);
      } catch (err) {
        const message = errorText(err, "File upload failed.");
        update({ status: "error", error: message });
        throw new Error(message);
      }
    }

    return { thumbnailUrl, galleryUrls, fileAssets };
  };

  /* -------------------------------------------------------- submit */

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setFormError(null);
    const { ok, numericPrice, tagList } = validate();
    if (!ok) {
      setFormError("Please fix the highlighted fields.");
      return;
    }

    let uploaded: Awaited<ReturnType<typeof uploadAll>>;
    setPhase("uploading");
    try {
      uploaded = await uploadAll();
    } catch (err) {
      setFormError(`${errorText(err, "Upload failed.")} Fix the issue and submit again — finished uploads are kept.`);
      setPhase("idle");
      return;
    }

    setPhase("saving");
    const payload = {
      title: title.trim(),
      description: description.trim(),
      shortDescription: shortDescription.trim(),
      salePrice: salePrice.trim() === "" ? null : Math.round(Number(salePrice) * 100) / 100,
      category,
      tags: tagList,
      price: Math.round(numericPrice * 100) / 100,
      thumbnailUrl: uploaded.thumbnailUrl,
      galleryUrls: uploaded.galleryUrls,
      files: uploaded.fileAssets.map(({ fileName, storageKey, sizeBytes, mimeType }) => ({
        fileName,
        storageKey,
        sizeBytes,
        mimeType,
      })),
    };

    try {
      let result: RecordItem;
      if (isEdit) {
        result = (
          await apiRequest<RecordItem>(`/seller/products/${productId}`, {
            method: "PATCH",
            body: JSON.stringify(payload),
          })
        ).data;
        // Draft and rejected products must be explicitly re-submitted for review.
        const status = str(result?.status ?? initialStatus).toLowerCase();
        if (status === "draft" || status === "rejected") {
          result = (
            await apiRequest<RecordItem>(`/seller/products/${productId}/submit`, {
              method: "POST",
              body: JSON.stringify({}),
            })
          ).data;
        }
      } else {
        result = (
          await apiRequest<RecordItem>("/seller/products", {
            method: "POST",
            body: JSON.stringify({ ...payload, status: "pending_review" }),
          })
        ).data;
      }
      setSaved(result ?? {});
      onSaved(result ?? {});
    } catch (err) {
      const message =
        err instanceof ApiError && err.status === 401
          ? "Your session expired. Sign in again and resubmit."
          : errorText(err, "Failed to save product.");
      setFormError(message);
    } finally {
      setPhase("idle");
    }
  };

  /* ------------------------------------------------------- success */

  if (saved) {
    const status = str(saved.status) || "pending_review";
    const pending = status.toLowerCase() === "pending_review";
    return (
      <div className="flex flex-col items-center py-4 text-center" role="status">
        <CheckCircle2 className="h-12 w-12 text-mint" aria-hidden />
        <h3 className="mt-3 font-display text-lg font-semibold">
          {isEdit ? "Product updated" : "Product submitted"}
        </h3>
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">
          <span className="font-medium text-foreground">{str(saved.title) || title.trim()}</span>{" "}
          {pending
            ? "is waiting for admin approval. It will appear in the marketplace once it's approved."
            : "has been saved."}
        </p>
        <div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
          Status <StatusBadge status={status} />
        </div>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Button type="button" onClick={onCancel}>
            Done
          </Button>
        </div>
      </div>
    );
  }

  /* ---------------------------------------------------------- form */

  const pendingUploads =
    (thumbnail?.kind === "new" && !thumbnail.url ? 1 : 0) +
    previews.filter((p) => p.kind === "new" && !p.url).length +
    files.filter((f) => f.kind === "new" && !f.asset).length;
  const hasFailed =
    (thumbnail?.kind === "new" && thumbnail.status === "error") ||
    previews.some((p) => p.kind === "new" && p.status === "error") ||
    files.some((f) => f.kind === "new" && f.status === "error");

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {formError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl bg-destructive/10 px-3 py-2 text-xs text-destructive"
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
          <span>{formError}</span>
        </div>
      )}

      {isEdit && initialStatus === "approved" && (
        <p className="rounded-xl bg-primary/10 px-3 py-2 text-xs text-primary">
          Changing the title, description, category, price, images or files sends this product back to
          admin review. Tag-only changes stay live.
        </p>
      )}

      {isEdit && initialStatus === "rejected" && (
        <div role="note" className="rounded-xl bg-destructive/10 px-3 py-2 text-xs text-destructive">
          <p className="font-semibold">Rejected by admin</p>
          {moderationReason(product ?? {}) && <p className="mt-0.5">{moderationReason(product ?? {})}</p>}
          <p className="mt-1 text-destructive/80">Fix the issue above, then submit to send it back for review.</p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="prod-title">Product Title</Label>
          <Input
            id="prod-title"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              clearError("title");
            }}
            placeholder="Nova UI Kit Pro"
            maxLength={TITLE_MAX}
            aria-invalid={Boolean(fieldErrors.title)}
            aria-describedby={fieldErrors.title ? "prod-title-err" : undefined}
            disabled={busy}
            required
          />
          <FieldError id="prod-title-err" message={fieldErrors.title} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="prod-cat">Category</Label>
          <select
            id="prod-cat"
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              clearError("category");
            }}
            disabled={busy || categories.length === 0}
            aria-invalid={Boolean(fieldErrors.category)}
            className="flex h-10 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-60"
          >
            {categories.length === 0 && (
              <option value="">{categoriesError ? "No categories available" : "Loading categories…"}</option>
            )}
            {categories.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
          <FieldError id="prod-cat-err" message={fieldErrors.category} />
          {categoriesError && categories.length === 0 && (
            <p role="alert" className="text-xs text-destructive">{categoriesError}</p>
          )}
        </div>
        <div className="space-y-2">
          <Label htmlFor="prod-price">Price (USD)</Label>
          <Input
            id="prod-price"
            type="number"
            min={0}
            max={PRICE_MAX}
            step="0.01"
            value={price}
            onChange={(e) => {
              setPrice(e.target.value);
              clearError("price");
            }}
            aria-invalid={Boolean(fieldErrors.price)}
            aria-describedby={fieldErrors.price ? "prod-price-err" : undefined}
            disabled={busy}
            required
          />
          <FieldError id="prod-price-err" message={fieldErrors.price} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="prod-sale">
            Discount Price (USD) <span className="font-normal text-muted-foreground">(optional)</span>
          </Label>
          <Input
            id="prod-sale"
            type="number"
            min={0}
            max={PRICE_MAX}
            step="0.01"
            value={salePrice}
            placeholder="Leave empty for no discount"
            onChange={(e) => {
              setSalePrice(e.target.value);
              clearError("salePrice");
            }}
            aria-invalid={Boolean(fieldErrors.salePrice)}
            aria-describedby={fieldErrors.salePrice ? "prod-sale-err" : undefined}
            disabled={busy}
          />
          <FieldError id="prod-sale-err" message={fieldErrors.salePrice} />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="prod-short">Short Description</Label>
        <Input
          id="prod-short"
          value={shortDescription}
          maxLength={SHORT_DESCRIPTION_MAX}
          placeholder="One line that sums up the product"
          onChange={(e) => {
            setShortDescription(e.target.value);
            clearError("shortDescription");
          }}
          aria-invalid={Boolean(fieldErrors.shortDescription)}
          aria-describedby={fieldErrors.shortDescription ? "prod-short-err" : undefined}
          disabled={busy}
        />
        <FieldError id="prod-short-err" message={fieldErrors.shortDescription} />
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor="prod-desc">Full Description</Label>
          <span
            className={cn(
              "text-[11px] tabular-nums",
              descriptionLength < DESCRIPTION_MIN || descriptionLength > DESCRIPTION_MAX
                ? "text-muted-foreground"
                : "text-mint"
            )}
          >
            {descriptionLength < DESCRIPTION_MIN
              ? `${descriptionLength}/${DESCRIPTION_MIN} min`
              : `${descriptionLength.toLocaleString()} characters`}
          </span>
        </div>
        <textarea
          id="prod-desc"
          rows={4}
          maxLength={DESCRIPTION_MAX + 200}
          className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-60"
          value={description}
          onChange={(e) => {
            setDescription(e.target.value);
            clearError("description");
          }}
          placeholder="Describe what's included, tech stack, and license (at least 20 characters)..."
          aria-invalid={Boolean(fieldErrors.description)}
          aria-describedby={fieldErrors.description ? "prod-desc-err" : undefined}
          disabled={busy}
        />
        <FieldError id="prod-desc-err" message={fieldErrors.description} />
      </div>

      {/* Thumbnail */}
      <div className="space-y-2">
        <Label htmlFor="prod-thumb">Thumbnail Image</Label>
        {thumbnail ? (
          <ul>
            <UploadRow
              icon={ImageIcon}
              name={thumbnail.kind === "existing" ? "Current thumbnail" : thumbnail.file.name}
              meta={thumbnail.kind === "new" ? formatBytes(thumbnail.file.size) : undefined}
              upload={thumbnail.kind === "new" ? thumbnail : undefined}
              disabled={busy}
              onRemove={() => setThumbnail(null)}
            />
          </ul>
        ) : (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <input
              id="prod-thumb"
              type="file"
              accept={IMAGE_EXTENSIONS.map((ext) => `.${ext}`).join(",")}
              onChange={(e) => {
                pickThumbnail(e.target.files);
                e.target.value = "";
              }}
              disabled={busy}
              className={fileInputClass}
            />
            <Input
              type="url"
              value={thumbnailUrlInput}
              onChange={(e) => {
                setThumbnailUrlInput(e.target.value);
                clearError("thumbnail");
              }}
              placeholder="or paste https:// image URL"
              aria-label="Thumbnail image URL"
              disabled={busy}
            />
          </div>
        )}
        <FieldError id="prod-thumb-err" message={fieldErrors.thumbnail} />
      </div>

      {/* Preview images */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor="prod-previews">Preview Images</Label>
          <span className="text-[11px] text-muted-foreground">
            {previews.length}/{MAX_PREVIEW_IMAGES}
          </span>
        </div>
        {previews.length > 0 && (
          <ul className="space-y-1.5">
            {previews.map((item, index) => (
              <UploadRow
                key={item.id}
                icon={ImageIcon}
                name={item.kind === "existing" ? `Preview ${index + 1}` : item.file.name}
                meta={item.kind === "new" ? formatBytes(item.file.size) : undefined}
                upload={item.kind === "new" ? item : undefined}
                disabled={busy}
                onRemove={() => setPreviews((list) => list.filter((x) => x.id !== item.id))}
              />
            ))}
          </ul>
        )}
        {previews.length < MAX_PREVIEW_IMAGES && (
          <input
            id="prod-previews"
            type="file"
            multiple
            accept={IMAGE_EXTENSIONS.map((ext) => `.${ext}`).join(",")}
            onChange={(e) => {
              pickPreviews(e.target.files);
              e.target.value = "";
            }}
            disabled={busy}
            className={fileInputClass}
          />
        )}
      </div>

      {/* Digital files */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor="prod-upload">Downloadable Files</Label>
          <span className="text-[11px] text-muted-foreground">
            {files.length}/{MAX_PRODUCT_FILES}
          </span>
        </div>
        {files.length > 0 && (
          <ul className="space-y-1.5">
            {files.map((item) => (
              <UploadRow
                key={item.id}
                icon={FileArchive}
                name={item.kind === "existing" ? item.asset.fileName : item.file.name}
                meta={formatBytes(item.kind === "existing" ? item.asset.sizeBytes : item.file.size)}
                upload={item.kind === "new" ? item : undefined}
                disabled={busy}
                onRemove={() => setFiles((list) => list.filter((x) => x.id !== item.id))}
              />
            ))}
          </ul>
        )}
        {files.length < MAX_PRODUCT_FILES && (
          <input
            id="prod-upload"
            type="file"
            multiple
            accept={ASSET_EXTENSIONS.map((ext) => `.${ext}`).join(",")}
            onChange={(e) => {
              pickFiles(e.target.files);
              e.target.value = "";
            }}
            disabled={busy}
            aria-invalid={Boolean(fieldErrors.files)}
            className={fileInputClass}
          />
        )}
        <p className="text-[11px] text-muted-foreground">
          Private files delivered to buyers after purchase (.zip, .fig, .pdf, fonts, 3D…).
        </p>
        <FieldError id="prod-files-err" message={fieldErrors.files} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="prod-tags">Tags (comma-separated)</Label>
        <Input
          id="prod-tags"
          value={tags}
          onChange={(e) => {
            setTags(e.target.value);
            clearError("tags");
          }}
          placeholder="nextjs, tailwind, dashboard"
          aria-invalid={Boolean(fieldErrors.tags)}
          disabled={busy}
        />
        <FieldError id="prod-tags-err" message={fieldErrors.tags} />
      </div>

      <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:items-center sm:justify-end">
        <Button type="button" variant="outline" onClick={onCancel} disabled={busy}>
          Cancel
        </Button>
        <Button type="submit" disabled={busy}>
          {busy ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : hasFailed ? (
            <RotateCcw className="h-4 w-4" />
          ) : (
            <UploadCloud className="h-4 w-4" />
          )}
          {phase === "uploading"
            ? "Uploading files…"
            : phase === "saving"
              ? "Saving…"
              : hasFailed
                ? "Retry & Submit"
                : isEdit
                  ? initialStatus === "rejected" || initialStatus === "draft"
                    ? "Resubmit for Review"
                    : "Update Product"
                  : `Submit Product${pendingUploads ? ` (${pendingUploads} upload${pendingUploads === 1 ? "" : "s"})` : ""}`}
        </Button>
      </div>
    </form>
  );
}
