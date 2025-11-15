"use server";

import { generateObject } from "ai";
import { google } from "@ai-sdk/google";

import { feedbackSchema } from "@/constants";
import { promises as fs } from "fs";
import path from "path";

const INTERVIEWS_FILE = path.join(process.cwd(), "data", "interviews.json");
const FEEDBACK_FILE = path.join(process.cwd(), "data", "feedback.json");

async function readJson(file: string) {
  try {
    const raw = await fs.readFile(file, "utf-8");
    return JSON.parse(raw || "[]");
  } catch (e) {
    return [];
  }
}

async function writeJson(file: string, data: any) {
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, JSON.stringify(data, null, 2), "utf-8");
}

export async function createFeedback(params: CreateFeedbackParams) {
  const { interviewId, userId, transcript, feedbackId } = params;

  try {
    const formattedTranscript = transcript
      .map(
        (sentence: { role: string; content: string }) =>
          `- ${sentence.role}: ${sentence.content}\n`
      )
      .join("");

    const { object } = await generateObject({
      model: google("gemini-2.0-flash-001", {
        structuredOutputs: false,
      }),
      schema: feedbackSchema,
      prompt: `
        You are an AI interviewer analyzing a mock interview. Your task is to evaluate the candidate based on structured categories. Be thorough and detailed in your analysis. Don't be lenient with the candidate. If there are mistakes or areas for improvement, point them out.
        Transcript:
        ${formattedTranscript}

        Please score the candidate from 0 to 100 in the following areas. Do not add categories other than the ones provided:
        - **Communication Skills**: Clarity, articulation, structured responses.
        - **Technical Knowledge**: Understanding of key concepts for the role.
        - **Problem-Solving**: Ability to analyze problems and propose solutions.
        - **Cultural & Role Fit**: Alignment with company values and job role.
        - **Confidence & Clarity**: Confidence in responses, engagement, and clarity.
        `,
      system:
        "You are a professional interviewer analyzing a mock interview. Your task is to evaluate the candidate based on structured categories",
    });

    const feedback = {
      interviewId: interviewId,
      userId: userId,
      totalScore: object.totalScore,
      categoryScores: object.categoryScores,
      strengths: object.strengths,
      areasForImprovement: object.areasForImprovement,
      finalAssessment: object.finalAssessment,
      createdAt: new Date().toISOString(),
    };

    const feedbacks = await readJson(FEEDBACK_FILE);
    const id = feedbackId || Date.now().toString();
    const newFeedback = { id, ...feedback };
    const existingIndex = feedbacks.findIndex((f: any) => f.id === id);
    if (existingIndex >= 0) feedbacks[existingIndex] = newFeedback;
    else feedbacks.push(newFeedback);
    await writeJson(FEEDBACK_FILE, feedbacks);

    return { success: true, feedbackId: id };
  } catch (error) {
    console.error("Error saving feedback:", error);
    return { success: false };
  }
}

export async function getInterviewById(id: string): Promise<Interview | null> {
  const interviews = await readJson(INTERVIEWS_FILE);
  const interview = interviews.find((i: any) => i.id === id);
  return (interview as Interview) || null;
}

export async function getFeedbackByInterviewId(
  params: GetFeedbackByInterviewIdParams
): Promise<Feedback | null> {
  const { interviewId, userId } = params;
  const feedbacks = await readJson(FEEDBACK_FILE);
  const feedback = feedbacks.find((f: any) => f.interviewId === interviewId && f.userId === userId);
  return (feedback as Feedback) || null;
}

export async function getLatestInterviews(
  params: GetLatestInterviewsParams
): Promise<Interview[] | null> {
  const { userId, limit = 20 } = params;
  const interviews = await readJson(INTERVIEWS_FILE);
  const filtered = interviews
    .filter((i: any) => i.finalized === true && i.userId !== userId)
    .sort((a: any, b: any) => (a.createdAt < b.createdAt ? 1 : -1))
    .slice(0, limit);
  return filtered as Interview[];
}

export async function getInterviewsByUserId(
  userId: string
): Promise<Interview[] | null> {
  const interviews = await readJson(INTERVIEWS_FILE);
  const filtered = interviews
    .filter((i: any) => i.userId === userId)
    .sort((a: any, b: any) => (a.createdAt < b.createdAt ? 1 : -1));
  return filtered as Interview[];
}
