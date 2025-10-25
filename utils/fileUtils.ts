/**
 * Converts a File object to a base64 encoded string, removing the data URL prefix.
 * @param file The file to convert.
 * @returns A promise that resolves with the raw base64 string.
 */
export const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const result = reader.result as string;
      // The API expects just the base64 data, not the full data URL.
      // e.g., "data:image/png;base64,iVBORw0KGgo..." -> "iVBORw0KGgo..."
      const base64Data = result.split(',')[1];
      if (base64Data) {
        resolve(base64Data);
      } else {
        reject(new Error("Failed to extract base64 data from file."));
      }
    };
    reader.onerror = (error) => reject(error);
  });
};
