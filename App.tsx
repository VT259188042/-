import React, { useState, useCallback } from 'react';
import { editImageWithPrompt } from './services/geminiService';
import { fileToBase64 } from './utils/fileUtils';
import { UploadIcon, SparklesIcon, DownloadIcon } from './components/Icons';

// Define child components outside the parent component
const ImagePlaceholder: React.FC<{ onImageSelect: (file: File) => void }> = ({ onImageSelect }) => {
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      onImageSelect(e.target.files[0]);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      onImageSelect(e.dataTransfer.files[0]);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
  };

  return (
    <div className="w-full h-full flex items-center justify-center bg-gray-800/50 rounded-2xl border-2 border-dashed border-gray-600 transition-all duration-300 hover:border-blue-500 hover:bg-gray-800">
      <label
        htmlFor="image-upload"
        className="flex flex-col items-center justify-center w-full h-full cursor-pointer p-8 text-center"
        onDrop={handleDrop}
        onDragOver={handleDragOver}
      >
        <UploadIcon className="w-12 h-12 text-gray-400 mb-4" />
        <p className="font-semibold text-lg text-gray-300">
          <span className="text-blue-400">Click to upload</span> or drag and drop
        </p>
        <p className="text-sm text-gray-500 mt-1">PNG, JPG, WEBP, etc.</p>
        <input id="image-upload" type="file" className="hidden" accept="image/*" onChange={handleFileChange} />
      </label>
    </div>
  );
};

const ImageDisplay: React.FC<{ src: string; alt: string; title: string; onDownload?: () => void }> = ({ src, alt, title, onDownload }) => (
  <div className="relative w-full h-full bg-gray-900 rounded-2xl overflow-hidden group">
    <img src={src} alt={alt} className="w-full h-full object-contain" />
    <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
      {onDownload && (
        <button
          onClick={onDownload}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 rounded-full text-white font-semibold transition-transform hover:scale-105"
        >
          <DownloadIcon className="w-5 h-5" />
          Download
        </button>
      )}
    </div>
    <p className="absolute top-2 left-4 bg-black/50 text-white/90 text-sm font-medium px-3 py-1 rounded-full">{title}</p>
  </div>
);


const App: React.FC = () => {
  const [originalImageFile, setOriginalImageFile] = useState<File | null>(null);
  const [originalImagePreview, setOriginalImagePreview] = useState<string | null>(null);
  const [editedImage, setEditedImage] = useState<string | null>(null);
  const [prompt, setPrompt] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const handleImageSelect = useCallback((file: File) => {
    setOriginalImageFile(file);
    setOriginalImagePreview(URL.createObjectURL(file));
    setEditedImage(null);
    setError(null);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!originalImageFile || !prompt || isLoading) {
      return;
    }

    setIsLoading(true);
    setError(null);
    setEditedImage(null);

    try {
      const base64Data = await fileToBase64(originalImageFile);
      const result = await editImageWithPrompt(base64Data, originalImageFile.type, prompt);
      setEditedImage(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred.');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const downloadImage = () => {
    if (!editedImage) return;
    const link = document.createElement('a');
    link.href = editedImage;
    link.download = `edited-${originalImageFile?.name || 'image.png'}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen bg-gray-900 text-gray-100 flex flex-col items-center p-4 sm:p-6 lg:p-8">
      <header className="w-full max-w-6xl text-center mb-8">
        <h1 className="text-4xl sm:text-5xl font-bold tracking-tight bg-gradient-to-r from-blue-400 to-purple-500 text-transparent bg-clip-text">
          AI Image Editor
        </h1>
        <p className="mt-3 text-lg text-gray-400 max-w-2xl mx-auto">
          Transform your photos with simple text commands. From background removal to artistic filters, bring your vision to life.
        </p>
      </header>

      <main className="w-full max-w-6xl flex-grow flex flex-col">
        <form onSubmit={handleSubmit} className="flex flex-col md:flex-row items-center gap-4 mb-8">
          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="e.g., Remove the background and make it white"
            className="w-full flex-grow bg-gray-800 border-2 border-gray-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
            disabled={isLoading}
          />
          <button
            type="submit"
            disabled={!originalImageFile || !prompt || isLoading}
            className="w-full md:w-auto flex items-center justify-center gap-2 px-6 py-3 bg-blue-600 text-white font-semibold rounded-lg shadow-lg disabled:bg-gray-600 disabled:cursor-not-allowed hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:ring-offset-gray-900 transition-all transform hover:scale-105 disabled:scale-100"
          >
            <SparklesIcon className="w-5 h-5" />
            {isLoading ? 'Generating...' : 'Generate'}
          </button>
        </form>

        {error && <div className="bg-red-900/50 border border-red-700 text-red-300 px-4 py-3 rounded-lg mb-6 text-center">{error}</div>}

        <div className="flex-grow grid grid-cols-1 lg:grid-cols-2 gap-8 aspect-w-1 aspect-h-1">
          <div className="w-full aspect-[4/3] rounded-2xl bg-gray-800/30">
            {originalImagePreview ? (
              <ImageDisplay src={originalImagePreview} alt="Original" title="Original" />
            ) : (
              <ImagePlaceholder onImageSelect={handleImageSelect} />
            )}
          </div>
          <div className="w-full aspect-[4/3] rounded-2xl bg-gray-800/30 flex items-center justify-center">
            {isLoading && (
              <div className="flex flex-col items-center text-gray-400">
                <svg className="animate-spin h-10 w-10 text-blue-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                <p className="mt-4 text-lg font-medium">Editing your image...</p>
              </div>
            )}
            {!isLoading && editedImage && (
              <ImageDisplay src={editedImage} alt="Edited" title="Edited" onDownload={downloadImage} />
            )}
            {!isLoading && !editedImage && (
              <div className="text-center text-gray-500">
                <p className="text-lg">Your edited image will appear here</p>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default App;
