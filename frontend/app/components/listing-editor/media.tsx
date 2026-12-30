import { useContext, useState } from "react";
import type { components } from "../../api/schema";
import { createApiClient } from "../../lib/api-client";
import { maxListingPhotos, mediaChoices } from "../../lib/listing-form";
import { DraftSection, ErrorField } from "./fields";

type Media = components["schemas"]["MediaDto"];
type UploadKind = "provider_document" | "listing_image";
type UploadProps = {
  csrf: string;
  purpose: UploadKind;
  busy: boolean;
  setBusy: (value: boolean) => void;
  onComplete: (item: Media) => string;
};

function Upload({ csrf, purpose, busy, setBusy, onComplete }: UploadProps) {
  const [feedback, setFeedback] = useState<{
    success: boolean;
    message: string;
  } | null>(null);
  const pdf = purpose === "provider_document";
  const allowed = pdf ? ["application/pdf"] : ["image/jpeg", "image/png"];
  return (
    <div className="draft-upload">
      <label className="field">
        {pdf ? "Upload vehicle credential (PDF)" : "Upload file"}
        <input
          type="file"
          accept={allowed.join(",")}
          disabled={busy}
          onChange={async (event) => {
            const input = event.currentTarget;
            const file = input.files?.[0];
            if (!file) return;
            input.value = "";
            if (
              !allowed.includes(file.type) ||
              !file.size ||
              file.size > 5 * 1024 * 1024
            ) {
              setFeedback({
                success: false,
                message: pdf
                  ? "Choose a non-empty PDF of up to 5 MB."
                  : "Choose a non-empty JPEG or PNG of up to 5 MB.",
              });
              return;
            }
            setBusy(true);
            setFeedback({
              success: true,
              message: "Uploading and checking your file…",
            });
            try {
              const client = createApiClient({
                origin: window.location.origin,
                csrfToken: () => csrf,
                timeoutMs: 30000,
              });
              const { data: slot } = await client.initiateUpload({
                purpose,
                content_type: file.type,
                size: file.size,
              });
              await client.uploadBytes(
                slot.id,
                new Uint8Array(await file.arrayBuffer()),
              );
              const { data: completed } = await client.completeUpload(slot.id);
              if (
                completed.id !== slot.id ||
                completed.purpose !== purpose ||
                completed.status !== "complete"
              )
                throw new Error();
              setFeedback({ success: true, message: onComplete(completed) });
            } catch {
              setFeedback({
                success: false,
                message:
                  "We couldn’t verify the upload. Check your file and connection, then choose the file to retry.",
              });
            } finally {
              setBusy(false);
            }
          }}
        />
      </label>
      {feedback && (
        <p
          role={feedback.success ? "status" : "alert"}
          className={feedback.success ? "" : "notice"}
        >
          {feedback.message}
        </p>
      )}
    </div>
  );
}

type Props = Pick<UploadProps, "csrf" | "busy" | "setBusy"> & {
  media: Media[];
  attached: string[];
  credential?: string;
  selected: string[];
  onSelection: (ids: string[]) => void;
  onCover: (id: string) => void;
  cover: string;
  markChanged: () => void;
};

export function ListingMedia({
  media,
  attached,
  selected,
  onSelection,
  onCover,
  cover,
  credential,
  markChanged,
  ...upload
}: Props) {
  const [uploaded, setUploaded] = useState<Media[]>([]);
  const [documentId, setDocumentId] = useState(credential ?? "");
  const [limit, setLimit] = useState(12);
  const all = [...uploaded, ...media];
  const photos = mediaChoices(all, "listing_image", attached);
  const documents = mediaChoices(
    all,
    "provider_document",
    credential ? [credential] : [],
  );
  const full = selected.length >= maxListingPhotos;
  const field = useContext(ErrorField);
  const shown = photos.filter((id, i) => i < limit || selected.includes(id));
  return (
    <DraftSection
      id="photos"
      number={4}
      title={
        credential !== undefined ? "Photos and credential" : "Listing photos"
      }
    >
      <p>
        Select up to 12 JPEG or PNG images, each up to 5 MB. Your cover appears
        in search. A draft can be saved without a photo. Add one before
        submitting it for review.
      </p>
      <Upload
        {...upload}
        purpose="listing_image"
        onComplete={(file) => {
          setUploaded((current) => [file, ...current]);
          if (full)
            return "Photo uploaded. Remove a selection to include this photo.";
          onSelection([...selected, file.id]);
          return "Photo uploaded and selected for this draft.";
        }}
      />
      {!!photos.length && (
        <fieldset className="draft-photos">
          <legend>
            {selected.length} of {maxListingPhotos} selected
          </legend>
          <div className="draft-gallery">
            {shown.map((id) => {
              const n = photos.indexOf(id) + 1;
              const checked = selected.includes(id);
              return (
                <div key={id} className="draft-photo" data-checked={checked}>
                  <label>
                    <img
                      src={`/api/v1/media/${encodeURIComponent(id)}?variant=thumbnail`}
                      loading="lazy"
                      width={200}
                      height={130}
                      alt=""
                    />
                    <span>
                      <input
                        type="checkbox"
                        name="media_ids"
                        value={id}
                        checked={checked}
                        disabled={upload.busy || (!checked && full)}
                        onChange={(e) =>
                          onSelection(
                            e.currentTarget.checked
                              ? [...selected, id]
                              : selected.filter((other) => other !== id),
                          )
                        }
                      />
                      Include photo {n}
                    </span>
                  </label>
                  {checked && (
                    <label className="draft-cover">
                      <input
                        type="radio"
                        name="cover_id"
                        value={id}
                        checked={cover === id}
                        disabled={upload.busy}
                        onChange={() => onCover(id)}
                      />
                      {cover === id ? "Cover" : "Use as cover"}
                      <span className="sr-only"> for photo {n}</span>
                    </label>
                  )}
                </div>
              );
            })}
          </div>
          {shown.length < photos.length && (
            <button
              className="action secondary"
              type="button"
              onClick={() => setLimit(limit + 12)}
            >
              Show more photos
            </button>
          )}
        </fieldset>
      )}
      {credential !== undefined && (
        <div className="draft-credential">
          <h3>Private credential</h3>
          <p>
            Choose a PDF up to 5 MB. Only you and authorized staff can open this
            file.
          </p>
          <Upload
            {...upload}
            purpose="provider_document"
            onComplete={(file) => {
              setUploaded((current) => [file, ...current]);
              setDocumentId(file.id);
              markChanged();
              return "Document uploaded and selected for this vehicle.";
            }}
          />
          <label className="field">
            Private credential document
            <select
              name="credential_media_id"
              disabled={upload.busy}
              value={documentId}
              required
              aria-invalid={field === "credential_media_id" || undefined}
              onChange={(e) => setDocumentId(e.currentTarget.value)}
            >
              <option value="">Select uploaded PDF</option>
              {documents.map((id) => (
                <option key={id} value={id}>
                  {id === credential ? "Saved document" : "PDF"} ·{" "}
                  {id.slice(0, 8)}
                </option>
              ))}
            </select>
          </label>
          {documentId && (
            <a
              className="text-link"
              href={"/api/v1/media/" + encodeURIComponent(documentId)}

              rel="noopener noreferrer"
            >
              Download selected PDF
            </a>
          )}
        </div>
      )}
    </DraftSection>
  );
}
