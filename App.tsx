
import React, { useState, useCallback, useMemo } from 'react';
import { editImageWithPrompt } from './services/geminiService.ts';
import { fileToBase64 } from './utils/fileUtils.ts';

// --- Helper Icon Components ---

const MaterialIcon = ({ name, className }: { name: string, className?: string }) => (
    <span className={`material-symbols-outlined ${className}`}>{name}</span>
);

const Loader = () => (
    <div className="flex flex-col items-center justify-center space-y-4">
        <div className="w-12 h-12 border-4 border-dashed rounded-full animate-spin border-primary"></div>
        <p className="text-on-surface-variant">AI is thinking...</p>
    </div>
);

// --- Main App Component ---

export default function App() {
  const [originalImageFile, setOriginalImageFile] = useState<File | null>(null);
  const [editedImage, setEditedImage] = useState<string | null>(null);
  const [prompt, setPrompt] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const originalImagePreview = useMemo(() => {
    if (originalImageFile) {
      return URL.createObjectURL(originalImageFile);
    }
    return null;
  }, [originalImageFile]);

  const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setOriginalImageFile(file);
      setEditedImage(null);
      setError(null);
    }
  };

  const handleSubmit = useCallback(async () => {
    if (!originalImageFile) {
      setError("Please select an image first.");
      return;
    }
    if (!prompt.trim()) {
      setError("Please enter an editing instruction.");
      return;
    }

    setIsLoading(true);
    setError(null);
    setEditedImage(null);

    try {
      const { base64, mimeType } = await fileToBase64(originalImageFile);
      const generatedImageBase64 = await editImageWithPrompt(base64, mimeType, prompt);
      
      setEditedImage(`data:${mimeType};base64,${generatedImageBase64}`);
    } catch (e) {
      const err = e as Error;
      setError(err.message || "An unknown error occurred.");
    } finally {
      setIsLoading(false);
    }
  }, [originalImageFile, prompt]);
  
  const examplePrompts = [
    "Remove background",
    "Add retro filter",
    "Make colors vibrant",
    "Convert to B&W",
  ];

  return (
    <div className="min-h-screen bg-surface text-on-surface font-sans flex flex-col">
      <header className="bg-surface sticky top-0 z-10 p-4 border-b border-surface-container shadow-sm">
        <h1 className="text-xl font-medium text-center text-on-surface">
          AI Photo Editor
        </h1>
      </header>

      <main className="flex-grow p-4 flex flex-col gap-6 pb-28">
        {/* Original Image Panel */}
        <div className="flex flex-col space-y-3">
          <h2 className="text-base font-medium text-on-surface-variant px-2">Original Image</h2>
          <div className="relative w-full aspect-square bg-surface-container-low rounded-4xl border border-outline-variant flex items-center justify-center overflow-hidden">
            {originalImagePreview ? (
              <img src={originalImagePreview} alt="Original upload" className="object-contain w-full h-full" />
            ) : (
              <div className="text-center text-on-surface-variant flex flex-col items-center gap-2">
                <MaterialIcon name="add_photo_alternate" className="text-5xl" />
                <p>Tap to upload an image</p>
              </div>
            )}
            <input 
              type="file" 
              accept="image/*" 
              onChange={handleImageChange}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              aria-label="Upload original image"
              disabled={isLoading}
            />
          </div>
        </div>

        {/* Edited Image Panel */}
        <div className="flex flex-col space-y-3">
          <div className="flex justify-between items-center px-2">
             <h2 className="text-base font-medium text-on-surface-variant">Edited Image</h2>
            {editedImage && !isLoading && (
              <a
                href={editedImage}
                download={`edited-image.${editedImage.split(';')[0].split('/')[1] || 'png'}`}
                className="flex items-center gap-2 px-4 py-2 text-sm bg-primary-container text-on-primary-container font-medium rounded-full shadow-sm hover:opacity-90 transition-opacity duration-200"
                aria-label="Download edited image"
              >
                <MaterialIcon name="download" className="text-lg" />
                <span>Download</span>
              </a>
            )}
          </div>
          <div className="w-full aspect-square bg-surface-container-low rounded-4xl border border-outline-variant flex items-center justify-center overflow-hidden">
            {isLoading ? (
              <Loader />
            ) : editedImage ? (
              <img src={editedImage} alt="Edited result" className="object-contain w-full h-full" />
            ) : (
               <div className="text-center text-on-surface-variant flex flex-col items-center gap-2">
                <MaterialIcon name="auto_awesome" className="text-5xl" />
                <p>Your edit will appear here</p>
              </div>
            )}
          </div>
        </div>

        {/* --- Controls Section --- */}
        <div className="space-y-4">
            <h2 className="text-base font-medium text-on-surface-variant px-2">Your Instruction</h2>
            {error && <div className="text-error bg-error/20 p-3 rounded-xl text-center text-sm font-medium">{error}</div>}
             <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="e.g., Make the product stand out with a blurred background..."
              className="w-full h-24 bg-surface-container border border-outline rounded-2xl p-4 focus:ring-2 focus:ring-primary focus:border-primary focus:outline-none transition resize-none leading-tight"
              disabled={isLoading}
            />
             <div className="flex flex-wrap justify-center gap-2">
                {examplePrompts.map(p => (
                <button
                    key={p}
                    onClick={() => setPrompt(p)}
                    disabled={isLoading}
                    className="px-4 py-1.5 text-sm bg-secondary-container text-on-secondary-container rounded-full hover:opacity-90 transition-opacity disabled:opacity-50"
                >
                    {p}
                </button>
                ))}
            </div>
        </div>
      </main>
      
      {/* Floating Action Button (FAB) */}
      <button
        onClick={handleSubmit}
        disabled={isLoading || !originalImageFile}
        className="fixed bottom-6 right-6 z-20 w-16 h-16 flex items-center justify-center bg-primary text-on-primary font-semibold rounded-2xl shadow-lg hover:bg-primary/90 active:scale-95 disabled:bg-surface-container-high disabled:text-on-surface-variant disabled:cursor-not-allowed transition-all duration-200"
        aria-label={isLoading ? "Generating..." : "Generate Edit"}
        >
        <MaterialIcon name="auto_fix_high" className="text-3xl" />
      </button>

    </div>
  );
}
