import { z } from "zod";

// Team Schema
export const teamSchema = z.object({
  id: z.string(),
  name: z.string(),
  leaderId: z.string(),
  members: z.array(z.object({
    name: z.string(),
    email: z.string().email(),
    role: z.enum(['leader', 'member'])
  })),
  createdAt: z.date(),
  updatedAt: z.date(),
  isActive: z.boolean()
});

export const insertTeamSchema = teamSchema.omit({
  id: true,
  createdAt: true,
  updatedAt: true
});

// Project Schema
export const projectSchema = z.object({
  id: z.string(),
  teamId: z.string(),
  name: z.string(),
  description: z.string(),
  techStack: z.array(z.string()),
  githubUrl: z.string().url(),
  demoUrl: z.string().url().optional(),
  submittedAt: z.date(),
  isActive: z.boolean()
});

export const insertProjectSchema = projectSchema.omit({
  id: true,
  submittedAt: true
});

// Evaluation Schema
export const evaluationCriteria = z.object({
  readability: z.number().min(1).max(5),
  consistency: z.number().min(1).max(5),
  modularity: z.number().min(1).max(5),
  errorHandling: z.number().min(1).max(5),
  security: z.number().min(1).max(5)
});

export const functionalityCriteria = z.object({
  requirements: z.number().min(1).max(5),
  stability: z.number().min(1).max(5),
  performance: z.number().min(1).max(5),
  compatibility: z.number().min(1).max(5)
});

export const uiuxCriteria = z.object({
  interface: z.number().min(1).max(5),
  userExperience: z.number().min(1).max(5),
  responsive: z.number().min(1).max(5),
  accessibility: z.number().min(1).max(5)
});

export const technicalCriteria = z.object({
  architecture: z.number().min(1).max(5),
  dataManagement: z.number().min(1).max(5),
  apiDesign: z.number().min(1).max(5)
});

export const testingCriteria = z.object({
  coverage: z.number().min(1).max(5),
  qualityTools: z.number().min(1).max(5)
});

export const documentationCriteria = z.object({
  projectDocs: z.number().min(1).max(5),
  codeDocs: z.number().min(1).max(5)
});

export const evaluationSchema = z.object({
  id: z.string(),
  evaluatorTeamId: z.string(),
  targetProjectId: z.string(),
  scores: z.object({
    codeQuality: evaluationCriteria,
    functionality: functionalityCriteria,
    uiux: uiuxCriteria,
    technical: technicalCriteria,
    testing: testingCriteria,
    documentation: documentationCriteria
  }),
  feedback: z.object({
    strengths: z.string(),
    improvements: z.string(),
    recommendations: z.string(),
    overall: z.string()
  }),
  specialRecognition: z.array(z.enum(['혁신성', '기술 도전', '사용자 중심', '코드 품질', '문제 해결', '팀워크'])),
  totalScore: z.number(),
  submittedAt: z.date(),
  isComplete: z.boolean()
});

export const insertEvaluationSchema = evaluationSchema.omit({
  id: true,
  submittedAt: true,
  totalScore: true
});

// User Schema for Firebase Auth
export const userSchema = z.object({
  uid: z.string(),
  email: z.string().email(),
  displayName: z.string(),
  teamId: z.string().optional(),
  role: z.enum(['admin', 'member']),
  lastLoginAt: z.date(),
  createdAt: z.date()
});

export const insertUserSchema = userSchema.omit({
  uid: true,
  lastLoginAt: true,
  createdAt: true
});

// Type exports
export type Team = z.infer<typeof teamSchema>;
export type InsertTeam = z.infer<typeof insertTeamSchema>;
export type Project = z.infer<typeof projectSchema>;
export type InsertProject = z.infer<typeof insertProjectSchema>;
export type Evaluation = z.infer<typeof evaluationSchema>;
export type InsertEvaluation = z.infer<typeof insertEvaluationSchema>;
export type User = z.infer<typeof userSchema>;
export type InsertUser = z.infer<typeof insertUserSchema>;
