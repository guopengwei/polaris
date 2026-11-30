import { XIcon, ZoomInIcon, ZoomOutIcon } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useFetcher } from "react-router";
import { toast } from "sonner";
import { Spinner } from "~/components/spinner";
import { Button } from "~/components/ui/button";
import {
  Cropper,
  CropperCropArea,
  CropperDescription,
  CropperImage,
} from "~/components/ui/cropper";
import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "~/components/ui/responsive-dialog";
import { Slider } from "~/components/ui/slider";
import { useFileUpload } from "~/hooks/use-file-upload";
import { useTranslations } from "~/lib/i18n/context";
import { createLogger } from "~/lib/observability/logger";
import {
  ACCEPTED_IMAGE_TYPES,
  MAX_FILE_SIZE,
} from "~/lib/validations/settings";

const logger = /* @__PURE__ */ createLogger("avatar-cropper");

// Define type for pixel crop area
type Area = { x: number; y: number; width: number; height: number };

// Helper function to create a cropped image blob
const createImage = (url: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.addEventListener("load", () => resolve(image));
    image.addEventListener("error", (error) => reject(error));
    image.setAttribute("crossOrigin", "anonymous"); // Needed for canvas Tainted check
    image.src = url;
  });

async function getCroppedImg(
  imageSrc: string,
  pixelCrop: Area,
  outputWidth: number = pixelCrop.width, // Optional: specify output size
  outputHeight: number = pixelCrop.height,
): Promise<Blob | null> {
  try {
    const image = await createImage(imageSrc);
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");

    if (!ctx) {
      return null;
    }

    // Set canvas size to desired output size
    canvas.width = outputWidth;
    canvas.height = outputHeight;

    // Draw the cropped image onto the canvas
    ctx.drawImage(
      image,
      pixelCrop.x,
      pixelCrop.y,
      pixelCrop.width,
      pixelCrop.height,
      0,
      0,
      outputWidth, // Draw onto the output size
      outputHeight,
    );

    // Convert canvas to blob
    return new Promise((resolve) => {
      canvas.toBlob((blob) => {
        resolve(blob);
      }, "image/jpeg"); // Specify format and quality if needed
    });
  } catch (error) {
    logger.error("Error in getCroppedImg", undefined, error);
    return null;
  }
}

export default function AvatarCropper({
  avatarUrl,
  placeholderUrl,
}: {
  avatarUrl: string | null;
  placeholderUrl: string;
}) {
  const dictionary = useTranslations();
  const { avatarCropper: t } = dictionary.common;

  const [
    { files, isDragging, errors },
    {
      handleDragEnter,
      handleDragLeave,
      handleDragOver,
      handleDrop,
      openFileDialog,
      removeFile,
      getInputProps,
    },
  ] = useFileUpload({
    accept: ACCEPTED_IMAGE_TYPES.join(","),
    maxSize: MAX_FILE_SIZE,
  });

  const previewUrl = files[0]?.preview || null;
  const fileId = files[0]?.id;

  const [finalImageUrl, setFinalImageUrl] = useState<string | null>(avatarUrl);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  // Ref to track the previous file ID to detect new uploads
  const previousFileIdRef = useRef<string | undefined | null>(null);

  // State to store the desired crop area in pixels
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);

  // State for zoom level
  const [zoom, setZoom] = useState(1);

  // Fetcher for uploading the cropped image
  const fetcher = useFetcher();
  const isUploading = fetcher.state !== "idle";

  // Callback for Cropper to provide crop data - Wrap with useCallback
  const handleCropChange = useCallback((pixels: Area | null) => {
    setCroppedAreaPixels(pixels);
  }, []);

  const handleApply = async () => {
    // Check if we have the necessary data
    if (!previewUrl || !fileId || !croppedAreaPixels) {
      logger.error("Crop data missing", {
        hasPreview: Boolean(previewUrl),
        hasFile: Boolean(fileId),
        hasCrop: Boolean(croppedAreaPixels),
      });
      // Remove file if apply is clicked without crop data?
      if (fileId) {
        removeFile(fileId);
        setCroppedAreaPixels(null);
      }
      return;
    }

    try {
      // 1. Get the cropped image blob using the helper
      const croppedBlob = await getCroppedImg(previewUrl, croppedAreaPixels);

      if (!croppedBlob) {
        throw new Error("Failed to generate cropped image blob.");
      }

      // 2. Create a NEW object URL from the cropped blob
      const newFinalUrl = URL.createObjectURL(croppedBlob);

      // 3. Revoke the OLD finalImageUrl if it exists
      if (finalImageUrl) {
        URL.revokeObjectURL(finalImageUrl);
      }

      // 4. Set the final avatar state to the NEW URL
      setFinalImageUrl(newFinalUrl);

      // 5. Create a FormData object and add the cropped image
      const formData = new FormData();
      formData.append("image", croppedBlob, `avatar-${Date.now()}.jpg`);
      formData.append("intent", "set-avatar");

      // 6. Submit the cropped image to the backend
      fetcher.submit(formData, {
        method: "post",
        action: "/settings/account",
        encType: "multipart/form-data",
      });

      // 7. Close the dialog
      setIsDialogOpen(false);
    } catch (error) {
      logger.error("Error during apply", undefined, error);
      // Close the dialog even if cropping fails
      setIsDialogOpen(false);
    }
  };

  const handleRemoveFinalImage = () => {
    if (finalImageUrl?.startsWith("blob:")) {
      URL.revokeObjectURL(finalImageUrl);
    }
    setFinalImageUrl(null);
    fetcher.submit({ intent: "delete-avatar" }, { method: "post" });
  };

  useEffect(() => {
    const currentFinalUrl = finalImageUrl;
    // Cleanup function
    return () => {
      if (currentFinalUrl?.startsWith("blob:")) {
        URL.revokeObjectURL(currentFinalUrl);
      }
    };
  }, [finalImageUrl]);

  // Effect to open dialog when a *new* file is ready
  useEffect(() => {
    // Check if fileId exists and is different from the previous one
    if (fileId && fileId !== previousFileIdRef.current) {
      // Batch state updates using a single callback
      setIsDialogOpen(true);
      setCroppedAreaPixels(null);
      setZoom(1);
    }
    // Update the ref to the current fileId for the next render
    previousFileIdRef.current = fileId;
  }, [fileId]); // Depend only on fileId

  // Effect to show error toast if there are any
  useEffect(() => {
    if (errors.length > 0) {
      toast.error(errors[0]);
    }
  }, [errors]);

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative inline-flex">
        {/* Drop area - uses finalImageUrl */}
        <button
          type="button"
          className="relative flex size-24 items-center justify-center overflow-hidden rounded-full border border-input border-dashed outline-none transition-colors hover:bg-accent/50 focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 has-disabled:pointer-events-none has-[img]:border-none has-disabled:opacity-50 data-[dragging=true]:bg-accent/50"
          onClick={openFileDialog}
          onDragEnter={handleDragEnter}
          onDragLeave={handleDragLeave}
          onDragOver={handleDragOver}
          onDrop={handleDrop}
          data-dragging={isDragging || undefined}
          aria-label={finalImageUrl ? t.changeImage : t.uploadImage}
          disabled={isUploading}
        >
          <img
            className="size-full object-cover"
            src={finalImageUrl || placeholderUrl}
            alt={finalImageUrl ? t.userAvatar : t.defaultAvatar}
            width={64}
            height={64}
            style={{ objectFit: "cover" }}
          />
          {isUploading && (
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="rounded-full bg-black p-2 text-white">
                <Spinner className="size-4" />
              </span>
            </div>
          )}
        </button>
        {/* Remove button - only show if we have a user uploaded avatar */}
        {finalImageUrl && (
          <Button
            onClick={handleRemoveFinalImage}
            size="icon"
            className="absolute -top-0.5 -right-0.5 size-6 rounded-full border-2 border-background shadow-none focus-visible:border-background"
            aria-label={t.removeImage}
            disabled={isUploading}
          >
            <XIcon className="size-3.5" />
          </Button>
        )}
        <input
          {...getInputProps()}
          name="image"
          className="sr-only"
          aria-label={t.uploadImageFile}
          tabIndex={-1}
        />
      </div>

      {/* Cropper Dialog - Use isDialogOpen for open prop */}
      <ResponsiveDialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <ResponsiveDialogContent className="gap-0 overflow-hidden p-0 sm:max-w-140 *:[button]:hidden">
          <ResponsiveDialogHeader>
            <ResponsiveDialogTitle className="sr-only">
              {t.avatarCropperTitle}
            </ResponsiveDialogTitle>
            <ResponsiveDialogDescription className="sr-only">
              {t.avatarCropperDescription}
            </ResponsiveDialogDescription>
          </ResponsiveDialogHeader>
          {previewUrl && (
            <Cropper
              className="h-96 sm:h-120"
              image={previewUrl}
              zoom={zoom}
              onCropChange={handleCropChange}
              onZoomChange={setZoom}
            >
              <CropperDescription />
              <CropperImage />
              <CropperCropArea className="rounded-full" />
            </Cropper>
          )}

          {/* Zoom controls */}
          <div className="mx-auto flex w-full max-w-80 items-center gap-4 py-3">
            <ZoomOutIcon
              className="shrink-0 opacity-60"
              size={16}
              aria-hidden="true"
            />
            <Slider
              defaultValue={[1]}
              value={[zoom]}
              min={1}
              max={3}
              step={0.1}
              onValueChange={(values) => {
                if (values[0] !== undefined) {
                  setZoom(values[0]);
                }
              }}
              aria-label={t.zoomSlider}
            />
            <ZoomInIcon
              className="shrink-0 opacity-60"
              size={16}
              aria-hidden="true"
            />
          </div>

          <ResponsiveDialogFooter className="border-t px-4 py-6">
            <Button
              type="button"
              variant="outline"
              aria-label={t.cancel}
              onClick={() => setIsDialogOpen(false)}
            >
              {t.cancel}
            </Button>
            <Button
              type="button"
              aria-label={t.setAvatar}
              onClick={handleApply}
              disabled={!previewUrl}
              autoFocus
            >
              {t.setAvatar}
            </Button>
          </ResponsiveDialogFooter>
        </ResponsiveDialogContent>
      </ResponsiveDialog>
    </div>
  );
}
