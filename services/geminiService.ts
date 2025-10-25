import { GoogleGenAI, Modality, GenerateContentResponse } from "@google/genai";

if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable is not set");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

/**
 * Edits an image using a text prompt with the Gemini 2.5 Flash Image model.
 * @param base64ImageData The base64-encoded image data, without the data URL prefix.
 * @param mimeType The MIME type of the image (e.g., 'image/jpeg').
 * @param prompt The text prompt describing the desired edits.
 * @returns A promise that resolves to a data URL (base64) of the edited image.
 */
export const editImageWithPrompt = async (
  base64ImageData: string,
  mimeType: string,
  prompt: string
): Promise<string> => {
  try {
    const response: GenerateContentResponse = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          {
            inlineData: {
              data: base64ImageData,
              mimeType: mimeType,
            },
          },
          {
            text: prompt,
          },
        ],
      },
      config: {
        responseModalities: [Modality.IMAGE],
      },
    });

    // Find the image part in the response
    const imagePart = response.candidates?.[0]?.content?.parts?.find(
      (part) => part.inlineData
    );

    if (imagePart && imagePart.inlineData) {
      const base64ImageBytes: string = imagePart.inlineData.data;
      const imageMimeType = imagePart.inlineData.mimeType || 'image/png';
      return `data:${imageMimeType};base64,${base64ImageBytes}`;
    } else {
      throw new Error('No image was generated. The model may have refused the request.');
    }
  } catch (error) {
    console.error("Error editing image with Gemini:", error);
    // Try to provide a more specific error message if available
    const errorMessage = (error as any)?.message || 'An unexpected error occurred while communicating with the AI.';
    if (errorMessage.includes('400') || errorMessage.includes('request had invalid arguments')) {
        throw new Error('The request was invalid. Please check your image and prompt.');
    }
    if (errorMessage.includes('500') || errorMessage.includes('internal error')) {
        throw new Error('The AI service encountered an internal error. Please try again later.');
    }
    throw new Error(`Failed to edit image: ${errorMessage}`);
  }
};
