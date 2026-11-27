import React, { useCallback, useEffect, useState } from "react";
import { ChevronDown, ChevronUp, ImagePlus, Loader2, Megaphone, Pencil, Save, Trash2, Upload, X } from "lucide-react";
import { toast } from "react-toastify";
import { campaignAPI } from "../api/api";

export default function Campaigns() {
  const [campaigns, setCampaigns] = useState([]);
  const [campaignName, setCampaignName] = useState("");
  const [images, setImages] = useState([]);
  const [imagePreviews, setImagePreviews] = useState([]);
  const [editingCampaign, setEditingCampaign] = useState(null);
  const [editName, setEditName] = useState("");
  const [orderedImages, setOrderedImages] = useState([]);
  const [editImages, setEditImages] = useState([]);
  const [editImagePreviews, setEditImagePreviews] = useState([]);
  const [removedImageIds, setRemovedImageIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);

  const loadCampaigns = useCallback(async () => {
    try {
      const response = await campaignAPI.getAll();
      setCampaigns(response.data?.campaigns || []);
    } catch (error) {
      console.error("Failed to load campaigns:", error);
      toast.error(error.response?.data?.message || "Unable to load campaigns");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCampaigns();
  }, [loadCampaigns]);

  useEffect(() => {
    const previewUrls = images.map((image) => URL.createObjectURL(image));
    setImagePreviews(previewUrls);
    return () => previewUrls.forEach((url) => URL.revokeObjectURL(url));
  }, [images]);

  useEffect(() => {
    const previewUrls = editImages.map((image) => URL.createObjectURL(image));
    setEditImagePreviews(previewUrls);
    return () => previewUrls.forEach((url) => URL.revokeObjectURL(url));
  }, [editImages]);

  const startEditing = (campaign) => {
    setEditingCampaign(campaign);
    setEditName(campaign.campaignName || "");
    setOrderedImages(campaign.images || []);
    setEditImages([]);
    setRemovedImageIds([]);
  };

  const closeEditor = () => {
    setEditingCampaign(null);
    setOrderedImages([]);
    setEditImages([]);
    setRemovedImageIds([]);
  };

  const toggleImageRemoval = (publicId) => {
    setRemovedImageIds((current) => current.includes(publicId)
      ? current.filter((id) => id !== publicId)
      : [...current, publicId]);
  };

  const moveImage = (index, direction) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= orderedImages.length) return;

    setOrderedImages((current) => {
      const reordered = [...current];
      [reordered[index], reordered[targetIndex]] = [reordered[targetIndex], reordered[index]];
      return reordered;
    });
  };

  const handleEditSubmit = async (event) => {
    event.preventDefault();
    const retainedCount = orderedImages.filter(
      (image) => !removedImageIds.includes(image.publicId)
    ).length;
    if (!editName.trim()) return toast.error("Enter a campaign name");
    if (!retainedCount && !editImages.length) {
      return toast.error("Keep or add at least one campaign image");
    }

    const data = new FormData();
    data.append("campaignName", editName.trim());
    data.append("removeImagePublicIds", JSON.stringify(removedImageIds));
    data.append("imageOrder", JSON.stringify(
      orderedImages
        .filter((image) => !removedImageIds.includes(image.publicId))
        .map((image) => image.publicId)
    ));
    editImages.forEach((image) => data.append("images", image));

    try {
      setSavingEdit(true);
      await campaignAPI.update(editingCampaign._id, data);
      toast.success("Campaign updated");
      closeEditor();
      await loadCampaigns();
    } catch (error) {
      console.error("Failed to update campaign:", error);
      toast.error(error.response?.data?.message || "Unable to update campaign");
    } finally {
      setSavingEdit(false);
    }
  };

  const handleImageChange = (event) => {
    const selected = Array.from(event.target.files || []);
    if (selected.length > 20) {
      toast.error("Choose up to 20 images");
    }
    setImages(selected.slice(0, 20));
    event.target.value = "";
  };

  const removeImage = (index) => {
    setImages((current) => current.filter((_, itemIndex) => itemIndex !== index));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!campaignName.trim()) return toast.error("Enter a campaign name");
    if (!images.length) return toast.error("Select at least one image");

    const data = new FormData();
    data.append("campaignName", campaignName.trim());
    images.forEach((image) => data.append("images", image));

    try {
      setSubmitting(true);
      await campaignAPI.create(data);
      toast.success("Campaign created");
      setCampaignName("");
      setImages([]);
      await loadCampaigns();
    } catch (error) {
      console.error("Failed to create campaign:", error);
      toast.error(error.response?.data?.message || "Unable to create campaign");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <header>
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-blue-100 p-3 text-blue-700">
            <Megaphone className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold text-gray-900">Campaigns</h1>
            <p className="mt-1 text-sm text-gray-500">Create a campaign and upload its gallery images.</p>
          </div>
        </div>
      </header>

      <form onSubmit={handleSubmit} className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-gray-900">New campaign</h2>
        <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
          <label className="block">
            <span className="mb-2 block text-sm font-medium text-gray-700">Campaign name</span>
            <input
              value={campaignName}
              onChange={(event) => setCampaignName(event.target.value)}
              maxLength={120}
              required
              placeholder="e.g. Shringar"
              className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </label>

          <div>
            <span className="mb-2 block text-sm font-medium text-gray-700">Campaign images</span>
            <label className="flex min-h-28 cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-gray-300 bg-gray-50 px-4 py-5 text-center transition hover:border-blue-400 hover:bg-blue-50">
              <ImagePlus className="mb-2 h-6 w-6 text-gray-500" />
              <span className="text-sm font-medium text-gray-700">Choose image files</span>
              <span className="mt-1 text-xs text-gray-500">JPG, PNG or WebP · up to 20 images</span>
              <input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={handleImageChange} className="sr-only" />
            </label>
          </div>
        </div>

        {images.length > 0 && (
          <div className="mt-5">
            <p className="mb-3 text-sm font-medium text-gray-700">Selected ({images.length})</p>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
              {images.map((image, index) => (
                <div key={`${image.name}-${image.lastModified}`} className="group relative aspect-square overflow-hidden rounded-lg bg-gray-100">
                  <img src={imagePreviews[index]} alt={image.name} className="h-full w-full object-cover" />
                  <button type="button" onClick={() => removeImage(index)} aria-label={`Remove ${image.name}`} className="absolute right-2 top-2 rounded-full bg-black/65 p-1.5 text-white opacity-100 transition hover:bg-black">
                    <X className="h-4 w-4" />
                  </button>
                  <div className="absolute inset-x-0 bottom-0 truncate bg-gradient-to-t from-black/70 p-2 pt-5 text-xs text-white">{image.name}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="mt-6 flex justify-end">
          <button type="submit" disabled={submitting} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60">
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
            {submitting ? "Uploading campaign…" : "Create campaign"}
          </button>
        </div>
      </form>

      <section>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Saved campaigns</h2>
            <p className="mt-1 text-sm text-gray-500">{campaigns.length} {campaigns.length === 1 ? "campaign" : "campaigns"}</p>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center rounded-xl border border-gray-200 bg-white py-14 text-sm text-gray-500"><Loader2 className="mr-2 h-5 w-5 animate-spin" />Loading campaigns…</div>
        ) : campaigns.length === 0 ? (
          <div className="rounded-xl border border-dashed border-gray-300 bg-white py-14 text-center text-sm text-gray-500">No campaigns yet. Create one above to get started.</div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {campaigns.map((campaign) => (
              <article key={campaign._id} className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
                <div className="grid aspect-[16/9] grid-cols-2 gap-0.5 bg-gray-100">
                  {(campaign.images || []).slice(0, 4).map((image, index) => (
                    <img key={`${image.publicId || image.url}-${index}`} src={image.url} alt={`${campaign.campaignName} image ${index + 1}`} className="h-full w-full object-cover" />
                  ))}
                  {!campaign.images?.length && <div className="col-span-2 flex items-center justify-center text-sm text-gray-400">No images</div>}
                </div>
                <div className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-semibold text-gray-900">{campaign.campaignName}</h3>
                      <p className="mt-1 text-sm text-gray-500">{campaign.images?.length || 0} {(campaign.images?.length || 0) === 1 ? "image" : "images"}</p>
                    </div>
                    <button type="button" onClick={() => startEditing(campaign)} className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700">
                      <Pencil className="h-4 w-4" /> Edit
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {editingCampaign && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) closeEditor(); }}>
          <form onSubmit={handleEditSubmit} className="my-auto max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-semibold text-gray-900">Edit campaign</h2>
                <p className="mt-1 text-sm text-gray-500">Update the name or manage its gallery.</p>
              </div>
              <button type="button" onClick={closeEditor} aria-label="Close edit campaign" className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"><X className="h-5 w-5" /></button>
            </div>

            <label className="mt-5 block">
              <span className="mb-2 block text-sm font-medium text-gray-700">Campaign name</span>
              <input value={editName} onChange={(event) => setEditName(event.target.value)} maxLength={120} required className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
            </label>

            <div className="mt-5">
              <span className="block text-sm font-medium text-gray-700">Current images</span>
              <p className="mb-3 mt-1 text-xs text-gray-500">Use the arrows to set the display order. New images are added at the end.</p>
              <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
                {orderedImages.map((image, index) => {
                  const isRemoved = removedImageIds.includes(image.publicId);
                  return (
                    <div key={image.publicId || image.url} className={`group relative aspect-square overflow-hidden rounded-lg border-2 ${isRemoved ? "border-red-500 opacity-50" : "border-transparent"}`}>
                      <img src={image.url} alt="Campaign" className="h-full w-full object-cover" />
                      <span className="absolute left-2 top-2 rounded bg-black/65 px-2 py-1 text-xs font-medium text-white">{index + 1}</span>
                      <div className="absolute right-2 top-2 flex flex-col gap-1">
                        <button type="button" disabled={index === 0} onClick={() => moveImage(index, -1)} aria-label={`Move image ${index + 1} earlier`} className="rounded bg-black/65 p-1.5 text-white transition hover:bg-black disabled:cursor-not-allowed disabled:opacity-40">
                          <ChevronUp className="h-4 w-4" />
                        </button>
                        <button type="button" disabled={index === orderedImages.length - 1} onClick={() => moveImage(index, 1)} aria-label={`Move image ${index + 1} later`} className="rounded bg-black/65 p-1.5 text-white transition hover:bg-black disabled:cursor-not-allowed disabled:opacity-40">
                          <ChevronDown className="h-4 w-4" />
                        </button>
                      </div>
                      <button type="button" onClick={() => toggleImageRemoval(image.publicId)} aria-pressed={isRemoved} title={isRemoved ? "Keep image" : "Remove image"} className={`absolute inset-x-0 bottom-0 flex items-center justify-center gap-1 py-2 text-xs font-medium text-white transition ${isRemoved ? "bg-red-600" : "bg-black/65 hover:bg-red-600"}`}>
                        <Trash2 className="h-3.5 w-3.5" /> {isRemoved ? "Will remove" : "Remove"}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-5">
              <label className="mb-2 block text-sm font-medium text-gray-700">Add images</label>
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-gray-300 px-4 py-4 text-sm text-gray-600 hover:border-blue-400 hover:bg-blue-50">
                <ImagePlus className="h-5 w-5" /> Choose more images
                <input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={(event) => { const files = Array.from(event.target.files || []); setEditImages((current) => [...current, ...files].slice(0, 20)); event.target.value = ""; }} className="sr-only" />
              </label>
              {editImages.length > 0 && (
                <div className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-4">
                  {editImages.map((image, index) => (
                    <div key={`${image.name}-${image.lastModified}`} className="relative aspect-square overflow-hidden rounded-lg bg-gray-100">
                      <img src={editImagePreviews[index]} alt={image.name} className="h-full w-full object-cover" />
                      <button type="button" onClick={() => setEditImages((current) => current.filter((_, itemIndex) => itemIndex !== index))} aria-label={`Remove ${image.name}`} className="absolute right-1.5 top-1.5 rounded-full bg-black/65 p-1.5 text-white hover:bg-black"><X className="h-4 w-4" /></button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-6 flex justify-end gap-3 border-t border-gray-100 pt-5">
              <button type="button" onClick={closeEditor} className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50">Cancel</button>
              <button type="submit" disabled={savingEdit} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60">
                {savingEdit ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                {savingEdit ? "Saving…" : "Save changes"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
