
import { GoogleGenAI, Modality } from "@google/genai";

export const editImageWithPrompt = async (
  base64ImageData: string,
  mimeType: string,
  prompt: string
): Promise<string> => {
  if (!process.env.API_KEY) {
    throw new Error("The API_KEY environment variable is not set. Please configure it to use the AI features.");
  }
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  try {
    const response = await ai.models.generateContent({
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
        // responseModalities is required for image editing with gemini-2.5-flash-image
        responseModalities: [Modality.IMAGE],
      },
    });

    // Extract the image data from the first candidate's content parts
    const imagePart = response.candidates?.[0]?.content?.parts?.find(part => part.inlineData);

    if (imagePart && imagePart.inlineData) {
      return imagePart.inlineData.data;
    }

    throw new Error("No image data was found in the API response. The model may not have been able to process the request.");

  } catch (error) {
    console.error("Error editing image with Gemini:", error);
    if (error instanceof Error) {
        // Provide a more user-friendly error message
        if(error.message.includes('API_KEY')) {
            throw new Error('Invalid API Key. Please check your configuration.');
        }
        throw new Error(`Failed to generate image due to an API error: ${error.message}`);
    }
    throw new Error("An unknown error occurred while communicating with the AI service.");
  }
};
