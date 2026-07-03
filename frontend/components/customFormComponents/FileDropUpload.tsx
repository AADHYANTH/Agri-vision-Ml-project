import { ApiError, apiFetch } from '@/lib/apiClient';
import { savePrediction } from '@/lib/predictions';
import { bodyFont } from '@/lib/fontsCustom';
import React, { useEffect, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { IoMdClose } from 'react-icons/io';
import { Button } from '../ui/button';
import Spinner from '../ui/Spinner';
import { Modal } from '../Modal';
import DiseaseResultCard, {
  type DiseaseResult,
} from '../cards/DiseaseResultCard';

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;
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
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [disableFileUpload, setDisableFileUpload] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isOpen, setIsOpen] = useState(false);
  const [result, setResult] = useState<DiseaseResult | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const {
    acceptedFiles,
    fileRejections,
    getRootProps,
    getInputProps,
  } = useDropzone({
    accept: ACCEPTED_TYPES,
    maxSize: MAX_FILE_SIZE_BYTES,
    maxFiles: 1,
    onDrop: (files) => {
      const file = files[0];
      if (!file) {
        return;
      }

      const validationError = validateFile(file);
      if (validationError) {
        setErrorMessage(validationError);
        setImagePreviews([]);
        setSelectedFile(null);
        setDisableFileUpload(false);
        return;
      }

      setErrorMessage(null);
      setSelectedFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        if (reader.result) {
          setImagePreviews([reader.result as string]);
        }
      };
      reader.onerror = () => {
        setErrorMessage('Could not read the selected image. Please try another file.');
      };
      reader.readAsDataURL(file);
    },
    onDropAccepted: () => {
      setDisableFileUpload(true);
    },
    onDropRejected: (rejections) => {
      const firstError = rejections[0]?.errors[0]?.code ?? 'file-invalid-type';
      setErrorMessage(rejectionMessage(firstError));
      setImagePreviews([]);
      setSelectedFile(null);
      setDisableFileUpload(false);
    },
  });

  useEffect(() => {
    const handleBeforeUnload = () => {
      setImagePreviews([]);
      setDisableFileUpload(false);
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, []);

  const handleRemoveImage = () => {
    setImagePreviews([]);
    setSelectedFile(null);
    setDisableFileUpload(false);
    setErrorMessage(null);
  };

  const handleSubmit = async () => {
    const file = selectedFile;
    if (!file) {
      setErrorMessage('Please select an image before submitting.');
      return;
    }

    const validationError = validateFile(file);
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const data = await apiFetch<DiseaseResult>('/api/disease', {
        method: 'POST',
        body: formData,
      });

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

  const dropzoneError =
    fileRejections.length > 0
      ? rejectionMessage(fileRejections[0]?.errors[0]?.code ?? 'file-invalid-type')
      : null;

  return (
    <div className={embedded ? "" : `container mx-auto p-4 ${bodyFont.className}`}>
            <Modal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        component={
          <DiseaseResultCard
            onClose={() => setIsOpen(false)}
            data={result}
            originalImage={imagePreviews[0] ?? null}
            inputs={
              selectedFile ? { fileName: selectedFile.name } : undefined
            }
          />
        }
      />
      {!embedded && (
        <h1 className="mb-4 font-display text-xl font-semibold">Photo of the leaf</h1>
      )}
      <div
        {...getRootProps({
          className: `flex flex-col items-center justify-center w-full h-56 border-2 border-dashed rounded-2xl cursor-pointer bg-muted/50 hover:bg-muted ${
            fileRejections.length > 0 || errorMessage ? 'border-destructive' : 'border-border'
          } ${disableFileUpload ? 'opacity-50 cursor-not-allowed' : ''}`,
        })}
      >
        <input {...getInputProps()} disabled={disableFileUpload} />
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
            <span className="font-semibold text-foreground">Tap to upload</span> or drag a photo here
          </p>
          <p className="text-xs text-muted-foreground">
            JPEG or PNG, up to 5 MB
          </p>
        </div>
      </div>

      {(errorMessage || dropzoneError) && (
        <div
          className="mt-4 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-destructive"
          role="alert"
        >
          <p className="text-sm">{errorMessage ?? dropzoneError}</p>
          <Button
            type="button"
            variant="outline"
            className="mt-3 border-red-300 text-red-800 hover:bg-red-100"
            onClick={handleSubmit}
            disabled={isSubmitting || !selectedFile}
          >
            Retry
          </Button>
        </div>
      )}

      {imagePreviews.length > 0 && (
      <div className="mt-4">
        <h4 className="text-sm font-semibold text-muted-foreground">Preview</h4>
        <div className="flex flex-wrap gap-4">
          {imagePreviews.map((src, index) => (
            <div key={index} className="relative inline-block">
              <img
                src={src}
                alt={`Preview ${index}`}
                className="w-32 h-32 object-cover border border-border rounded-xl"
              />
              <button
                type="button"
                onClick={handleRemoveImage}
                className="absolute -top-2 -right-2 flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground shadow hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring"
                aria-label="Remove image"
              >
                <IoMdClose className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
      )}
      <Button
        type="submit"
        className="mt-6 w-full"
        onClick={handleSubmit}
        disabled={isSubmitting || !selectedFile}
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
