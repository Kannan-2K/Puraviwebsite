import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowDown, ArrowUp, ImagePlus, Pencil, Trash2, ZoomIn } from 'lucide-react';
import { ADMIN_API_BASE, adminFetch, formatInr } from '../lib/api';

interface ProductImageDto {
  id?: string;
  url: string;
  altText?: string | null;
  sortOrder: number;
}

interface AdminProductDto {
  id: string;
  categoryId: string;
  name: string;
  slug: string;
  description: string;
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  basePricePaise: number;
  category: { id: string; name: string };
  images: ProductImageDto[];
  variants: Array<{
    id: string;
    sku: string;
    size: 'XS' | 'S' | 'M' | 'L' | 'XL' | 'XXL';
    color: string;
    colorHex: string;
    pricePaise: number;
    stock: number;
  }>;
}

interface CategoryDto {
  id: string;
  name: string;
}

interface SignUploadResponse {
  mode: 'supabase_s3' | 'cloudinary' | 'local_placeholder';
  cloudName?: string;
  apiKey?: string;
  timestamp?: number;
  signature?: string;
  publicId?: string;
  folder?: string;
  uploadUrl: string | null;
  publicUrl?: string | null;
}

export function ProductsPage() {
  const qc = useQueryClient();
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [priceInr, setPriceInr] = useState('1499');
  const [description, setDescription] = useState('240 GSM heavyweight graphic tee.');
  const [status, setStatus] = useState<'DRAFT' | 'PUBLISHED' | 'ARCHIVED'>('PUBLISHED');
  const [images, setImages] = useState<ProductImageDto[]>([]);
  const [newImageUrl, setNewImageUrl] = useState('');
  const [newImageAlt, setNewImageAlt] = useState('');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [zoomUrl, setZoomUrl] = useState<string | null>(null);

  const { data: products, isLoading } = useQuery({
    queryKey: ['admin', 'products'],
    queryFn: async () => (await adminFetch<AdminProductDto[]>('/admin/products')).data,
  });

  const { data: categories } = useQuery({
    queryKey: ['admin', 'categories'],
    queryFn: async () => (await adminFetch<CategoryDto[]>('/admin/categories')).data,
  });

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setSlug('');
    setCategoryId(categories?.[0]?.id ?? '');
    setPriceInr('1499');
    setDescription('240 GSM heavyweight graphic tee.');
    setStatus('PUBLISHED');
    setImages([]);
    setNewImageUrl('');
    setNewImageAlt('');
    setUploadError(null);
  };

  const openEdit = (p: AdminProductDto) => {
    setEditingId(p.id);
    setName(p.name);
    setSlug(p.slug);
    setCategoryId(p.categoryId || p.category.id);
    setPriceInr(String(Math.round(p.basePricePaise / 100)));
    setDescription(p.description);
    setStatus(p.status);
    setImages(
      p.images.map((img, idx) => ({
        url: img.url,
        altText: img.altText ?? '',
        sortOrder: idx,
      })),
    );
    setUploadError(null);
    setFormOpen(true);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploadError(null);
    setUploading(true);

    try {
      for (const file of Array.from(files)) {
        if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
          throw new Error(`Unsupported type for ${file.name}. Use JPG, PNG, or WEBP.`);
        }
        if (file.size > 5 * 1024 * 1024) {
          throw new Error(`${file.name} exceeds 5MB limit.`);
        }

        const signRes = await adminFetch<SignUploadResponse>('/admin/uploads/sign', {
          method: 'POST',
          body: JSON.stringify({
            mimeType: file.type,
            fileSizeBytes: file.size,
            folder: 'products',
          }),
        });

        const sign = signRes.data;
        if (sign.mode === 'supabase_s3' && sign.uploadUrl && sign.publicUrl) {
          const uploadRes = await fetch(sign.uploadUrl, {
            method: 'PUT',
            headers: { 'Content-Type': file.type },
            body: file,
          });
          if (!uploadRes.ok) {
            throw new Error(`Supabase S3 upload failed for ${file.name} (${uploadRes.status})`);
          }
          setImages((prev) => [
            ...prev,
            { url: sign.publicUrl!, altText: name || file.name, sortOrder: prev.length },
          ]);
        } else if (sign.mode === 'cloudinary' && sign.uploadUrl) {
          const formData = new FormData();
          formData.append('file', file);
          formData.append('api_key', sign.apiKey!);
          formData.append('timestamp', String(sign.timestamp));
          formData.append('signature', sign.signature!);
          formData.append('public_id', sign.publicId!);
          formData.append('folder', sign.folder!);

          const uploadRes = await fetch(sign.uploadUrl, { method: 'POST', body: formData });
          if (!uploadRes.ok) throw new Error(`Upload failed for ${file.name}`);
          const uploaded = (await uploadRes.json()) as { secure_url: string };

          setImages((prev) => [
            ...prev,
            { url: uploaded.secure_url, altText: name || file.name, sortOrder: prev.length },
          ]);
        } else {
          throw new Error(
            'Storage is not configured. Set SUPABASE_S3_ENDPOINT, SUPABASE_S3_ACCESS_KEY_ID, and SUPABASE_S3_SECRET_ACCESS_KEY in .env (or paste an image URL below).',
          );
        }
      }
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Image upload failed');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const addImageByUrl = () => {
    const trimmed = newImageUrl.trim();
    if (!trimmed) return;
    setImages((prev) => [
      ...prev,
      { url: trimmed, altText: newImageAlt.trim() || name || 'Product image', sortOrder: prev.length },
    ]);
    setNewImageUrl('');
    setNewImageAlt('');
  };

  const moveImage = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= images.length) return;
    const next = [...images];
    const [moved] = next.splice(index, 1);
    if (!moved) return;
    next.splice(target, 0, moved);
    setImages(next.map((img, i) => ({ ...img, sortOrder: i })));
  };

  const removeImage = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index).map((img, i) => ({ ...img, sortOrder: i })));
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      const pricePaise = Math.round(Number(priceInr) * 100);
      const finalImages =
        images.length > 0
          ? images.map((img, idx) => ({
              url: img.url,
              altText: img.altText || undefined,
              sortOrder: idx,
            }))
          : [{ url: 'https://placehold.co/800x1000/141417/D9FF00?text=PURAVI', sortOrder: 0 }];

      if (editingId) {
        return adminFetch(`/admin/products/${editingId}`, {
          method: 'PATCH',
          body: JSON.stringify({
            categoryId: categoryId || categories?.[0]?.id,
            name,
            slug,
            description,
            basePricePaise: pricePaise,
            status,
            images: finalImages,
          }),
        });
      }

      return adminFetch('/admin/products', {
        method: 'POST',
        body: JSON.stringify({
          categoryId: categoryId || categories?.[0]?.id,
          name,
          slug,
          description,
          basePricePaise: pricePaise,
          status,
          tags: ['drop'],
          isFeatured: false,
          isBestseller: false,
          images: finalImages,
          variants: [
            {
              sku: `${slug.toUpperCase()}-BLK-M`,
              size: 'M',
              color: 'Pitch Black',
              colorHex: '#0A0A0B',
              pricePaise,
              stock: 20,
              lowStockThreshold: 5,
              isActive: true,
            },
          ],
        }),
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'products'] });
      setFormOpen(false);
      resetForm();
    },
  });

  const archiveMutation = useMutation({
    mutationFn: (id: string) => adminFetch(`/admin/products/${id}`, { method: 'DELETE' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'products'] }),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-2xl font-bold uppercase">Products</h1>
        <div className="flex gap-2">
          <a
            href={`${ADMIN_API_BASE}/admin/products/export-csv`}
            className="border border-subtle bg-surface px-4 py-2 text-xs font-bold uppercase hover:border-acid"
          >
            Export CSV
          </a>
          <button
            type="button"
            onClick={() => {
              if (formOpen) {
                setFormOpen(false);
                resetForm();
              } else {
                resetForm();
                setFormOpen(true);
              }
            }}
            className="bg-acid px-4 py-2 font-display text-xs font-bold uppercase text-void"
          >
            {formOpen ? 'Cancel' : '+ New Product'}
          </button>
        </div>
      </div>

      {formOpen && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveMutation.mutate();
          }}
          className="space-y-5 border border-subtle bg-surface p-5"
        >
          <h2 className="font-display text-sm font-bold uppercase text-acid">
            {editingId ? 'Edit Product' : 'Create Product'}
          </h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <input
              required
              placeholder="Product Name"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (!editingId) {
                  setSlug(
                    e.target.value
                      .toLowerCase()
                      .replace(/[^a-z0-9]+/g, '-')
                      .replace(/^-|-$/g, ''),
                  );
                }
              }}
              className="border border-subtle bg-void px-3 py-2 text-sm"
            />
            <input
              required
              placeholder="slug-name"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              className="border border-subtle bg-void px-3 py-2 text-sm"
            />
            <select
              value={categoryId || categories?.[0]?.id || ''}
              onChange={(e) => setCategoryId(e.target.value)}
              className="border border-subtle bg-void px-3 py-2 text-sm"
            >
              {categories?.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <div className="flex gap-2">
              <input
                required
                type="number"
                placeholder="Price (INR)"
                value={priceInr}
                onChange={(e) => setPriceInr(e.target.value)}
                className="flex-1 border border-subtle bg-void px-3 py-2 text-sm"
              />
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as 'DRAFT' | 'PUBLISHED' | 'ARCHIVED')}
                className="border border-subtle bg-void px-3 py-2 text-sm"
              >
                <option value="PUBLISHED">PUBLISHED</option>
                <option value="DRAFT">DRAFT</option>
                <option value="ARCHIVED">ARCHIVED</option>
              </select>
            </div>
            <textarea
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="border border-subtle bg-void px-3 py-2 text-sm sm:col-span-2"
            />
          </div>

          <div className="space-y-3 border-t border-subtle pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-display text-xs font-bold uppercase tracking-wider">
                Product Images ({images.length})
              </p>
              <label className="flex cursor-pointer items-center gap-2 border border-acid px-3 py-1.5 text-xs font-bold uppercase text-acid hover:bg-acid hover:text-void">
                <ImagePlus className="h-4 w-4" />
                {uploading ? 'Uploading...' : 'Upload Multiple Images'}
                <input
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>

            <div className="flex flex-wrap gap-2">
              <input
                type="url"
                value={newImageUrl}
                onChange={(e) => setNewImageUrl(e.target.value)}
                placeholder="Paste image URL (https://...)"
                className="flex-1 border border-subtle bg-void px-3 py-2 text-xs"
              />
              <input
                type="text"
                value={newImageAlt}
                onChange={(e) => setNewImageAlt(e.target.value)}
                placeholder="Alt text (optional)"
                className="w-44 border border-subtle bg-void px-3 py-2 text-xs"
              />
              <button
                type="button"
                onClick={addImageByUrl}
                className="border border-subtle bg-elevated px-3 py-2 text-xs font-bold uppercase hover:border-acid"
              >
                + Add URL
              </button>
            </div>

            {uploadError && <p className="text-xs text-danger">{uploadError}</p>}

            {images.length > 0 && (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {images.map((img, idx) => (
                  <div key={`${img.url}-${idx}`} className="border border-subtle bg-void p-2">
                    <div className="relative aspect-[4/5] overflow-hidden bg-surface">
                      <img
                        src={img.url}
                        alt={img.altText || name}
                        className="h-full w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => setZoomUrl(img.url)}
                        aria-label="Zoom image"
                        className="absolute right-1.5 top-1.5 bg-void/80 p-1 text-ink hover:text-acid"
                      >
                        <ZoomIn className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="mt-2 flex items-center justify-between text-[11px]">
                      <span className="text-muted">#{idx + 1}</span>
                      <div className="flex gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveImage(idx, -1)}
                          aria-label="Move image up"
                          className="border border-subtle p-1 disabled:opacity-30"
                        >
                          <ArrowUp className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === images.length - 1}
                          onClick={() => moveImage(idx, 1)}
                          aria-label="Move image down"
                          className="border border-subtle p-1 disabled:opacity-30"
                        >
                          <ArrowDown className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeImage(idx)}
                          aria-label="Remove image"
                          className="border border-subtle p-1 text-danger"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={saveMutation.isPending}
            className="w-full bg-acid py-2.5 font-display text-xs font-bold uppercase text-void disabled:opacity-50"
          >
            {saveMutation.isPending
              ? 'Saving...'
              : editingId
                ? 'Save Changes'
                : 'Create Product'}
          </button>
        </form>
      )}

      <div className="overflow-x-auto border border-subtle bg-surface">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-subtle text-muted uppercase">
            <tr>
              <th className="p-3">Product</th>
              <th className="p-3">Images</th>
              <th className="p-3">Category</th>
              <th className="p-3">Price</th>
              <th className="p-3">Status</th>
              <th className="p-3">Stock</th>
              <th className="p-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-subtle">
            {isLoading ? (
              <tr>
                <td colSpan={7} className="p-6 text-center text-muted">
                  Loading products...
                </td>
              </tr>
            ) : (
              products?.map((p) => {
                const totalStock = p.variants.reduce((sum, v) => sum + v.stock, 0);
                return (
                  <tr key={p.id} className="hover:bg-elevated">
                    <td className="p-3 font-semibold">{p.name}</td>
                    <td className="p-3 text-muted">{p.images.length}</td>
                    <td className="p-3 text-muted">{p.category.name}</td>
                    <td className="p-3">{formatInr(p.basePricePaise)}</td>
                    <td className="p-3">
                      <span className="border border-subtle px-2 py-0.5 text-[10px] uppercase">
                        {p.status}
                      </span>
                    </td>
                    <td className="p-3">{totalStock}</td>
                    <td className="p-3 text-right space-x-3">
                      <button
                        type="button"
                        onClick={() => openEdit(p)}
                        className="inline-flex items-center gap-1 text-acid hover:underline"
                      >
                        <Pencil className="h-3 w-3" /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => archiveMutation.mutate(p.id)}
                        className="text-danger hover:underline"
                      >
                        Archive
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {zoomUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-6"
          onClick={() => setZoomUrl(null)}
        >
          <img src={zoomUrl} alt="Zoomed preview" className="max-h-[90vh] max-w-full object-contain" />
        </div>
      )}
    </div>
  );
}
