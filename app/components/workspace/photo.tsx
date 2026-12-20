import { useState, useEffect, useRef } from "react";
import { useFetcher } from "react-router";
import type { AdminIdentity } from "../../lib/auth.server";
import type { AccountResult } from "../../lib/account.server";
import { Icon } from "./icon";
import { Portrait, Notice } from "./ui";

const center = { zoom: 1, x: 50, y: 50 };
function crop(img: HTMLImageElement, { zoom, x, y }: typeof center) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 192;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";
  const side = Math.min(img.naturalHeight, img.naturalWidth) / zoom;
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, 192, 192);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(
    img,
    ((img.naturalWidth - side) * x) / 100,
    ((img.naturalHeight - side) * y) / 100,
    side,
    side,
    0,
    0,
    192,
    192,
  );
  for (const quality of [0.88, 0.78, 0.66, 0.5, 0.37]) {
    const data = canvas.toDataURL("image/jpeg", quality);
    if (data.length < 21350 && data.startsWith("data:image/jpeg;base64,")) return data;
  }
  return "";
}
export function PhotoEditor({ user }: { user: AdminIdentity }) {
  const f = useFetcher<AccountResult>();
  const [image, setImage] = useState<HTMLImageElement>();
  const [position, setPosition] = useState(center),
    [error, setError] = useState("");
  const [loading, setLoading] = useState(false),
    [removing, setRemoving] = useState(false);
  const pending = f.state !== "idle",
    picker = useRef<HTMLInputElement>(null);
  const [result, setResult] = useState<AccountResult>();
  useEffect(() => {
    if (!f.data || pending) return;
    setResult(f.data);
    if (f.data.success) {
      setImage(undefined);
      setRemoving(false);
    }
  }, [pending, f.data]);
  async function select(file?: File) {
    if (!file) return;
    setError("");
    setResult(undefined);
    setImage(undefined);
    setRemoving(false);
    setPosition(center);
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > 8 * 1024 * 1024) {
      setError("Choose a JPEG, PNG or WebP photo up to 8 MB.");
      return;
    }
    setLoading(true);
    const url = URL.createObjectURL(file);
    try {
      const next = new Image();
      next.src = url;
      await next.decode();
      if (!next.naturalWidth || next.naturalWidth * next.naturalHeight > 32_000_000 || !crop(next, center))
        throw new Error();
      setImage(next);
    } catch {
      setError("This photo couldn’t be opened. Try another file or a smaller image.");
    } finally {
      URL.revokeObjectURL(url);
      setLoading(false);
    }
  }
  const preview = image ? crop(image, position) : "";
  return (
    <section className="desk-panel desk-photo">
      <h2>Profile photo</h2>
      <Portrait name={user.name} photo={preview || user.photo} />
      <input
        type="file"
        hidden
        ref={picker}
        accept="image/jpeg,image/png,image/webp"
        aria-label="Choose profile photo"
        onChange={(e) => {
          void select(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      {image || removing ? (
        <f.Form method="post" encType="multipart/form-data">
          <input type="hidden" name="actorId" value={user.id} />
          <input type="hidden" name="intent" value={removing ? "remove-photo" : "photo"} />
          {image ? (
            <>
              <input type="hidden" name="photo" value={preview} />
              {(["zoom", "x", "y"] as const).map((key) => (
                <label key={key}>
                  {{ zoom: "Zoom", x: "Horizontal", y: "Vertical" }[key]}
                  <input
                    disabled={pending}
                    type="range"
                    min={key === "zoom" ? 1 : 0}
                    max={key === "zoom" ? 3 : 100}
                    step={key === "zoom" ? 0.05 : 1}
                    value={position[key]}
                    onChange={(e) => setPosition({ ...position, [key]: Number(e.target.value) })}
                  />
                </label>
              ))}
            </>
          ) : (
            <p>Remove your photo and use initials?</p>
          )}
          <div className="desk-actions">
            <button className="desk-btn" type="submit" disabled={pending || (!!image && !preview)}>
              {pending ? "Saving…" : removing ? "Remove photo" : "Save photo"}
            </button>
            <button
              className="desk-btn quiet"
              type="button"
              disabled={pending}
              onClick={() => {
                setImage(undefined);
                setRemoving(false);
                setResult(undefined);
              }}
            >
              Cancel
            </button>
          </div>
        </f.Form>
      ) : (
        <>
          <button
            type="button"
            className="desk-btn secondary"
            disabled={loading}
            onClick={() => picker.current?.click()}
          >
            <Icon name="Camera" />
            {loading ? "Opening…" : user.photo ? "Change photo" : "Add photo"}
          </button>
          {user.photo && (
            <button
              className="desk-link"
              type="button"
              disabled={loading}
              onClick={() => {
                setRemoving(true);
                setResult(undefined);
                setError("");
              }}
            >
              Remove photo
            </button>
          )}
          <p>JPEG, PNG or WebP up to 8 MB. Only the cropped photo is saved.</p>
        </>
      )}
      {error && <Notice error>{error}</Notice>}
      {result && <Notice error={!!result.error}>{result.error || result.success}</Notice>}
    </section>
  );
}
