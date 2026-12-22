import Image from "next/image";
import { ApiError, apiFetch } from '@/lib/apiClient';
import { savePrediction } from '@/lib/predictions';
import { bodyFont } from '@/lib/fontsCustom';
import React, { useEffect, useRef, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { IoMdClose } from 'react-icons/io';
import { Button } from '../ui/button';
import Spinner from '../ui/Spinner';
import { Modal } from '../Modal';
import DiseaseResultCard, {
  type DiseaseResult,
} from '../cards/DiseaseResultCard';

const MAX_FILE_SIZE_BYTES = 4 * 1024 * 1024;
const ACCEPTED_TYPES = {
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/png': ['.png'],
};

function validateFile(file: File): string | null {
  const extension = `.${file.name.split('.').pop()?.toLowerCase() ?? ''}`;
  const isAllowedType =
    file.type === 'image/jpeg' ||
    file.type === 'image/png' ||
    ACCEPTED_TYPES['image/jpeg'].includes(extension) ||
    ACCEPTED_TYPES['image/png'].includes(extension);

  if (!isAllowedType) {
    return 'Only JPEG and PNG images are allowed.';
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return 'Image must be smaller than 5MB.';
  }

  return null;
}

function rejectionMessage(code: string): string {
  if (code === 'file-too-large') {
    return 'Image must be smaller than 5MB.';
  }
  if (code === 'file-invalid-type') {
    return 'Only JPEG and PNG images are allowed.';
  }
  return 'Invalid file. Please upload a JPEG or PNG image under 5MB.';
}

const FileUpload: React.FC<{ embedded?: boolean }> = ({ embedded = false }) => {
  const [upload, setUpload] = useState<{ file: File; preview: string } | null>(null);
  const readerRef = useRef<FileReader | null>(null);
  const submitRef = useRef<HTMLButtonElement>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isOpen, setIsOpen] = useState(false);
  const [result, setResult] = useState<DiseaseResult | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const {
    getRootProps,
    getInputProps,
  } = useDropzone({
    accept: ACCEPTED_TYPES,
    maxSize: MAX_FILE_SIZE_BYTES,
    maxFiles: 1,
    disabled: isSubmitting,
    onDropAccepted: ([file]) => {
      readerRef.current?.abort();
      setUpload(null);

      const validationError = validateFile(file);
      if (validationError) {
        setErrorMessage(validationError);
        return;
      }

      setErrorMessage(null);
      const reader = new FileReader();
      readerRef.current = reader;
      reader.onload = () => {
        if (readerRef.current === reader && typeof reader.result === "string") {
          setUpload({ file, preview: reader.result });
        }
      };
      reader.onerror = () => {
        if (readerRef.current === reader) {
          setErrorMessage('Could not read the selected image. Please try another file.');
        }
      };
      reader.readAsDataURL(file);
    },
    onDropRejected: (rejections) => {
      readerRef.current?.abort();
      const firstError = rejections[0]?.errors[0]?.code ?? 'file-invalid-type';
      setErrorMessage(rejectionMessage(firstError));
      setUpload(null);
    },
  });

  useEffect(() => () => readerRef.current?.abort(), []);

  const handleRemoveImage = () => {
    readerRef.current?.abort();
    setUpload(null);
    setErrorMessage(null);
  };

  const handleSubmit = async () => {
    if (!upload || isSubmitting) return;
    const { file } = upload;

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const data = await apiFetch<DiseaseResult>('/api/disease', {
        method: 'POST',
        body: formData,
      });

      if (!data?.prediction?.trim() || !Number.isFinite(data.confidence)) {
        setErrorMessage('Could not read a disease result from the server response.');
        return;
      }

      setResult(data);
      setIsOpen(true);
      savePrediction({
        type: "DISEASE",
        values: { fileName: file.name },
        result: data,
        confidence: data.confidence,
      });
    } catch (error) {
      const message =
        error instanceof ApiError
          ? error.message
          : 'Something went wrong while analyzing the image. Please try again.';
      setErrorMessage(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className={embedded ? "" : `container mx-auto p-4 ${bodyFont.className}`}>
      <Modal
        isOpen={isOpen}
        returnFocusRef={submitRef}
        onClose={() => setIsOpen(false)}
        component={
          <DiseaseResultCard
            onClose={() => setIsOpen(false)}
            data={result}
            originalImage={upload?.preview}
            inputs={upload ? { fileName: upload.file.name } : undefined}
          />
        }
      />
      {!embedded && (
        <h1 className="mb-4 font-display text-xl font-semibold">Photo of the leaf</h1>
      )}
      <div
        {...getRootProps({
          role: 'button',
          'aria-label': upload ? 'Replace leaf image' : 'Choose leaf image',
          className: `flex flex-col items-center justify-center w-full h-56 border-2 border-dashed rounded-2xl cursor-pointer bg-muted/50 hover:bg-muted ${
            errorMessage ? 'border-destructive' : 'border-border'
          } ${isSubmitting ? 'opacity-50 cursor-not-allowed' : ''}`,
        })}
      >
        <input {...getInputProps({ 'aria-label': 'Leaf photo' })} />
        <div className="flex flex-col items-center justify-center pt-5 pb-6">
          <svg
            className="w-8 h-8 mb-4 text-gray-500 dark:text-gray-400"
            aria-hidden="true"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 20 16"
          >
            <path
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M13 13h3a3 3 0 0 0 0-6h-.025A5.56 5.56 0 0 0 16 6.5 5.5 5.5 0 0 0 5.207 5.021C5.137 5.017 5.071 5 5 5a4 4 0 0 0 0 8h2.167M10 15V6m0 0L8 8m2-2 2 2"
            />
          </svg>
          <p className="mb-2 text-sm text-muted-foreground">
            <span className="font-semibold text-foreground">{upload ? 'Replace image' : 'Tap to upload'}</span> or drag a photo here
          </p>
          <p className="text-xs text-muted-foreground">
            JPEG or PNG, up to 5 MB
          </p>
        </div>
      </div>

      {errorMessage && (
        <div
          className="mt-4 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-destructive"
          role="alert"
        >
          <p className="text-sm">{errorMessage}</p>
        </div>
      )}

      {upload && (
        <div className="mt-4">
          <h4 className="text-sm font-semibold text-muted-foreground">Preview</h4>
          <div className="relative mt-2 inline-block">
            <Image unoptimized width={128} height={128}
              src={upload.preview}
              alt="Leaf photo preview"
              className="w-32 h-32 object-cover border border-border rounded-xl"
            />
            <button
              type="button"
              onClick={handleRemoveImage}
              disabled={isSubmitting}
              className="absolute -top-2 -right-2 flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground shadow hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring"
              aria-label="Remove image"
            >
              <IoMdClose className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
      <Button
        ref={submitRef}
        type="button"
        className="mt-6 w-full"
        onClick={handleSubmit}
        disabled={isSubmitting || !upload}
      >
        {isSubmitting ? (
          <>
            <Spinner className="mr-2" />
            Checking…
          </>
        ) : (
          "Check for disease"
        )}
      </Button>
    </div>
  );
};

export default React.memo(FileUpload);
