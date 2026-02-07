
import { GoogleGenAI, Type } from "@google/genai";
import { Job, User, MatchResult } from "../types";

// Note: API_KEY is provided via process.env.API_KEY as per instructions
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

export const getJobMatchScore = async (worker: User, jobs: Job[]): Promise<MatchResult[]> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `
        Compare the following worker profile with a list of available jobs. 
        Assign a match score from 0 to 100 for each job based on skill relevance, job type, and bio description.
        
        Worker:
        - Skills: ${worker.skills.join(', ')}
        - Bio: ${worker.bio}
        
        Jobs:
        ${jobs.map(j => `- ID: ${j.id}, Title: ${j.title}, Required Skills: ${j.skillsRequired.join(', ')}, Description: ${j.description}`).join('\n')}
      `,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              jobId: { type: Type.STRING },
              score: { type: Type.NUMBER },
              reason: { type: Type.STRING }
            },
            required: ["jobId", "score", "reason"]
          }
        }
      }
    });

    return JSON.parse(response.text || '[]');
  } catch (error) {
    console.error("AI matching failed:", error);
    return jobs.map(j => ({ jobId: j.id, score: 0, reason: "Unable to calculate score" }));
  }
};

export const suggestJobImprovements = async (jobTitle: string, jobDescription: string): Promise<string> => {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `As a hiring expert in the Philippines, suggest 3 quick ways to improve this job posting to attract better candidates:
      Title: ${jobTitle}
      Description: ${jobDescription}`,
  });
  return response.text || "No suggestions available.";
};
